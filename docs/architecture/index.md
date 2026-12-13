# Architecture

KernGraph is structured as a five-crate Rust workspace coupled to a thin, ergonomic Python package via PyO3. All performance-critical storage, traversals, queries, binary persistence, and layout computations live in Rust and execute without holding the Python Global Interpreter Lock (GIL).

## Execution Flow

```text
Python Application
    ↓
KernGraph Python API (python/kerngraph/)
    ↓
PyO3 Bindings (kerngraph._kerngraph)  ──[py.detach releases GIL]──┐
    ↓                                                             │
Rust Graph Engine                                                 │
    ├── kerngraph-core     (Storage, GraphView, Workspaces, Algos)│
    ├── kerngraph-storage  (.kg Format, MmapCsrGraph, Tx & WAL)   │
    ├── kerngraph-query    (AST, Validator, Planner, Executor)    │
    └── kerngraph-viz      (Layouts, Sampling, Community, LOD) ───┘
```

<ArchitectureDiagram />

## Crate Responsibilities

### `kerngraph-core`

- **Dependencies**: `thiserror`, `rayon`. **Zero Python dependencies.**
- **Data structures**: `NodeId(u32)`, `EdgeId(u32)`, `Edge`, `WeightedEdge`, `MutableGraph`, `MutableMultiGraph`, `CsrGraph`, `CompactBitset`, `TypedPropertyStore`, `PartitionMetadata`, `MemoryReport`, `CompactionStats`.
- **Unified `GraphView` trait**: Defines a single read-only interface (`node_capacity`, `node_count`, `edge_count`, `is_directed`, `has_node`, `out_degree`, `in_degree`, `out_neighbors_slice`, `visit_out_neighbors`, `visit_active_nodes`, `has_edge`, `edge_weight`, `node_properties`, `memory_report`) implemented by `MutableGraph`, `MutableMultiGraph`, `CsrGraph`, and `MmapCsrGraph`.
- **Algorithms, generators & workspaces**: Single-threaded and Rayon-parallel graph algorithms parameterized over `<G: GraphView>` (traversals, shortest paths, A*, Floyd-Warshall, Yen’s *k*-shortest paths, HITS/Eigenvector/Katz/Harmonic/Edge-Betweenness centralities, multi-level Louvain & Label Propagation communities, Dinic max-flow/min-cut, Stoer-Wagner global min-cut, Hopcroft-Karp & maximal matching, Bron-Kerbosch cliques, Johnson simple cycles, Paton cycle basis, link prediction, graph coloring with DSATUR, condensation, Eulerian circuits, DAG tools, and 22 pure-Rust generators) alongside reusable workspaces (`TraversalWorkspace`, `ShortestPathWorkspace`, `CentralityWorkspace`, `ComponentWorkspace`).

### `kerngraph-storage`

- **Dependencies**: `kerngraph-core`, `thiserror`, `memmap2`.
- **Binary `.kg` v1 snapshots & text I/O**: `encode_csr_snapshot`, `encode_mutable_snapshot`, `encode_multigraph_snapshot`, `decode_snapshot`, `parse_header`, `save_csr`, `save_mutable`, `save_multigraph`, `load_snapshot`, pure-Rust IEEE 802.3 `crc32`, plus native CSV, JSON, EdgeList, GraphML, GEXF, GML, and Pajek readers/writers (`formats_ext.rs`). Atomic disk writes use a temporary sibling file, `flush()`, `sync_all()`, and `std::fs::rename`.
- **Memory-mapped storage**: `MmapCsrGraph` wraps `memmap2::Mmap` read-only, validates headers/bounds/checksums, exposes stored `labels_blob`, and implements `GraphView` with zero-copy slice access when little-endian and properly aligned.
- **Transactions & WAL**: `GraphTransaction` stages `GraphOp`s on a cloned `MutableGraph` before committing atomically, with optional CRC32-checksummed Write-Ahead Logging (`KGWL`) and `replay_wal`.

### `kerngraph-query`

- **Dependencies**: `kerngraph-core`, `thiserror`.
- **AST (`ast.rs`)**: `QuerySpec`, `QueryTarget` (`Nodes`, `Edges`, `Neighbors`, `ShortestPath`), `FieldRef`, `Predicate` (`Cmp`, `And`, `Or`, `Not`), `CompareOp`, `Aggregation`.
- **Planner (`planner.rs`)**: `compile_query` validates fields against targets and types, selects `ScanStrategy` (`IndexedNodeLookup`, `FullNodeScan`, `EdgeScan`, `NeighborTraversal`, `ShortestPathLookup`), sets `early_stop_limit`, and detects `needs_components`.
- **Executor (`executor.rs`)**: `execute_compiled` runs the plan over any `GraphView`, evaluating predicates, streaming aggregations, sorting, truncating, and optionally building an induced `CsrGraph` subgraph.

