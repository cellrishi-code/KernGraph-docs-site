# Python API Reference

Complete reference for the public `kerngraph` Python package (`v0.1.0`), verified directly against `python/kerngraph/` and `crates/kerngraph-python/src/lib.rs`.

<ApiSearchFilter />

---

## Graph Classes

### `Graph`

```python
kg.Graph()
```

Undirected mutable graph supporting arbitrary hashable Python node labels (`str`, `int`, `tuple`, etc.). Backed by Rust `MutableGraph` with lazy Python attribute dictionaries (`_node_attrs`, `_edge_attrs`) and a bidirectional label index.

- **Constructor arguments**: None (`directed=False`).
- **Mutation methods**:
  - `add_node(node: Any, **attrs: Any) -> None`: Adds node if absent and merges keyword attributes into `node_attrs(node)`.
  - `add_nodes_from(nodes: Iterable[Any]) -> None`: Accepts node labels or `(label, attr_dict)` pairs.
  - `add_edge(u: Any, v: Any, weight: Optional[float] = None, **attrs: Any) -> None`: Inserts or updates `(u, v)`. If `weight` is passed in `attrs` and `weight=None`, uses `float(attrs.pop("weight"))`.
  - `add_edges_from(edges: Iterable[tuple]) -> int`: Accepts `(u, v)`, `(u, v, weight)`, or `(u, v, attr_dict)` tuples; returns count of newly inserted edges.
  - `remove_edge(u: Any, v: Any) -> None`: Raises `KeyError` if node label or edge is missing.
  - `remove_node(node: Any) -> None`: Removes node, incident edges, and Python attributes; recycles internal `NodeId` slot into `_free_ids`. Raises `KeyError` if missing.
  - `node_attrs(node: Any) -> Dict[str, Any]`
  - `set_edge_attrs(u: Any, v: Any, **attrs: Any) -> None`: Raises `KeyError` if node or edge is missing.
  - `edge_attrs(u: Any, v: Any) -> Dict[str, Any]`
  - `compact() -> Dict[str, int]`: Purges Rust tombstones and shrinks adjacency vector capacity (`{'tombstones_removed', 'bytes_before', 'bytes_after'}`).
  - `to_csr() -> CsrGraph`: Converts to immutable `CsrGraph` while preserving label maps.
  - `transaction(wal_path: Optional[Union[str, Path]] = None) -> _TransactionContext`
  - `save(path: Union[str, Path], label_policy: str = "strict") -> None`

```python
g = kg.Graph()
g.add_edge("alice", "bob", weight=2.0, relation="colleague")
print(g.edge_weight("alice", "bob"), g.edge_attrs("alice", "bob"))
```

---

### `DiGraph`

```python
kg.DiGraph()
```

Directed mutable graph supporting arbitrary hashable Python node labels. Exposes the exact same API as `Graph`, with `directed=True`, distinct `in_degree(node)` / `out_degree(node)`, and DAG / strongly connected component support.

```python
d = kg.DiGraph()
d.add_edges_from([("build", "test"), ("test", "publish")])
assert d.topological_sort() == ["build", "test", "publish"]
```

---

### `IndexedGraph`

```python
kg.IndexedGraph(num_nodes: int = 0, directed: bool = False)
```

Memory-efficient mutable graph over contiguous integer node IDs `0..num_nodes` with **zero Python label dictionaries**.

- **Constructor arguments**:
  - `num_nodes` (`int`, default `0`): Number of pre-activated node slots `0..num_nodes`. Raises `ValueError` if `>= 2^32 - 1`.
  - `directed` (`bool`, default `False`): Directed vs. undirected topology.
- **Additional / Distinct Methods**:
  - `add_node(node: Optional[int] = None) -> int`: Allocates next sequential ID if `node is None`, or ensures `node` is active.
  - `add_nodes_from(nodes: Iterable[int]) -> None`
  - `add_edge(u: int, v: int, weight: Optional[float] = None) -> bool`: Returns `True` if newly inserted, `False` if existing edge updated.
  - `add_edges_from(edges: Any) -> int`: Accepts Python edge tuples **or** a contiguous 2D NumPy `int64` `(E, 2)` / `(E, 3)` or `uint32` `(E, 2)` array via `PyBuffer`.
  - `remove_edge(u: int, v: int) -> None` / `remove_node(node: int) -> None`
  - `set_node_property(node: int, key: str, value: int | float | bool | str) -> None`: Stores typed column value in Rust `TypedPropertyStore`. Raises `ValueError` on unsupported or mismatched column type; `KeyError` if node missing.
  - `get_node_property(node: int, key: str) -> Any`: Returns stored scalar or `None`.
  - `compact() -> Dict[str, int]`
  - `to_csr() -> CsrGraph`
  - `transaction(wal_path: Optional[Union[str, Path]] = None) -> _TransactionContext`
  - `replay_wal(wal_path: Union[str, Path]) -> int`: Replays valid `KGWL` frames from `wal_path`, returning count of replayed frames.
  - `save(path: Union[str, Path], label_policy: str = "strict") -> None`

