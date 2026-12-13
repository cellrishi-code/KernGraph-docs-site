# Python API Reference

Complete reference for the public `kerngraph` Python package (`v0.3.1` on PyPI), verified directly against `python/kerngraph/` (`py.typed` + `_kerngraph.pyi`) and `crates/kerngraph-python/src/`.

<ApiSearchFilter />

---

## Graph Classes

### `Graph`

```python
kg.Graph(incoming_graph_data: Any = None, **attr: Any)
```

Undirected mutable graph supporting arbitrary hashable Python node labels (`str`, `int`, `tuple`, etc.). Backed by Rust `MutableGraph` with lazy Python attribute dictionaries (`_node_attrs`, `_edge_attrs`), automatic scalar property sync to Rust `TypedPropertyStore`, and graph-level metadata (`G.graph`).

- **Constructor arguments**:
  - `incoming_graph_data`: Optional edge iterable, adjacency `dict` (dict-of-dicts or dict-of-iterables), or another graph instance.
  - `**attr`: Stored in `G.graph`.
- **Mutation & lifecycle methods**:
  - `add_node(node: Any, **attrs: Any) -> None`
  - `add_nodes_from(nodes: Iterable[Any]) -> None`: Accepts node labels or `(label, attr_dict)` pairs.
  - `add_edge(u: Any, v: Any, weight: Optional[float] = None, **attrs: Any) -> None`
  - `add_edges_from(edges: Iterable[tuple]) -> int`: Accepts `(u, v)`, `(u, v, weight)`, or `(u, v, attr_dict)` tuples.
  - `remove_edge(u: Any, v: Any) -> None` / `remove_node(node: Any) -> None`
  - `set_node_attrs(node: Any, **attrs: Any) -> None` / `node_attrs(node: Any) -> Dict[str, Any]`
  - `set_edge_attrs(u: Any, v: Any, **attrs: Any) -> None` / `edge_attrs(u: Any, v: Any) -> Dict[str, Any]`
  - `subgraph_view(filter_node=None, filter_edge=None) -> SubgraphView`
  - `copy() -> Graph | DiGraph`, `clear() -> None`, `clear_edges() -> None`
  - `to_directed() -> DiGraph`, `to_undirected() -> Graph`, `to_indexed() -> Tuple[IndexedGraph, List[Any]]`
  - `relabel_nodes(mapping: Dict[Any, Any], copy: bool = True) -> Graph | DiGraph`
  - `compact() -> Dict[str, int]`
  - `to_csr() -> CsrGraph`
  - `transaction(wal_path: Optional[Union[str, Path]] = None) -> _TransactionContext`
  - `save(path: Union[str, Path], label_policy: str = "strict") -> None`
  - `to_csv(path, header=True)`, `to_json(path)`, `to_edgelist(path, weights=True)`, `to_graphml(path)`

---

### `DiGraph`

```python
kg.DiGraph(incoming_graph_data: Any = None, **attr: Any)
```

Directed mutable graph supporting arbitrary hashable Python node labels. Exposes the exact same API as `Graph`, with `directed=True`, `in_degree` / `out_degree`, `predecessors(node)` / `successors(node)`, `in_edges` / `out_edges`, `reverse(copy=True)`, and DAG / SCC algorithms.

---

### `MultiGraph` &amp; `MultiDiGraph`

```python
kg.MultiGraph(incoming_graph_data: Any = None, **attr: Any)
kg.MultiDiGraph(incoming_graph_data: Any = None, **attr: Any)
```

Undirected (`MultiGraph`) and directed (`MultiDiGraph`) multigraphs backed by Rust `NativeMultiGraph` (`MutableMultiGraph`) supporting parallel edges with arbitrary hashable Python keys (`int`, `str`, etc.).

