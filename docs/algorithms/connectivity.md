# Connectivity & Components

KernGraph implements connected components, weakly connected components, strongly connected components, global & pairwise node/edge connectivity (`node_connectivity`, `edge_connectivity`), and `biconnected_components` in `crates/kerngraph-core/src/algorithms/connectivity.rs` and `structure.rs`.

## Connected Components (`connected_components`)

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Partitions all active vertices into maximal connected subgraphs. On directed graphs, `connected_components()` delegates to `weakly_connected_components()`.

### 2. Conceptual Explanation

Two vertices $u$ and $v$ belong to the same connected component if there is an undirected path between them.

### 3. How It Works Internally

- On **undirected graphs**: Iterates over all active nodes `0..node_capacity()`. When `parallel=False`, runs BFS using a reusable `ComponentWorkspace`. When `parallel=True` (with optional `workers=N`), executes lock-free Rayon Union-Find / parallel component grouping across threads.
- On **directed graphs**: Calls `weakly_connected_components(graph)`.

You can also call `kg.number_connected_components(G)` when you only need the component count.

### 4. Time Complexity

$O(V + E)$.

### 5. Space Complexity

$O(V)$ for `ComponentWorkspace` and output component lists.

### 6. Python Example

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("a", "b"), ("b", "c"), ("x", "y")])
print(G.connected_components(parallel=True))
print("Count:", kg.number_connected_components(G))
```

### 7. Expected Output

```text
[['a', 'b', 'c'], ['x', 'y']]
```

### 8. Practical Applications

- Checking graph connectivity, isolating connected subnetworks, filtering giant components.

### 9. Limitations

- On directed graphs, returns weakly connected components (ignoring edge orientation). Use `strongly_connected_components()` when reachability must respect edge direction.

---

## Weakly Connected Components (`weakly_connected_components`)

<ComplexityBadge time="O((V + E) · α(V))" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Finds components of a directed (or undirected) graph when edge directions are ignored.

### 2. Conceptual Explanation

Two nodes $u$ and $v$ are in the same weakly connected component if a path exists between them in the underlying undirected graph formed by replacing every directed edge $(u \to v)$ with $\{u, v\}$.

### 3. How It Works Internally

Uses **Disjoint-Set Union (Union-Find)** with path halving (`parent[x] = parent[parent[x]]`) and union by rank (`rank: Vec<u8>`):

1. Scans outgoing edges $(u \to v)$ in a single forward pass and calls `union(u, v)`.
2. Groups active nodes by their root representative into `Vec<Vec<NodeId>>`.

Notice why this matters for memory: **it does not construct an explicit reverse adjacency list**, keeping auxiliary memory strictly $O(V)$ ($5V$ bytes: `u32` parent + `u8` rank, plus grouping map).

### 4. Time Complexity

$O((V + E) \cdot \alpha(V))$, where $\alpha$ is the inverse Ackermann function (effectively constant in practice).

### 5. Space Complexity

$O(V)$ (no reverse CSR allocation).

### 6. Python Example

```python
import kerngraph as kg

D = kg.DiGraph()
D.add_edges_from([("a", "b"), ("b", "c"), ("c", "a"), ("c", "d")])
print("WCC:", D.weakly_connected_components())
```

### 7. Expected Output

```text
WCC: [['a', 'b', 'c', 'd']]
```

### 8. Practical Applications

- Grouping directed transaction, web, or call graphs into independent islands without duplicating edges.

### 9. Limitations

- Ignores directionality; nodes in the same WCC may not be mutually reachable.

---

## Strongly Connected Components (`strongly_connected_components`)

<ComplexityBadge time="O(V + E)" space="O(V) (CsrGraph/Mmap) / O(V + E) (Mutable with tombstones)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Finds maximal subsets of vertices in a directed graph such that every vertex $u$ in the subset can reach every other vertex $v$ in the subset along directed paths. (On undirected graphs, delegates to `connected_components()`.)

### 2. Conceptual Explanation

Tarjan's algorithm performs a single DFS pass tracking discovery index `indices[u]` and the smallest discovery index reachable from `u`'s DFS subtree (`lowlink[u]`). Whenever `lowlink[u] == indices[u]` after exploring all outgoing edges of `u`, `u` is the root of an SCC, and popping `tarjan_stack` down to `u` yields that SCC.

### 3. How It Works Internally

KernGraph implements **iterative Tarjan's algorithm** (`call_stack: Vec<(NodeId, usize)>`) in `connectivity.rs` specifically so deep directed chains do not overflow the native OS thread stack:

- When `graph.out_neighbors_slice(u)` returns `Some(&[NodeId])` (`CsrGraph`, aligned `MmapCsrGraph`, or `MutableGraph` with `tombstone_count == 0`), Tarjan reads slices directly with **zero extra neighbor copy**.
- Otherwise (e.g., `MutableGraph` with active tombstones), it pre-caches neighbor vectors once before iterating.

### 4. Time Complexity

$O(V + E)$.

### 5. Space Complexity

$O(V)$ auxiliary (`indices`, `lowlink`, `on_stack`, `tarjan_stack`, `call_stack`) when `out_neighbors_slice` is available; $O(V + E)$ if `neighbor_cache` fallback is triggered.

### 6. Python Example

```python
import kerngraph as kg

D = kg.DiGraph()
D.add_edges_from([("a", "b"), ("b", "c"), ("c", "a"), ("c", "d")])
print("SCC:", D.strongly_connected_components())
```

### 7. Expected Output

```text
SCC: [['d'], ['c', 'b', 'a']]
```

*(SCCs are emitted in reverse topological order of the condensation DAG.)*

### 8. Practical Applications

- Cycle cluster detection in dependency graphs, call-graph analysis, condensation DAG construction.

### 9. Limitations

- On a `MutableGraph` with uncompacted tombstones (`tombstone_count > 0`), `strongly_connected_components` falls back to caching adjacency lists in memory; call `G.compact()` or `G.to_csr()` first to avoid the extra copy.

---

## Node Connectivity, Edge Connectivity & Biconnected Components

<ComplexityBadge time="O(V · E) BCC / Max-Flow Menger cuts" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.node_connectivity(G, s=None, t=None)`: Minimum number of nodes whose removal disconnects `G` (global) or separates `s` from `t` (pairwise).
- `kg.edge_connectivity(G, s=None, t=None)`: Minimum number of edges whose removal disconnects `G` (global) or separates `s` from `t` (pairwise).
- `kg.biconnected_components(G)`: Returns the maximal biconnected subgraphs (blocks) as `List[Set[node]]` on undirected graphs using iterative Tarjan DFS.

### 2. Python Example

```python
import kerngraph as kg

K = kg.karate_club_graph()
print("Global node connectivity:", kg.node_connectivity(K))
print("Global edge connectivity:", kg.edge_connectivity(K))
print("Pairwise node connectivity (0, 33):", kg.node_connectivity(K, 0, 33))

G = kg.Graph([("a", "b"), ("b", "c"), ("a", "c"), ("c", "d"), ("d", "e"), ("e", "f"), ("d", "f")])
print("Biconnected components:", kg.biconnected_components(G))
```
