# Spanning Trees, Cliques, Cycles, DAGs &amp; Structure

KernGraph implements minimum and maximum spanning trees (`minimum_spanning_tree`, `maximum_spanning_tree`), comprehensive DAG analysis (`topological_sort`, `lexicographical_topological_sort`, `is_directed_acyclic_graph`, `ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `condensation`), clique and independent-set solvers (`find_cliques`, `graph_clique_number`, `maximal_independent_set`), cycle finders (`has_cycle`, `cycle_basis`, `simple_cycles`, `find_cycle`), graph coloring (`greedy_color` including `"dsatur"`), *k*-core / *k*-shell decomposition (`core_number`, `k_core`, `k_shell`), structural statistics (`triangles`, `total_triangles`, `transitivity`, `density`, `clustering_coefficients`, `average_clustering`, `degree_assortativity_coefficient`, `reciprocity`, `degree_histogram`), bipartite analysis (`is_bipartite`, `bipartite_sets`, `bipartite_projected_graph`, `bipartite_weighted_projected_graph`), trees/forests (`is_tree`, `is_forest`), Eulerian analysis (`is_eulerian`, `has_eulerian_path`, `eulerian_circuit`), bridges/articulation points, spectral matrices (`adjacency_matrix`, `laplacian_matrix`, `normalized_laplacian_matrix`, `algebraic_connectivity`), and induced subgraphs (`subgraph`, `ego_graph`).

## Minimum &amp; Maximum Spanning Trees (`minimum_spanning_tree`, `maximum_spanning_tree`)

<ComplexityBadge time="O(E log E)" space="O(V + E)" graphTypes="Undirected only (Graph, IndexedGraph, CsrGraph, MmapGraph)" />

Computes a Minimum or Maximum Spanning Tree (or Forest if disconnected) using Kruskal's (`algorithm="kruskal"`, default) or Prim's (`algorithm="prim"`) algorithm for MST, or Kruskal for `maximum_spanning_tree`.

- `G.minimum_spanning_tree(algorithm="kruskal")` and `G.maximum_spanning_tree()` return `{'edges': [(u, v, w), ...], 'total_weight': float}`.
- `kg.minimum_spanning_tree(G, weight="weight", algorithm="kruskal")` and `kg.maximum_spanning_tree(G, weight="weight")` return a new `Graph` (or `IndexedGraph`) containing the spanning tree edges.

```python
import kerngraph as kg

G = kg.Graph([("a", "b", 1.0), ("b", "c", 2.0), ("a", "c", 10.0), ("c", "d", 3.0)])
mst_dict = G.minimum_spanning_tree(algorithm="kruskal")
mst_graph = kg.minimum_spanning_tree(G, algorithm="prim")
max_st = kg.maximum_spanning_tree(G)
print("Min total weight:", mst_dict["total_weight"], "MST edges:", mst_graph.num_edges)
print("Max total weight:", sum(w for _, _, w in max_st.edges(weights=True)))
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

## Cycles &amp; Cycle Enumeration (`has_cycle`, `cycle_basis`, `simple_cycles`, `find_cycle`)

<ComplexityBadge time="O(V + E) has_cycle &amp; find_cycle / Johnson simple_cycles" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

- `G.has_cycle()`: Returns `True` if the graph contains at least one cycle (including self-loops).
- `kg.cycle_basis(G, root=None)`: Paton's fundamental cycle basis for undirected graphs (`List[List[node]]`).
- `kg.simple_cycles(G)`: Enumerates elementary simple cycles using Johnson's algorithm over SCCs for directed graphs and canonical DFS for undirected graphs.
- `kg.find_cycle(G, source=None)`: Finds a cycle as a list of edges `List[Tuple[u, v]]`, or raises `kg.NetworkXNoPath` if `G` is acyclic.

```python
import kerngraph as kg

G = kg.Graph([("a", "b"), ("b", "c"), ("a", "c"), ("c", "d"), ("d", "e"), ("e", "f"), ("d", "f")])
print("Cycle basis:", kg.cycle_basis(G))
print("Found cycle:", kg.find_cycle(G))

D = kg.DiGraph([("a", "b"), ("b", "a"), ("b", "c"), ("c", "d"), ("d", "b")])
print("Directed simple cycles:", kg.simple_cycles(D))
```

---

## Cliques &amp; Maximal Independent Set (`find_cliques`, `graph_clique_number`, `maximal_independent_set`)

<ComplexityBadge time="Bron-Kerbosch w/ Tomita pivoting" space="O(V + E)" graphTypes="Undirected only (Graph, IndexedGraph, CsrGraph, MmapGraph)" />

- `kg.find_cliques(G)`: Enumerates all maximal cliques in an undirected graph using Bron-Kerbosch with degeneracy ordering and Tomita pivoting.
- `kg.graph_clique_number(G)`: Returns the size of the maximum clique in `G`.
- `kg.maximal_independent_set(G, nodes=None, seed=42)`: Computes a maximal independent set of nodes (optionally starting with a subset of `nodes`).

```python
import kerngraph as kg

G = kg.Graph([("a", "b"), ("b", "c"), ("a", "c"), ("c", "d"), ("d", "e"), ("e", "f"), ("d", "f")])
print("Maximal cliques:", kg.find_cliques(G))
print("Clique number:", kg.graph_clique_number(G))
print("Maximal independent set (seeded with 'a'):", kg.maximal_independent_set(G, nodes=["a"]))
```

---

## Greedy Graph Coloring (`greedy_color`)

<ComplexityBadge time="O(V + E) / O((V + E) log V) DSATUR" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

Colors vertices using strategies `"largest_first"` (default), `"smallest_last"`, `"sequential"` (`"random_sequential"`), or **`"dsatur"`** (Degree of Saturation), returning `dict[node, int]` of 0-based color indices.

```python
import kerngraph as kg

K = kg.karate_club_graph()
colors = kg.greedy_color(K, strategy="dsatur")
print("DSATUR colors used:", len(set(colors.values())))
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
- `kg.k_core(G, k=None)` / `kg.k_shell(G, k=None)`: Return the induced subgraph of nodes with core number $\ge k$ (`k_core`) or $== k$ (`k_shell`), defaulting to the maximum core number when `k=None`.
- `kg.degree_assortativity_coefficient(G)`: Pearson correlation coefficient of degrees across linked node pairs.
- `kg.reciprocity(G)`: Fraction of directed edges $(u \to v)$ that have a reciprocal edge $(v \to u)$.
- `kg.degree_histogram(G)`: List where index $d$ gives the number of nodes of degree $d$.

```python
import kerngraph as kg

G = kg.Graph([(0, 1), (1, 2), (0, 2), (2, 3)])
print("Triangles:", kg.triangles(G), "Total:", G.total_triangles())
print("Transitivity:", round(kg.transitivity(G), 3), "Density:", round(kg.density(G), 3))
print("k-core numbers:", kg.core_number(G))
print("Clustering:", kg.clustering(G, parallel=True))

K = kg.karate_club_graph()
print("4-core nodes:", K.num_nodes, "->", kg.k_core(K, k=4).num_nodes)
print("4-shell nodes:", kg.k_shell(K, k=4).num_nodes)
print("Degree assortativity:", round(kg.degree_assortativity_coefficient(K), 4))
print("Degree histogram:", kg.degree_histogram(K)[:6])
```

---

## Trees, Forests, Bipartiteness, Projections &amp; Eulerian Circuits

<ComplexityBadge time="O(V + E)" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

- `kg.is_tree(G)` / `kg.is_forest(G)`: Checks $m + 1 = n$ (connected) or $m + c = n$ over weak components.
- `kg.is_bipartite(G)` / `G.is_bipartite()`: BFS 2-coloring (`bool` via `kg.is_bipartite(G)`, color dict/list or `None` via `G.is_bipartite()`).
- `kg.bipartite_sets(G)`: Returns `(set_0, set_1)` node sets of a bipartite graph (raises `kg.NetworkXError` if non-bipartite).
- `kg.bipartite_projected_graph(G, nodes)` &amp; `kg.bipartite_weighted_projected_graph(G, nodes)`: Project a bipartite graph onto `nodes` (connecting pairs sharing at least one neighbor, optionally weighted by shared-neighbor count).
- `kg.is_eulerian(G)` / `kg.has_eulerian_path(G)` / `kg.eulerian_circuit(G, source=None)`: Eulerian degree &amp; connectivity checks plus **Hierholzer's algorithm** returning the circuit as edge tuples.

```python
import kerngraph as kg

C4 = kg.cycle_graph(4)
print("Is tree:", kg.is_tree(C4), "Is bipartite:", kg.is_bipartite(C4))
print("Is Eulerian:", kg.is_eulerian(C4), "Circuit:", kg.eulerian_circuit(C4, source=0))

bp = kg.Graph([("u1", "v1"), ("u1", "v2"), ("u2", "v1"), ("u2", "v3")])
s0, s1 = kg.bipartite_sets(bp)
proj = kg.bipartite_weighted_projected_graph(bp, ["u1", "u2"])
print("Bipartite sets:", s0, s1, "Projected weight:", proj.edge_weight("u1", "u2"))
```

---

## Spectral Matrices &amp; Algebraic Connectivity (`adjacency_matrix`, `laplacian_matrix`, `algebraic_connectivity`)

<ComplexityBadge time="SciPy Sparse CSR + Eigenvalue" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

Requires optional `numpy` and `scipy` (`pip install "kerngraph[pydata]"`):

- `kg.adjacency_matrix(G, nodelist=None, weight="weight")`: Returns SciPy sparse `csr_array` / `csr_matrix` adjacency matrix.
- `kg.laplacian_matrix(G, nodelist=None, weight="weight")`: Returns SciPy sparse unnormalized graph Laplacian $L = D - A$.
- `kg.normalized_laplacian_matrix(G, nodelist=None, weight="weight")`: Returns SciPy sparse symmetric normalized Laplacian $D^{-1/2} L D^{-1/2}$.
- `kg.algebraic_connectivity(G, weight="weight", normalized=False)`: Computes the Fiedler value (second smallest eigenvalue of the Laplacian) on undirected graphs.

```python
import kerngraph as kg

K = kg.karate_club_graph()
A = kg.adjacency_matrix(K)
L = kg.laplacian_matrix(K)
Ln = kg.normalized_laplacian_matrix(K)
print("Shapes:", A.shape, L.shape, Ln.shape)
print("Algebraic connectivity:", round(kg.algebraic_connectivity(K), 5))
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
