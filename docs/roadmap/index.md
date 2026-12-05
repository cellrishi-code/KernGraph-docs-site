# Roadmap & Limitations

This page documents the current state of KernGraph `v0.1.0` accurately, separating what is fully implemented and tested today from partial capabilities and planned future work.

## Feature Status Matrix

### Implemented & Tested (`v0.1.0`)

- **Core Rust Storage (`kerngraph-core`)**: `NodeId(u32)`, `EdgeId(u32)`, `MutableGraph` with tombstone deletion and `compact()`, `CsrGraph` (`from_mutable`, `from_edges`, `reverse_csr`), `CompactBitset`, lazy `TypedPropertyStore`, reusable algorithm workspaces, `GraphView` trait, and `MemoryReport`.
- **Algorithms**: BFS, DFS, unweighted shortest path, Dijkstra, Bellman-Ford (with negative-cycle detection), connected/weakly/strongly connected components, PageRank (sequential & Rayon pull-based parallel), degree centrality, closeness centrality (sequential & Rayon parallel), Brandes betweenness centrality (unweighted/weighted, sequential & Rayon parallel), Kruskal & Prim MST, topological sort, cycle detection, local/average clustering coefficients, bridges, and articulation points.
- **Persistence & Transactions (`kerngraph-storage`)**: `.kg` v1 binary snapshots with header & payload IEEE CRC32 validation, atomic writes, `MmapCsrGraph` read-only memory mapping, `GraphTransaction` staged atomic commits, and optional `KGWL` WAL with `replay_wal`.
- **Query Engine (`kerngraph-query`)**: Fluent `G.query()` over `nodes`, `edges`, `neighbors`, and `shortest_path`; field/type validation; `IndexedNodeLookup`, `FullNodeScan`, and `early_stop_limit` planning; ordering; streaming aggregations (`count`, `sum`, `min`, `max`, `mean`); and induced `CsrGraph` extraction.
- **Visualization (`kerngraph-viz`)**: Pure-Rust `force` / `fruchterman_reingold` (exact + spatial-grid approximation), `spring`, `circular`, `spectral`, `hierarchical`, and `community` layouts; degree/snowball/uniform sampling; community aggregation; LOD selection; edge bundling midpoint controls; and optional `plotly`, `matplotlib`, `graphviz`, and built-in `html` outputs.
- **Python Bindings & Compat (`kerngraph-python`, `python/kerngraph/`)**: `Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`, `load()`, NumPy `PyBuffer` fast-path edge ingestion, `to_csr_arrays()`, `to_edge_array()`, and `kerngraph.compat` (`from_networkx`, `to_networkx`).

### Partial or Scoped Functionality

- **Python attribute persistence & querying**: On `Graph` and `DiGraph`, Python `_node_attrs` and `_edge_attrs` are kept in Python dicts and are **not** persisted into `.kg` snapshots or queried by `kerngraph-query`. Persistable/queryable node attributes use `IndexedGraph.set_node_property(...)` (`TypedPropertyStore`).
- **Logical `OR` / `NOT` in Python `QueryBuilder`**: `kerngraph-query`'s Rust `Predicate` AST includes `And`, `Or`, and `Not` variants, while Python's `QueryBuilder.where(**predicates)` currently constructs conjunctions (`And`).
- **Compiled query plan caching across Python boundary**: `QueryBuilder.compile()` returns a reusable `CompiledQuery` object in Python that skips re-parsing kwargs, while Rust `execute_query` currently calls `compile_query` per invocation rather than holding an opaque `PyCompiledQuery` Rust handle.
- **`MmapGraph` metadata**: `MmapGraph` maps static CSR topology (`offsets`, `destinations`, optional `weights`) read-only; it does not decode `labels_blob` or `TypedPropertyStore`.
- **Single-process transactions**: `GraphTransaction` and WAL provide single-process atomic commits (using a full `MutableGraph` clone on commit) and crash-safe WAL replay on `IndexedGraph`. Multi-process ACID locking/isolation is **not** implemented.
- **MultiGraph / MultiDiGraph**: Parallel edges are deduplicated in `MutableGraph`; `kerngraph.compat.from_networkx` raises `TypeError` for NetworkX `MultiGraph` and `MultiDiGraph`.
- **Edge bundling in Python**: `edge_bundle_controls_native` is compiled into `_kerngraph` and tested in Rust, while the default high-level `visualize_graph()` renderers draw straight line segments.

### Planned / Future Work

- **`kerngraph-distributed` (not implemented)**: Multi-machine graph partitioning, cross-partition communication, and distributed graph algorithms are **not implemented**. Currently, `kerngraph-core` only isolates a lightweight `PartitionMetadata` struct (vertex ownership and `count_cut_edges`) outside `MutableGraph` as a foundation for future work once single-machine benchmarks stabilize.
- **Additional layout and renderer integrations**: Exposing `edge_bundle_controls_native` in high-level Python renderers and expanding optional WebGL / Graphviz integrations.

## Single-Machine Multicore vs. Distributed Computing

::: warning Important Distinction
KernGraph is currently a **single-machine** graph engine. Calling `pagerank(parallel=True, workers=4)`, `closeness_centrality(parallel=True)`, or `betweenness_centrality(parallel=True)` executes **shared-memory multicore parallelism via Rayon** across CPU cores on one host—this is **not** distributed computing across multiple machines.
:::

Similarly, `MmapGraph` reduces heap topology footprint by mapping a `.kg` file read-only from disk, but algorithms still allocate per-vertex working state (`distances`, `parents`, `visited`, `scores`) in RAM rather than performing out-of-core disk-spilling execution.
