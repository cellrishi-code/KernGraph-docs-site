# Roadmap & Limitations

This page documents the current state of KernGraph `v0.3.0` accurately, separating what is fully implemented and tested today from scoped capabilities and planned future work.

## Feature Status Matrix

### Implemented & Tested (`v0.3.0`)

- **Core Rust Storage (`kerngraph-core`)**: `NodeId(u32)`, `EdgeId(u32)`, `MutableGraph` with tombstone deletion and `compact()`, `CsrGraph` (`from_mutable`, `from_edges`, `from_csr_arrays`, `reverse_csr`), `CompactBitset`, lazy `TypedPropertyStore`, reusable algorithm workspaces, `GraphView` trait, and `MemoryReport`.
- **Algorithms (60+ functions across 11 Rust modules)**:
  - *Traversal & Paths*: BFS (`bfs`, `bfs_edges`), iterative DFS (`dfs`, `dfs_edges`), bidirectional BFS (`shortest_path`), Dijkstra (`dijkstra`, `dijkstra_path`), Bellman-Ford (with negative-cycle detection), `has_path`, `shortest_path_length`, `all_pairs_shortest_path_length`, Yen’s `k_shortest_paths`, `all_simple_paths`, `diameter`, `radius`, `average_shortest_path_length`, and Rust `astar_path` / `eccentricities`.
  - *Centrality & Link Analysis*: PageRank (sequential & Rayon parallel, weighted & personalized), HITS (`hits`), `eigenvector_centrality`, `katz_centrality`, `degree_centrality`, `closeness_centrality` (seq & Rayon), `harmonic_centrality` (seq & Rayon), Brandes `betweenness_centrality` (unweighted/weighted, seq & Rayon), and `edge_betweenness_centrality` (seq & Rayon).
  - *Connectivity, Communities & Flows*: `connected_components` (seq & Rayon), `weakly_connected_components`, `strongly_connected_components`, `louvain_communities`, `label_propagation_communities`, Dinic `maximum_flow_value` / `max_flow`, `minimum_cut`, and Hopcroft-Karp `bipartite_maximum_matching`.
  - *Link Prediction & Similarity*: `common_neighbors`, `jaccard_coefficient`, `adamic_adar_index`, `resource_allocation_index`, and `preferential_attachment`.
  - *Trees, DAGs, Coloring & Structure*: Kruskal & Prim `minimum_spanning_tree`, `topological_sort`, `lexicographical_topological_sort`, `has_cycle`, `is_directed_acyclic_graph`, `ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `condensation`, `greedy_color`, `core_number`, `triangles`, `total_triangles`, `transitivity`, `density`, `clustering_coefficients`, `average_clustering`, `is_bipartite`, `bridges`, `articulation_points`, `is_tree`, `is_forest`, `is_eulerian`, `has_eulerian_path`, `eulerian_circuit`, `subgraph`, and `ego_graph`.
  - *Generators & Operators*: 11 pure-Rust generators (`complete_graph`, `cycle_graph`, `path_graph`, `star_graph`, `grid_2d_graph`, `erdos_renyi_graph`, `gnm_random_graph`, `barabasi_albert_graph`, `watts_strogatz_graph`, `stochastic_block_model`, `karate_club_graph`) and operators (`compose`, `union`, `intersection`, `disjoint_union`, `complement`, `reverse`, `relabel_nodes`).
- **Persistence & Transactions (`kerngraph-storage`)**: `.kg` v1 binary snapshots with header & payload IEEE CRC32 validation, `__kg_meta_v2__` persistence for tuple labels, `G.graph`, `node_attrs`, and `edge_attrs`, atomic writes, `MmapCsrGraph` read-only memory mapping (with `.labels` and `.to_labelled()`), `GraphTransaction` staged atomic commits with attribute/deletion tracking, optional `KGWL` WAL with `replay_wal`, plus native/labelled CSV, JSON, EdgeList, and GraphML I/O.
- **Query Engine (`kerngraph-query`)**: Immutable fluent `G.query()` over `nodes`, `edges`, `neighbors`, and `shortest_path`; scalar node-attribute auto-sync on `Graph`/`DiGraph`; field/type validation; `IndexedNodeLookup`, `FullNodeScan`, and `early_stop_limit` planning; ordering; streaming aggregations (`count`, `sum`, `min`, `max`, `mean`); induced `CsrGraph` extraction; and `.to_pandas()` / `.to_polars()` / `.to_arrow()` exports.
- **Visualization (`kerngraph-viz`)**: Pure-Rust `force` / `fruchterman_reingold` (exact + spatial-grid approximation), `spring`, `circular`, `spectral`, `hierarchical`, and `community` layouts; degree/snowball/uniform sampling; community aggregation; LOD selection; edge bundling midpoint controls; interactive HTML5 canvas explorer (search, tooltips, focus highlight, directed arrows); and optional `plotly`, `matplotlib`, and `graphviz` outputs.
- **Python API, Live Views & Interop (`kerngraph-python`, `python/kerngraph/`)**: `Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`, `GraphProtocol`, `py.typed` + `_kerngraph.pyi` stubs, live `NodeView`/`EdgeView`/`AdjacencyView`/`DegreeView` proxies, NumPy `PyBuffer` 1D/2D ingestion & `as_numpy=True` zero-copy byte-buffer outputs, Pandas/Polars/PyArrow/SciPy Sparse adapters, `kerngraph.compat` NetworkX helpers, and `kg.show_versions()`.

### Partial or Scoped Functionality

- **Logical `OR` / `NOT` in Python `QueryBuilder`**: `kerngraph-query`'s Rust `Predicate` AST includes `And`, `Or`, and `Not` variants, while Python's `QueryBuilder.where(**predicates)` currently constructs conjunctions (`And`).
- **Compiled query plan caching across Python boundary**: `QueryBuilder.compile()` returns a reusable `CompiledQuery` object in Python that skips re-parsing kwargs, while Rust `execute_query` currently calls `compile_query` per invocation rather than holding an opaque `PyCompiledQuery` Rust handle.
- **`MmapGraph` typed property decoding**: `MmapGraph` decodes stored `labels_blob` (`mm.labels`, `mm.to_labelled()`) and maps static CSR topology read-only, while `TypedPropertyStore` queries over `MmapGraph` report `node_attributes_bytes: 0`.
- **Single-process transactions**: `GraphTransaction` and WAL provide single-process atomic commits (using a full `MutableGraph` clone on commit) and crash-safe WAL frame replay on `IndexedGraph`. Multi-process ACID locking/isolation is **not** implemented.
- **MultiGraph / MultiDiGraph**: Parallel edges are deduplicated in `MutableGraph`; `kerngraph.compat.from_networkx` raises `TypeError` for NetworkX `MultiGraph` and `MultiDiGraph`.
- **Edge bundling in Python**: `edge_bundle_controls_native` is compiled into `_kerngraph` and tested in Rust, while the default high-level `visualize_graph()` renderers draw straight line segments.

### Planned / Future Work

- **`kerngraph-distributed` (not implemented)**: Multi-machine graph partitioning, cross-partition communication, and distributed graph algorithms are **not implemented**. Currently, `kerngraph-core` only isolates a lightweight `PartitionMetadata` struct (vertex ownership and `count_cut_edges`) outside `MutableGraph` as a foundation for future work.
- **Additional layout and renderer integrations**: Exposing `edge_bundle_controls_native` in high-level Python renderers and expanding optional WebGL / Graphviz integrations.

## Single-Machine Multicore vs. Distributed Computing

::: warning Important Distinction
KernGraph is currently a **single-machine** graph engine. Calling `pagerank(parallel=True, workers=4)`, `closeness_centrality(parallel=True)`, `betweenness_centrality(parallel=True)`, `edge_betweenness_centrality(parallel=True)`, `harmonic_centrality(parallel=True)`, `connected_components(parallel=True)`, or `clustering_coefficients(parallel=True)` executes **shared-memory multicore parallelism via Rayon** across CPU cores on one host—this is **not** distributed computing across multiple machines.
:::

Similarly, `MmapGraph` reduces heap topology footprint by mapping a `.kg` file read-only from disk, but algorithms still allocate per-vertex working state (`distances`, `parents`, `visited`, `scores`) in RAM rather than performing out-of-core disk-spilling execution.
