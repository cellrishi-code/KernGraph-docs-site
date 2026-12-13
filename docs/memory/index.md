# Memory Architecture

Memory efficiency is a primary design goal of KernGraph. Rather than storing nodes and edges as nested Python dictionaries, KernGraph places topology in compact Rust buffers, defers optional metadata allocation until written, and separates Rust-owned memory accounting from OS process RSS.

## Python Object Overhead vs. KernGraph

In a conventional object-oriented Python graph (such as NetworkX):

- Each node is a key in an outer `dict` pointing to an inner neighbor `dict`, plus a separate node-attribute `dict`.
- Each edge points to an edge-attribute `dict` (allocated even when the graph is unweighted and has no edge attributes).
- Every boxed Python `int` node ID is a heap-allocated `PyObject` (typically 28 bytes on 64-bit CPython) plus hash-table slot overhead and garbage-collector tracking headers.

KernGraph eliminates per-node and per-edge Python object allocations for graph topology:

<MemoryLayoutDiagram />

## Compact 32-bit Identifiers

`kerngraph-core` represents node and edge indices with `#[repr(transparent)]` newtypes over `u32`:

- `NodeId(pub u32)` — 4 bytes (halves topology index footprint compared to 64-bit `usize` or 8-byte pointers).
- `EdgeId(pub u32)` — 4 bytes.
- `NodeId::TOMBSTONE = NodeId(u32::MAX)` — reserves `u32::MAX` as a sentinel for deleted entries in high-degree mutable adjacency vectors, supporting up to `u32::MAX - 1` (`4,294,967,294`) nodes per graph.

## Contiguous CSR Arrays (`CsrGraph`)

Once a graph is converted via `G.to_csr()` or built directly via `CsrGraph.from_edges(...)`, `CsrGraph` stores topology in flat Rust `Vec` allocations:

- `offsets: Vec<usize>` — length $V + 1$ (`8 bytes` per entry on 64-bit targets).
- `destinations: Vec<NodeId>` — length $M$, where $M = E$ for directed graphs and $M = 2E - S$ for undirected graphs ($S$ = number of self-loops). Each entry is `4 bytes`.
- `in_degrees: Option<Vec<u32>>` — allocated (`4 * V` bytes) **only** when `directed == true`; `None` (0 bytes) for undirected graphs because `in_degree == out_degree`.
- `weights: Option<Vec<f64>>` — `None` (0 bytes) for unweighted graphs; `8 * M` bytes when weighted.

### CSR Memory Formulas (64-bit Platforms)

Let $V = \text{num\_nodes}$, $E = \text{num\_edges}$, and $M$ be the total number of directed adjacency entries ($M = E$ directed, $M = 2E - S$ undirected):

$$
\text{node\_storage\_bytes}_{\text{CSR}} =
\begin{cases}
8(V + 1) & \text{if undirected} \\
8(V + 1) + 4V & \text{if directed}
\end{cases}
$$

$$
\text{edge\_topology\_bytes}_{\text{CSR}} = 4M
$$

$$
\text{edge\_properties\_bytes}_{\text{CSR}} =
\begin{cases}
0 & \text{if unweighted} \\
8M & \text{if weighted}
\end{cases}
$$

For an **undirected, unweighted** `CsrGraph` with $V = 100{,}000$ nodes and $E = 500{,}000$ non-loop edges ($M = 1{,}000{,}000$):

- `offsets`: $8 \times 100{,}001 \approx 0.76\text{ MiB}$
- `destinations`: $4 \times 1{,}000{,}000 \approx 3.81\text{ MiB}$
- `weights`: $0\text{ B}$
- **Total topology**: $\approx 4.58\text{ MiB}$ (excluding any `Vec` spare capacity if allocated via `from_mutable` vs exact `from_edges`).

Note: `MemoryReport` measures **actual container `.capacity() * size_of::<T>()`** in bytes, not just `.len()`, so spare vector capacity in `MutableGraph` is accounted for honestly.

## `MutableGraph` Memory & Tombstone Compaction

`MutableGraph` optimizes for incremental mutations:

