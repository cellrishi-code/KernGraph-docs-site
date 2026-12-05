---
aside: false
---

# Complete Benchmark Results (All 242 Rows)

This page contains all **242** benchmark comparisons from Section 5 of the `KERNGRAPH VS NETWORKX - BENCHMARKING & COMPARATIVE ANALYSIS REPORT` (`Generated UTC: 2026-12-05T12:50:28.303342+00:00`).

All `181` comparable runs passed correctness verification (`0` failures). Runs marked `NX_FAILED` indicate that NetworkX exceeded the `>45s` timeout threshold while KernGraph completed successfully (`28` comparisons).

## Datasets Covered (25 Topologies)

| Scale | Datasets (`V` nodes, `E` edges) |
| :--- | :--- |
| `small_*` | `small_random` (`1,000` / `5,000`), `small_sparse` (`1,000` / `2,000`), `small_scale_free` (`1,000` / `4,915`), `small_small_world` (`1,000` / `4,998`), `small_dense` (`600` / `90,186`), `small_directed` (`1,000` / `5,000`), `small_undirected` (`1,000` / `5,000`), `small_weighted` (`1,000` / `5,000`) |
| `medium_*` | `medium_random` (`10,000` / `50,000`), `medium_sparse` (`10,000` / `20,000`), `medium_scale_free` (`10,000` / `49,845`), `medium_small_world` (`10,000` / `49,991`), `medium_dense` (`600` / `89,844`), `medium_directed` (`10,000` / `50,000`), `medium_undirected` (`10,000` / `50,000`), `medium_weighted` (`10,000` / `50,000`) |
| `large_*` | `large_random` (`100,000` / `500,000`), `large_sparse` (`100,000` / `200,000`), `large_scale_free` (`100,000` / `499,749`), `large_small_world` (`100,000` / `499,989`), `large_dense` (`600` / `89,750`), `large_directed` (`100,000` / `500,000`), `large_undirected` (`100,000` / `500,000`), `large_weighted` (`100,000` / `500,000`) |
| `very_large_*` | `very_large_random` (`500,000` / `2,500,000`) |

## Interactive Results Table

<BenchmarkResultsTable />
