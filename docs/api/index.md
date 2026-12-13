# Python API Reference

Complete reference for the public `kerngraph` Python package (`v0.3.0`), verified directly against `python/kerngraph/` (`py.typed` + `_kerngraph.pyi`) and `crates/kerngraph-python/src/`.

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
isinstance(G, kg.GraphProtocol)  # True for Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph
```

`@runtime_checkable` `typing.Protocol` in `kerngraph.types` covering core properties, inspection, neighbors/predecessors/successors, and memory reporting.

---

## Live Views

All five graph classes expose NetworkX-compatible lazy views (`python/kerngraph/views.py`):

- **`G.nodes`** (`NodeView`): Iterable (`for n in G.nodes`), `len(G.nodes)`, `n in G.nodes`, callable (`G.nodes()`, `G.nodes(data=True)`, `G.nodes(data="role", default=None)`), and subscriptable (`G.nodes[u]` returns a live mutable `_NodeAttrProxy` on `Graph`/`DiGraph`).
- **`G.edges`** / **`G.in_edges`** / **`G.out_edges`** (`EdgeView`): Iterable, `len(G.edges)`, `(u, v) in G.edges`, callable (`G.edges(nbunch=None, data=False, default=None, weights=False)` with fast subset lookup via `_raw_edges_for_nodes`), and subscriptable (`G.edges[u, v]` returns a live mutable `_EdgeAttrProxy` on `Graph`/`DiGraph`).
- **`G.adj`** & **`G[u]`** (`AdjacencyView`, `NeighborDict`): Lazy adjacency mapping supporting `G[u][v]["weight"] = 3.0`.
- **`G.degree`**, **`G.in_degree`**, **`G.out_degree`** (`DegreeView`): Supports `G.degree(u) -> int`, `G.degree[u] -> int`, `G.degree(nbunch) -> List[Tuple[node, int]]`, and iteration.

---

## Shared Graph Inspection &amp; Analytics Methods

All five classes (`Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`) expose:

| Method / Property | Signature / Notes |
| :--- | :--- |
| `num_nodes`, `number_of_nodes()`, `__len__()` | Active node count (`int`). |
| `num_edges`, `number_of_edges(u=None, v=None)` | Total edge count, or `1`/`0` when `(u, v)` given. |
| `directed`, `is_directed()` | Whether the graph is directed (`bool`). |
| `has_node(node)`, `node in G`, `has_edge(u, v)` | Membership checks (`bool`). |
| `edge_weight(u, v)`, `get_edge_data(u, v, default=None)` | Edge weight (`float \| None`) or attribute dict. |
| `neighbors(node)`, `predecessors(node)`, `successors(node)` | Neighbor lists (`List[node]`). |
| `memory_usage()`, `memory_report()`, `to_edge_array()` | Rust byte usage, detailed breakdown, and `(E, 2)` `uint32` NumPy export. |
| `bfs(source)`, `dfs(source)` | Dict with `order`, `parents` (plus `distances` for `bfs`). |
| `has_path(source, target)`, `shortest_path(source, target, weighted=False)` | Reachability (`bool`) and shortest path (`List \| None`). |
| `single_source_shortest_path_length(source, cutoff=None)` | Hop distances within optional `cutoff`. |
| `dijkstra(source, target=None)`, `bellman_ford(source)` | Non-negative weighted shortest paths and negative-weight Bellman-Ford. |
| `all_pairs_shortest_path(weighted=False, parallel=False, workers=None)` | All-pairs distances (`dict` or `List[List[float]]`). |
| `k_shortest_paths(source, target, k, weighted=False)`, `all_simple_paths(source, target, cutoff=None)` | Yen's *k*-shortest paths and simple path enumeration. |
| `diameter(parallel=False, workers=None)`, `radius(...)`, `average_shortest_path_length(...)` | Eccentricity &amp; distance metrics. |
| `connected_components(parallel=False, workers=None)`, `weakly_connected_components()`, `strongly_connected_components()` | Component partitions. |
| `pagerank(alpha=0.85, max_iter=100, tol=1e-6, weighted=False, personalization=None, parallel=False, workers=None, as_numpy=False)` | Power-iteration PageRank (sequential or Rayon pull-based). |
| `hits(...)`, `eigenvector_centrality(...)`, `katz_centrality(...)` | Spectral / link-analysis scores (supports `as_numpy=True` on indexed/CSR). |
| `degree_centrality(as_numpy=False)`, `closeness_centrality(...)`, `harmonic_centrality(...)` | Node centrality vectors (Rayon parallel + `as_numpy=True`). |
| `betweenness_centrality(...)`, `edge_betweenness_centrality(...)` | Brandes node &amp; edge betweenness (unweighted/weighted, Rayon parallel). |
| `louvain_communities(resolution=1.0, max_iter=20)`, `label_propagation_communities(max_iter=15)` | Community detection. |
| `max_flow(source, sink)`, `minimum_cut(source, sink)`, `bipartite_maximum_matching(top_nodes=None)` | Dinic flow/cut and Hopcroft-Karp bipartite matching. |
| `common_neighbors(u, v)`, `jaccard_coefficient(ebunch=None)`, `adamic_adar_index(ebunch=None)`, `resource_allocation_index(ebunch=None)`, `preferential_attachment(ebunch=None)` | Link prediction scorers. |
| `minimum_spanning_tree(algorithm="kruskal")` | Kruskal or Prim MST/MSF. |
| `topological_sort()`, `lexicographical_topological_sort()`, `has_cycle()`, `dag_ancestors(node)`, `dag_descendants(node)`, `dag_transitive_reduction()`, `dag_longest_path()`, `condensation()` | DAG &amp; condensation operations. |
| `greedy_color(strategy="largest_first")`, `core_number(as_numpy=False)`, `is_bipartite()`, `is_tree()`, `is_forest()`, `is_eulerian()`, `has_eulerian_path()`, `eulerian_circuit(source=None)` | Coloring, *k*-core, bipartiteness, trees, and Eulerian circuits. |
| `clustering_coefficients(...)`, `average_clustering()`, `triangles(as_numpy=False)`, `total_triangles()`, `transitivity()`, `density()`, `bridges()`, `articulation_points()` | Triangle, clustering, density, bridge, and cut-vertex analysis. |
| `subgraph(nodes)`, `ego_graph(center, radius=1)`, `complement()`, `to_undirected()`, `to_directed()`, `reverse(copy=True)` | Subgraph extraction and structural conversions. |

---

## Functional Algorithms and Operators

Exported directly at top level (`kg.<name>`) from `python/kerngraph/algorithms.py`:

- **Traversal &amp; Paths**: `bfs_edges`, `dfs_edges`, `has_path`, `shortest_path`, `shortest_path_length`, `dijkstra_path`, `bellman_ford`, `all_pairs_shortest_path_length`, `k_shortest_paths`, `all_simple_paths`, `diameter`, `radius`, `average_shortest_path_length`
- **Centrality &amp; Link Analysis**: `pagerank`, `hits`, `eigenvector_centrality`, `katz_centrality`, `degree_centrality`, `closeness_centrality`, `harmonic_centrality`, `betweenness_centrality`, `edge_betweenness_centrality`
- **Connectivity, Communities, Flow &amp; Matching**: `connected_components`, `number_connected_components`, `strongly_connected_components`, `weakly_connected_components`, `louvain_communities`, `label_propagation_communities`, `maximum_flow_value`, `minimum_cut`, `bipartite_maximum_matching`
- **Link Prediction**: `common_neighbors`, `jaccard_coefficient`, `adamic_adar_index`, `resource_allocation_index`, `preferential_attachment`
- **Structure, Trees, Coloring &amp; DAGs**: `minimum_spanning_tree`, `topological_sort`, `lexicographical_topological_sort`, `is_directed_acyclic_graph`, `ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `condensation`, `greedy_color`, `clustering`, `average_clustering`, `triangles`, `transitivity`, `density`, `core_number`, `is_bipartite`, `bridges`, `articulation_points`, `is_tree`, `is_forest`, `is_eulerian`, `has_eulerian_path`, `eulerian_circuit`
- **Operators**: `subgraph`, `ego_graph`, `compose`, `union`, `intersection`, `disjoint_union`, `complement`, `reverse`, `relabel_nodes`

