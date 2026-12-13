# Algorithms Reference

KernGraph `v0.3.0` ships **100+ graph algorithms, operators, and 22 synthetic/classic generators (24 exports)** in compiled Rust over the unified `GraphView` trait—meaning they execute directly on `Graph`, `DiGraph`, `MultiGraph`, `MultiDiGraph`, `IndexedGraph`, `CsrGraph`, and `MmapGraph` (as well as `SubgraphView` and `nx.<algo>(G, backend="kerngraph")` dispatch) without copying topology, while releasing the Python GIL (`py.detach`).

## Functional API vs. Method API

You can call algorithms either as **top-level NetworkX-compatible functions** (`kg.pagerank(G)`, `kg.k_shortest_paths(G, ...)`, `kg.louvain_communities(G)`) or directly as **methods** on any graph instance (`G.pagerank()`, `C.dijkstra(...)`).

- `kg.<algo>(G, ...)` normalizes outputs cleanly across `Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, and `MmapGraph` (for example, returning `dict[node, score]` for centralities or `list[set[node]]` for communities, matching NetworkX conventions).
- `G.<algo>(...)` exposes direct Rust-native return structures on `IndexedGraph` / `CsrGraph` / `MmapGraph` (including metadata like `iterations`, `converged`, `modularity`, and `total_weight`).

## Algorithm Categories

| Category | Key Algorithms | Execution &amp; Parallelism |
| :--- | :--- | :--- |
| [Traversal (BFS &amp; DFS)](/algorithms/traversal) | `bfs`, `dfs`, `bfs_edges`, `dfs_edges`, `bfs_tree`, `dfs_tree` | Iterative (no recursion overflow), `CompactBitset`, `TraversalWorkspace` |
| [Shortest Paths &amp; Routing](/algorithms/shortest-paths) | `shortest_path`, `shortest_path_length`, `has_path`, `dijkstra`, `dijkstra_path`, `astar_path`, `astar_path_length`, `bellman_ford`, `negative_edge_cycle`, `floyd_warshall`, `all_shortest_paths`, `all_pairs_shortest_path_length`, `k_shortest_paths`, `all_simple_paths`, `eccentricity`, `center`, `periphery`, `diameter`, `radius`, `average_shortest_path_length` | Bidirectional BFS, A*, Dijkstra, Bellman-Ford, Floyd-Warshall, Yen’s *k*-shortest paths, Rayon APSP/metrics, custom `weight="..."` attrs |
| [Connectivity &amp; Components](/algorithms/connectivity) | `connected_components`, `number_connected_components`, `weakly_connected_components`, `strongly_connected_components`, `node_connectivity`, `edge_connectivity`, `biconnected_components` | BFS (`ComponentWorkspace`), Rayon parallel components, Union-Find, iterative Tarjan, Menger s-t cuts |
| [Communities, Flows &amp; Matching](/algorithms/communities-and-flows) | `louvain_communities`, `modularity`, `label_propagation_communities`, `maximum_flow`, `maximum_flow_value`, `minimum_cut`, `stoer_wagner`, `bipartite_maximum_matching`, `maximal_matching` | Multi-level Louvain modularity, weighted LPA, Dinic max-flow/min-cut, Stoer-Wagner global min-cut, Hopcroft-Karp $O(E\sqrt{V})$ |
| [Centrality &amp; Link Analysis](/algorithms/centrality) | `pagerank`, `hits`, `eigenvector_centrality`, `katz_centrality`, `degree_centrality`, `closeness_centrality`, `harmonic_centrality`, `betweenness_centrality`, `edge_betweenness_centrality` | Sequential + Rayon multicore (`parallel=True, workers=N`), zero-copy `as_numpy=True` |
| [Link Prediction &amp; Similarity](/algorithms/link-prediction) | `common_neighbors`, `jaccard_coefficient`, `adamic_adar_index`, `resource_allocation_index`, `preferential_attachment` | Sorted neighbor-set intersections in Rust |
| [Spanning Trees, DAGs &amp; Structure](/algorithms/structure-and-trees) | `minimum_spanning_tree`, `maximum_spanning_tree`, `topological_sort`, `lexicographical_topological_sort`, `ancestors`, `descendants`, `transitive_reduction`, `dag_longest_path`, `condensation`, `find_cliques`, `graph_clique_number`, `maximal_independent_set`, `cycle_basis`, `simple_cycles`, `find_cycle`, `greedy_color`, `core_number`, `k_core`, `k_shell`, `triangles`, `transitivity`, `density`, `degree_assortativity_coefficient`, `reciprocity`, `degree_histogram`, `clustering`, `is_bipartite`, `bipartite_sets`, `bipartite_projected_graph`, `bridges`, `articulation_points`, `is_tree`, `is_forest`, `eulerian_circuit`, `adjacency_matrix`, `laplacian_matrix`, `algebraic_connectivity`, `subgraph`, `ego_graph` | Kruskal &amp; Prim MST/MaxST, Bron-Kerbosch cliques, Johnson/Paton cycles, DSATUR coloring, Batagelj-Zaversnik *k*-core, Hierholzer Eulerian, SciPy sparse Laplacians |
| [Generators &amp; Operators](/algorithms/generators-and-operators) | 22 Rust generators (`erdos_renyi_graph`, `barabasi_albert_graph`, `watts_strogatz_graph`, `stochastic_block_model`, `hypercube_graph`, `petersen_graph`, `configuration_model`, `random_regular_graph`, `powerlaw_cluster_graph`, ...) &amp; operators (`compose`, `union`, `intersection`, `disjoint_union`, `complement`, `reverse`, `relabel_nodes`) | SplitMix64 PRNG in Rust, $O(n+m)$ Erdős–Rényi, `create_using` &amp; `as_labelled=False` |

## Return Value Conventions &amp; Zero-Copy NumPy (`as_numpy=True`)

- **Indexed graphs (`IndexedGraph`, `CsrGraph`, `MmapGraph`)**: Direct methods return Python `list`s indexed by integer slot `0..node_capacity()`, while top-level `kg.<algo>(G)` maps them to `dict[node, value]`. Pass `as_numpy=True` to vector-returning methods (`pagerank`, `hits`, `degree_centrality`, `closeness_centrality`, `betweenness_centrality`, `eigenvector_centrality`, `katz_centrality`, `harmonic_centrality`, `clustering_coefficients`, `triangles`, `core_number`) to obtain a writable `numpy.ndarray` directly via `np.frombuffer` without Python object boxing.
- **Labelled graphs (`Graph`, `DiGraph`)**: Methods and functional wrappers return `dict[label, value]` or `list[label]`. Passing `as_numpy=True` on labelled graphs returns `(array, labels)` (or `{'scores': array, 'nodes': labels, ...}` for `pagerank`).

## Reusable Rust Workspaces (`kerngraph-core`)

In Rust (`crates/kerngraph-core/src/workspace/mod.rs`), core algorithms also expose `*_with_workspace` entry points (`bfs_with_workspace`, `dfs_with_workspace`, `unweighted_shortest_path`, `dijkstra_with_workspace`, `connected_components_with_workspace`, `pagerank_with_workspace`) so callers running repeated queries can reuse allocated `CompactBitset`, `VecDeque`, and `Vec` buffers across calls via `ws.prepare(graph.node_capacity())`.
