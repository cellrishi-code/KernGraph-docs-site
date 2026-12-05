# Spanning Trees, DAGs & Structure

KernGraph implements minimum spanning trees/forests (`minimum_spanning_tree`), DAG ordering and cycle detection (`topological_sort`, `has_cycle`), clustering coefficients (`clustering_coefficients`, `average_clustering`), and Tarjan bridge/cut-vertex detection (`bridges`, `articulation_points`).

## Minimum Spanning Tree / Forest (`minimum_spanning_tree`)

<ComplexityBadge time="O(E log E)" space="O(V + E)" graphTypes="Undirected only (Graph, IndexedGraph, CsrGraph, MmapGraph)" />

### 1. What It Does

Computes a Minimum Spanning Tree (or Minimum Spanning Forest if the undirected graph is disconnected) using either Kruskal's (`algorithm="kruskal"`, default) or Prim's (`algorithm="prim"`) algorithm.

### 2. Conceptual Explanation

Given an undirected weighted graph, an MSF selects an acyclic subset of edges touching all components with minimum total edge weight.

### 3. How It Works Internally

- **Kruskal (`kruskal_mst`)**: Collects unique undirected edges `(u, v, w)` with `u < v`, sorts by `(w, u, v)` (`f64::total_cmp`), and merges components using Union-Find with path halving and union by rank.
- **Prim (`prim_mst`)**: Loops over unvisited component roots, growing each tree greedily via a binary min-heap (`PrimEdge`) ordered by `(weight, to, from)`.
- Raises `ValueError` (`GraphError::RequiresUndirected`) if called on a directed graph.

### 4. Time & Space Complexity

- **Time**: $O(E \log E)$ for Kruskal; $O((V + E) \log V)$ for Prim.
- **Space**: $O(V + E)$.

### 5. Python Example & Output

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("a", "b", 1.0), ("b", "c", 2.0), ("a", "c", 10.0), ("c", "d", 3.0)])

mst_k = G.minimum_spanning_tree(algorithm="kruskal")
mst_p = G.minimum_spanning_tree(algorithm="prim")
print("Kruskal:", mst_k)
print("Prim weight:", mst_p["total_weight"])
```

```text
Kruskal: {'edges': [('a', 'b', 1.0), ('b', 'c', 2.0), ('c', 'd', 3.0)], 'total_weight': 6.0}
Prim weight: 6.0
```

### 6. Applications & Limitations

Network cabling/backbone design, hierarchical clustering. Undirected graphs only; self-loops are excluded.

---

## Topological Sort (`topological_sort`)

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Directed only (DiGraph, IndexedGraph(directed=True), CsrGraph, MmapGraph)" />

### 1. What It Does

Returns a linear ordering of vertices in a Directed Acyclic Graph (DAG) such that for every directed edge $u \to v$, $u$ appears before $v$. Raises `ValueError` if the graph is undirected or contains a cycle.

### 2. Conceptual & Internal Implementation

Implements **Kahn's algorithm** (`crates/kerngraph-core/src/algorithms/dag.rs`):

1. Validates `graph.is_directed()`.
2. Initializes `in_deg[u] = graph.in_degree(u)` and enqueues all active nodes with `in_deg == 0` into a `VecDeque`.
3. Pops `u`, appends to `order`, decrements `in_deg[v]` for each outgoing neighbor `v`, and enqueues `v` when `in_deg[v]` hits `0`.
4. If `order.len() != active_nodes`, returns `Err(GraphError::CycleDetected)`.

### 3. Time & Space Complexity

- **Time**: $O(V + E)$.
- **Space**: $O(V)$.

### 4. Python Example & Output

```python
import kerngraph as kg

