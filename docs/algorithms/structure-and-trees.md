# Spanning Trees, DAGs, Coloring &amp; Structure

KernGraph implements spanning trees (`minimum_spanning_tree`), comprehensive DAG analysis (`topological_sort`, `lexicographical_topological_sort`, `is_directed_acyclic_graph`, `ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `condensation`), graph coloring (`greedy_color`), *k*-core decomposition (`core_number`), triangle &amp; clustering metrics (`triangles`, `total_triangles`, `transitivity`, `density`, `clustering_coefficients`, `average_clustering`), bipartiteness (`is_bipartite`), trees/forests (`is_tree`, `is_forest`), Eulerian analysis (`is_eulerian`, `has_eulerian_path`, `eulerian_circuit`), bridges/articulation points, and induced subgraphs (`subgraph`, `ego_graph`).

## Minimum Spanning Tree / Forest (`minimum_spanning_tree`)

<ComplexityBadge time="O(E log E)" space="O(V + E)" graphTypes="Undirected only (Graph, IndexedGraph, CsrGraph, MmapGraph)" />

Computes a Minimum Spanning Tree (or Minimum Spanning Forest if disconnected) using either Kruskal's (`algorithm="kruskal"`, default) or Prim's (`algorithm="prim"`) algorithm.

- `G.minimum_spanning_tree(algorithm="kruskal")` returns `{'edges': [(u, v, w), ...], 'total_weight': float}`.
- `kg.minimum_spanning_tree(G, algorithm="kruskal")` returns a new `Graph` (or `IndexedGraph`) containing the MST edges.

```python
import kerngraph as kg

G = kg.Graph([("a", "b", 1.0), ("b", "c", 2.0), ("a", "c", 10.0), ("c", "d", 3.0)])
mst_dict = G.minimum_spanning_tree(algorithm="kruskal")
mst_graph = kg.minimum_spanning_tree(G, algorithm="prim")
print("Total weight:", mst_dict["total_weight"], "MST edges:", mst_graph.num_edges)
```

---

## DAG Algorithms &amp; SCC Condensation

<ComplexityBadge time="O(V + E) (most DAG ops) / O(V · (V + E)) transitive reduction" space="O(V) / O(V²)" graphTypes="Directed only (DiGraph, IndexedGraph(directed=True), CsrGraph, MmapGraph)" />

| Function / Method | Description |
| :--- | :--- |
| `kg.is_directed_acyclic_graph(G)` | Returns `True` iff `G.directed` and `not G.has_cycle()`. |
| `kg.topological_sort(G)` / `G.topological_sort()` | Kahn's topological ordering ($O(V + E)$). Raises `ValueError` if undirected or cyclic. |
| `kg.lexicographical_topological_sort(G)` | Kahn's ordering backed by a min-heap over `NodeId` for deterministic tie-breaking. |
| `kg.ancestors(G, node)` / `G.dag_ancestors(node)` | Set of all nodes that can reach `node` (excluding `node`). |
| `kg.descendants(G, node)` / `G.dag_descendants(node)` | Set of all nodes reachable from `node` (excluding `node`). |
| `kg.transitive_reduction(G)` / `G.dag_transitive_reduction()` | Minimal-edge DAG preserving reachability. |
| `kg.dag_longest_path(G)` / `G.dag_longest_path()` | Weighted longest path in a DAG (`list` via `kg.`, `{"length", "path"}` via method). |
| `kg.condensation(G)` / `G.condensation()` | Collapses strongly connected components into a condensation DAG (`_condensation_mapping` records node-to-SCC IDs). |

```python
import kerngraph as kg

D = kg.DiGraph([("fetch", "parse", 2.0), ("parse", "index", 3.0), ("fetch", "index", 1.0)])
print("Is DAG:", kg.is_directed_acyclic_graph(D))
print("Lex topo:", kg.lexicographical_topological_sort(D))
print("Ancestors of index:", kg.ancestors(D, "index"))
print("Longest path:", D.dag_longest_path())
print("Transitive reduction edges:", kg.transitive_reduction(D).edges())
```

---

## Cycle Detection (`has_cycle`)

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

Returns `True` if the graph contains at least one cycle (including self-loops): runs `topological_sort(graph).is_err()` on directed graphs and iterative parent-tracking DFS on undirected graphs.

---

## Greedy Graph Coloring (`greedy_color`)

<ComplexityBadge time="O(V + E)" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

Colors vertices using strategies `"largest_first"` (default), `"smallest_last"`, or `"sequential"` (`"random_sequential"`), returning `dict[node, int]` of 0-based color indices.

```python
import kerngraph as kg

C5 = kg.cycle_graph(5)
colors = kg.greedy_color(C5, strategy="largest_first")
print("Colors used:", len(set(colors.values())), colors)
```

---

## Triangles, Clustering, Transitivity, Density &amp; *k*-Core

<ComplexityBadge time="O(∑ deg(u)²) triangles &amp; clustering / O(V + E) core_number" space="O(V)" parallel="Rayon clustering_coefficients(parallel=True)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

- `kg.triangles(G)` / `G.triangles(as_numpy=False)`: Per-node triangle counts (undirected).
- `G.total_triangles()`: Total unique triangles (`sum(triangles) / 3`).
- `kg.transitivity(G)`: Global transitivity $3 \times \text{triangles} / \text{triads}$.
- `kg.density(G)`: $2m / (n(n - 1))$ for undirected, $m / (n(n - 1))$ for directed.
- `kg.clustering(G, parallel=False, workers=None)` / `G.clustering_coefficients(parallel=..., as_numpy=...)`: Local clustering coefficients $C(u)$.
- `kg.average_clustering(G)`: Mean local clustering across active nodes.
- `kg.core_number(G)` / `G.core_number(as_numpy=False)`: **Batagelj-Zaversnik $O(V + E)$** bucket-queue *k*-core decomposition.

```python
import kerngraph as kg

G = kg.Graph([(0, 1), (1, 2), (0, 2), (2, 3)])
print("Triangles:", kg.triangles(G), "Total:", G.total_triangles())
print("Transitivity:", round(kg.transitivity(G), 3), "Density:", round(kg.density(G), 3))
print("k-core:", kg.core_number(G))
print("Clustering:", kg.clustering(G, parallel=True))
```

---

## Trees, Forests, Bipartiteness &amp; Eulerian Circuits

<ComplexityBadge time="O(V + E)" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

- `kg.is_tree(G)` / `kg.is_forest(G)`: Checks $m + 1 = n$ (connected) or $m + c = n$ over weak components.
- `kg.is_bipartite(G)` / `G.is_bipartite()`: BFS 2-coloring (`bool` via `kg.is_bipartite(G)`, color dict/list or `None` via `G.is_bipartite()`).
- `kg.is_eulerian(G)` / `kg.has_eulerian_path(G)` / `kg.eulerian_circuit(G, source=None)`: Eulerian degree &amp; connectivity checks plus **Hierholzer's algorithm** returning the circuit as edge tuples.

```python
import kerngraph as kg

C4 = kg.cycle_graph(4)
print("Is tree:", kg.is_tree(C4), "Is bipartite:", kg.is_bipartite(C4))
print("Is Eulerian:", kg.is_eulerian(C4), "Circuit:", kg.eulerian_circuit(C4, source=0))
```

---

## Bridges, Articulation Points &amp; Induced Subgraphs

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

- `kg.bridges(G)` &amp; `kg.articulation_points(G)`: Iterative Tarjan DFS on undirected graphs.
- `kg.subgraph(G, nodes)` &amp; `kg.ego_graph(G, center, radius=1)`: Extract an induced `CsrGraph` over `nodes` or the `radius`-hop neighborhood around `center` (preserving label mappings on `Graph`/`DiGraph`).

```python
import kerngraph as kg

G = kg.Graph([(0, 1), (1, 2), (0, 2), (2, 3), (3, 4)])
print("Bridges:", kg.bridges(G), "Cut vertices:", kg.articulation_points(G))
ego = kg.ego_graph(G, 2, radius=1)
print("Ego nodes:", ego.num_nodes, "Ego edges:", ego.num_edges)
```