### `kerngraph-viz`

- **Dependencies**: `kerngraph-core`, `thiserror`.
- **Layouts (`layout.rs`)**: Pure-Rust 2D coordinate computation (`ForceDirected`, `FruchtermanReingold`, `Spring`, `Circular`, `Spectral`, `Hierarchical`, `Community`) with spatial-grid approximation above `approx_threshold` and `LayoutMetadata.is_approximate`.
- **Preprocessing (`preprocess.rs`)**: `sample_graph` (degree-weighted, snowball BFS, uniform), `detect_communities`, `aggregate_by_community`, `lod_select`, and `edge_bundle_controls`.

### `kerngraph-python`

- **Dependencies**: `kerngraph-core`, `kerngraph-storage`, `kerngraph-query`, `kerngraph-viz`, `pyo3` (`extension-module`).
- **Exposes `kerngraph._kerngraph`**: `NativeMutableGraph`, `NativeCsrGraph`, `NativeMmapGraph`, `NativeMultiGraph`, `load_snapshot_native`, `edge_bundle_controls_native`, native CSV/JSON/EdgeList/GraphML/GEXF/GML/Pajek importers & exporters, native graph operators (`compose_native`, `intersection_native`, `disjoint_union_native`), and 22 `gen_*` Rust generators.
- **Shared macro dispatch**: `impl_graph_pymethods!` generates identical Python bindings for analytics, queries, and layouts across all native graph classes (`lib.rs` and `ops_ext.rs`) without code duplication, plus `raw_bytes=True` `PyByteArray` paths for zero-copy NumPy `np.frombuffer` array creation.
- **Buffer extraction & error translation**: `conversion.rs` uses `PyBuffer<i64>`, `PyBuffer<i32>`, `PyBuffer<u32>`, `PyBuffer<usize>`, `PyBuffer<f64>`, and `PyBuffer<f32>` for contiguous 1D/2D NumPy arrays and maps Rust `GraphError`, `StorageError`, `QueryError`, and `VizError` variants cleanly to `KeyError`, `ValueError`, `IOError`, and `RuntimeError`.

## Python API ↔ Native Rust Relationship

```text
python/kerngraph/
  ├── graphs.py         ──Graph, DiGraph, MultiGraph, MultiDiGraph, IndexedGraph, CsrGraph, MmapGraph, load, from_csv, from_json
  ├── views.py          ──NodeView, EdgeView, MultiEdgeView, AdjacencyView, NeighborDict, DegreeView, SubgraphView, live attr proxies
  ├── algorithms.py     ──NetworkX-compatible functional API (100+ functions & operators)
  ├── backend.py        ──NetworkX backend dispatch interface (`nx.<algo>(G, backend="kerngraph")`)
  ├── exceptions.py     ──KernGraphError, NetworkXError, NetworkXNoPath, NetworkXUnfeasible
  ├── generators.py     ──22 Rust-backed graph generators (24 exports with as_labelled & create_using)
  ├── interop.py        ──EdgeList, GraphML, GEXF, GML, Pajek, node_link, Pandas, Polars, PyArrow, SciPy Sparse & spectral bridges
  ├── query.py          ──Immutable QueryBuilder, CompiledQuery, QueryResult (.to_pandas/.to_polars/.to_arrow)
  ├── visualization.py  ──LayoutResult, sampling/LOD/community prep, interactive HTML5/Plotly/Matplotlib/DOT
  ├── compat.py         ──Optional NetworkX from_networkx / to_networkx (simple + multigraphs)
  ├── types.py          ──@runtime_checkable GraphProtocol
  └── _kerngraph.pyi    ──PEP 561 type stubs for compiled Rust bindings
```

1. **Zero-translation path (`IndexedGraph`, `CsrGraph`, `MmapGraph`)**: Python methods cast arguments with `int(...)` and forward straight to `self._native`. Passing `as_numpy=True` writes numeric vectors into a single `PyByteArray` viewed via `np.frombuffer`, bypassing $O(V)$ Python list/dict allocation.
2. **Label-mapped path (`Graph`, `DiGraph`)**: `_LabelledGraph` maps arbitrary hashable Python node labels to contiguous `u32` IDs (`_free_ids` recycles IDs from deleted nodes). Scalar node attributes (`int`, `float`, `bool`, `str`) automatically sync to Rust `TypedPropertyStore` so `G.query()` works identically on labelled and indexed graphs. Algorithms execute completely inside Rust over integer `NodeId`s, and only the final result dictionary/list (or `(array, labels)` when `as_numpy=True`) maps back to Python labels.

