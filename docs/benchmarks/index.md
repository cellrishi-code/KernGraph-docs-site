# Benchmarking

KernGraph includes two reproducible benchmark suites directly in the repository:

- [`benches/benchmark_python.py`](https://github.com/cellrishi-code/KernGraph/blob/main/benches/benchmark_python.py): End-to-end Python comparison of **NetworkX**, **SciPy sparse (`csr_matrix` / `csgraph`)**, and **KernGraph** on identical synthetic datasets.
- [`crates/kerngraph-core/benches/core_bench.rs`](https://github.com/cellrishi-code/KernGraph/blob/main/crates/kerngraph-core/benches/core_bench.rs): Criterion microbenchmarks for `kerngraph-core` (`MutableGraph` bulk insert, CSR BFS, connected components, sequential PageRank, and parallel PageRank on $V = 20{,}000$, degree $\approx 4$).

## Methodology

### What `benches/benchmark_python.py` Measures

The script generates an identical undirected Erdős–Rényi-style random edge list ($V = 50{,}000$, $250{,}000$ random pairs with self-loops removed, seed `42`) and measures:

1. **Construction**: `nx.Graph().add_edges_from(edge_tuples)` vs. `kg.IndexedGraph(num_nodes=V).add_edges_from(edges_ndarray)` + `.to_csr()`.
2. **Connected Components**: `nx.number_connected_components` vs. `scipy.sparse.csgraph.connected_components` vs. `kg_csr.connected_components()`.
3. **BFS Traversal**: `nx.bfs_edges(nxg, 0)` vs. `scipy.sparse.csgraph.breadth_first_order` vs. `kg_csr.bfs(0)`.
4. **Dijkstra Shortest Paths**: `scipy.sparse.csgraph.dijkstra(sp_mat, directed=False, indices=0)` vs. `kg_csr.dijkstra(0)`.
5. **PageRank (50 iterations, $\alpha=0.85$, $\text{tol}=10^{-5}$)**: `nx.pagerank` vs. `kg_csr.pagerank(parallel=False)` vs. `kg_csr.pagerank(parallel=True, workers=4)`.
6. **Declarative Query**: `kg_csr.query().nodes().where(degree__gt=10).select("id", "degree").execute()`.
7. **Persistence & Mmap**: `.save()`, `kg.load(..., mmap=False)`, and `kg.load(..., mmap=True)`.
8. **Visualization Preprocessing**: `sample_for_viz(max_nodes=1000, max_edges=3000)` and `layout(algorithm="force", iterations=20, approx_threshold=400)`.
9. **Memory Footprint**: `psutil` process RSS deltas alongside KernGraph's exact Rust-owned `memory_usage()`.

### Rust-Owned Memory vs. Process RSS

KernGraph intentionally distinguishes two measurements:

- **Rust-owned graph memory (`G.memory_usage()` / `G.memory_report()["total_allocated_bytes"]`)**: Exact sum of Rust container capacities (`offsets`, `destinations`, `weights`, bitsets, `TypedPropertyStore`) allocated by the graph object.
- **Process RSS delta (`psutil.Process().memory_info().rss`)**: OS-reported resident pages for the entire Python process. RSS delta includes allocator page rounding, Python wrapper/NumPy temporaries, shared libraries paged in during execution, and delayed OS page reclamation—so RSS delta is typically higher than graph-owned bytes.

## How to Run Benchmarks Locally

Build the Rust extension in **release** mode first, then run either suite:

```powershell
# 1. Build native extension with release optimizations (opt-level=3, thin LTO)
maturin develop --release

# 2. Run Python comparison suite (NetworkX + SciPy + KernGraph)
python benches/benchmark_python.py

# 3. Run Rust Criterion microbenchmarks
cargo bench -p kerngraph-core
```

## Sample Measured Run

The measurements below were recorded by executing `python benches/benchmark_python.py` directly on the repository (`v0.1.0`, release build) without modifying the benchmark script. Results vary with CPU architecture, OS allocator, graph density, and problem size.

### Test Environment & Conditions

| Parameter | Value |
| :--- | :--- |
| CPU | `Intel64 Family 6 Model 140 Stepping 1, GenuineIntel` |
| OS | `Windows-11-10.0.26200-SP0` |
| Python | `3.14.6` |
| Package versions | `kerngraph 0.1.0` (release), `networkx 3.7`, `scipy 1.18.1`, `numpy 2.5.5`, `psutil 7.2.2` |
| Dataset | Undirected random graph, $V = 50{,}000$ nodes, $249{,}993$ raw edges (seed `42`) |

### Measured Timings

| Operation | NetworkX `3.7` | SciPy `1.18.1` | KernGraph `0.1.0` |
| :--- | :--- | :--- | :--- |
| Graph construction | `0.8243s` | — *(excludes matrix prep)* | `0.0390s` (`IndexedGraph`) + `0.0050s` (`to_csr`) |
| Connected components (`2`) | `0.2389s` | `0.0197s` | `0.0058s` |
| BFS from node `0` | `0.2777s` | `0.0195s` | `0.0062s` (`49,999` visited) |
| Dijkstra from node `0` | — | `0.0322s` | `0.0160s` |
| PageRank (50 iters) | `0.6164s` | — | `0.0028s` (`seq`) / `0.0184s` (`4 workers`) |
| Query (`degree > 10`, `20,754` matches) | — | — | `0.0099s` |
| Persistence (`.kg`) | — | — | `save=0.0270s`, `load=0.0296s`, `mmap_open=0.0166s` |
| Visualization prep | — | — | `sample=0.0029s`, `approx_force_layout=4.7933s` |

### Measured Memory

| Metric | Value |
| :--- | :--- |
| NetworkX RSS delta | `54.01 MiB` |
| KernGraph `IndexedGraph` (Mutable) owned | `3.95 MiB` |
| KernGraph `CsrGraph` owned | `2.29 MiB` |
| KernGraph RSS delta (Mutable + CSR combined) | `8.68 MiB` |

### Interpreting These Results Honestly

- **Sequential vs. Parallel PageRank**: On $V = 50{,}000$ and 50 iterations, sequential PageRank (`0.0028s`) is faster than 4-worker parallel PageRank (`0.0184s`). This is expected: `pagerank_parallel` builds a reverse CSR (`in_offsets`, `in_sources`) and creates a `rayon::ThreadPoolBuilder` before iterating, and on 50k nodes that setup cost exceeds the parallel iteration gain.
- **Force Layout Timing**: Spatial-grid Fruchterman-Reingold on all `50,000` nodes for `20` iterations took `4.7933s`, whereas `sample_for_viz(1000, 3000)` took `0.0029s`—which is why `G.visualize()` defaults to sampling/LOD before computing force layouts.
- **Owned vs. RSS**: `CsrGraph` owns `2.29 MiB` of Rust buffers for this graph, while the combined process RSS delta during `IndexedGraph` construction + `to_csr()` conversion was `8.68 MiB`.