---

## Rust Graph Generators

Exported at top level (`kg.<name>`) from `python/kerngraph/generators.py`. All support `as_labelled=True|False` and `create_using=Graph|DiGraph|IndexedGraph|CsrGraph`:

- `complete_graph(n, directed=False, ...)`
- `cycle_graph(n, directed=False, ...)`
- `path_graph(n, directed=False, ...)`
- `star_graph(n, ...)`
- `grid_2d_graph(m, n, periodic=False, ...)`
- `erdos_renyi_graph(n, p, seed=42, directed=False, ...)` (aliases: `fast_gnp_random_graph`, `gnp_random_graph`)
- `gnm_random_graph(n, m, seed=42, directed=False, ...)`
- `barabasi_albert_graph(n, m, seed=42, ...)`
- `watts_strogatz_graph(n, k, p, seed=42, ...)`
- `stochastic_block_model(sizes, p, seed=42, directed=False, ...)`
- `karate_club_graph(...)`

---

## Persistence &amp; Transactions

### `kerngraph.load`

```python
kg.load(
    path: Union[str, Path],
    mmap: bool = False,
    verify_checksum: bool = True,
    label_policy: str = "strict",
) -> Union[IndexedGraph, CsrGraph, MmapGraph, Graph, DiGraph]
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

- **File Formats**: `read_edgelist`, `write_edgelist`, `read_graphml`, `write_graphml`, `from_csv`, `from_json`
- **DataFrames &amp; Arrow**: `from_pandas_edgelist`, `to_pandas_edgelist`, `from_polars_edgelist`, `to_polars_edgelist`, `from_arrow_edgelist`, `to_arrow_edgelist`
- **SciPy Sparse**: `from_scipy_sparse_array`, `to_scipy_sparse_array`

### `kerngraph.compat`

Optional NetworkX interoperability (`pip install "kerngraph[compat]"`):

- `kerngraph.compat.from_networkx(nx_graph) -> Graph | DiGraph`
- `kerngraph.compat.to_networkx(kg_graph) -> nx.Graph | nx.DiGraph`

---

## `kerngraph.utils`

- `kerngraph.show_versions() -> Dict[str, Optional[str]]`: Returns installed `kerngraph`, Python, OS, and optional ecosystem package versions (`numpy`, `scipy`, `pandas`, `networkx`, `plotly`, `matplotlib`, `psutil`).
- `kerngraph.utils.get_process_rss_bytes() -> Optional[int]`: Returns current process Resident Set Size via `psutil`, Win32 `GetProcessMemoryInfo`, or `/proc/self/statm`.
- `kerngraph.utils.estimate_dict_bytes(mapping: Any) -> int`: Shallow `sys.getsizeof` estimation for label and Python attribute containers.