---

### `CsrGraph`

```python
kg.CsrGraph.from_edges(num_nodes: int, edges: Iterable[tuple], directed: bool = False) -> CsrGraph
```

Immutable Compressed Sparse Row graph optimized for analytics and queries. Created via `G.to_csr()`, `CsrGraph.from_edges(...)`, `kg.load(...)`, or `.query()...subgraph().execute().subgraph`.

- **Class / instance methods beyond shared analytics**:
  - `CsrGraph.from_edges(num_nodes, edges, directed=False) -> CsrGraph`: Builds CSR directly from an edge list or 2D NumPy array without intermediate `MutableGraph` adjacency vectors.
  - `to_csr_arrays() -> Tuple[ndarray, ndarray, Optional[ndarray]]`: Exports `(offsets[uintp], destinations[uint32], weights[float64] | None)` via NumPy (requires `numpy`).
  - `reverse() -> CsrGraph`: Computes reversed directed CSR graph in Rust (`py.detach`). Preserves label mappings if present.
  - `save(path: Union[str, Path], label_policy: str = "strict") -> None`

---

### `MmapGraph`

Read-only memory-mapped CSR graph returned by `kg.load(path, mmap=True)`.

- **Properties**:
  - `mapped_bytes -> int`: Total mapped `.kg` file size in bytes.
  - `is_zero_copy_aligned -> bool`: `True` on little-endian CPUs when mapped buffers satisfy Rust slice alignment (`offsets`, `destinations`, `weights`).
- **Analytics**: Supports the full read-only analytics, query, and layout interface (`bfs`, `dfs`, `dijkstra`, `connected_components`, `pagerank`, `query()`, `layout()`, etc.).

---

## Shared Graph Inspection & Analytics Methods

All five classes (`Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`) expose:

| Method / Property | Signature | Return Type &amp; Notes |
| :--- | :--- | :--- |
| `num_nodes`, `number_of_nodes()`, `__len__()` | `-> int` | Active node count. |
| `num_edges`, `number_of_edges()` | `-> int` | Logical edge count. |
| `directed`, `is_directed()` | `-> bool` | Whether the graph is directed. |
| `has_node(node)`, `node in G` | `-> bool` | Checks active membership. |
| `has_edge(u, v)` | `-> bool` | Checks edge existence. |
| `edge_weight(u, v)` | `-> Optional[float]` | `1.0` for unweighted existing edges, `None` if absent. |
| `degree(node)`, `out_degree(node)`, `in_degree(node)` | `-> int` | `degree` equals `out_degree` (undirected) or `in + out` (directed). |
| `neighbors(node)` | `-> List[node]` | Out-neighbors (raises `KeyError` if node missing). |
| `nodes()`, `edges(weights=False)` | `-> List[...]` | Active nodes; `(u, v)` or `(u, v, w)` tuples. |
| `memory_usage()` | `-> int` | Rust-owned `total_allocated_bytes`. |
| `memory_report()` | `-> Dict[str, Any]` | Detailed Rust + Python + `process_rss_bytes` breakdown. |
| `to_edge_array()` | `-> numpy.ndarray` | `(E, 2)` `uint32` NumPy array (requires `numpy`). |
| `bfs(source)` | `-> Dict[str, Any]` | `order`, `parents`, `distances` (dict on labelled, list on indexed). |
| `dfs(source)` | `-> Dict[str, Any]` | `order` (plus `parents` on indexed). |
| `shortest_path(source, target, weighted=False)` | `-> Optional[List[node]]` | `None` if unreachable. |
| `dijkstra(source, target=None)` | `-> Optional[Dict]` | `{'distance', 'path'}` when `target` given; distances map/dict otherwise. |
| `bellman_ford(source)` | `-> Dict` | Raises `ValueError` on reachable negative cycle. |
| `connected_components()` | `-> List[List[node]]` | Undirected components (delegates to WCC if directed). |
| `weakly_connected_components()` | `-> List[List[node]]` | Union-find components. |
| `strongly_connected_components()` | `-> List[List[node]]` | Iterative Tarjan SCCs. |
| `pagerank(alpha=0.85, max_iter=100, tol=1e-6, parallel=False, workers=None)` | `-> Dict` | `{'scores', 'iterations', 'converged'}` (indexed) or `dict[label, float]` (labelled). |
| `degree_centrality()` | `-> List[float] \| Dict` | Normalized degree centrality. |
| `closeness_centrality(parallel=False, workers=None)` | `-> List[float] \| Dict` | Wasserman-Faust closeness centrality. |
| `betweenness_centrality(normalized=True, weighted=False, parallel=False, workers=None)` | `-> List[float] \| Dict` | Brandes betweenness centrality. |
| `minimum_spanning_tree(algorithm="kruskal")` | `-> Dict[str, Any]` | `{'edges': [(u, v, w), ...], 'total_weight': float}`. Raises `ValueError` if directed. |
| `topological_sort()` | `-> List[node]` | Raises `ValueError` if undirected or cyclic. |
| `has_cycle()` | `-> bool` | Supports directed and undirected graphs. |
| `clustering_coefficients()` | `-> List[float] \| Dict` | Per-node local clustering coefficients. |
| `average_clustering()` | `-> float` | Mean clustering across active nodes. |
| `bridges()` | `-> List[Tuple[node, node]]` | Raises `ValueError` if directed. |
| `articulation_points()` | `-> List[node]` | Raises `ValueError` if directed. |

