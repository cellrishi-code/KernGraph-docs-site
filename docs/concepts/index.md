# Core Concepts

This page explains the graph abstractions KernGraph implements and how its dual storage model bridges mutable graph construction with high-throughput read-only analytics.

## What Is a Graph?

A graph $G = (V, E)$ models pairwise relationships between entities:

- **Nodes (vertices)** $V$: discrete entities indexed internally by dense 32-bit unsigned integers `NodeId(u32)` in `0..node_capacity()`.
- **Edges (links)** $E$: connections $(u, v)$ between nodes, optionally carrying an `f64` scalar weight.

KernGraph supports both **simple graphs** (`Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`) and **multigraphs** (`MultiGraph`, `MultiDiGraph`):

- On simple graphs, `MutableGraph` deduplicates parallel edges during bulk insertion (`add_edges_from`) and updates weights in place on `add_edge(u, v, weight)` when `(u, v)` already exists. Self-loops `(u, u)` are permitted and counted once in `edge_count()`.
- On multigraphs (`MultiGraph`, `MultiDiGraph`), `MutableMultiGraph` stores multiple parallel edges between `(u, v)` differentiated by `u32` internal keys mapped to arbitrary hashable Python edge keys (`int`, `str`, etc.).
- **`SubgraphView`**: `G.subgraph_view(filter_node=..., filter_edge=...)` provides a zero-copy lazy filtered view over any simple graph or multigraph without copying topology.

## Directed and Undirected Graphs

- **Undirected (`Graph`, `directed=False`)**: An edge $(u, v)$ is symmetric. Internally, `MutableGraph` and `CsrGraph` store both $(u \to v)$ and $(v \to u)$ adjacency entries (except for self-loops $(u, u)$, which are stored once). `in_degree(u) == out_degree(u) == degree(u)`.
- **Directed (`DiGraph`, `directed=True`)**: An edge $(u \to v)$ is asymmetric. `out_adj` / `offsets` store outgoing edges, while `in_degrees` maintains per-node in-degree counts in `Vec<u32>`. `degree(u)` returns `in_degree(u) + out_degree(u)`.

Algorithms validate directionality explicitly:
- `topological_sort`, `lexicographical_topological_sort`, `dag_longest_path`, `dag_transitive_reduction`, and `condensation` require a directed graph (`GraphError::RequiresDirected`).
- `minimum_spanning_tree`, `bridges`, `articulation_points`, `common_neighbors`, `jaccard_coefficient`, `adamic_adar_index`, `resource_allocation_index`, `preferential_attachment`, `triangles`, and `transitivity` require an undirected graph (`GraphError::RequiresUndirected`).

## Weighted and Unweighted Graphs

- **Unweighted**: Neither `MutableGraph` nor `CsrGraph` allocates weight arrays (`out_weights: None` / `weights: None`). `GraphView::visit_out_neighbors` yields `1.0` as the implicit edge weight at zero memory cost.
- **Weighted**: Weights are `f64` values stored parallel to destination entries. On `MutableGraph`, weight storage is allocated lazily only when a weight $\neq 1.0$ is supplied.

## Nodes and Edges

Internally, KernGraph identifies every node with `NodeId(u32)` and every edge index type with `EdgeId(u32)`:

- Maximum node/edge capacity per graph is `u32::MAX - 1` (`4,294,967,294`), because `u32::MAX` (`0xFFFF_FFFF`) is reserved as `NodeId::TOMBSTONE` / `EdgeId::INVALID`.
- Removing a node in `MutableGraph` clears its bit in the `alive: CompactBitset` and deletes all incident edges; removing an edge in a high-degree adjacency list (`len > 64`) writes `NodeId::TOMBSTONE` in $O(1)$ instead of shifting vector elements, until `compact()` or `to_csr()` purges tombstones.

## Indexed Graphs vs. Labelled Graphs

| Concept | Indexed (`IndexedGraph`, `CsrGraph`, `MmapGraph`) | Labelled (`Graph`, `DiGraph`, `MultiGraph`, `MultiDiGraph`) |
| :--- | :--- | :--- |
| Node identifiers | Contiguous integers `0, 1, ..., N-1` | Any hashable Python object (`str`, `tuple`, `int`, ...) |
| Python label memory | `0` bytes | `_label_to_id` dict + `_id_to_label` list + `_free_ids` |
| Attributes | Typed Rust columns (`set_node_property`) | Lazy Python dicts (`_node_attrs`, `_edge_attrs` / `_multi_edge_attrs`) + scalar auto-sync to Rust columns |
| Bulk edge input | Accepts 1D (`add_edges_from_arrays`) and 2D NumPy arrays via `PyBuffer` | Translates Python labels to `int` IDs before bulk Rust insert (or NumPy factorization for Pandas/Polars/Arrow) |

