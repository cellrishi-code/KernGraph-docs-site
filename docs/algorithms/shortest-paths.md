# Shortest Paths &amp; Routing Algorithms

KernGraph implements point-to-point shortest paths, A* heuristic search, single-source shortest paths (Dijkstra and Bellman-Ford), negative-cycle detection, all-pairs shortest paths (BFS/Dijkstra and Floyd-Warshall), all shortest paths enumeration, Yen’s *k*-shortest loopless paths, simple-path enumeration, and distance-based graph metrics (`eccentricity`, `center`, `periphery`, `diameter`, `radius`, `average_shortest_path_length`) in `crates/kerngraph-core/src/algorithms/shortest_path.rs`.

## `shortest_path`, `shortest_path_length` &amp; Custom Weight Attributes

<ComplexityBadge time="O(b^(d/2)) bi-BFS / O((V + E) log V) weighted" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

- `G.shortest_path(source, target, weighted=False)` returns `list[node]` or `None` if unreachable.
- `kg.shortest_path(G, source, target, weight=None)` follows NetworkX convention (returns `list[node]`, or raises `kg.NetworkXNoPath`—a subclass of both `ValueError` and `nx.NetworkXNoPath`—if no path exists).
- `kg.has_path(G, source, target)` returns `True` if a directed or undirected path exists.
- `kg.shortest_path_length(G, source, target=None, weight=None, cutoff=None)` computes hop distance or weighted shortest-path distance (to a single target or all reachable nodes within `cutoff`).
- **Custom edge weight attributes**: Pass any edge attribute name via `weight="cost"` (instead of only `"weight"`) on labelled graphs—KernGraph constructs a weighted CSR view over that attribute before executing in Rust.

### 2. How It Works Internally

- **Unweighted &amp; Undirected (`weighted=False`)**: Runs **Bidirectional BFS** (`bidirectional_bfs_undirected`) expanding whichever frontier (`frontier_f` or `frontier_b`) is smaller, backed by compact `HashMap` parent tables to avoid $O(V)$ vector allocations on massive graphs.
- **Unweighted &amp; Directed (`weighted=False`)**: Runs early-exit BFS (`unweighted_shortest_path`) stopping as soon as `target` is discovered.
- **Weighted (`weighted=True` / `weight="weight"`)**: Dispatches to `dijkstra_path` with early exit at `target`.

### 3. Python Example

```python
import kerngraph as kg

G = kg.Graph([
    ("A", "B", 2.0),
    ("B", "C", 1.0),
    ("A", "C", 10.0),
    ("C", "D", 3.0),
])

print("Has path:", kg.has_path(G, "A", "D"))
print("Unweighted:", kg.shortest_path(G, "A", "D"))
print("Weighted:  ", kg.shortest_path(G, "A", "D", weight="weight"))
print("Hop lengths <= 1 from A:", kg.shortest_path_length(G, "A", cutoff=1))
print("Weighted dist A->D:", kg.shortest_path_length(G, "A", "D", weight="weight"))
```

```text
Has path: True
Unweighted: ['A', 'C', 'D']
Weighted:   ['A', 'B', 'C', 'D']
Hop lengths <= 1 from A: {'A': 0, 'B': 1, 'C': 1}
Weighted dist A->D: 6.0
```

---

## Dijkstra (`dijkstra`, `dijkstra_path`)

<ComplexityBadge time="O((V + E) log V)" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes shortest weighted paths from `source` either to a specific `target` (`target != None`) or to all reachable nodes (`target=None`), assuming non-negative weights.

### 2. How It Works Internally

- Uses Rust's `std::collections::BinaryHeap` with a `HeapState` wrapper ordered by `other.dist.total_cmp(&self.dist)` (min-heap) and deterministic `NodeId` tie-breaking.
- Uses `ShortestPathWorkspace` (`distances: Vec<f64>`, `parents: Vec<u32>`, `settled: CompactBitset`).
- Relaxes edge weights via `w.max(0.0)` and uses lazy deletion, stopping immediately if `Some(u) == target`.

### 3. Python Example &amp; Output

```python
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=4, directed=True)
G.add_edges_from([(0, 1, 2.0), (1, 2, 3.0), (0, 2, 10.0), (2, 3, 1.0)])

print("Pairwise:", G.dijkstra(0, 3))
print("Path only:", kg.dijkstra_path(G, 0, 3))
print("Single-source:", G.dijkstra(0))
```

```text
Pairwise: {'distance': 6.0, 'path': [0, 1, 2, 3]}
Path only: [0, 1, 2, 3]
Single-source: {'distances': [0.0, 2.0, 5.0, 6.0], 'parents': [None, 0, 1, 2]}
```

*(Note: on labelled `Graph` / `DiGraph`, `G.dijkstra(source)` without `target` returns `dict[label, float]`.)*

---

## A* Heuristic Search (`astar_path`, `astar_path_length`)

<ComplexityBadge time="O((V + E) log V) worst" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.astar_path(G, source, target, heuristic=None, weight="weight")` computes a shortest weighted path guided by an optional admissible heuristic `heuristic(u, v) -> float` (defaults to `0.0`, i.e., Dijkstra). Raises `kg.NetworkXNoPath` if unreachable.
- `kg.astar_path_length(G, source, target, heuristic=None, weight="weight")` returns the path cost (`float`).
- On graph instances, `G.astar_path(source, target, heuristic=None)` returns `(distance, path)` or `None`.

### 2. Python Example

```python
import math
import kerngraph as kg