- **Distinct methods &amp; views**:
  - `is_multigraph() -> True`
  - `add_edge(u, v, key=None, weight=None, **attrs) -> Any`: Inserts a parallel edge and returns the assigned key (`0, 1, ...` if `key=None`).
  - `add_edges_from(edges: Iterable[tuple]) -> int`: Accepts `(u, v)`, `(u, v, weight/dict)`, or `(u, v, key, weight/dict)`.
  - `remove_edge(u, v, key=None) -> None`: Removes the specified `key` (or latest key if `key=None`).
  - `has_edge(u, v, key=None) -> bool`, `number_of_edges(u=None, v=None) -> int`, `edge_weight(u, v, key=None) -> Optional[float]`
  - `get_edge_data(u, v, key=None, default=None) -> Dict`: Returns `{key: attrs}` when `key=None` or single-edge attrs when `key` is given.
  - `set_edge_attrs(u, v, key=None, **attrs) -> None`
  - `G[u][v][key]` (`MultiEdgeKeyView` / `_MultiEdgeAttrProxy`) and `G.edges[u, v, key]` (`MultiEdgeView`, supporting `keys=True`, `data=...`, `nbunch=...`).
  - `copy()`, `to_undirected()`, `to_directed()`, `reverse(copy=True)` (on `MultiDiGraph`), `to_csr() -> CsrGraph`, `save(path, label_policy="strict")` (preserves string/int edge keys &amp; attrs via `__kg_meta_v2__` + `FLAG_MULTIGRAPH`).

---

### `SubgraphView`

```python
G.subgraph_view(filter_node=None, filter_edge=None) -> kg.SubgraphView
```

Zero-copy lazy filtered graph view (`memory_usage() == 0`). Evaluates `filter_node(n)` and `filter_edge(u, v)` (or `filter_edge(u, v, key)` on multigraphs) dynamically on `nodes`, `edges`, `adj`, `degree`, `neighbors`, `predecessors`, `successors`, `has_node`, `has_edge`, and `G[u][v]`. Call `.copy()` to materialize into a standalone `Graph`, `DiGraph`, `MultiGraph`, or `MultiDiGraph`.

---

### `IndexedGraph`

```python
kg.IndexedGraph(num_nodes: int = 0, directed: bool = False)
```

Memory-efficient mutable graph over contiguous integer node IDs `0..num_nodes` with **zero Python label dictionaries**.

- **Distinct methods**:
  - `add_node(node: Optional[int] = None) -> int` / `add_nodes_from(nodes: Iterable[int]) -> None`
  - `add_edge(u: int, v: int, weight: Optional[float] = None) -> bool`
  - `add_edges_from(edges: Any, weights: Any = None) -> int`: Accepts Python edge tuples or contiguous 2D NumPy `int64` / `int32` / `uint32` / `float64` arrays via `PyBuffer`.
  - `add_edges_from_arrays(srcs: Any, dsts: Any, weights: Any = None) -> int`: Fast 1D array edge ingestion (`uint32` / `int64` / `int32` + optional `float64` / `float32` weights).
  - `remove_edge(u: int, v: int) -> None` / `remove_node(node: int) -> None`
  - `set_node_property(node: int, key: str, value: int | float | bool | str) -> None` / `get_node_property(node: int, key: str) -> Any`
  - `copy() -> IndexedGraph`, `clear() -> None`, `clear_edges() -> None`
  - `compact() -> Dict[str, int]`, `to_csr() -> CsrGraph`
  - `transaction(wal_path=None)`, `replay_wal(wal_path) -> int`, `save(path, label_policy="strict")`

---

### `CsrGraph`

```python
kg.CsrGraph.from_edges(num_nodes: int, edges: Any, directed: bool = False, weights: Any = None) -> CsrGraph
kg.CsrGraph.from_csr_arrays(num_nodes: int, offsets: Any, destinations: Any, directed: bool = False, weights: Any = None) -> CsrGraph
```

Immutable Compressed Sparse Row graph optimized for analytics, queries, and SciPy interop.

- **Properties & methods**:
  - `labels -> Optional[List[Any]]`: Optional label table when converted from `Graph` / `DiGraph`.
  - `to_labelled() -> Graph | DiGraph`: Materializes back into a mutable labelled graph.
  - `to_csr_arrays() -> Tuple[ndarray, ndarray, Optional[ndarray]]`
  - `reverse(copy: bool = True) -> CsrGraph`
  - `save(path, label_policy="strict")`

---

### `MmapGraph`

Read-only memory-mapped CSR graph returned by `kg.load(path, mmap=True)`.

- **Properties & methods**:
  - `mapped_bytes -> int`
  - `is_zero_copy_aligned -> bool`
  - `labels -> Optional[List[Any]]`: Decoded node label table if stored in the `.kg` snapshot.
  - `to_labelled() -> Graph | DiGraph`: Materializes into a mutable labelled graph.
  - Full read-only analytics, query, and layout support.

---

### `GraphProtocol`

```python
isinstance(G, kg.GraphProtocol)  # True for Graph, DiGraph, MultiGraph, MultiDiGraph, IndexedGraph, CsrGraph, MmapGraph
```

