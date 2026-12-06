# Getting Started

This guide covers installing KernGraph, verifying your environment, creating your first graph, and running your first native Rust algorithm from Python.

## Introduction

**KernGraph** (`kerngraph`) is a Python graph computing library backed by five Rust crates compiled into a native CPython extension module (`kerngraph._kerngraph`) via PyO3.

Its core design separates **graph storage and heavy computation** (Rust) from **ergonomic orchestration and optional label mapping** (Python):

- When your nodes are dense non-negative integers `0..N-1`, `IndexedGraph` and `CsrGraph` store zero Python label dictionaries.
- When you need arbitrary hashable Python node identifiers (`str`, `tuple`, etc.), `Graph` and `DiGraph` maintain a compact label bi-map in Python while delegating edges, traversals, queries, and algorithms to Rust.

## Installation

### Standard Installation (PyPI)

Install the published wheel from PyPI:

```bash
pip install kerngraph
```

KernGraph has **zero required runtime dependencies** (`dependencies = []` in `pyproject.toml`). Optional extras enable specific integrations:

| Extra | Command | Purpose |
| :--- | :--- | :--- |
| NumPy export | `pip install "kerngraph[numpy]"` | `to_edge_array()`, `to_csr_arrays()` (`numpy>=1.24`) |
| NetworkX compat | `pip install "kerngraph[compat]"` | `kerngraph.compat.from_networkx` / `to_networkx` (`networkx>=3.0`) |
| Plotly rendering | `pip install "kerngraph[viz]"` | Interactive WebGL plots via `backend="plotly"` (`plotly>=5.0`) |
| Matplotlib rendering | `pip install "kerngraph[matplotlib]"` | Static plots via `backend="matplotlib"` (`matplotlib>=3.7`) |
| Development &amp; tests | `pip install "kerngraph[dev]"` | `pytest`, `psutil`, `numpy`, `networkx`, `scipy` |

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

- **Python**: CPython `>= 3.10` (CI and wheel builds target CPython 3.10, 3.11, 3.12, and 3.13; verified locally on CPython 3.14 as well).
- **Operating Systems**: Windows (`win_amd64`), Linux, and macOS (prebuilt wheel matrix in `.github/workflows/wheels.yml`).
- **Source Build Toolchain** (only needed when compiling from source):
  - Stable Rust toolchain (`rustup` / `cargo`, Rust 2021 edition).
  - `maturin >= 1.7, < 2.0`.
  - A working C linker for your platform (MSVC Build Tools on Windows, `gcc`/`clang` on Linux, Xcode Command Line Tools on macOS).

## Python Compatibility

From `pyproject.toml`:

- `requires-python = ">=3.10"`
- Implementation: CPython (`Programming Language :: Python :: Implementation :: CPython`).
- Type hints: KernGraph ships a `py.typed` marker (`python/kerngraph/py.typed`) and full Python type annotations across `graphs.py`, `query.py`, `visualization.py`, `compat.py`, and `utils.py`.

## First Graph

Create an undirected labelled graph with `kg.Graph()` or a dense integer graph with `kg.IndexedGraph(...)`:

<KgTabs :tabs="[{ id: 'labelled', label: 'Labelled graph' }, { id: 'indexed', label: 'Indexed graph' }]">
<template #labelled>

Use `Graph` when your nodes are names, tuples, or any other hashable Python objects:

```python{4-9}
import kerngraph as kg

G = kg.Graph()
G.add_edge("alice", "bob")
G.add_edges_from([
    ("bob", "carol"),
    ("carol", "dave"),
    ("alice", "dave"),
])

print("Nodes:", G.num_nodes)        # 4
print("Edges:", G.num_edges)        # 4
print("Neighbors of bob:", G.neighbors("bob"))
print("Degree of alice:", G.degree("alice"))
```

</template>
<template #indexed>

For large numeric graphs (hundreds of thousands or millions of nodes), prefer `IndexedGraph` to eliminate Python label dictionaries:

```python
import kerngraph as kg

idx = kg.IndexedGraph(num_nodes=10_000, directed=False)
idx.add_edges_from([(i, (i + 1) % 10_000) for i in range(10_000)])
```

</template>
</KgTabs>

You can also pass a contiguous 2D NumPy `int64` or `uint32` array of shape `(E, 2)` (or `(E, 3)` `int64` for integer-weighted edges) directly to `add_edges_from` — Rust extracts the buffer directly via `PyBuffer` without iterating over Python tuples.

## First Algorithm

Algorithms run directly on mutable graphs (`Graph`, `DiGraph`, `IndexedGraph`), immutable `CsrGraph`, and memory-mapped `MmapGraph`:

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([
    ("sfo", "lax"),
    ("lax", "den"),
    ("den", "ord"),
    ("sfo", "ord"),
])

# Shortest path (unweighted BFS with early termination)
path = G.shortest_path("sfo", "ord")
print("Shortest path:", path)  # ['sfo', 'ord']

# PageRank in compiled Rust
scores = G.pagerank(alpha=0.85, max_iter=100, tol=1e-6)
print("PageRank:", scores)

# Connected components
print("Components:", G.connected_components())
```

Next, read [Graph Types, Labels & I/O](/getting-started/graph-types-and-io) to choose between `Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, and `MmapGraph`, work with weights, and persist `.kg` snapshots.
