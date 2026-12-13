# Graph Types, Live Views, Weights, and I/O

## Choosing a Graph Type

KernGraph provides seven public graph classes (`Graph`, `DiGraph`, `MultiGraph`, `MultiDiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`) plus the zero-copy `SubgraphView` wrapper in the top-level `kerngraph` namespace. All core graph classes implement the runtime-checkable `kg.GraphProtocol` and share the analytics, query, memory reporting, and layout interface.

| Class | Direction | Node IDs | Mutability | Backing Store | Best Used For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `kg.Graph` | Undirected | Arbitrary hashable Python objects | Mutable | Rust `MutableGraph` + Python label maps | NetworkX-style workflows with string/tuple node IDs & live views |
| `kg.DiGraph` | Directed | Arbitrary hashable Python objects | Mutable | Rust `MutableGraph` + Python label maps | Directed workflows, DAGs, flows, citation/dependency graphs |
| `kg.MultiGraph` | Undirected | Arbitrary hashable Python objects | Mutable (parallel edges) | Rust `MutableMultiGraph` + Python label/key maps | Multigraphs with parallel edges keyed by ints, strings, or hashable keys |
| `kg.MultiDiGraph` | Directed | Arbitrary hashable Python objects | Mutable (parallel edges) | Rust `MutableMultiGraph` + Python label/key maps | Directed multigraphs (e.g., transport/transaction networks with parallel edges) |
| `kg.IndexedGraph` | Configurable (`directed=bool`) | Contiguous `int` (`0..num_nodes`) | Mutable | Rust `MutableGraph` (zero Python label dicts) | Large integer-indexed graphs, array ingestion, ETL |
| `kg.CsrGraph` | Configurable | Contiguous `int` (or mapped labels via `.to_csr()`) | Immutable | Rust `CsrGraph` (`offsets` + `destinations`) | Read-heavy analytics, traversals, queries, SciPy CSR bridge |
| `kg.MmapGraph` | Configurable | Contiguous `int` (or `.labels` from `.kg`) | Read-only | `memmap2::Mmap` over `.kg` file | Opening static `.kg` snapshots with minimal heap allocation |
| `kg.SubgraphView` | Mirrors base graph | Mirrors base graph | Zero-copy filtered view | Delegates to base graph (`0` extra bytes) | Dynamic node/edge predicate filtering via `G.subgraph_view(...)` |

## Constructors & Graph-Level Metadata

`Graph` and `DiGraph` accept optional `incoming_graph_data` (an edge iterable, an adjacency `dict`, or another graph) plus arbitrary keyword arguments stored in `G.graph`:

```python
import kerngraph as kg

# From an edge list + graph metadata
g1 = kg.Graph([(1, 2), (2, 3)], name="line", version=1)
print(g1.graph)  # {'name': 'line', 'version': 1}

# From a dict-of-dicts adjacency structure
g2 = kg.DiGraph({"s": {"t": {"weight": 4.0, "kind": "fiber"}}})
print(g2.edge_weight("s", "t"), g2.edges["s", "t"]["kind"])  # 4.0 fiber

# Copy-construct from another graph (copies nodes, edges, attrs, and G.graph)
g3 = kg.Graph(g1)
```

## Live NetworkX-Compatible Views

All graph classes expose lightweight lazy views (`python/kerngraph/views.py`) backed directly by Rust storage. On `Graph` and `DiGraph`, `G.nodes[u]` and `G.edges[u, v]` (as well as `G[u][v]`) return **live mutable attribute proxies** (`_NodeAttrProxy` / `_EdgeAttrProxy`):

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("a", "b", 1.5), ("b", "c", 2.0), ("c", "d", 3.0)])
G.add_node("a", role="engineer")

# Live node attribute mutation (also synced into Rust TypedPropertyStore for queries!)
G.nodes["a"]["role"] = "lead"
G.nodes["a"]["level"] = 4
del G.nodes["a"]["level"]

# Live edge attribute & weight mutation via G.edges[u, v] or G[u][v]
G.edges["a", "b"]["color"] = "blue"
G["a"]["b"]["weight"] = 9.5
print(G.edge_weight("a", "b"))     # 9.5
print(G.edges("a", data=True))     # [('a', 'b', {'color': 'blue', 'weight': 9.5})]