`@runtime_checkable` `typing.Protocol` in `kerngraph.types` covering core properties, inspection, neighbors/predecessors/successors, and memory reporting.

---

## Live Views

All KernGraph graph classes expose NetworkX-compatible lazy views (`python/kerngraph/views.py`):

- **`G.nodes`** (`NodeView`): Iterable (`for n in G.nodes`), `len(G.nodes)`, `n in G.nodes`, callable (`G.nodes()`, `G.nodes(data=True)`, `G.nodes(data="role", default=None)`), and subscriptable (`G.nodes[u]` returns a live mutable `_NodeAttrProxy` on `Graph`/`DiGraph`/`MultiGraph`/`MultiDiGraph`).
- **`G.edges`** / **`G.in_edges`** / **`G.out_edges`** (`EdgeView` / `MultiEdgeView`): Iterable, `len(G.edges)`, `(u, v) in G.edges` (and `(u, v, key) in G.edges` on multigraphs), callable (`G.edges(nbunch=None, data=False, default=None, weights=False)`, plus `keys=False` on `MultiEdgeView`), and subscriptable (`G.edges[u, v]` or `G.edges[u, v, key]` returns a live mutable attribute proxy).
- **`G.adj`** &amp; **`G[u]`** (`AdjacencyView`, `NeighborDict`, `MultiNeighborDict`, `MultiEdgeKeyView`): Lazy adjacency mapping supporting `G[u][v]["weight"] = 3.0` (and `G[u][v][key]["attr"] = val` on multigraphs).
- **`G.degree`**, **`G.in_degree`**, **`G.out_degree`** (`DegreeView`): Supports `G.degree(u) -> int`, `G.degree[u] -> int`, `G.degree(nbunch) -> List[Tuple[node, int]]`, and iteration.
- **`SubgraphView`**: Zero-copy node/edge filtered view returned by `G.subgraph_view(filter_node=..., filter_edge=...)`.

---

## Shared Graph Inspection &amp; Analytics Methods

All seven core graph classes (`Graph`, `DiGraph`, `MultiGraph`, `MultiDiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`) expose:

| Method / Property | Signature / Notes |
| :--- | :--- |
| `num_nodes`, `number_of_nodes()`, `__len__()` | Active node count (`int`). |
| `num_edges`, `number_of_edges(u=None, v=None)` | Total edge count, or `1`/`0` when `(u, v)` given. |
| `directed`, `is_directed()`, `is_multigraph()` | Whether the graph is directed or a multigraph (`bool`). |
| `has_node(node)`, `node in G`, `has_edge(u, v)` | Membership checks (`bool`). |
| `edge_weight(u, v)`, `get_edge_data(u, v, default=None)` | Edge weight (`float \| None`) or attribute dict. |
| `neighbors(node)`, `predecessors(node)`, `successors(node)` | Neighbor lists (`List[node]`). |
| `subgraph_view(filter_node=None, filter_edge=None)` | Zero-copy lazy filtered `SubgraphView`. |
| `memory_usage()`, `memory_report()`, `to_edge_array()` | Rust byte usage, detailed breakdown, and `(E, 2)` `uint32` NumPy export. |
| `bfs(source)`, `dfs(source)` | Dict with `order`, `parents` (plus `distances` for `bfs`). |
| `has_path(source, target)`, `shortest_path(source, target, weighted=False)` | Reachability (`bool`) and shortest path (`List \| None`). |
| `single_source_shortest_path_length(source, cutoff=None)` | Hop distances within optional `cutoff`. |
| `dijkstra(source, target=None)`, `astar_path(source, target, heuristic=None)`, `bellman_ford(source)`, `negative_edge_cycle()`, `floyd_warshall()` | Non-negative Dijkstra, A* heuristic search, negative-weight Bellman-Ford, cycle detection, and Floyd-Warshall APSP. |
| `all_shortest_paths(source, target, weighted=False)`, `all_pairs_shortest_path(...)`, `k_shortest_paths(...)`, `all_simple_paths(...)` | All equal-cost shortest paths, APSP, Yen's *k*-shortest paths, and simple path enumeration. |
| `eccentricities(...)`, `center(...)`, `periphery(...)`, `diameter(...)`, `radius(...)`, `average_shortest_path_length(...)` | Eccentricity &amp; distance metrics (with Rayon `parallel=True`). |
| `connected_components(...)`, `weakly_connected_components()`, `strongly_connected_components()`, `node_connectivity(...)`, `edge_connectivity(...)`, `biconnected_components()` | Component partitions, Menger *s*-*t* / global connectivities, and Tarjan biconnected blocks. |
| `pagerank(...)`, `hits(...)`, `eigenvector_centrality(...)`, `katz_centrality(...)`, `degree_centrality(...)`, `closeness_centrality(...)`, `harmonic_centrality(...)`, `betweenness_centrality(...)`, `edge_betweenness_centrality(...)` | Centrality &amp; link-analysis algorithms (Rayon `parallel=True` + zero-copy `as_numpy=True`). |
| `louvain_communities(...)`, `modularity(communities, ...)`, `label_propagation_communities(...)` | Multi-level Louvain, modularity evaluation, and weighted Label Propagation. |
| `max_flow(s, t)`, `maximum_flow(s, t)`, `minimum_cut(s, t)`, `stoer_wagner()`, `bipartite_maximum_matching(...)`, `maximal_matching()` | Dinic max-flow / *s*-*t* min-cut, Stoer-Wagner global min-cut, Hopcroft-Karp &amp; maximal matching. |
| `find_cliques()`, `graph_clique_number()`, `maximal_independent_set(nodes=None, seed=42)` | Bron-Kerbosch maximal cliques, clique number, and maximal independent set. |
| `cycle_basis(root=None)`, `simple_cycles()`, `find_cycle(source=None)` | Paton cycle basis, Johnson simple cycles, and cycle edge detection. |
| `common_neighbors(u, v)`, `jaccard_coefficient(ebunch=None)`, `adamic_adar_index(ebunch=None)`, `resource_allocation_index(ebunch=None)`, `preferential_attachment(ebunch=None)` | Link prediction scorers. |
| `minimum_spanning_tree(algorithm="kruskal")`, `maximum_spanning_tree()` | Kruskal / Prim MST and Kruskal maximum spanning tree/forest. |
| `topological_sort()`, `lexicographical_topological_sort()`, `has_cycle()`, `dag_ancestors(node)`, `dag_descendants(node)`, `dag_transitive_reduction()`, `dag_longest_path()`, `condensation()` | DAG &amp; condensation operations. |
| `greedy_color(strategy="largest_first")`, `core_number(as_numpy=False)`, `is_bipartite()`, `bipartite_projected_graph(nodes, weighted=False)`, `is_tree()`, `is_forest()`, `is_eulerian()`, `has_eulerian_path()`, `eulerian_circuit(source=None)` | Coloring (incl. `"dsatur"`), *k*-core, bipartiteness &amp; projections, trees, and Eulerian circuits. |
| `clustering_coefficients(...)`, `average_clustering()`, `triangles(as_numpy=False)`, `total_triangles()`, `transitivity()`, `density()`, `degree_assortativity_coefficient()`, `reciprocity()`, `degree_histogram()`, `bridges()`, `articulation_points()` | Triangle, clustering, density, assortativity, reciprocity, degree histogram, bridge, and cut-vertex analysis. |
| `subgraph(nodes)`, `ego_graph(center, radius=1)`, `complement()`, `to_undirected()`, `to_directed()`, `reverse(copy=True)` | Subgraph extraction and structural conversions. |

---

## Functional Algorithms and Operators

Exported directly at top level (`kg.<name>`) from `python/kerngraph/algorithms.py` (supporting custom edge weight attributes like `weight="cost"` on labelled graphs):

