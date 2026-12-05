# Algorithms Reference

All graph algorithms in KernGraph execute in compiled Rust over the unified `GraphView` trait—meaning they run directly on `Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, and `MmapGraph` without copying topology, while releasing the Python GIL (`py.detach`).

## Algorithm Categories

| Category | Methods | Execution & Parallelism |
| :--- | :--- | :--- |
| [Traversal](/algorithms/traversal) | `bfs`, `dfs` | Iterative (no recursion overflow), `CompactBitset`, `TraversalWorkspace` |
| [Shortest Paths](/algorithms/shortest-paths) | `shortest_path`, `dijkstra`, `bellman_ford` | Early-exit BFS, binary-heap Dijkstra, early-exit Bellman-Ford |
| [Connectivity &amp; Components](/algorithms/connectivity) | `connected_components`, `weakly_connected_components`, `strongly_connected_components` | BFS (`ComponentWorkspace`), Union-Find (path halving + rank), iterative Tarjan |
| [Centrality &amp; PageRank](/algorithms/centrality) | `pagerank`, `degree_centrality`, `closeness_centrality`, `betweenness_centrality` | Sequential + Rayon multicore (`parallel=True, workers=N`) |
| [Spanning Trees, DAGs &amp; Structure](/algorithms/structure-and-trees) | `minimum_spanning_tree`, `topological_sort`, `has_cycle`, `clustering_coefficients`, `average_clustering`, `bridges`, `articulation_points` | Kruskal &amp; Prim MST, Kahn topological sort, iterative Tarjan bridges/cuts |

## Return Value Conventions: Indexed vs. Labelled Graphs

- **Unlabelled graphs (`IndexedGraph`, `CsrGraph`, `MmapGraph`)**: Node-indexed vector outputs (`distances`, `parents`, `scores`, `degree_centrality`, `closeness_centrality`, `betweenness_centrality`, `clustering_coefficients`) are returned as Python `list`s indexed by integer slot `0..node_capacity()`. Unreachable distances/parents use `None` (for integer arrays in `bfs`/`dfs`/`dijkstra`) or `float('inf')` (for floating-point shortest-path distance vectors).
- **Labelled graphs (`Graph`, `DiGraph`)**: Outputs are automatically mapped back to Python node labels as `dict[label, value]` or `list[label]`.

## Reusable Rust Workspaces (`kerngraph-core`)

In Rust (`crates/kerngraph-core/src/workspace/mod.rs`), core algorithms also expose `*_with_workspace` entry points (`bfs_with_workspace`, `dfs_with_workspace`, `unweighted_shortest_path`, `dijkstra_with_workspace`, `connected_components_with_workspace`, `pagerank_with_workspace`) so callers running repeated queries can reuse allocated `CompactBitset`, `VecDeque`, and `Vec` buffers across calls via `ws.prepare(graph.node_capacity())`.