# Fast nbunch edge filtering + degree views
print(G.edges(["a", "d"]))
print(G.degree("b"), G.degree["b"], list(G.degree(["a", "b"])))
```

For directed graphs (`DiGraph`, `MultiDiGraph`, `IndexedGraph(directed=True)`, directed `CsrGraph`/`MmapGraph`), directed views are also available:

- `G.predecessors(u)` and `G.successors(u)`
- `G.in_edges` and `G.out_edges` (supporting `nbunch` and `data=True`, plus `keys=True` on multigraphs)
- `G.in_degree` and `G.out_degree` (`DegreeView`)

## MultiGraphs (`MultiGraph`, `MultiDiGraph`) & `SubgraphView`

`MultiGraph` and `MultiDiGraph` store parallel edges backed by Rust `MutableMultiGraph` (`NativeMultiGraph`) with arbitrary hashable edge keys (`int`, `str`, etc.) and live mutable `_MultiEdgeAttrProxy` views:

```python
import kerngraph as kg

mg = kg.MultiGraph(name="routes")
k0 = mg.add_edge("a", "b", weight=2.0, mode="rail")          # auto key: 0
k1 = mg.add_edge("a", "b", key="air", weight=5.0, carrier="k9")
print("Parallel edges:", mg.number_of_edges("a", "b"), mg.edges("a", keys=True, data=True))

# Live attribute proxy mutation by edge key
mg["a"]["b"]["air"]["delay"] = 15
print(mg.edges["a", "b", "air"])  # {'carrier': 'k9', 'weight': 5.0, 'delay': 15}

# Zero-copy filtered SubgraphView
g = kg.Graph()
g.add_node("a", active=True)
g.add_node("b", active=True)
g.add_node("c", active=False)
g.add_edges_from([("a", "b", 2.0), ("b", "c", 3.0)])

view = g.subgraph_view(filter_node=lambda n: g.nodes[n].get("active", False))
print("View nodes:", list(view.nodes()), "Edges:", list(view.edges()), "Bytes:", view.memory_usage())
materialized = view.copy()  # Materialize into an independent Graph/DiGraph/MultiGraph
```

## Lifecycle & Conversion Methods

Mutable and labelled graphs provide familiar lifecycle and conversion helpers:

```python
import kerngraph as kg

D = kg.DiGraph([("a", "b", 2.0), ("b", "c", 3.0)])
U = D.to_undirected()
D_rev = D.reverse(copy=True)
D_relabeled = D.relabel_nodes({"a": "src", "c": "dst"}, copy=True)

# Convert labelled Graph/DiGraph -> compact IndexedGraph + label lookup list
idx, labels = D.to_indexed()

# Freeze to immutable CSR and optionally materialize back to Graph/DiGraph
csr = D.to_csr()
D_back = csr.to_labelled()

# Shallow copy or clear
D_copy = D.copy()
D_copy.clear_edges()  # keeps nodes and node_attrs, clears edges
D_copy.clear()        # removes all nodes, edges, and attributes
```

## Working with Node Labels & Typed Rust Properties

### Labelled Graphs (`Graph`, `DiGraph`)

`Graph` and `DiGraph` accept any hashable Python object as a node label (strings, integers, tuples, etc.):

```python
import kerngraph as kg

G = kg.Graph()
G.add_node((0, 0), kind="origin")
G.add_edge((0, 0), (0, 1), weight=2.5)
print((0, 0) in G, G.nodes[(0, 0)]["kind"])
```

Internally, `_LabelledGraph` maintains `_label_to_id: dict[Any, int]`, `_id_to_label: list[Any]`, and `_free_ids: list[int]`. Scalar node attributes (`int`, `float`, `bool`, `str`) set via `add_node`, `set_node_attrs`, or `G.nodes[u][k] = v` are automatically synced into Rust's `TypedPropertyStore`, making them directly filterable and selectable in `G.query()`.

### Typed Rust Node Properties on `IndexedGraph`

`IndexedGraph` does not allocate Python attribute dictionaries. Instead, it exposes `TypedPropertyStore` directly:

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

## Fast Array Ingestion & Direct CSR Construction

For large integer graphs, bypass Python tuple construction completely with 1D or 2D NumPy arrays:

```python
import numpy as np
import kerngraph as kg