D = kg.DiGraph()
D.add_edges_from([("fetch", "parse"), ("parse", "index"), ("fetch", "validate")])
print(D.topological_sort())
# ['fetch', 'parse', 'validate', 'index']
```

### 5. Applications & Limitations

Build/task scheduling, pipeline execution ordering, package dependency resolution. Requires a directed graph without cycles.

---

## Cycle Detection (`has_cycle`)

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Returns `True` if the graph contains at least one cycle (including self-loops), or `False` otherwise.

### 2. How It Works Internally

- **Directed graphs**: Runs `topological_sort(graph).is_err()` (a directed graph has a cycle iff Kahn's algorithm cannot order all active vertices).
- **Undirected graphs**: Runs iterative DFS tracking `(node, parent)` pairs; returns `true` immediately if a self-loop `v == u` or a visited neighbor `v != parent` is encountered.

### 3. Python Example & Output

```python
import kerngraph as kg

D = kg.DiGraph()
D.add_edges_from([("a", "b"), ("b", "c"), ("c", "a")])
print("Directed cycle:", D.has_cycle())  # True
```

---

## Clustering Coefficients (`clustering_coefficients`, `average_clustering`)

<ComplexityBadge time="O(∑ deg(u)²)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

- `clustering_coefficients()`: Computes local clustering coefficient $C(u)$ for every node (`0.0` if deduplicated out-degree $k < 2$).
- `average_clustering()`: Returns $\frac{1}{N} \sum_u C(u)$ across all active nodes.

### 2. Conceptual & Internal Implementation

For each active node $u$, `local_clustering_coefficients` collects deduplicated out-neighbors (excluding self-loops), marks them in a reusable timestamp array `mark[v] = u_idx` (avoiding clearing a bitset on every node), and counts neighbor-to-neighbor links `(v, w)` where `mark[w] == u_idx`:

$$
C(u) = \frac{\text{links}}{k(k - 1)}
$$

For undirected graphs, each triangle edge $\{v, w\}$ is visited once from $v$ and once from $w$, so $\text{links} = 2 \cdot \text{triangles}(u)$, yielding $\frac{2 \cdot \text{triangles}(u)}{k(k - 1)}$.

### 3. Time & Space Complexity

- **Time**: $O(\sum_u k_u \log k_u + \sum_{(u,v)} k_u)$ — bounded by $O(\sum_u \text{deg}(u)^2)$ in the worst case.
- **Space**: $O(V)$ for `coeffs`, `mark`, and scratch neighbor buffer.

### 4. Python Example & Output

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([(0, 1), (1, 2), (0, 2), (2, 3)])
print("Local:", G.clustering_coefficients())
print("Average:", round(G.average_clustering(), 4))
```

```text
Local: {0: 1.0, 1: 1.0, 2: 0.3333333333333333, 3: 0.0}
Average: 0.5833
```

---

## Bridges & Articulation Points (`bridges`, `articulation_points`)

<ComplexityBadge time="O(V + E)" space="O(V) (CsrGraph) / O(V + E) (tombstoned MutableGraph)" graphTypes="Undirected only (Graph, IndexedGraph, CsrGraph, MmapGraph)" />

### 1. What They Do

- `bridges()`: Returns all edges $(u, v)$ whose removal increases the number of connected components.
- `articulation_points()`: Returns all vertices whose removal increases the number of connected components.

### 2. Conceptual & Internal Implementation

Both call `tarjan_undirected` (`crates/kerngraph-core/src/algorithms/structure.rs`), an **iterative** Tarjan DFS tracking discovery times `disc[u]` and low-link values `low[u]`:

- Edge $(p, u)$ is a **bridge** iff `low[u] > disc[p]` (canonicalized as `(min(p, u), max(p, u))`).
- Non-root vertex `p` is an **articulation point** iff it has a tree child `u` with `low[u] >= disc[p]`; a DFS root is an articulation point iff `root_children[u] > 1`.
- Uses `out_neighbors_slice` zero-copy on `CsrGraph` / `MmapGraph` / compacted `MutableGraph`.

### 3. Python Example & Output

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([(0, 1), (1, 2), (0, 2), (2, 3)])
print("Bridges:", G.bridges())
print("Articulation points:", G.articulation_points())
```

```text
Bridges: [(2, 3)]
Articulation points: [2]
```

### 4. Practical Applications & Limitations

Single-point-of-failure analysis in communication/power/transport networks. Supported only on undirected graphs (`ValueError` on `DiGraph`).
