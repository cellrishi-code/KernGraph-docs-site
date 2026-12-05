# Contributing

Thank you for your interest in contributing to KernGraph. This guide explains the repository layout, build workflow, test commands, and engineering principles documented in `CONTRIBUTING.md`.

## Repository Structure

```text
KernGraph/
├── Cargo.toml                  # Rust workspace definition (5 crates)
├── pyproject.toml              # maturin build backend & Python extras
├── crates/
│   ├── kerngraph-core/         # Core storage, GraphView, workspaces, algorithms
│   ├── kerngraph-storage/      # .kg binary format, CRC32, MmapCsrGraph, transactions & WAL
│   ├── kerngraph-query/        # Query AST, validator, planner, executor
│   ├── kerngraph-viz/          # Pure-Rust layouts, sampling, community agg, LOD
│   └── kerngraph-python/       # PyO3 bindings (kerngraph._kerngraph)
├── python/kerngraph/           # Public Python package (graphs, query, viz, compat, utils)
├── tests/
│   ├── python/                 # Core Python API tests
│   ├── persistence/            # .kg snapshots, mmap, WAL recovery tests
│   ├── visualization/          # Layout, sampling, HTML/Graphviz backend tests
│   └── compatibility/          # NetworkX roundtrip & parity tests
├── benches/                    # Python benchmark comparison suite
├── examples/                   # Quickstart scripts
├── docs/                       # Markdown architecture notes
└── docs-site/                  # Official VitePress documentation website
```

## Engineering Principles

From `CONTRIBUTING.md`:

1. Keep `kerngraph-core` independent of Python and optional subsystems.
2. Never execute core graph loops in Python.
3. Keep attributes lazy and avoid per-node/per-edge Python dictionary allocations.
4. Distinguish graph-owned memory (`MemoryReport`) from process RSS.
5. Every implemented feature must include automated Rust and/or Python tests.

## Development Environment Setup

Prerequisites:
- Rust stable toolchain (`rustup`, `cargo`)
- Python `>= 3.10`
- `maturin >= 1.7, < 2.0`

::: code-group

```powershell [Windows PowerShell]
git clone https://github.com/cellrishi-code/KernGraph.git
cd KernGraph
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install maturin pytest numpy networkx scipy psutil
```

```bash [Linux / macOS]
git clone https://github.com/cellrishi-code/KernGraph.git
cd KernGraph
python -m venv .venv
source .venv/bin/activate
pip install maturin pytest numpy networkx scipy psutil
```

:::

## Building & Installing Locally

Build and install the compiled `_kerngraph` extension into your active virtual environment:

```bash
# Debug build (fast compilation during active Rust iteration)
maturin develop

# Release build (opt-level=3, thin LTO — required for benchmarking)
maturin develop --release
```

To build pure Rust crates without Python linking:

```bash
cargo check -p kerngraph-core -p kerngraph-storage -p kerngraph-query -p kerngraph-viz
```

## Running Tests

### Rust Workspace Tests

Make sure your Python virtual environment is active (or set `PYO3_PYTHON` to your Python 3.10+ interpreter so `pyo3-ffi` finds Python):

::: code-group

```powershell [Windows PowerShell]
$env:PYO3_PYTHON = "$PWD\.venv\Scripts\python.exe"
cargo test --workspace
```

```bash [Linux / macOS]
cargo test --workspace
```

:::

### Python Test Suite

`pyproject.toml` configures pytest over `tests/python`, `tests/persistence`, `tests/visualization`, and `tests/compatibility`:

```bash
pytest
```

## Running Benchmarks

```bash
maturin develop --release
python benches/benchmark_python.py
cargo bench -p kerngraph-core
```

## Reporting Issues & Submitting Pull Requests

- Open bug reports and feature proposals on GitHub Issues: [github.com/cellrishi-code/KernGraph/issues](https://github.com/cellrishi-code/KernGraph/issues).
- Include your OS, Python version, Rust version, reproduction script, and whether you built in debug or release mode.
- Before opening a PR, verify that `cargo test --workspace`, `maturin develop`, and `pytest` all pass cleanly.