# 1. Separate 1D NumPy arrays on IndexedGraph
idx = kg.IndexedGraph(num_nodes=10_000, directed=False)
srcs = np.arange(0, 9_999, dtype=np.uint32)
dsts = np.arange(1, 10_000, dtype=np.uint32)
ws = np.full(9_999, 2.5, dtype=np.float64)
idx.add_edges_from_arrays(srcs, dsts, weights=ws)

# 2. Direct CSR construction from raw offsets/destinations arrays
offsets = np.array([0, 1, 2, 2], dtype=np.uintp)
dests = np.array([1, 2], dtype=np.uint32)
csr = kg.CsrGraph.from_csr_arrays(3, offsets, dests, directed=True)
```

## Working with Weighted Graphs & Custom Weight Attributes

Edge weights are **allocated lazily**. An unweighted graph sets `out_weights: None` (mutable) or `weights: None` (CSR), consuming **0 bytes** for edge weights. As soon as any edge is added with a weight other than `1.0`, Rust allocates weight storage and backfills `1.0` for previously inserted edges.

- `add_edge(u, v, weight=...)` updates the weight if edge `(u, v)` already exists (or on `MultiGraph`, adds a new parallel edge unless an existing `key=` is passed).
- Functional algorithms (`shortest_path`, `shortest_path_length`, `dijkstra_path`, `astar_path`, `bellman_ford`, `floyd_warshall`, `k_shortest_paths`, `pagerank`, `betweenness_centrality`, `louvain_communities`, `modularity`, `minimum_spanning_tree`, `maximum_spanning_tree`, `maximum_flow`, `stoer_wagner`, etc.) accept custom edge attribute names via `weight="cost"` (or `capacity="..."` for `maximum_flow`) on labelled graphs—for example, `kg.shortest_path(G, "s", "t", weight="cost")`.
- `dijkstra` and weighted `betweenness_centrality` clamp negative weights with `.max(0.0)`. Use `bellman_ford(source)` or `floyd_warshall()` when edges may have negative weights, and `negative_edge_cycle(G)` to test for reachable negative cycles.

## NetworkX Backend Dispatch & Exceptions

KernGraph registers a NetworkX backend entry point (`kerngraph.backend:BackendInterface` under `networkx.backends`), allowing standard NetworkX functions (centralities, shortest paths including `bellman_ford_path_length`, components, communities, flows/cuts, cliques, cycles, coloring, distance metrics, and link prediction) to dispatch directly to KernGraph's Rust engine without rewriting existing NetworkX scripts:

```python
import networkx as nx
import kerngraph as kg

G_nx = nx.karate_club_graph()
pr = nx.pagerank(G_nx, backend="kerngraph")
conn = nx.node_connectivity(G_nx, backend="kerngraph")
cliques = nx.find_cliques(G_nx, backend="kerngraph")
```

KernGraph also exposes `kg.KernGraphError`, `kg.NetworkXError`, `kg.NetworkXNoPath`, and `kg.NetworkXUnfeasible`, which inherit from **both** `ValueError` and the corresponding `networkx` exception classes (when NetworkX is installed), so both `except ValueError:` and `except nx.NetworkXNoPath:` work seamlessly.

## File Formats & PyData Interoperability

KernGraph supports binary `.kg` snapshots plus standard graph exchange formats and DataFrame/sparse matrix bridges:

<KgTabs :tabs="[{ id: 'kg', label: 'Binary .kg & Mmap' }, { id: 'text', label: 'GraphML / GEXF / GML / Pajek / JSON' }, { id: 'pydata', label: 'Pandas / Polars / Arrow / SciPy' }]">
<template #kg>

```python
import kerngraph as kg

G = kg.DiGraph(project="kerngraph")
G.add_node((0, 0), kind="origin")
G.add_edge((0, 0), (0, 1), weight=2.5, label="step")

# Saves topology, tuple labels, G.graph, node_attrs, and edge_attrs
G.save("network.kg")

restored = kg.load("network.kg")
assert restored.nodes[(0, 0)]["kind"] == "origin"
assert restored.edges[(0, 0), (0, 1)]["label"] == "step"

# Zero-copy read-only mmap with decoded labels
mm = kg.load("network.kg", mmap=True)
print("Labels:", mm.labels)
G_from_mmap = mm.to_labelled()
```

</template>
<template #text>

```python
import kerngraph as kg

