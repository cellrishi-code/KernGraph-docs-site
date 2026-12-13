# Shortest Paths &amp; Routing Algorithms

KernGraph implements point-to-point shortest paths, single-source shortest paths, all-pairs shortest paths, Yen’s *k*-shortest loopless paths, simple-path enumeration, and distance-based graph metrics (`diameter`, `radius`, `average_shortest_path_length`) in `crates/kerngraph-core/src/algorithms/shortest_path.rs`.

## `shortest_path` &amp; `shortest_path_length` (Bidirectional BFS &amp; Dijkstra Dispatch)

<ComplexityBadge time="O(b^(d/2)) bi-BFS / O((V + E) log V) weighted" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

- `G.shortest_path(source, target, weighted=False)` returns `list[node]` or `None` if unreachable.
- `kg.shortest_path(G, source, target, weight=None)` follows NetworkX convention (returns `list[node]`, or raises `ValueError` if no path exists).
- `kg.has_path(G, source, target)` returns `True` if a directed or undirected path exists.
- `kg.shortest_path_length(G, source, target=None, weight=None, cutoff=None)` computes hop distance or weighted shortest-path distance (to a single target or all reachable nodes within `cutoff`).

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

## Bellman-Ford (`bellman_ford`)

<ComplexityBadge time="O(V · E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes single-source shortest path distances from `source` while supporting negative edge weights, and detects negative-weight cycles reachable from `source` (raising `ValueError`). Uses an early-exit `changed` check per pass so graphs with shallow shortest-path depth finish in $O(k \cdot E)$ time.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

G = kg.DiGraph([("s", "a", 4.0), ("s", "b", 5.0), ("b", "a", -2.0), ("a", "c", 1.0)])
print("Distances:", kg.bellman_ford(G, "s"))
```

```text
Distances: {'s': 0.0, 'a': 3.0, 'b': 5.0, 'c': 4.0}
```

---

## Yen’s *k*-Shortest Paths (`k_shortest_paths`) &amp; `all_simple_paths`

<ComplexityBadge time="O(k · V · (V + E) log V) (Yen)" space="O(k · V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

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
- `kg.diameter(G, parallel=False, workers=None)` — maximum unweighted eccentricity over active nodes.
- `kg.radius(G, parallel=False, workers=None)` — minimum unweighted eccentricity over active nodes.
- `kg.average_shortest_path_length(G, weight=None, parallel=False, workers=None)` — mean shortest-path length across all reachable ordered pairs.

*(In Rust `kerngraph-core`, `eccentricities` and heuristic `astar_path` are also exposed directly.)*

### 2. Python Example &amp; Output

```python
import kerngraph as kg

P = kg.path_graph(5)
print("Diameter:", kg.diameter(P), "Radius:", kg.radius(P))
print("Avg shortest path:", round(kg.average_shortest_path_length(P), 3))

D = kg.DiGraph([("s", "a", 2.0), ("a", "c", 4.0), ("s", "c", 10.0)])
apsp = kg.all_pairs_shortest_path_length(D, weight="weight", parallel=True)
print("s -> c shortest:", apsp["s"]["c"])
```

```text
Diameter: 4 Radius: 2
Avg shortest path: 2.0
s -> c shortest: 6.0
```