- **Traversal &amp; Paths**: `bfs_edges`, `bfs_tree`, `dfs_edges`, `dfs_tree`, `has_path`, `shortest_path`, `shortest_path_length`, `dijkstra_path`, `astar_path`, `astar_path_length`, `bellman_ford`, `negative_edge_cycle`, `floyd_warshall`, `all_shortest_paths`, `all_pairs_shortest_path_length`, `k_shortest_paths`, `all_simple_paths`, `eccentricity`, `center`, `periphery`, `diameter`, `radius`, `average_shortest_path_length`
- **Centrality &amp; Link Analysis**: `pagerank`, `hits`, `eigenvector_centrality`, `katz_centrality`, `degree_centrality`, `closeness_centrality`, `harmonic_centrality`, `betweenness_centrality`, `edge_betweenness_centrality`
- **Connectivity, Communities, Flow &amp; Matching**: `connected_components`, `number_connected_components`, `strongly_connected_components`, `weakly_connected_components`, `node_connectivity`, `edge_connectivity`, `biconnected_components`, `louvain_communities`, `modularity`, `label_propagation_communities`, `maximum_flow`, `maximum_flow_value`, `minimum_cut`, `stoer_wagner`, `bipartite_maximum_matching`, `maximal_matching`
- **Cliques, Independent Sets &amp; Cycles**: `find_cliques`, `graph_clique_number`, `maximal_independent_set`, `cycle_basis`, `simple_cycles`, `find_cycle`
- **Link Prediction**: `common_neighbors`, `jaccard_coefficient`, `adamic_adar_index`, `resource_allocation_index`, `preferential_attachment`
- **Structure, Trees, Coloring, Bipartite &amp; DAGs**: `minimum_spanning_tree`, `maximum_spanning_tree`, `topological_sort`, `lexicographical_topological_sort`, `is_directed_acyclic_graph`, `ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `condensation`, `greedy_color`, `clustering`, `average_clustering`, `triangles`, `transitivity`, `density`, `core_number`, `k_core`, `k_shell`, `degree_assortativity_coefficient`, `reciprocity`, `degree_histogram`, `is_bipartite`, `bipartite_sets`, `bipartite_projected_graph`, `bipartite_weighted_projected_graph`, `bridges`, `articulation_points`, `is_tree`, `is_forest`, `is_eulerian`, `has_eulerian_path`, `eulerian_circuit`
- **Spectral Matrices**: `adjacency_matrix`, `laplacian_matrix`, `normalized_laplacian_matrix`, `algebraic_connectivity`
- **Operators**: `subgraph`, `ego_graph`, `compose`, `union`, `intersection`, `disjoint_union`, `complement`, `reverse`, `relabel_nodes`

---

## NetworkX Backend Dispatch &amp; Exceptions

- **Backend entry point (`kerngraph.backend.BackendInterface`)**: Registered under `networkx.backends` so standard NetworkX calls can execute on KernGraph via `nx.<algo>(nx_G, backend="kerngraph")`. Implements `convert_from_nx`, `convert_to_nx`, `can_run`, `should_run`, and dispatches centralities (`pagerank`, `hits`, `eigenvector_centrality`, `katz_centrality`, `degree_centrality`, `closeness_centrality`, `harmonic_centrality`, `betweenness_centrality`, `edge_betweenness_centrality`), shortest paths & distances (`shortest_path`, `shortest_path_length`, `dijkstra_path`, `astar_path`, `astar_path_length`, `bellman_ford_path_length`, `all_shortest_paths`, `floyd_warshall`, `negative_edge_cycle`, `has_path`, `diameter`, `radius`, `eccentricity`, `center`, `periphery`, `average_shortest_path_length`), components & connectivity, communities, flows/cuts (`maximum_flow`, `maximum_flow_value`, `minimum_cut`, `stoer_wagner`), cliques & cycles, DAG & spanning-tree algorithms, coloring, structure (`clustering`, `average_clustering`, `triangles`, `transitivity`, `core_number`, `is_bipartite`, `is_tree`, `is_forest`, `is_eulerian`, `has_eulerian_path`, `degree_assortativity_coefficient`, `reciprocity`, `degree_histogram`), and link prediction.
- **Exceptions (`kerngraph.exceptions`)**: `KernGraphError`, `NetworkXError`, `NetworkXNoPath`, `NetworkXUnfeasible` — inherit from both `ValueError` and the corresponding `networkx` exceptions (when NetworkX is installed).

---

## Rust Graph Generators

Exported at top level (`kg.<name>`) from `python/kerngraph/generators.py` (**22 distinct Rust generators, 24 exported symbols**). All simple-graph generators support `as_labelled=True|False` and `create_using=Graph|DiGraph|IndexedGraph|CsrGraph`:

- **Classic &amp; Deterministic**: `complete_graph`, `cycle_graph`, `path_graph`, `star_graph`, `grid_2d_graph`, `hypercube_graph`, `ladder_graph`, `wheel_graph`, `barbell_graph`, `lollipop_graph`, `balanced_tree`, `petersen_graph`, `karate_club_graph`
- **Random Models**: `erdos_renyi_graph` (aliases: `fast_gnp_random_graph`, `gnp_random_graph`), `gnm_random_graph`, `barabasi_albert_graph`, `watts_strogatz_graph`, `stochastic_block_model`, `configuration_model` (defaults to `MultiGraph`), `expected_degree_graph`, `random_regular_graph`, `powerlaw_cluster_graph`

---

## Persistence &amp; Transactions

### `kerngraph.load`

```python
kg.load(
    path: Union[str, Path],
    mmap: bool = False,
    verify_checksum: bool = True,
    label_policy: str = "strict",
) -> Union[IndexedGraph, CsrGraph, MmapGraph, Graph, DiGraph, MultiGraph, MultiDiGraph]
```

- Restores `.kg` snapshots (including `__kg_meta_v2__` tuple labels, `G.graph`, `node_attrs`, and `edge_attrs` when `label_policy="strict"`). With `mmap=True`, returns `MmapGraph` with `.labels` and `.to_labelled()`.

### Transactions

```python
with G.transaction(wal_path=None) as tx:
    tx.add_node(u, **attrs)
    tx.add_edge(u, v, weight=None, **attrs)
    tx.set_node_attrs(u, **attrs)
    tx.set_edge_attrs(u, v, **attrs)
    tx.remove_edge(u, v)
    tx.remove_node(u)