- `alive: CompactBitset` — $\lceil V / 64 \rceil \times 8$ bytes (1 bit per node slot).
- `out_adj: Vec<Vec<NodeId>>` — outer `Vec` (`24 * V` bytes on 64-bit) plus inner `Vec<NodeId>` allocations (`4 * cap_u` bytes per node).
- `out_degrees: Vec<u32>` (`4 * V` bytes), and `in_degrees: Vec<u32>` (`4 * V` bytes only when directed; `0` bytes when undirected).
- `out_weights: Option<Vec<Vec<f64>>>` — `None` (`0` bytes) until a weight $\neq 1.0$ is inserted.

When removing an edge from a node whose adjacency list length exceeds `TOMBSTONE_THRESHOLD` (`64`), `MutableGraph` overwrites the slot with `NodeId::TOMBSTONE` in $O(1)$ instead of shifting elements (for smaller lists `len <= 64`, it uses `swap_remove`). Calling `G.compact()` strips all tombstones and invokes `shrink_to_fit()` on every adjacency and weight vector, returning:

```python
stats = G.compact()
# {'tombstones_removed': ..., 'bytes_before': ..., 'bytes_after': ...}
```

## Lazy Property Allocation (`TypedPropertyStore`)

`TypedPropertyStore` stores node attributes in typed columnar vectors (`HashMap<String, PropertyColumn>`) where `PropertyColumn` is one of:

- `Int(Vec<Option<i64>>)`
- `Float(Vec<Option<f64>>)`
- `Bool(Vec<Option<bool>>)`
- `Str(Vec<Option<String>>)`

When no properties are set, `TypedPropertyStore::memory_bytes()` returns **0 bytes**. A column vector is allocated only when its property key is first written.

On Python `Graph` and `DiGraph`, Python-side `_node_attrs` and `_edge_attrs` dictionaries are likewise empty (`{}`) until an attribute is explicitly attached to a node or edge. Scalar node attributes (`int`, `float`, `bool`, `str`) are synced automatically into `TypedPropertyStore` so declarative Rust queries work seamlessly on labelled graphs too.

## Zero-Copy NumPy Output (`as_numpy=True`)

In Python, boxing $V$ floating-point or integer scores into a `dict[node, float]` or `list[float]` across the PyO3 FFI boundary can take longer than the Rust computation itself on large graphs.

To eliminate that FFI boxing bottleneck, scoring methods (`pagerank`, `hits`, `degree_centrality`, `closeness_centrality`, `betweenness_centrality`, `eigenvector_centrality`, `katz_centrality`, `harmonic_centrality`, `clustering_coefficients`, `triangles`, `core_number`) accept `as_numpy=True`:

1. Rust writes the dense numeric result vector directly into a single writable `PyByteArray` (`slice_to_py_bytearray`, single raw `memcpy` on little-endian CPUs).
2. Python wraps that buffer in-place via `np.frombuffer(raw, dtype=...)` — returning a writable `numpy.ndarray` with zero per-element Python object allocation.
3. On labelled `Graph` / `DiGraph`, `as_numpy=True` returns `(array, labels)` (or `{'scores': array, 'nodes': labels, ...}` for `pagerank`).

## Optional Edge Weights

Both `MutableGraph` and `CsrGraph` store `Option<...>` for weights:

- Unweighted graphs never allocate weight buffers (`edge_properties_bytes == 0`).
- Calling `add_edge(u, v, weight=None)` or `add_edge(u, v, weight=1.0)` keeps `out_weights` as `None` unless weights have already been materialized.
- As soon as any edge with `abs(weight - 1.0) > f64::EPSILON` is inserted, `ensure_weights()` materializes the weight vectors and backfills `1.0` for existing edges (`f64::NAN` for tombstones).

## Compact Bitsets (`CompactBitset`)

`CompactBitset` packs boolean flags into `Vec<u64>` (64 bits per 8-byte word):

- **Memory**: $\lceil N / 64 \rceil \times 8$ bytes ($0.125\text{ bytes/node}$ — 8× smaller than `Vec<bool>`).
- **Operations**: `get`, `set`, `clear`, `test_and_set` (returns `true` if previously unset), `clear_all` (zeros words without freeing capacity), `count_ones` (uses hardware `popcnt` via `u64::count_ones`), and `iter_ones` (uses `trailing_zeros()` + `word &= word - 1` to skip empty words in $O(1)$ per set bit).