## Mutable Graph Representation

`MutableGraph` in `kerngraph-core` uses per-node Rust vectors:

- `alive: CompactBitset` — 1 bit per node slot tracking active vs. deleted nodes.
- `out_adj: Vec<Vec<NodeId>>` — outgoing neighbor lists per node.
- `out_weights: Option<Vec<Vec<f64>>>` — lazily allocated parallel weight lists.
- `out_degrees: Vec<u32>` and `in_degrees: Vec<u32>` — $O(1)$ degree lookups even when tombstones exist.
- `node_props: TypedPropertyStore` — lazy columnar storage (`Int`, `Float`, `Bool`, `Str`).

**Why use `MutableGraph`?** It supports incremental `add_node`, `add_edge`, `remove_edge`, `remove_node`, and atomic transactions (`GraphTransaction`). Because each node owns a separate `Vec<NodeId>`, inserting edges does not require rebuilding the entire graph.

**Trade-off:** Per-node `Vec` headers (24 bytes each on 64-bit platforms) and scattered heap allocations reduce cache locality during full-graph traversals compared with CSR.

## Compressed Sparse Row (CSR) Representation

`CsrGraph` flattens all adjacency lists into two contiguous arrays (plus an optional third array for weights):

<CsrLayoutDiagram />

The same example, interactive. Select a node to see which slice of `destinations` holds its neighbours:

<CsrExplorer />

### How CSR Works Internally

1. **`offsets: Vec<usize>`** has length $V + 1$, monotonically non-decreasing, with `offsets[0] == 0` and `offsets[V] == M$ (total directed adjacency entries: $M = E$ for directed graphs, $M = 2E - \text{self\_loops}$ for undirected graphs).
2. **`destinations: Vec<NodeId>`** has length $M$, storing every target node ID contiguously in node-major order.
3. **Neighbor access for node $u$**: The slice `&destinations[offsets[u]..offsets[u + 1]]` contains all out-neighbors of $u$ in $O(1)$ pointer arithmetic, and `out_degree(u) = offsets[u + 1] - offsets[u]`.
4. **Why CSR improves traversal locality**: During BFS, DFS, PageRank, or query scans, consecutive neighbors of $u$ sit in the same CPU cache line (`64` bytes holds `16` consecutive `NodeId(u32)` values), eliminating pointer chasing across separate per-node heap allocations.
5. **Trade-offs**: `CsrGraph` is **immutable**. Adding or removing a single edge would require shifting all subsequent entries in `destinations` and updating every downstream entry in `offsets`. Use `MutableGraph` for edits and `CsrGraph` for read-heavy analytics.

## Graph Conversion

- **Mutable → CSR**: `G.to_csr()` calls `CsrGraph::from_mutable(&self)`, stripping any `NodeId::TOMBSTONE` entries, packing contiguous `offsets` and `destinations`, and cloning `TypedPropertyStore` (plus Python label maps on `Graph`/`DiGraph`).
- **CSR → Labelled**: `C.to_labelled()` and `M.to_labelled()` materialize a `CsrGraph` or `MmapGraph` back into a mutable `Graph` or `DiGraph` using stored labels.
- **Labelled → Indexed**: `G.to_indexed()` returns `(IndexedGraph, labels)` for maximum algorithm throughput without dictionary lookups.
- **Edge list / CSR arrays → CSR directly**: `CsrGraph.from_edges(num_nodes, edges, directed=False, weights=None)` and `CsrGraph.from_csr_arrays(num_nodes, offsets, destinations, directed=False, weights=None)` build a `CsrGraph` without allocating intermediate `Vec<Vec<NodeId>>` buffers.
- **Directed ↔ Undirected & Reverse**: `G.to_directed()`, `G.to_undirected()`, and `G.reverse()` transform graph orientation in Rust/Python.
- **NumPy export**: `C.to_csr_arrays()` exports `(offsets, destinations, weights)` as NumPy arrays; `G.to_edge_array()` exports `(E, 2)` `uint32` edges; `as_numpy=True` on vector analytics returns writable `np.ndarray`s directly from Rust byte buffers.

## Memory-Efficient Storage Summary

All graph representations implement the Rust `GraphView` trait. Algorithms never convert or copy a graph into another format just to run—BFS, Dijkstra, PageRank, queries, and layouts operate directly over `MutableGraph`, `CsrGraph`, or `MmapCsrGraph`. See [Memory Architecture](/memory/) for exact byte formulas and `MemoryReport` accounting.
