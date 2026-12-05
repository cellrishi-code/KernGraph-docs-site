# Graph Types, Node Labels, Weights, and I/O

## Choosing a Graph Type

KernGraph provides five public graph classes in the top-level `kerngraph` namespace. All five share the core analytics, query, memory reporting, and layout interface.

| Class | Direction | Node IDs | Mutability | Backing Store | Best Used For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `kg.Graph` | Undirected | Arbitrary hashable Python objects | Mutable | Rust `MutableGraph` + Python label maps | NetworkX-style workflows with string/tuple node IDs |
| `kg.DiGraph` | Directed | Arbitrary hashable Python objects | Mutable | Rust `MutableGraph` + Python label maps | Directed workflows, DAGs, citation/dependency graphs |
| `kg.IndexedGraph` | Configurable (`directed=bool`) | Contiguous `int` (`0..num_nodes`) | Mutable | Rust `MutableGraph` (zero Python label dicts) | Large integer-indexed graphs during construction |
| `kg.CsrGraph` | Configurable | Contiguous `int` (or mapped labels via `.to_csr()`) | Immutable | Rust `CsrGraph` (`offsets` + `destinations`) | Read-heavy analytics, traversals, queries, PageRank |
| `kg.MmapGraph` | Configurable | Contiguous `int` (`0..num_nodes`) | Read-only | `memmap2::Mmap` over `.kg` file | Opening static `.kg` snapshots with minimal heap allocation |

## Working with Node Labels

### Labelled Graphs (`Graph`, `DiGraph`)

`Graph` and `DiGraph` accept any hashable Python object as a node label (strings, integers, tuples, etc.):

```python
import kerngraph as kg

G = kg.Graph()
G.add_node("gateway", region="us-east")
G.add_edge("gateway", "worker-1")
G.add_edges_from([("worker-1", "db-1"), ("worker-1", "cache-1")])

print("gateway" in G)           # True
print(G.node_attrs("gateway"))  # {'region': 'us-east'}
print(G.neighbors("worker-1"))  # ['gateway', 'db-1', 'cache-1']
```

Internally, `_LabelledGraph` maintains `_label_to_id: dict[Any, int]`, `_id_to_label: list[Any]`, and `_free_ids: list[int]`. When you call an algorithm like `G.pagerank()` or `G.bfs("gateway")`, KernGraph converts the source label once, executes the algorithm purely in Rust over `NodeId(u32)` indices, and translates the result back into Python labels.

### Typed Rust Node Properties on `IndexedGraph`

`IndexedGraph` does not allocate Python attribute dictionaries. Instead, it exposes the Rust `TypedPropertyStore` (`int`, `float`, `bool`, or `str` columns allocated lazily per key):

```python
idx = kg.IndexedGraph(num_nodes=3, directed=False)
idx.add_edges_from([(0, 1), (1, 2)])
idx.set_node_property(0, "role", "seed")
idx.set_node_property(0, "score", 9.5)

print(idx.get_node_property(0, "role"))   # 'seed'
print(idx.get_node_property(1, "role"))   # None
```

::: warning Type consistency per column
In `TypedPropertyStore`, the first value written for a property key fixes the column's Rust type (`Int`, `Float`, `Bool`, or `Str`), though an `Int` can be written into an existing `Float` column. Mixing incompatible types (e.g., writing `"abc"` into an `Int` column) raises `ValueError`.
:::

### Converting Mutable Graphs to CSR

Once construction finishes, convert any `Graph`, `DiGraph`, or `IndexedGraph` to a `CsrGraph`:

```python
C = G.to_csr()
# Labelled Graph.to_csr() preserves label mappings for queries and reverse()
```

## Working with Weighted Graphs

Edge weights are **allocated lazily**. An unweighted graph sets `out_weights: None` (mutable) or `weights: None` (CSR), consuming **0 bytes** for edge weights. As soon as any edge is added with a weight other than `1.0`, Rust allocates weight storage and backfills `1.0` for previously inserted edges.

```python
import kerngraph as kg

G = kg.DiGraph()
G.add_edge("A", "B", weight=2.5)
G.add_edges_from([
    ("B", "C", 1.5),
    ("A", "C", 10.0),
    ("C", "D", {"weight": 3.0, "kind": "fiber"}),
])

print(G.edge_weight("A", "B"))       # 2.5
print(G.edge_attrs("C", "D"))        # {'kind': 'fiber'}
print(G.dijkstra("A", "D"))          # {'distance': 7.0, 'path': ['A', 'B', 'C', 'D']}
print(G.edges(weights=True))
```

Notes on weights:
- `add_edge(u, v, weight=...)` updates the weight if edge `(u, v)` already exists.
- `dijkstra` and weighted `betweenness_centrality` clamp negative weights with `.max(0.0)`. Use `bellman_ford(source)` when edges may have negative weights; it raises `ValueError` if a reachable negative-weight cycle exists.

## Saving and Loading Graphs

KernGraph persists graphs in the versioned `.kg` binary format with IEEE CRC32 header and payload checksums:

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("u0", "u1", 2.0), ("u1", "u2", 3.5)])

# Atomic write via temporary sibling file + fsync + rename
G.save("network.kg")

# Load back into memory (verifies header & payload CRC32)
loaded = kg.load("network.kg")
assert isinstance(loaded, kg.Graph)

# Save CSR snapshot and open zero-copy read-only mmap
G.to_csr().save("network_csr.kg")
M = kg.load("network_csr.kg", mmap=True)
assert isinstance(M, kg.MmapGraph)
```

For custom non-JSON-serializable Python node objects (such as custom class instances), `save(..., label_policy="strict")` raises `TypeError`. Pass `label_policy="omit"` to persist the topology and typed Rust properties without Python labels; reloading returns an `IndexedGraph` (or `CsrGraph` if saved from CSR).

## Common Errors and Troubleshooting

| Symptom / Exception | Cause | Resolution |
| :--- | :--- | :--- |
| `TypeError: Node labels must be JSON-serializable under label_policy='strict'` | Node labels in `Graph`/`DiGraph` include custom Python objects | Convert labels to `str`/`int`/`list` or call `G.save(path, label_policy="omit")`. |
| `KeyError: Node ... not in graph` | Querying or running traversal from a missing node label or removed `NodeId` | Verify membership with `node in G` or `G.has_node(node)`. |
| `ValueError: graph contains a cycle; topological sort is undefined` | Calling `topological_sort()` on a cyclic `DiGraph` | Check `G.has_cycle()` first, or inspect `strongly_connected_components()`. |
| `ValueError: operation requires a directed graph` / `undirected graph` | Calling `topological_sort()` on undirected graph, or `bridges()`/`articulation_points()`/`minimum_spanning_tree()` on directed graph | Use `DiGraph` / `directed=True` for DAGs, or `Graph` / `directed=False` for undirected structure algorithms. |
| `ValueError: checksum mismatch` or `invalid .kg file magic header` | Corrupted, truncated, or non-`.kg` file passed to `kg.load()` | Re-export the snapshot from source; verify disk writes completed cleanly. |
| `ImportError: NumPy/NetworkX/Plotly/Matplotlib is required...` | Optional dependency not installed | Install the corresponding extra, e.g., `pip install "kerngraph[numpy,compat]"`. |
| `cargo test --workspace` fails with `error: no Python 3.x interpreter found` | Running Cargo outside an activated Python virtual environment | Activate `.venv` or set `PYO3_PYTHON` to your Python 3.10+ executable before running `cargo test --workspace`. |