## Memory Ownership and GIL-Free Execution

### Memory Ownership Boundaries

- **Rust owns topology and analytics memory**: `NativeMutableGraph`, `NativeCsrGraph`, and `NativeMmapGraph` own their Rust `Vec` buffers (`out_adj`, `offsets`, `destinations`, `weights`, `TypedPropertyStore`, `Mmap`) inside PyO3 `#[pyclass]` wrappers. Python garbage collection does not scan individual nodes or edges inside these Rust buffers.
- **Python owns label tables and optional Python attributes**: Only `Graph`, `DiGraph`, and labelled `CsrGraph` allocate Python dicts/lists for label translation and optional `_node_attrs` / `_edge_attrs`.

### Releasing the GIL with `py.detach`

In PyO3 0.30, `py.detach(|| ...)` releases Python's Global Interpreter Lock while Rust executes CPU-bound or I/O-bound work on native `&self` / `&mut self` state (note: PyO3 enforces borrow safety via runtime borrow checks on `#[pyclass]` cells, and Rust operations inside `py.detach` do not touch `Python<'_>` objects).

Operations that release the GIL via `py.detach`:

| Subsystem | Operations Releasing the GIL (`py.detach`) |
| :--- | :--- |
| Construction & Compaction | `add_edges_from`, `add_edges_from_arrays`, `compact()`, `to_csr()`, `CsrGraph.from_edges`, `CsrGraph.from_csr_arrays`, `reverse_csr()`, all 22 `gen_*` generators |
| Algorithms & Operators | `bfs`, `dfs`, `shortest_path`, `astar_path`, `dijkstra`, `bellman_ford`, `floyd_warshall`, `all_pairs_shortest_path`, `k_shortest_paths`, `all_simple_paths`, `diameter`/`radius`/`center`/`periphery`/`eccentricities`, `connected_components` (seq & parallel), `weakly_connected_components`, `strongly_connected_components`, `node_connectivity`, `edge_connectivity`, `biconnected_components`, `pagerank` (seq & Rayon parallel), `hits`, `eigenvector_centrality`, `katz_centrality`, `degree_centrality`, `closeness_centrality`, `harmonic_centrality`, `betweenness_centrality`, `edge_betweenness_centrality`, `louvain_communities`, `modularity`, `label_propagation_communities`, `find_cliques`, `maximal_independent_set`, `cycle_basis`, `simple_cycles`, `find_cycle`, `max_flow`/`maximum_flow`, `minimum_cut`, `stoer_wagner`, `bipartite_maximum_matching`, `maximal_matching`, link prediction, `minimum_spanning_tree`, `maximum_spanning_tree`, DAG tools, `greedy_color`, `condensation`, `core_number`, `triangles`, `clustering_coefficients`, `bridges`, `articulation_points`, `eulerian_circuit`, `compose`/`intersection`/`disjoint_union`/`complement` |
| Query Engine | `execute_compiled` inside `execute_query` |
| Persistence & Text I/O | `save`, `load_snapshot`, `MmapCsrGraph::open`, `import_csv`, `import_json`, `import_edgelist`, `import_graphml`, `import_pajek`, `export_*` |
| Visualization | `compute_layout`, `sample_graph`, `lod_select`, `aggregate_by_community` |

## Why Rust Instead of Pure Python?

1. **Predictable memory layout**: A `NodeId(u32)` is 4 bytes in a flat `Vec<NodeId>`, whereas a Python `int` object is 28+ bytes on 64-bit CPython plus 8-byte pointer entries inside `dict` buckets.
2. **CPU cache efficiency**: Iterating over `&destinations[offsets[u]..offsets[u + 1]]` reads contiguous 32-bit integers sequentially from L1/L2 cache instead of chasing Python hash-table pointers.
3. **True multicore parallelism**: Releasing the GIL with `py.detach` lets Rayon parallelize Pull-based PageRank, closeness centrality, and Brandes betweenness centrality across CPU cores—and allows concurrent Python threads to make progress while single-threaded Rust graph operations run.
4. **Reusable scratch memory**: Algorithms reuse `CompactBitset`, `VecDeque`, and distance vectors without allocating Python objects per visited vertex.