## Reusable Algorithm Workspaces

To avoid repeated heap allocations when running traversals, shortest paths, or centrality across many source nodes, `kerngraph-core` defines four reusable workspace structs in `crates/kerngraph-core/src/workspace/mod.rs`:

| Workspace | Backing Buffers | Formula (bytes, ignoring deque spare slack) | Used By |
| :--- | :--- | :--- | :--- |
| `TraversalWorkspace` | `visited: CompactBitset`, `queue: VecDeque<NodeId>`, `stack: Vec<NodeId>`, `parents: Vec<u32>`, `distances: Vec<u32>` | $\approx 8.125V + \text{queue/stack caps}$ | `bfs_with_workspace`, `dfs_with_workspace`, `unweighted_shortest_path` |
| `ShortestPathWorkspace` | `distances: Vec<f64>`, `parents: Vec<u32>`, `settled: CompactBitset` | $\approx 12.125V$ | `dijkstra_with_workspace` |
| `CentralityWorkspace` | `current: Vec<f64>`, `next: Vec<f64>` | $16V$ | `pagerank_with_workspace` |
| `ComponentWorkspace` | `visited: CompactBitset`, `queue: Vec<NodeId>` | $\approx 0.125V + 4 \cdot \text{queue cap}$ | `connected_components_with_workspace` |

Calling `ws.prepare(num_nodes)` resets bitsets (`clear_all`) and fills vectors in place without freeing or reallocating backing memory once sized.

## `MemoryReport` vs. Process RSS

`G.memory_report()` explicitly separates Rust-owned graph heap allocations, Python-side label/attribute allocations, and OS-level process Resident Set Size (RSS):

```python
rep = C.memory_report()
# {
#   'representation': 'CsrGraph',
#   'num_nodes': 100000,
#   'num_edges': 100000,
#   'node_storage_bytes': 800008,
#   'edge_topology_bytes': 800000,
#   'edge_properties_bytes': 0,
#   'node_attributes_bytes': 0,
#   'workspace_bytes': 0,
#   'total_allocated_bytes': 1600008,
#   'bytes_per_node': 16.00008,
#   'bytes_per_edge': 8.0,
#   'node_labels_bytes': 0,
#   'python_attributes_bytes': 0,
#   'process_rss_bytes': ...
# }
```

| Field | Owner | What It Measures |
| :--- | :--- | :--- |
| `node_storage_bytes` | Rust | `offsets` + `in_degrees` (CSR), `alive` + `out_degrees` + `in_degrees` + outer `out_adj` `Vec` headers (Mutable), or `in_degrees` (Mmap). |
| `edge_topology_bytes` | Rust | `destinations` buffer capacity (CSR) or sum of inner `out_adj[u]` capacities (Mutable). `0` for `MmapGraph` (file-backed). |
| `edge_properties_bytes` | Rust | Edge weight vector capacities (`0` when unweighted or `MmapGraph`). |
| `node_attributes_bytes` | Rust | `TypedPropertyStore` map and column capacities (`0` when unused). |
| `workspace_bytes` | Rust | Workspace memory attached to the report (`0` for standalone graphs). |
| `total_allocated_bytes` | Rust | Sum of the five Rust-owned components above. |
| `node_labels_bytes` | Python | Shallow `sys.getsizeof` estimate of `_label_to_id`, `_id_to_label`, and `_free_ids` (`0` for `IndexedGraph` / unlabelled `CsrGraph`). |
| `python_attributes_bytes` | Python | Shallow estimate of `_node_attrs` and `_edge_attrs` on `Graph` / `DiGraph`. |
| `process_rss_bytes` | OS Process | Total process working set (`psutil`, Win32 `GetProcessMemoryInfo`, or `/proc/self/statm`). Includes Python interpreter, loaded shared libraries, NumPy buffers, and allocator fragmentation—never conflated with graph-owned bytes. |

::: info Why KernGraph avoids generic percentage-savings claims
Actual memory savings relative to another library depend heavily on graph density, whether node IDs are integers or Python strings, whether attributes are attached, and allocator/RSS behavior. Use `G.memory_report()` and `benches/benchmark_python.py` to measure exact figures on your own datasets.
:::
