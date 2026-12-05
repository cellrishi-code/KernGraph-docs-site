# KernGraph vs. NetworkX Comparative Report

::: info Report Metadata
**Report**: `KERNGRAPH VS NETWORKX - BENCHMARKING & COMPARATIVE ANALYSIS REPORT`  
**Generated UTC**: `2026-12-05T12:50:28.303342+00:00`  
**Scope**: 242 benchmark comparisons across 25 graph datasets (`600` to `500,000` nodes; up to `2,500,000` edges) and 144 Native Rust vs. Python FFI overhead measurements.
:::

This report presents the full experimental evaluation comparing **KernGraph `0.1.0`** (Python API and Native Rust core) against **NetworkX `3.7`**. For reproducible repository benchmark commands and methodology notes, see [Benchmarking](/benchmarks/).

<ReportVisuals />

## 1. Hardware & Software Specifications

All comparative runs and memory measurements were captured under the following host and toolchain configuration:

| Specification | Value |
| :--- | :--- |
| Operating System | `Windows 11 (10.0.26200)` |
| Processor | `Intel64 Family 6 Model 140 Stepping 1, GenuineIntel (4 cores / 8 threads)` |
| Total RAM | `7.73 GiB (8,303,452,160 bytes)` |
| Python | `3.14.6` |
| Rust Toolchain | `rustc 1.100.0 (0ef1bc386 2026-11-09)` |
| NetworkX Environment | `{"networkx": "3.7", "numpy": "2.5.5", "scipy": "1.18.1"}` |
| KernGraph Environment | `{"kerngraph": "0.1.0", "numpy": "2.5.5"}` |

## 2. Executive Summary

| Metric | Measured Result |
| :--- | :--- |
| Total comparisons completed | `242` |
| KernGraph wins | `178` |
| KernGraph (NX timed out `>45s`) | `28` |
| NetworkX wins | `2` |
| Ties (within 5%) | `1` |
| Not Supported | `33` |
| Correctness `PASS` | `181` |
| Correctness `FAIL` | `0` |
| Mean Speedup (`KG Py vs NX`) | `59.01x` |
| Median Speedup (`KG Py vs NX`) | `10.51x` |
| Max Speedup (`KG Py vs NX`) | `1776.07x` |
| Mean Owned Mem Reduction vs NX | `93.84%` |
| Mean FFI Overhead Share | `68.03%` |
| Median FFI Overhead Share | `87.21%` |

## 3. Answers to Research Questions (Experimental Evidence)

### Q1. Is KernGraph faster than NetworkX?

Yes, on **178 direct wins** plus **28 cases** where NetworkX timed out (`>45s`) while KernGraph succeeded (`206` of `242` total comparisons).

### Q2. How many times faster is it?

Across all comparable operations (`KernGraph Python` vs `NetworkX`), KernGraph achieves a **mean speedup of `59.01x`**, a **median speedup of `10.51x`**, and a **maximum speedup of `1776.07x`** (observed on `bridges` over `small_random`).

### Q3. Which algorithms show the greatest improvement?

The five largest Python-API speedups over NetworkX were recorded on structural analysis algorithms (`bridges` and `average_clustering`):

| Rank | Algorithm | Dataset | NetworkX | KernGraph Python | Speedup |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Bridge Detection (`bridges`) | `small_random` | `0.074417s` | `0.000042s` | `1776.07x` |
| 2 | Bridge Detection (`bridges`) | `medium_random` | `0.941577s` | `0.000689s` | `1366.39x` |
| 3 | Average Clustering Coefficient (`average_clustering`) | `small_small_world` | `0.082846s` | `0.000179s` | `463.99x` |
| 4 | Bridge Detection (`bridges`) | `medium_sparse` | `0.698228s` | `0.001658s` | `421.09x` |
| 5 | Average Clustering Coefficient (`average_clustering`) | `medium_small_world` | `1.182471s` | `0.003012s` | `392.65x` |

