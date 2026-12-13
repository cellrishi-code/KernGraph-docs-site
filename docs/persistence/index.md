# Persistence and Transactions

`kerngraph-storage` provides versioned binary `.kg` snapshots with IEEE CRC32 validation, read-only memory-mapped CSR loading (`MmapGraph`), and single-process atomic transactions with optional Write-Ahead Logging (WAL).

## Binary `.kg` Format (Version 1)

<KgFormatDiagram />

### 48-Byte Little-Endian Header

Every `.kg` file begins with a fixed 48-byte little-endian header:

| Byte Range | Size | Field | Meaning |
| :--- | :--- | :--- | :--- |
| `0..8` | 8 B | `magic` | ASCII `"KERNGRPH"` (`KG_MAGIC`) |
| `8..12` | 4 B | `version` | Format version `u32` (currently `1` / `KG_VERSION`) |
| `12..16` | 4 B | `flags` | Bitmask: `1<<0` directed, `1<<1` weighted, `1<<2` CSR origin, `1<<3` has_labels, `1<<4` has_node_props, `1<<5` has_alive_mask, `1<<6` multigraph (`FLAG_MULTIGRAPH`) |
| `16..24` | 8 B | `num_nodes` | Node capacity `u64` |
| `24..32` | 8 B | `num_edges` | Logical edge count `u64` |
| `32..40` | 8 B | `metadata_len` | Byte length of UTF-8 JSON metadata string `u64` |
| `40..44` | 4 B | `payload_crc32` | IEEE 802.3 CRC32 of all bytes from offset `48` to EOF |
| `44..48` | 4 B | `header_crc32` | IEEE 802.3 CRC32 of header bytes `0..44` |

### 8-Byte Aligned Payload Layout

Following the 48-byte header, payload sections are written in order with zero-padding to 8-byte boundaries where needed for memory-mapped alignment:

1. **Metadata**: UTF-8 JSON string (e.g., `{"format":"kerngraph","version":1,"directed":false,"nodes":...,"edges":...,"policy":"strict"}`), padded to an 8-byte boundary.
2. **CSR `offsets`**: `(num_nodes + 1)` little-endian `u64` entries (always 8-byte aligned).
3. **CSR `destinations`**: `total_adj` little-endian `u32` `NodeId` entries, padded to an 8-byte boundary.
4. **Optional `weights`**: When `FLAG_WEIGHTED` is set, `total_adj` little-endian `f64` entries (8-byte aligned).
5. **Optional `alive_mask`**: When `FLAG_HAS_ALIVE_MASK` is set (saved from `MutableGraph`), bit length (`u64`), word count (`u64`), and `u64` bitset words.
6. **Optional `node_props`**: When `FLAG_HAS_NODE_PROPS` is set, deterministic sorted `TypedPropertyStore` columns (`Int`, `Float`, `Bool`, `Str`).
7. **Optional `labels_blob`**: When `FLAG_HAS_LABELS` is set, byte length (`u64`) followed by UTF-8 JSON array of `_id_to_label`.

## Validation & CRC32 Checksums

Both `header_crc32` and `payload_crc32` are computed using a pure-Rust IEEE 802.3 CRC32 implementation (`0xEDB88320` polynomial) in `crates/kerngraph-storage/src/checksum.rs`.

On load:
- `parse_header` rejects files shorter than 48 bytes (`Truncated`), wrong magic (`InvalidMagic`), mismatched `header_crc32` (`ChecksumMismatch`), or unsupported version (`UnsupportedVersion`).
- `decode_snapshot` validates `payload_crc32` before parsing any offsets, destinations, weights, properties, or labels.
- `CsrGraph::from_parts` validates `offsets.len() == num_nodes + 1`, `offsets[0] == 0`, monotonic non-decreasing offsets, `offsets.last() == destinations.len()`, matching weights length, and all destination IDs `< num_nodes`.

In Python, checksum failures, invalid magic, or truncated files raise `ValueError`; OS I/O failures raise `OSError` (`IOError`).

## Saving and Loading

`save()` writes atomically via `write_atomic`: it writes to a temporary sibling file (`.<filename>.tmp`), flushes, calls `sync_all()` (`fsync`), and atomically renames over the target path.

```python
import kerngraph as kg

g = kg.Graph()
g.add_edges_from([("u0", "u1", 2.5), ("u1", "u2", 1.5), ("u3", "u4", 3.0)])

# Save mutable graph with JSON labels
g.save("net.kg", label_policy="strict")

# Load back (restores kg.Graph because FLAG_CSR is unset and labels are present)
loaded = kg.load("net.kg")
assert isinstance(loaded, kg.Graph)

# Save CSR snapshot
g.to_csr().save("net_csr.kg")
loaded_csr = kg.load("net_csr.kg")
assert isinstance(loaded_csr, kg.CsrGraph)
```

### `label_policy` Options, Metadata v2 (`__kg_meta_v2__`) & MultiGraph Persistence

