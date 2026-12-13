# Getting Started

This guide covers installing KernGraph (`v0.3.1` on PyPI), checking your environment, exploring what is new in `v0.3.1` and `v0.3.0`, and running your first native Rust graph workflows from Python.

## Introduction

**KernGraph** (`kerngraph`) is a Python graph computing library backed by five Rust crates compiled into a native CPython extension module (`kerngraph._kerngraph`) via PyO3.

Its core design separates **graph storage and heavy computation** (Rust) from **ergonomic orchestration and optional label mapping** (Python):

- When your nodes are dense non-negative integers `0..N-1`, `IndexedGraph` and `CsrGraph` store zero Python label dictionaries.
- When you need arbitrary hashable Python node identifiers (`str`, `tuple`, etc.), `Graph` and `DiGraph` maintain a compact label bi-map in Python while delegating edges, traversals, queries, and algorithms to Rust.

## What’s New in v0.3.1

KernGraph `v0.3.1` is published on [PyPI](https://pypi.org/project/kerngraph/) (`pip install kerngraph`) as a packaging and release-metadata update on top of the `v0.3.0` engine:

- **Published on PyPI (`kerngraph 0.3.1`)**: Install directly with `pip install kerngraph` (or upgrade via `pip install --upgrade kerngraph`) with prebuilt native wheels for **Windows (`win_amd64`)**, **Linux (`manylinux_2_34_x86_64`)**, and **macOS Apple Silicon (`macosx_11_0_arm64`)** across CPython `3.10`, `3.12`, `3.13`, and `3.14`, plus the source distribution (`kerngraph-0.3.1.tar.gz`) for Python `3.11` and other platforms.
- **Version &amp; Package Metadata**: Bumped both the Python package (`pyproject.toml`) and the five-crate Rust workspace (`Cargo.toml`) to `0.3.1`, and updated the published PyPI author metadata to **Rishi Gupta** (MIT License, `requires-python >= 3.10`, PEP 561 `Typing :: Typed`).
- **Full `v0.3.0` Runtime Parity**: Preserves the complete `v0.3.0` Python and Rust runtime API—including `MultiGraph`/`MultiDiGraph`, `SubgraphView`, NetworkX `backend="kerngraph"` dispatch, 100+ Rust algorithms, 22 pure-Rust generators, Polars/Arrow/Pandas/SciPy interop, GEXF/GML/Pajek/`node_link_data`, `.kg` v2 metadata persistence, label-aware `MmapGraph`, writable `as_numpy=True`, and the interactive HTML explorer.

## What’s New in v0.3.0

KernGraph `v0.3.0` brings substantial algorithmic expansion, NetworkX-grade live views, PyData ecosystem adapters, richer persistence, and zero-copy NumPy output paths:

- **Expanded Rust Algorithm Suite**:
  - **Paths & Routing**: Bidirectional BFS for unweighted undirected `shortest_path`, heuristic `astar_path` / `astar_path_length`, `floyd_warshall`, `negative_edge_cycle`, `all_shortest_paths`, Yen’s `k_shortest_paths`, `all_simple_paths`, `has_path`, `shortest_path_length`, `all_pairs_shortest_path_length`, `eccentricity`, `center`, `periphery`, `diameter`, `radius`, and `average_shortest_path_length`, with custom edge weight attribute support (`weight="cost"`).
  - **Centrality & Link Analysis**: `hits`, `eigenvector_centrality`, `katz_centrality`, `harmonic_centrality`, `edge_betweenness_centrality`, plus weighted & personalized `pagerank`.
  - **Communities, Flow, Cuts & Connectivity**: Multi-level `louvain_communities`, `modularity`, `label_propagation_communities`, Dinic `maximum_flow`, `maximum_flow_value` & `minimum_cut`, global `stoer_wagner` min-cut, `node_connectivity`, `edge_connectivity`, `biconnected_components`, `maximal_matching`, and Hopcroft-Karp `bipartite_maximum_matching`.
  - **Cliques, Cycles, Spectral & Structure**: `find_cliques`, `graph_clique_number`, `maximal_independent_set`, `cycle_basis`, `simple_cycles`, `find_cycle`, `common_neighbors`, `jaccard_coefficient`, `adamic_adar_index`, `resource_allocation_index`, `preferential_attachment`, `greedy_color` (including `"dsatur"`), `condensation`, `core_number`, `k_core`, `k_shell`, `triangles`, `transitivity`, `density`, `degree_assortativity_coefficient`, `reciprocity`, `degree_histogram`, `is_tree`, `is_forest`, `bfs_tree`, `dfs_tree`, `maximum_spanning_tree`, `is_eulerian`, `has_eulerian_path`, `eulerian_circuit`, `bipartite_sets`, `bipartite_projected_graph`, `bipartite_weighted_projected_graph`, `subgraph`, `ego_graph`, spectral matrices (`adjacency_matrix`, `laplacian_matrix`, `normalized_laplacian_matrix`, `algebraic_connectivity`), and DAG helpers (`ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `lexicographical_topological_sort`).
  - **22 Pure-Rust Generators (24 Exports) & Graph Operators**: Classic (`complete_graph`, `cycle_graph`, `path_graph`, `star_graph`, `grid_2d_graph`, `hypercube_graph`, `ladder_graph`, `wheel_graph`, `barbell_graph`, `lollipop_graph`, `balanced_tree`, `petersen_graph`, `karate_club_graph`) and random models (`erdos_renyi_graph` / `fast_gnp_random_graph` / `gnp_random_graph`, `gnm_random_graph`, `barabasi_albert_graph`, `watts_strogatz_graph`, `stochastic_block_model`, `configuration_model`, `expected_degree_graph`, `random_regular_graph`, `powerlaw_cluster_graph`), plus `compose`, `union`, `intersection`, `disjoint_union`, `complement`, `reverse`, and `relabel_nodes`.
- **MultiGraphs, Zero-Copy `SubgraphView` & NetworkX Backend Dispatch**:
  - **`MultiGraph` & `MultiDiGraph`**: Native Rust `MutableMultiGraph` storage supporting parallel edges with arbitrary hashable keys (ints, strings, etc.), live `G[u][v][key]` & `G.edges[u, v, key]` attribute proxies, `.kg` persistence (`FLAG_MULTIGRAPH`), and `kerngraph.compat` conversion.
  - **`SubgraphView`**: Zero-copy lazy filtered graph views via `G.subgraph_view(filter_node=..., filter_edge=...)`.
  - **NetworkX Backend Dispatch & Exceptions**: Call `nx.<algo>(nx_G, backend="kerngraph")` via the registered `networkx.backends` entry point, and catch `kg.NetworkXNoPath` / `kg.NetworkXUnfeasible` / `kg.NetworkXError` (compatible with both `ValueError` and NetworkX exceptions).
- **NetworkX-Style Constructors & Live Views**: Initialize `Graph(data, **attrs)` from edge lists, adjacency dicts, or existing graphs; mutate attributes live via `G.nodes[u]["k"] = v`, `G.edges[u, v]["k"] = v`, `G[u][v]`; and use `G.degree`, `G.in_edges`, `G.out_edges`, `G.predecessors`, and `G.successors`.
- **Zero-Copy NumPy & Array Ingestion**: Pass `as_numpy=True` to centrality/scoring methods to get writable NumPy arrays directly from Rust bytes without Python dict boxing; ingest 1D edge arrays via `add_edges_from_arrays` and `CsrGraph.from_csr_arrays`.
- **Upgraded Persistence & Query Auto-Sync**: `.kg` snapshots preserve tuple labels, `G.graph` metadata, `node_attrs`, `edge_attrs`, and multigraph keys/attrs; `MmapGraph` exposes `.labels` and `.to_labelled()`; `Graph`/`DiGraph` scalar node attributes auto-sync into `TypedPropertyStore` for Rust queries; and `QueryResult` exports directly to `.to_pandas()`, `.to_polars()`, and `.to_arrow()`.
- **PyData & Exchange I/O**: Native EdgeList, attribute-aware GraphML, **GEXF, GML, Pajek, `node_link_data` / `node_link_graph`**, labelled CSV/JSON, Pandas, Polars, PyArrow, and zero-loop SciPy sparse array bridges.
- **Interactive HTML Explorer & PEP 561 Typing**: Built-in HTML5 explorer adds directed arrowheads, live node search, hover tooltips, and neighborhood highlighting; ships `py.typed`, `_kerngraph.pyi` type stubs, `kg.GraphProtocol`, and `kg.show_versions()`.

::: tip See runnable examples for every improvement
Every improvement listed above has a complete, self-contained runnable example in [Examples & Tutorials](/examples/#v0-3-0-improvements-examples).
:::

## Installation

### Standard Installation (PyPI)

Install or upgrade the published `v0.3.1` release directly from [PyPI](https://pypi.org/project/kerngraph/):

```bash
pip install kerngraph
# Or upgrade an existing installation:
pip install --upgrade kerngraph
```

PyPI publishes prebuilt native wheels for `kerngraph 0.3.1` on:

| Platform | Wheel Tag | CPython Versions on PyPI |
| :--- | :--- | :--- |
| Windows (64-bit) | `win_amd64` | `3.10`, `3.12`, `3.13`, `3.14` |
| Linux (`x86_64`) | `manylinux_2_34_x86_64` | `3.10`, `3.12`, `3.13`, `3.14` |
| macOS (Apple Silicon) | `macosx_11_0_arm64` | `3.10`, `3.12`, `3.13`, `3.14` |
| Source archive (`sdist`) | `kerngraph-0.3.1.tar.gz` | Any CPython `>= 3.10` (requires Rust + C linker) |

KernGraph has **zero required runtime dependencies** (`dependencies = []` in `pyproject.toml`). Optional extras enable specific integrations:

| Extra | Command | Purpose |
| :--- | :--- | :--- |
| NumPy export | `pip install "kerngraph[numpy]"` | `as_numpy=True`, `to_edge_array()`, `to_csr_arrays()` (`numpy>=1.24`) |
| PyData stack | `pip install "kerngraph[pydata]"` | NumPy + SciPy Sparse (`csr_array`) + Pandas DataFrame interop |
| NetworkX compat | `pip install "kerngraph[compat]"` | `kerngraph.compat.from_networkx` / `to_networkx` (`networkx>=3.0`) |
| Plotly rendering | `pip install "kerngraph[viz]"` | Interactive WebGL plots via `backend="plotly"` (`plotly>=5.0`) |
| Matplotlib rendering | `pip install "kerngraph[matplotlib]"` | Static plots via `backend="matplotlib"` (`matplotlib>=3.7`) |
| All integrations | `pip install "kerngraph[all]"` | NumPy, SciPy, Pandas, NetworkX, Plotly, and Matplotlib |
| Development &amp; tests | `pip install "kerngraph[dev]"` | `pytest`, `psutil`, `numpy`, `networkx`, `scipy` |

*(Polars and PyArrow adapters work automatically whenever `polars` or `pyarrow` are installed in your environment.)*

### Verify Your Installation

Check the installed KernGraph version and detected optional packages with `kg.show_versions()`:

```python
import kerngraph as kg

print(kg.show_versions())
# {'kerngraph': '...', 'python': '3.14.x', 'platform': '...', 'numpy': '...', ...}
```

### Building from Source (Development Installation)

If you are working from the source repository or building for a platform without a prebuilt wheel, use `maturin`:

```bash
git clone https://github.com/cellrishi-code/KernGraph.git
cd KernGraph
python -m venv .venv
```

Activate the virtual environment and build the Rust extension in release mode:

::: code-group

```powershell [Windows PowerShell]
.\.venv\Scripts\Activate.ps1
pip install maturin pytest numpy networkx scipy psutil
maturin develop --release
```

```bash [Linux / macOS]
source .venv/bin/activate
pip install maturin pytest numpy networkx scipy psutil
maturin develop --release
```

:::

::: tip Always pass `--release` for benchmarks
`maturin develop` without `--release` compiles Rust with `opt-level = 0` (debug assertions and unoptimized loops). Always use `maturin develop --release` when measuring runtime performance.
:::

## System Requirements

- **Python**: CPython `>= 3.10` (`3.10`, `3.11`, `3.12`, `3.13`, and `3.14` listed in `pyproject.toml` and PyPI classifiers).
- **Prebuilt PyPI Wheels (`0.3.1`)**: `win_amd64` (Windows), `manylinux_2_34_x86_64` (Linux), and `macosx_11_0_arm64` (macOS Apple Silicon) for CPython `3.10`, `3.12`, `3.13`, and `3.14`, with `kerngraph-0.3.1.tar.gz` (`sdist`) for other targets (such as CPython `3.11`, Linux `aarch64`, or Intel macOS).
- **Source Build Toolchain** (only needed when compiling from source):
  - Stable Rust toolchain (`rustup` / `cargo`, Rust 2021 edition, Rust >= 1.78).
  - `maturin >= 1.7, < 2.0`.
  - A working C linker for your platform (MSVC Build Tools on Windows, `gcc`/`clang` on Linux, Xcode Command Line Tools on macOS).

## Python Compatibility & Typing

From `pyproject.toml` and `python/kerngraph/`:

- `requires-python = ">=3.10"`
- Implementation: CPython (`Programming Language :: Python :: Implementation :: CPython`).
- **PEP 561 Typed**: KernGraph ships `python/kerngraph/py.typed`, complete type annotations across all Python modules, native extension stubs in `python/kerngraph/_kerngraph.pyi`, and the `@runtime_checkable` `kg.GraphProtocol`.

## First Graph

Create an undirected labelled graph with `kg.Graph()` or a dense integer graph with `kg.IndexedGraph(...)`:

<KgTabs :tabs="[{ id: 'labelled', label: 'Labelled graph & live views' }, { id: 'indexed', label: 'Indexed graph & generators' }]">
<template #labelled>

Use `Graph` when your nodes are names, tuples, or any other hashable Python objects. You can construct directly from edge lists or adjacency dictionaries and inspect/mutate via live NetworkX-compatible views:

```python{4-13}
import kerngraph as kg

G = kg.Graph([
    ("alice", "bob", 1.5),
    ("bob", "carol", 2.0),
    ("carol", "dave"),
    ("alice", "dave"),
], name="social")

G.nodes["alice"]["role"] = "lead"
G.edges["alice", "bob"]["kind"] = "mentor"

print("Graph name:", G.graph["name"])
print("Nodes:", len(G.nodes), "Edges:", len(G.edges))
print("Edge data:", G["alice"]["bob"])
print("Degree of alice:", G.degree("alice"))
```

</template>
<template #indexed>

For large numeric graphs (hundreds of thousands or millions of nodes), prefer `IndexedGraph` or pure-Rust generators with `as_labelled=False` to eliminate Python label dictionaries:

```python
import numpy as np
import kerngraph as kg

# Pure-Rust Batagelj-Brandes Erdos-Renyi generation in O(n + m) time
idx = kg.erdos_renyi_graph(50_000, 0.0002, seed=42, as_labelled=False)

# Or ingest separate 1D NumPy source/destination arrays directly
srcs = np.arange(0, 49_999, dtype=np.uint32)
dsts = np.arange(1, 50_000, dtype=np.uint32)
idx.add_edges_from_arrays(srcs, dsts)
```

</template>
</KgTabs>

You can also pass a contiguous 2D NumPy `int64`, `int32`, `uint32`, or `float64` array directly to `add_edges_from` — Rust extracts the buffer via `PyBuffer` without iterating over Python tuples.

## First Algorithm

Algorithms run both as **methods** on KernGraph graph classes (`G.pagerank()`, `C.dijkstra(...)`) and as **top-level functional calls** (`kg.pagerank(G)`, `kg.k_shortest_paths(G, ...)`), or directly from NetworkX via `nx.pagerank(nx_G, backend="kerngraph")`:

```python
import kerngraph as kg

G = kg.Graph([
    ("sfo", "lax", 347.0),
    ("lax", "den", 862.0),
    ("den", "ord", 888.0),
    ("sfo", "ord", 1846.0),
])

# Shortest path (bidirectional BFS when unweighted, Dijkstra when weighted)
print("Fewest hops:", kg.shortest_path(G, "sfo", "ord"))
print("Lowest miles:", kg.shortest_path(G, "sfo", "ord", weight="weight"))
print("Top 2 routes:", kg.k_shortest_paths(G, "sfo", "ord", k=2, weight="weight"))

# PageRank & HITS in compiled Rust
print("PageRank:", kg.pagerank(G))
print("Components:", kg.connected_components(G))
```

Next, read [Graph Types, Views & I/O](/getting-started/graph-types-and-io) to choose between `Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, and `MmapGraph`, use live views, convert to/from PyData frames, and persist `.kg` snapshots.
