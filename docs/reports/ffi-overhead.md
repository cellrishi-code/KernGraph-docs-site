---
aside: false
---

# Native Rust vs. KernGraph Python FFI Overhead

This page reproduces Section 6 of the `KERNGRAPH VS NETWORKX - BENCHMARKING & COMPARATIVE ANALYSIS REPORT` (`Generated UTC: 2026-12-05T12:50:28.303342+00:00`), covering all **144** paired Native Rust vs. KernGraph Python (`KG_Py`) measurements.

## Key FFI Findings

- **Overall FFI Overhead Share**: Mean **`68.03%`**, median **`87.21%`** of Python API runtime on operations benchmarked against Native Rust.
- **Primary Bottleneck**: Python `dict` / `list` boxing when materializing $O(V)$ return values across the PyO3 FFI boundary (for example, `degree_centrality` on `large_scale_free` runs in `0.00009s` in Native Rust—`4695.34x` faster than NetworkX's `0.41460s`—while Python API boxing brings `KG_Py` to `0.14209s`, an `FFI%` of `99.9%`).
- **Low-FFI Operations**: Operations that return compact scalars, reuse native handles, or perform memory-mapped I/O (`serialize_mmap`, `closeness_centrality`, `betweenness_centrality`, `build_bulk` on dense/unweighted graphs) show `0%–44%` FFI share.

## FFI Overhead Breakdown Table

<FfiOverheadTable />