G = kg.Graph()
coords = {"a": (0.0, 0.0), "b": (1.0, 0.0), "c": (2.0, 0.0), "d": (1.0, 1.0)}
G.add_edges_from([("a", "b", 1.0), ("b", "c", 1.0), ("b", "d", 1.0), ("d", "c", 1.5)])

def euclid(u, v):
    x1, y1 = coords[u]
    x2, y2 = coords[v]
    return math.hypot(x1 - x2, y1 - y2)

print("A* path:", kg.astar_path(G, "a", "c", heuristic=euclid))
print("A* length:", kg.astar_path_length(G, "a", "c", heuristic=euclid))
```

---

## Bellman-Ford, Negative Cycle Detection &amp; Floyd-Warshall

<ComplexityBadge time="O(V · E) Bellman-Ford / O(V³) Floyd-Warshall" space="O(V) / O(V²)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.bellman_ford(G, source, weight="weight")`: Computes single-source shortest path distances from `source` while supporting negative edge weights, and detects negative-weight cycles reachable from `source` (raising `ValueError`). Uses an early-exit `changed` check per pass.
- `kg.negative_edge_cycle(G, weight="weight") -> bool`: Returns `True` if `G` contains any negative-weight cycle.
- `kg.floyd_warshall(G, weight="weight") -> Dict[u, Dict[v, float]]`: Computes all-pairs shortest path distances supporting negative edge weights (raising `ValueError` if a negative-weight cycle exists).

### 2. Python Example &amp; Output

```python
import kerngraph as kg

G = kg.DiGraph([("s", "a", 4.0), ("s", "b", 5.0), ("b", "a", -2.0), ("a", "c", 1.0)])
print("Bellman-Ford:", kg.bellman_ford(G, "s"))
print("Has negative cycle:", kg.negative_edge_cycle(G))
fw = kg.floyd_warshall(G)
print("Floyd-Warshall s -> c:", fw["s"]["c"])
```

```text
Bellman-Ford: {'s': 0.0, 'a': 3.0, 'b': 5.0, 'c': 4.0}
Has negative cycle: False
Floyd-Warshall s -> c: 4.0
```

---

## Yen’s *k*-Shortest Paths, `all_shortest_paths` &amp; `all_simple_paths`

<ComplexityBadge time="O(k · V · (V + E) log V) (Yen)" space="O(k · V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.all_shortest_paths(G, source, target, weight=None)` returns **all** equal-cost shortest paths between `source` and `target` (`List[List[node]]`, raising `kg.NetworkXNoPath` if unreachable).
- `kg.k_shortest_paths(G, source, target, k, weight=None)` returns up to `k` loopless paths sorted by cost as `List[Tuple[List[node], float]]` using **Yen’s algorithm**.
- `kg.all_simple_paths(G, source, target, cutoff=None)` enumerates all simple (acyclic) paths from `source` to `target` with at most `cutoff` edges using an iterative DFS stack.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

G = kg.Graph([
    ("home", "hub", 1.5),
    ("hub", "office", 2.0),
    ("home", "station", 2.0),
    ("station", "office", 2.0),
    ("hub", "station", 1.0),
])

routes = kg.k_shortest_paths(G, "home", "office", k=3, weight="weight")
for path, cost in routes:
    print(f"cost={cost}: {path}")

print("Simple paths <= 2 hops:", kg.all_simple_paths(G, "home", "office", cutoff=2))
```

```text
cost=3.5: ['home', 'hub', 'office']
cost=4.0: ['home', 'station', 'office']
cost=4.5: ['home', 'hub', 'station', 'office']
Simple paths <= 2 hops: [['home', 'hub', 'office'], ['home', 'station', 'office']]
```

---

## All-Pairs Shortest Paths &amp; Graph Distance Metrics

<ComplexityBadge time="O(V · (V + E)) unweighted / O(V(V+E) log V) weighted" space="O(V²)" parallel="Rayon per-source (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. Available Functions

- `kg.all_pairs_shortest_path_length(G, weight=None, parallel=False, workers=None)` — returns `{source: {target: dist}}` (or `List[List[float]]` from `G.all_pairs_shortest_path(...)` on indexed graphs).
- `kg.eccentricity(G, v=None, parallel=False, workers=None)` — returns unweighted eccentricity for a single node `v` or `{node: ecc}` across all nodes (also `G.eccentricities(...)`).
- `kg.center(G, parallel=False, workers=None)` — nodes whose eccentricity equals `radius(G)`.
- `kg.periphery(G, parallel=False, workers=None)` — nodes whose eccentricity equals `diameter(G)`.
- `kg.diameter(G, parallel=False, workers=None)` — maximum unweighted eccentricity over active nodes.
- `kg.radius(G, parallel=False, workers=None)` — minimum unweighted eccentricity over active nodes.
- `kg.average_shortest_path_length(G, weight=None, parallel=False, workers=None)` — mean shortest-path length across all reachable ordered pairs.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

P = kg.path_graph(5)
print("Eccentricities:", kg.eccentricity(P))
print("Center:", kg.center(P), "Periphery:", kg.periphery(P))
print("Diameter:", kg.diameter(P), "Radius:", kg.radius(P))
print("Avg shortest path:", round(kg.average_shortest_path_length(P), 3))

D = kg.DiGraph([("s", "a", 2.0), ("a", "c", 4.0), ("s", "c", 10.0)])
apsp = kg.all_pairs_shortest_path_length(D, weight="weight", parallel=True)
print("s -> c shortest:", apsp["s"]["c"])
```

```text
Eccentricities: {0: 4, 1: 3, 2: 2, 3: 3, 4: 4}
Center: [2] Periphery: [0, 4]
Diameter: 4 Radius: 2
Avg shortest path: 2.0
s -> c shortest: 6.0
```