---

## Persistence & Transactions

### `kerngraph.load`

```python
kg.load(
    path: Union[str, Path],
    mmap: bool = False,
    verify_checksum: bool = True,
    label_policy: str = "strict",
) -> Union[IndexedGraph, CsrGraph, MmapGraph, Graph, DiGraph]
```

- **Arguments**:
  - `path`: Path to `.kg` snapshot file.
  - `mmap`: If `True`, opens a read-only `MmapGraph`.
  - `verify_checksum`: Validates full payload CRC32 (header CRC32 is always checked).
  - `label_policy`: `"strict"` restores JSON labels if stored; `"omit"` skips label restoration and returns `IndexedGraph` / `CsrGraph`.
- **Exceptions**: `OSError` (`IOError`) if file cannot be opened; `ValueError` on invalid magic, unsupported version, checksum mismatch, or truncated file.

### Transactions

```python
with G.transaction(wal_path=None) as tx:
    tx.add_node(u)
    tx.add_edge(u, v, weight=None)
    tx.remove_edge(u, v)
    tx.remove_node(u)
    # tx.commit() called automatically on clean __exit__; tx.rollback() on exception
```

- **Exceptions**: `RuntimeError` if used after closed, or if Rust transaction commit fails; `KeyError` on `Graph`/`DiGraph` when removing an unknown label.

---

## `QueryBuilder`, `CompiledQuery`, `QueryResult`

Started via `G.query() -> QueryBuilder`:

- **Targets**: `.nodes()`, `.edges()`, `.neighbors(seed, hops=1, include_seed=False)`, `.shortest_path(source, target, weighted=False)`
- **Filtering & Shaping**: `.where(**predicates)` (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`), `.select(*fields)`, `.order_by(field, descending=False)`, `.limit(n)`, `.subgraph(extract=True)`, `.aggregate(**aggs)`
- **Compilation & Execution**: `.compile() -> CompiledQuery`, `.execute() -> QueryResult`
- **`QueryResult` attributes/methods**:
  - `.columns: List[str]`
  - `.rows: List[List[Any]]`
  - `.aggregates: Optional[Dict[str, float]]`
  - `.subgraph: Optional[CsrGraph]`
  - `.plan_summary: str`
  - `.to_dicts() -> List[Dict[str, Any]]`, `len(res)`, `iter(res)`

---

## Visualization API

Defined in `python/kerngraph/visualization.py` and exposed on every graph class:

- `G.layout(algorithm="force", iterations=60, seed=42, approx_threshold=400) -> LayoutResult`
  - `LayoutResult` fields: `.positions` (`dict`), `.node_ids`, `.x`, `.y`, `.metadata` (`algorithm`, `iterations`, `is_approximate`, `node_count`, `edge_count`).
- `G.visualize(layout="force", interactive=True, level_of_detail=True, sampling=True, aggregation=None, max_nodes=1500, max_edges=4000, focus_node=None, backend="auto", output_path=None, show=False) -> Any`
- `G.draw(layout="force", backend="auto", **kwargs) -> Any`: Calls `visualize(..., interactive=False)`.
- `G.show(layout="force", backend="auto", **kwargs) -> Any`: Calls `visualize(..., interactive=True, show=True)`.
- `kerngraph.visualization.prepare_visualization_data(...) -> Dict[str, Any]`
- `kerngraph.visualization.compute_layout(...) -> LayoutResult`

---

## `kerngraph.compat`

Optional NetworkX interoperability (`pip install "kerngraph[compat]"`):

- `kerngraph.compat.from_networkx(nx_graph) -> Graph | DiGraph`: Converts `nx.Graph` or `nx.DiGraph`, copying node/edge attributes and `weight`. Raises `TypeError` for `MultiGraph` / `MultiDiGraph`; `ImportError` if NetworkX is absent.
- `kerngraph.compat.to_networkx(kg_graph) -> nx.Graph | nx.DiGraph`: Converts any KernGraph graph back to NetworkX.

---

## `kerngraph.utils`

- `kerngraph.utils.get_process_rss_bytes() -> Optional[int]`: Returns current process Resident Set Size via `psutil`, Win32 `GetProcessMemoryInfo`, or `/proc/self/statm`.
- `kerngraph.utils.estimate_dict_bytes(mapping: Any) -> int`: Shallow `sys.getsizeof` estimation for label and Python attribute containers.