- `"strict"` (default): Serializes `_id_to_label` (including tuples via `__kg_tuple__` encoding) and—when present—the `__kg_meta_v2__` envelope containing `graph_attrs` (`G.graph`), `node_attrs`, `edge_attrs`, plus multigraph `multi_edge_attrs` and `multi_key_map` (preserving arbitrary string/int edge keys) as JSON UTF-8. Non-JSON-serializable custom Python objects raise `TypeError` on `save()`. On `load()`, labels, edge keys, and all graph/node/edge attributes are restored into `Graph`, `DiGraph`, `MultiGraph`, `MultiDiGraph`, or labelled `CsrGraph`.
- `"omit"`: Omits Python node labels and Python attribute dicts from the `.kg` file (or ignores stored labels on `load()`). Topology and `TypedPropertyStore` are still saved/loaded, restoring an `IndexedGraph` (for mutable simple snapshots), integer-labelled `MultiGraph` / `MultiDiGraph` (when `FLAG_MULTIGRAPH` is set), or unlabelled `CsrGraph`.

```python
g = kg.DiGraph(project="kerngraph")
g.add_node((0, 0), kind="origin")
g.add_edge((0, 0), (0, 1), weight=2.5, label="step")
g.save("labelled.kg")

restored = kg.load("labelled.kg")
assert restored.graph["project"] == "kerngraph"
assert restored.nodes[(0, 0)]["kind"] == "origin"
assert restored.edges[(0, 0), (0, 1)]["label"] == "step"

# MultiGraph / MultiDiGraph round-trip preserving string edge keys & attrs
mg = kg.MultiGraph(name="routes")
mg.add_edge("a", "b", key="rail", weight=2.0)
mg.add_edge("a", "b", key="air", weight=5.0, carrier="k9")
mg.save("multi.kg")
mg_restored = kg.load("multi.kg")
assert isinstance(mg_restored, kg.MultiGraph)
assert mg_restored.edges["a", "b", "air"]["carrier"] == "k9"
```

## Memory-Mapped Loading (`mmap=True`)

Pass `mmap=True` to `kg.load()` to map a `.kg` file read-only using `memmap2::Mmap`:

```python
mm = kg.load("labelled.kg", mmap=True, verify_checksum=True)
assert isinstance(mm, kg.MmapGraph)
print("Mapped file bytes:", mm.mapped_bytes)
print("Zero-copy aligned:", mm.is_zero_copy_aligned)
print("Stored labels:", mm.labels)
print("Components:", len(mm.connected_components()))
g_copy = mm.to_labelled()  # Materialize back into Graph / DiGraph
```

How `MmapCsrGraph` works:
- Always validates the 48-byte header CRC32, offset monotonicity, and destination bounds.
- When `verify_checksum=True` (default), verifies the full payload CRC32 before returning; pass `verify_checksum=False` for faster opening of trusted files.
- On little-endian CPUs, if the base mapped pointer plus `offsets_start` / `dests_start` / `weights_start` satisfies Rust alignment (`is_zero_copy_aligned == True`), `out_neighbors_slice` casts mapped bytes directly to `&[NodeId]` and `&[f64]` with zero heap copy of edge topology (`edge_topology_bytes == 0` in `memory_report()`).

### Explicit Mmap Capabilities & Limitations

1. **Read-only**: `MmapGraph` implements `_IndexedAlgorithmsMixin` (analytics, queries, layouts) and has no mutation methods.
2. **Label decoding & materialization**: When a `.kg` file includes `labels_blob`, `MmapGraph` exposes `.labels` and `.to_labelled()` to materialize a mutable `Graph` or `DiGraph`.
3. **Not out-of-core execution**: Memory mapping keeps the static CSR topology in OS virtual memory pages rather than Rust heap `Vec`s, **but graph algorithms still allocate working arrays (`distances`, `parents`, `visited`, `scores`) in RAM**. A 100M-node BFS or PageRank still requires RAM proportional to $V$ for algorithm state.
4. **No `TypedPropertyStore` decoding in mmap**: `MmapGraph` operates on integer node IDs `0..node_capacity()` and reports `node_attributes_bytes: 0`. (Directed `MmapGraph` allocates a `Vec<u32>` of size $4V$ for `in_degrees`.)
5. **External modification precondition**: Modifying or truncating a `.kg` file on disk while it is mapped by `MmapGraph` violates standard OS `mmap` safety assumptions.

## Atomic Transactions and Write-Ahead Logging (WAL)

Mutable graphs (`Graph`, `DiGraph`, `IndexedGraph`) support atomic in-memory transactions with optional WAL persistence:

```python
import kerngraph as kg

g = kg.Graph()
g.add_edge("a", "b")

# Rolled back automatically on exception
try:
    with g.transaction() as tx:
        tx.add_edge("b", "c")
        raise RuntimeError("abort")
except RuntimeError:
    pass

assert not g.has_node("c")  # Graph is untouched

# Committed with WAL frame and node/edge attributes
with g.transaction(wal_path="graph.wal") as tx:
    tx.add_node("b", role="relay")
    tx.add_edge("b", "c", weight=2.5, kind="fiber")
    tx.add_edge("c", "d")
    tx.set_node_attrs("c", role="leaf")
```