G = kg.DiGraph()
G.add_node("alice", age=31, active=True)
G.add_edge("alice", "bob", weight=3.5, rel="mentor")

# GraphML, GEXF, GML & Pajek (preserves attributes & formats)
kg.write_graphml(G, "team.graphml")
G_xml = kg.read_graphml("team.graphml")

kg.write_gexf(G, "team.gexf")
G_gexf = kg.read_gexf("team.gexf")

kg.write_gml(G, "team.gml")
G_gml = kg.read_gml("team.gml")

kg.write_pajek(G, "team.net")
G_pajek = kg.read_pajek("team.net")

# NetworkX-compatible node-link JSON dict
nl = kg.node_link_data(G)
G_nl = kg.node_link_graph(nl)

# EdgeList
kg.write_edgelist(G, "team.edgelist", data=True)
G_el = kg.read_edgelist("team.edgelist", directed=True)

# CSV & JSON (with automatic numeric fast-path or labelled support)
G.to_csv("team.csv")
G_csv = kg.from_csv("team.csv", directed=True)
G.to_json("team.json")
G_json = kg.from_json("team.json")
```

</template>
<template #pydata>

```python
import pandas as pd
import kerngraph as kg

df = pd.DataFrame({
    "source": ["a", "b", "c"],
    "target": ["b", "c", "d"],
    "weight": [2.0, 4.0, 1.5],
})

# Pandas DataFrame <-> KernGraph (vectorized NumPy integer factorization when int IDs)
G = kg.from_pandas_edgelist(df, edge_attr="weight", create_using=kg.DiGraph)
df_back = kg.to_pandas_edgelist(G)

# SciPy Sparse CSR bridge (zero-loop CsrGraph array transfer)
A = kg.to_scipy_sparse_array(G.to_csr())
I_back = kg.from_scipy_sparse_array(A, directed=True)

# Polars & PyArrow (when polars / pyarrow are installed)
import polars as pl
import pyarrow as pa

pl_df = kg.to_polars_edgelist(G)
G_from_pl = kg.from_polars_edgelist(pl_df, edge_attr="weight", create_using=kg.DiGraph)

pa_tbl = kg.to_arrow_edgelist(G)
G_from_pa = kg.from_arrow_edgelist(pa_tbl, edge_attr="weight", create_using=kg.DiGraph)
```

</template>
</KgTabs>

## Common Errors and Troubleshooting

| Symptom / Exception | Cause | Resolution |
| :--- | :--- | :--- |
| `TypeError: Node labels and attributes must be JSON-serializable under label_policy='strict'` | Node labels or attrs in `Graph`/`DiGraph` include non-JSON Python objects | Convert to JSON-compatible values (tuples are supported automatically!) or call `G.save(path, label_policy="omit")`. |
| `KeyError: Node ... not in graph` | Querying or running traversal from a missing node label or removed `NodeId` | Verify membership with `node in G` or `G.has_node(node)`. |
| `ValueError: graph contains a cycle; topological sort is undefined` | Calling `topological_sort()` on a cyclic `DiGraph` | Check `kg.is_directed_acyclic_graph(G)` or `G.has_cycle()` first, or inspect `strongly_connected_components()`. |
| `ValueError: operation requires a directed graph` / `undirected graph` | Calling DAG ops on undirected graph, or `bridges()`/`articulation_points()`/`minimum_spanning_tree()`/`jaccard_coefficient()` on directed graph | Use `DiGraph` / `directed=True` for DAGs, or `Graph` / `directed=False` for undirected structure & link-prediction algorithms. |
| `ValueError: checksum mismatch` or `invalid .kg file magic header` | Corrupted, truncated, or non-`.kg` file passed to `kg.load()` | Re-export the snapshot from source; verify disk writes completed cleanly. |
| `ImportError: NumPy/SciPy/Pandas/Polars/PyArrow/NetworkX/Plotly/Matplotlib is required...` | Optional dependency not installed | Install the corresponding extra, e.g., `pip install "kerngraph[pydata,compat]"`. |
| `cargo test --workspace` fails with `error: no Python 3.x interpreter found` | Running Cargo outside an activated Python virtual environment | Activate `.venv` or set `PYO3_PYTHON` to your Python 3.10+ executable before running `cargo test --workspace`. |
