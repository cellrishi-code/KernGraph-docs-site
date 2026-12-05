# Shortest Path Algorithms

KernGraph implements unweighted BFS shortest paths, Dijkstra's algorithm, and Bellman-Ford in `crates/kerngraph-core/src/algorithms/shortest_path.rs`.

## `shortest_path` (Unweighted or Weighted Dispatch)

<ComplexityBadge time="O(V + E) unweighted / O((V + E) log V) weighted" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Finds a shortest path from `source` to `target`, returning `list[node]` if reachable or `None` if no path exists.

### 2. Conceptual Explanation

- When `weighted=False` (default): minimizes the number of edges (hops) between `source` and `target`.
- When `weighted=True`: minimizes the sum of non-negative edge weights along the path.

### 3. How It Works Internally

- **`weighted=False`**: Calls `unweighted_shortest_path`, which runs BFS from `source` with **early termination**—stopping the moment `target` is discovered, then walking `ws.parents` backward from `target` to `source`.
- **`weighted=True`**: Calls `dijkstra_path(graph, source, target)`, which runs Dijkstra with early exit when `target` is popped/settled from the min-heap.

### 4. Time Complexity

- Unweighted: $O(V + E)$ worst case, often much faster due to early exit on discovering `target`.
- Weighted: $O((V + E) \log V)$ with a binary min-heap.

### 5. Space Complexity

$O(V)$ for `TraversalWorkspace` or `ShortestPathWorkspace` and path reconstruction.

### 6. Python Example

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([
    ("A", "B", 2.0),
    ("B", "C", 1.0),
    ("A", "C", 10.0),
    ("C", "D", 3.0),
])

print("Unweighted:", G.shortest_path("A", "D", weighted=False))
print("Weighted:  ", G.shortest_path("A", "D", weighted=True))
```

### 7. Expected Output

```text
Unweighted: ['A', 'C', 'D']
Weighted:   ['A', 'B', 'C', 'D']
```

### 8. Practical Applications

- Routing, network hop minimization, and point-to-point path queries.

### 9. Limitations

- `weighted=True` uses Dijkstra and assumes non-negative edge weights. Use `bellman_ford()` if edges may be negative.

---

## Dijkstra (`dijkstra`)

<ComplexityBadge time="O((V + E) log V)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes shortest weighted paths from `source` either to a specific `target` (`target != None`) or to all reachable nodes (`target=None`), assuming non-negative weights.

### 2. Conceptual Explanation

Dijkstra maintains tentative upper-bound distances $d[v]$ initialized to $\infty$ ($0.0$ at `source`) and greedily settles the unsettled vertex $u$ with minimum $d[u]$. Relaxing outgoing edges $(u, v)$ with weight $w \ge 0$ sets $d[v] = \min(d[v], d[u] + w)$. Because weights are non-negative, once $u$ is settled, $d[u]$ is optimal.

### 3. How It Works Internally

- Uses Rust's `std::collections::BinaryHeap` with a `HeapState` wrapper ordered by `other.dist.total_cmp(&self.dist)` (min-heap) and deterministic `NodeId` tie-breaking.
- Uses `ShortestPathWorkspace` (`distances: Vec<f64>`, `parents: Vec<u32>`, `settled: CompactBitset`).
- Relaxes edge weights via `w.max(0.0)` and uses lazy deletion (skipping stale heap entries where `!ws.settled.test_and_set(ui)` or `dist > ws.distances[ui]`).
- Stops immediately if `Some(u) == target`.

### 4. Time Complexity

$O((V + E) \log V)$ using binary heap lazy-deletion (heap size at most $O(E)$).

### 5. Space Complexity

$O(V + E)$ worst case for `ShortestPathWorkspace` ($O(V)$) plus heap entries ($O(E)$).

### 6. Python Example

```python
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=4, directed=True)
G.add_edges_from([(0, 1, 2.0), (1, 2, 3.0), (0, 2, 10.0), (2, 3, 1.0)])

print("Pairwise:", G.dijkstra(0, 3))
print("Single-source:", G.dijkstra(0))
```

### 7. Expected Output

```text
Pairwise: {'distance': 6.0, 'path': [0, 1, 2, 3]}
Single-source: {'distances': [0.0, 2.0, 5.0, 6.0], 'parents': [None, 0, 1, 2]}
```

*(Note: on labelled `Graph` / `DiGraph`, `G.dijkstra(source)` without `target` returns `dict[label, float]` mapping each active node to its distance.)*

### 8. Practical Applications

- Road/transport routing, weighted dependency latency analysis, network flow subproblems.

### 9. Limitations

- Clamps negative weights to `0.0` (`w.max(0.0)`). Negative edge weights will not produce correct shortest paths—use `bellman_ford()` instead.

---

## Bellman-Ford (`bellman_ford`)

<ComplexityBadge time="O(V · E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes single-source shortest path distances from `source` while supporting negative edge weights, and detects negative-weight cycles reachable from `source`.

### 2. Conceptual Explanation

Any simple shortest path in a graph with $V$ active vertices has at most $V - 1$ edges. Relaxing every edge $V - 1$ times propagates optimal distances across paths of length $1, 2, \dots, V - 1$. If any edge can still be relaxed on a $V$-th pass, a negative-weight cycle is reachable from `source`.

### 3. How It Works Internally

1. Initializes `distances = vec![f64::INFINITY; n]` (`distances[source] = 0.0`) and `parents = vec![u32::MAX; n]`.
2. Runs up to `active - 1` passes over active nodes with finite distance (`!d_u.is_infinite()`), relaxing outgoing edges.
3. **Early-exit optimization**: Tracks a `changed` flag per pass and returns immediately if an entire pass relaxes zero edges.
4. Runs one final edge check; if any `d_u + w < distances[v]`, returns `Err(GraphError::NegativeCycle)` (mapped to Python `ValueError`).

### 4. Time Complexity

$O(V \cdot E)$ worst case; often terminates in $O(k \cdot E)$ where $k \ll V$ is the longest shortest-path hop depth due to the `!changed` early exit.

### 5. Space Complexity

$O(V)$ for `distances` ($8V$ bytes) and `parents` ($4V$ bytes).

### 6. Python Example

```python
import kerngraph as kg

G = kg.DiGraph()
G.add_edges_from([("s", "a", 4.0), ("s", "b", 5.0), ("b", "a", -2.0)])
print("Distances:", G.bellman_ford("s"))

# Negative cycle raises ValueError
G.add_edge("a", "b", weight=-1.0)
try:
    G.bellman_ford("s")
except ValueError as err:
    print("Caught:", err)
```

### 7. Expected Output

```text
Distances: {'s': 0.0, 'a': 3.0, 'b': 5.0}
Caught: graph contains a negative-weight cycle reachable from source
```

### 8. Practical Applications

- Currency arbitrage detection, constraint/difference systems, graphs with negative edge adjustments.

### 9. Limitations

- Significantly slower than Dijkstra on large graphs with non-negative weights ($O(VE)$ vs. $O((V + E)\log V)$).
- On undirected graphs, any single negative-weight edge acts as a 2-cycle of negative total weight and triggers `ValueError` (`NegativeCycle`) if reachable from `source`.