### Q4. How much memory does KernGraph save?

KernGraph achieves a **mean `93.84%` reduction** in Rust-owned bytes compared with NetworkX process RSS delta. For example, on `very_large_random` (`500,000` nodes / `2,500,000` edges), the CSR representation uses **`24,000,008` bytes** (`22.89 MiB`).

### Q5. Where is NetworkX faster or tied?

NetworkX won **2** comparisons and tied **1** comparison, all three on `degree_centrality` where the Native Rust computation takes microseconds (`7–79 µs`) and the Python-API runtime is dominated by $O(V)$ Python dictionary/list boxing across the FFI boundary:

| Operation | Dataset | NetworkX | KG Python | Native Rust | Winner |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `degree_centrality` | `medium_random` | `0.008090s` | `0.007920s` | `0.000033s` | **Tie** |
| `degree_centrality` | `medium_directed` | `0.008112s` | `0.009376s` | `0.000007s` | **NetworkX** |
| `degree_centrality` | `large_directed` | `0.101121s` | `0.137602s` | `0.000079s` | **NetworkX** |

### Q6. How much overhead does Python-Rust FFI integration introduce?

Python-Rust FFI integration accounts for a **mean `68.03%`** and **median `87.21%`** share of Python API runtime across the operations benchmarked against Native Rust, mainly from Python `dict` / `list` boxing on $O(V)$ return values. See the full 144-row breakdown in [Native Rust vs Python FFI Overhead](/reports/ffi-overhead).

### Q7. Unsupported operations in KernGraph (marked `NOT SUPPORTED`)

The following operations were marked `NOT SUPPORTED` in the comparative suite (33 rows total):

- `all_pairs_shortest_path`
- `triangle_counting`
- `density`
- `average_shortest_path_length`
- Native CSV/JSON export (`serialize_csv_native`, `serialize_json_native`) — note that adapter-backed `serialize_csv_adapter` and `serialize_json_adapter` succeeded and passed correctness checks
- Parallel BFS / parallel construction / parallel connected components (`parallel_bfs`, `parallel_construction`, `parallel_connected_components`), as well as comparative baselines for `pagerank_parallel_2w`, `pagerank_parallel_4w`, `closeness_parallel_4w`, `betweenness_parallel_4w`, and `serialize_mmap` where NetworkX has no direct equivalent

## 4. Per-Category Summary

| Category | Rows | KG Wins | NX Timeout | NX Wins | Ties | Not Supported | Mean Speedup | Max Speedup |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `construction` | `53` | `49` | `4` | `0` | `0` | `0` | `41.09x` | `132.58x` |
| `traversal` | `45` | `42` | `3` | `0` | `0` | `0` | `7.50x` | `21.02x` |
| `parallel` | `20` | `0` | `0` | `0` | `0` | `20` | `N/A` | `N/A` |
| `shortest-path` | `30` | `26` | `3` | `0` | `0` | `1` | `25.49x` | `213.14x` |
| `centrality` | `22` | `17` | `2` | `2` | `1` | `0` | `19.50x` | `82.58x` |
| `analysis` | `47` | `28` | `14` | `0` | `0` | `5` | `252.63x` | `1776.07x` |
| `modification` | `6` | `5` | `1` | `0` | `0` | `0` | `26.43x` | `56.02x` |
| `serialization` | `19` | `11` | `1` | `0` | `0` | `7` | `8.56x` | `36.92x` |

## Detailed Report Tables

- [Complete Benchmark Results Table (All 242 Rows)](/reports/full-results): Filterable and sortable dataset covering every tested graph topology (`small_*` through `very_large_random`), timing, speedup, RSS delta vs. Rust-owned memory, correctness status, and winner.
- [Native Rust vs. KernGraph Python FFI Overhead Breakdown](/reports/ffi-overhead): Complete 144-row comparison isolating Native Rust compute time, Python API time, NetworkX baseline, FFI overhead share (`FFI%`), and `Rust_vs_NX` speedup.