```

---

## `QueryBuilder`, `CompiledQuery`, `QueryResult`

Started via `G.query() -> QueryBuilder` (immutable fluent steps):

- **Targets**: `.nodes()`, `.edges()`, `.neighbors(seed, hops=1, include_seed=False)`, `.shortest_path(source, target, weighted=False)`
- **Filtering &amp; Shaping**: `.where(**predicates)` (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`), `.select(*fields)`, `.order_by(field, descending=False)`, `.limit(n)`, `.subgraph(extract=True)`, `.aggregate(**aggs)`
- **Compilation &amp; Execution**: `.compile() -> CompiledQuery`, `.execute() -> QueryResult`
- **`QueryResult`**: `.columns`, `.rows`, `.aggregates`, `.subgraph`, `.plan_summary`, `.to_dicts()`, `.to_pandas()`, `.to_polars()`, `.to_arrow()`, `len(res)`, `iter(res)`.

---

## Visualization API

- `G.layout(algorithm="force", iterations=60, seed=42, approx_threshold=400) -> LayoutResult`
- `G.visualize(layout="force", interactive=True, level_of_detail=True, sampling=True, aggregation=None, max_nodes=1500, max_edges=4000, focus_node=None, backend="auto", output_path=None, show=False) -> Any`
- `G.draw(...)` / `G.show(...)`
- `kerngraph.visualization.prepare_visualization_data(...)`, `kerngraph.visualization.compute_layout(...)`

---

## Interoperability and File I/O

Exported at top level (`kg.<name>`) from `python/kerngraph/interop.py` and `graphs.py`:

- **File Formats**: `read_edgelist`, `write_edgelist`, `read_graphml`, `write_graphml`, `read_gexf`, `write_gexf`, `read_gml`, `write_gml`, `read_pajek`, `write_pajek`, `node_link_data`, `node_link_graph`, `from_csv`, `from_json`
- **DataFrames &amp; Arrow**: `from_pandas_edgelist`, `to_pandas_edgelist`, `from_polars_edgelist`, `to_polars_edgelist`, `from_arrow_edgelist`, `to_arrow_edgelist`
- **SciPy Sparse &amp; Matrices**: `from_scipy_sparse_array`, `to_scipy_sparse_array`, `adjacency_matrix`, `laplacian_matrix`, `normalized_laplacian_matrix`, `algebraic_connectivity`

### `kerngraph.compat`

Optional NetworkX interoperability (`pip install "kerngraph[compat]"`):

- `kerngraph.compat.from_networkx(nx_graph) -> Graph | DiGraph | MultiGraph | MultiDiGraph`
- `kerngraph.compat.to_networkx(kg_graph) -> nx.Graph | nx.DiGraph | nx.MultiGraph | nx.MultiDiGraph`

---

## `kerngraph.utils`

- `kerngraph.__version__` / `importlib.metadata.version("kerngraph")`: Installed package version string (PyPI distribution `0.3.1`).
- `kerngraph.show_versions() -> Dict[str, Optional[str]]`: Returns installed `kerngraph`, Python, OS, and optional ecosystem package versions (`numpy`, `scipy`, `pandas`, `networkx`, `plotly`, `matplotlib`, `psutil`).
- `kerngraph.utils.get_process_rss_bytes() -> Optional[int]`: Returns current process Resident Set Size via `psutil`, Win32 `GetProcessMemoryInfo`, or `/proc/self/statm`.
- `kerngraph.utils.estimate_dict_bytes(mapping: Any) -> int`: Shallow `sys.getsizeof` estimation for label and Python attribute containers.