### How Commit and Recovery Work

1. **Staged snapshot validation & attribute sync**: `GraphTransaction::commit` clones the Rust `MutableGraph`, applies all queued `GraphOp`s (`AddNode`, `AddEdge`, `RemoveEdge`, `RemoveNode`, `SetNodeProperty`) to the clone, and aborts without touching the live graph if any operation fails (e.g., removing a non-existent edge). On labelled `Graph` / `DiGraph`, Python's `_label_to_id`, `_id_to_label`, `_node_attrs`, and `_edge_attrs` tables (including cleanup for `remove_node` and `remove_edge`) are updated **only after** the Rust commit succeeds.
2. **WAL frame format (`KGWL`)**: If `wal_path` is provided, `commit()` appends a binary frame before replacing `*self.graph = staged`:
   - `4 B`: magic `"KGWL"`
   - `4 B`: payload length (`u32` LE)
   - `4 B`: payload CRC32 (`u32` LE)
   - `N B`: encoded operations
   followed by `flush()` and `sync_all()` (`fsync`).
3. **Crash recovery (`replay_wal`)**: `idx.replay_wal("graph.wal")` reads frames sequentially onto an `IndexedGraph` (using staged snapshot validation per frame) and **stops cleanly** without failing if a trailing frame is truncated or fails its CRC32 check (e.g., after a crash mid-write).

### Persistence & Transaction Limitations (Honest Scope)

- **Single-process scope**: `GraphTransaction` and WAL provide **single-process atomic in-memory commits and crash-safe WAL frame replay**. KernGraph is **not** a multi-process ACID database—there is no cross-process locking, MVCC isolation, or concurrent multi-writer coordination.
- **Full graph clone on commit**: Because `commit()` validates operations against `self.graph.clone()`, each non-empty commit temporarily requires memory for a second copy of the `MutableGraph`.
- **Labelled WAL replay**: `replay_wal` is exposed on `IndexedGraph` (operating on integer `NodeId`s recorded in the WAL); `Graph` / `DiGraph` Python label tables are not persisted inside WAL frames.

## Text & Exchange Formats (GraphML, GEXF, GML, Pajek, EdgeList, CSV, JSON)

Beyond binary `.kg` snapshots, KernGraph provides native Rust and attribute-aware Python readers/writers:

- **GraphML**: `kg.write_graphml(G, path)` / `kg.read_graphml(path, nodetype=None)` — uses a fast Rust path when no extra attributes are present and preserves typed `int`/`long`/`float`/`double`/`boolean`/`string` node and edge attributes automatically.
- **GEXF 1.2**: `kg.write_gexf(G, path)` / `kg.read_gexf(path, nodetype=None)` — fast Rust writer (`export_gexf`) when no extra attributes are present; attribute-preserving XML writer/reader for `Graph` and `DiGraph`.
- **GML**: `kg.write_gml(G, path)` / `kg.read_gml(path, label="label")` — supports `Graph`, `DiGraph`, `MultiGraph`, and `MultiDiGraph` with node/edge attributes and NetworkX compatibility.
- **Pajek (`.net`)**: `kg.write_pajek(G, path)` / `kg.read_pajek(path, nodetype=None)` — backed by Rust `export_pajek` and `import_pajek_native`.
- **Node-Link JSON Dicts**: `kg.node_link_data(G, edges="links")` / `kg.node_link_graph(data, directed=None, multigraph=None)` — serializes and reconstructs `Graph`, `DiGraph`, `MultiGraph`, and `MultiDiGraph` with full NetworkX `node_link_graph` interoperability.
- **EdgeList**: `kg.write_edgelist(G, path, data=True)` / `kg.read_edgelist(path, directed=False, nodetype=None, as_labelled=True)` — whitespace-delimited `u v [weight]` files skipping `#` comments.
- **CSV**: `G.to_csv(path, header=True)` / `kg.from_csv(path, directed=False, has_header=True, as_labelled=None)` — fast Rust integer ingestion with automatic labelled string fallback.
- **JSON**: `G.to_json(path)` / `kg.from_json(path)` — numeric CSR fast path or node-link JSON preserving `directed`, `graph` metadata, tuple labels, `node_attrs`, and `edge_attrs`.

```python
import kerngraph as kg

D = kg.DiGraph(project="kerngraph")
D.add_node("alice", role="lead")
D.add_edge("alice", "bob", weight=2.5, rel="mentor")

# Node-link dict round-trip
nl = kg.node_link_data(D)
D_nl = kg.node_link_graph(nl)

# GEXF, GML, and Pajek round-trips
kg.write_gexf(D, "team.gexf")
D_gexf = kg.read_gexf("team.gexf")

kg.write_gml(D, "team.gml")
D_gml = kg.read_gml("team.gml")

kg.write_pajek(D, "team.net")
D_pajek = kg.read_pajek("team.net")
```
