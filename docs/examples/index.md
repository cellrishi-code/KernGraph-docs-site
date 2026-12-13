# Examples &amp; Tutorials

All examples below use the `kerngraph` `v0.3.1` API and can be run directly in Python. The first ten cover core workflows; **Examples 11–32** demonstrate every new algorithm, multigraph, zero-copy view, NetworkX backend dispatch, persistence, query, generator, spectral matrix, Polars/Arrow adapter, and file I/O capability in `v0.2.0`–`v0.3.1`.

## Core Workflow Examples

### 1. Building a Social Network Graph

```python
import kerngraph as kg

G = kg.Graph()
G.add_node("alice", role="engineer")
G.add_node("bob", role="designer")
G.add_edges_from([
    ("alice", "bob"),
    ("bob", "carol"),
    ("carol", "dave"),
    ("alice", "carol"),
    ("dave", "eve"),
])

print("Users:", G.num_nodes, "Connections:", G.num_edges)
print("Alice neighbors:", G.neighbors("alice"))
print("Carol degree:", G.degree("carol"))
print("Alice attrs:", G.node_attrs("alice"))
```

### 2. Finding Connected Components

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([
    ("web-1", "api-1"),
    ("api-1", "db-1"),
    ("batch-1", "queue-1"),
])

comps = G.connected_components(parallel=True)
print("Component count:", kg.number_connected_components(G))
for idx, nodes in enumerate(comps):
    print(f"Cluster {idx}: {nodes}")
```

For directed graphs, compare weak vs. strong connectivity:

```python
D = kg.DiGraph()
D.add_edges_from([("a", "b"), ("b", "c"), ("c", "a"), ("c", "d")])
print("Weakly connected:", D.weakly_connected_components())
print("Strongly connected:", D.strongly_connected_components())
```

### 3. Computing Shortest Paths

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([
    ("A", "B", 2.0),
    ("B", "C", 1.0),
    ("A", "C", 10.0),
    ("C", "D", 3.0),
])

print("Fewest hops:", G.shortest_path("A", "D", weighted=False))
print("Lowest cost:", G.shortest_path("A", "D", weighted=True))
print("Dijkstra detail:", G.dijkstra("A", "D"))
```

### 4. Running PageRank

```python
import kerngraph as kg

G = kg.DiGraph()
G.add_edges_from([
    ("page-a", "hub"),
    ("page-b", "hub"),
    ("page-c", "hub"),
    ("hub", "authority"),
    ("authority", "page-a"),
])

ranks = kg.pagerank(G, alpha=0.85, max_iter=100, tol=1e-7)
for node, score in sorted(ranks.items(), key=lambda kv: kv[1], reverse=True):
    print(f"{node}: {score:.4f}")
```

### 5. Finding Important Nodes Using Centrality

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([
    ("core", "n1"), ("core", "n2"), ("core", "n3"),
    ("core", "bridge"), ("bridge", "leaf1"), ("bridge", "leaf2"),
])

deg = G.degree_centrality()
clo = G.closeness_centrality()
bet = G.betweenness_centrality(normalized=True)

for node in G.nodes():
    print(f"{node:7s} deg={deg[node]:.3f} close={clo[node]:.3f} between={bet[node]:.3f}")
```

### 6. Building and Querying a Graph

```python
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=6, directed=False)
G.add_edges_from([(0, 1), (0, 2), (0, 3), (1, 2), (4, 5)])
G.set_node_property(0, "tier", "core")
G.set_node_property(1, "tier", "edge")

res = (
    G.query()
     .nodes()
     .where(degree__gte=2)
     .select("id", "degree", "tier")
     .order_by("degree", descending=True)
     .execute()
)
print("Matching nodes:", res.to_dicts())
print("Planner:", res.plan_summary)

aggs = G.query().edges().aggregate(total="count", sum_w=("sum", "weight")).execute()
print("Edge aggregates:", aggs.aggregates)
```

### 7. Saving and Loading a Graph

```python
import tempfile
from pathlib import Path
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("x", "y", 2.5), ("y", "z", 4.0)])

with tempfile.TemporaryDirectory() as td:
    path = Path(td) / "snapshot.kg"
    G.save(path)

    restored = kg.load(path)
    print("Type:", type(restored).__name__)
    print("Edges:", restored.edges(weights=True))
```

### 8. Working with Large Graphs

```python
import kerngraph as kg

N = 100_000
G = kg.IndexedGraph(num_nodes=N, directed=False)
G.add_edges_from([(i, (i + 1) % N) for i in range(N)])

C = G.to_csr()
print("Components:", len(C.connected_components()))
print(C.memory_report())
```

### 9. Using Memory-Mapped Graphs

```python
import tempfile
from pathlib import Path
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=10_000, directed=False)
G.add_edges_from([(i, (i + 1) % 10_000) for i in range(10_000)])
C = G.to_csr()

with tempfile.TemporaryDirectory() as td:
    path = Path(td) / "large_csr.kg"
    C.save(path)

    M = kg.load(path, mmap=True)
    print("Mapped bytes:", M.mapped_bytes, "Zero-copy aligned:", M.is_zero_copy_aligned)
    print("BFS from 0 visited:", len(M.bfs(0)["order"]))
    print("Owned edge_topology_bytes:", M.memory_report()["edge_topology_bytes"])
    del M
```

### 10. Visualizing Graph Structures

```python
import tempfile
from pathlib import Path
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=600, directed=False)
edges = [(i, i + 1) for i in range(599)] + [(0, i) for i in range(2, 40)]
G.add_edges_from(edges)

lay = G.layout(algorithm="force", iterations=25, approx_threshold=200)
print("Layout metadata:", lay.metadata)

with tempfile.TemporaryDirectory() as td:
    out = Path(td) / "explorer.html"
    html_doc = G.visualize(
        layout="force",
        sampling=True,
        level_of_detail=True,
        max_nodes=120,
        max_edges=300,
        output_path=out,
    )
    print("Wrote HTML explorer:", out.exists(), "bytes:", len(html_doc))
```

---

## v0.3.0 / v0.3.1 Improvements Examples

Each example below showcases a specific improvement or new algorithm added to KernGraph.

### 11. NetworkX-Style Constructors, Metadata &amp; Live Attribute Proxies

Construct from edge lists, adjacency dicts, or existing graphs; attach graph-level metadata (`G.graph`); mutate attributes live via `G.nodes[u]`, `G.edges[u, v]`, and `G[u][v]`; and query subsets quickly with `G.edges(nbunch)`.

```python
import kerngraph as kg

# Construct from dict-of-dicts + graph metadata
G = kg.Graph({"a": {"b": {"weight": 1.5}}, "b": {"c": {"weight": 2.0}}, "c": {"d": 3.0}}, name="backbone")
print("Graph metadata:", G.graph)

# Live mutable node & edge attribute proxies
G.nodes["a"]["role"] = "lead"
G.edges["a", "b"]["color"] = "blue"
G["a"]["b"]["weight"] = 9.5

print("Updated weight:", G.edge_weight("a", "b"))
print("Incident edges of ['a', 'd']:", G.edges(["a", "d"], data=True))
print("Degree view G.degree['b']:", G.degree["b"])
```

### 12. Directed Views &amp; Branching DFS Edges

Inspect predecessors, successors, `in_edges`, `out_edges`, and reconstruct branching DFS trees via `kg.dfs_edges`:

```python
import kerngraph as kg

D = kg.DiGraph([("root", "a"), ("a", "b"), ("root", "c"), ("b", "c")])
print("Predecessors of c:", D.predecessors("c"))
print("In-edges of c:", D.in_edges("c"))
print("Out-edges of root:", D.out_edges("root"))
print("Branching DFS edges:", kg.dfs_edges(D, "root"))

# Reverse & convert
D_rev = kg.reverse(D)
U = D.to_undirected()
```

### 13. Yen’s *k*-Shortest Paths, Simple Paths, All-Pairs &amp; Distance Metrics

```python
import kerngraph as kg

G = kg.Graph([
    ("home", "hub", 1.5),
    ("hub", "office", 2.0),
    ("home", "station", 2.0),
    ("station", "office", 2.0),
    ("hub", "station", 1.0),
])

print("Has path:", kg.has_path(G, "home", "office"))
print("Top 2 weighted routes:", kg.k_shortest_paths(G, "home", "office", k=2, weight="weight"))
print("All simple paths <= 2 hops:", kg.all_simple_paths(G, "home", "office", cutoff=2))
print("Diameter:", kg.diameter(G), "Radius:", kg.radius(G))
print("Avg shortest path:", round(kg.average_shortest_path_length(G, weight="weight"), 3))

apsp = kg.all_pairs_shortest_path_length(G, weight="weight", parallel=True)
print("home -> office APSP:", apsp["home"]["office"])
```

### 14. HITS, Eigenvector, Katz, Harmonic &amp; Edge Betweenness Centrality

```python
import kerngraph as kg

K = kg.karate_club_graph()

hubs, auth = kg.hits(K)
ev = kg.eigenvector_centrality(K, max_iter=200)
kz = kg.katz_centrality(K, alpha=0.05, beta=1.0)
hc = kg.harmonic_centrality(K, parallel=True)
eb = kg.edge_betweenness_centrality(K, normalized=True, parallel=True)

print("Top hub:", max(hubs, key=hubs.get), "Top authority:", max(auth, key=auth.get))
print("Top eigenvector:", max(ev, key=ev.get), "Top Katz:", max(kz, key=kz.get))
print("Top harmonic:", max(hc, key=hc.get))
print("Top bridge edge:", max(eb.items(), key=lambda kv: kv[1]))
```

### 15. Communities (Louvain &amp; Label Propagation), Max-Flow, Min-Cut &amp; Bipartite Matching

```python
import kerngraph as kg

# 1. Community detection on Zachary's Karate Club
K = kg.karate_club_graph()
louvain_res = K.louvain_communities(resolution=1.0, max_iter=20)
lp_comms = kg.label_propagation_communities(K, max_iter=15)
print("Louvain modularity:", round(louvain_res["modularity"], 4), "clusters:", len(louvain_res["communities"]))
print("Label propagation clusters:", len(lp_comms))

# 2. Dinic Max-Flow & s-t Minimum Cut
D = kg.DiGraph([("s", "a", 10.0), ("s", "b", 5.0), ("a", "b", 15.0), ("a", "t", 10.0), ("b", "t", 10.0)])
flow_val = kg.maximum_flow_value(D, "s", "t")
cut_val, (reach, non_reach) = kg.minimum_cut(D, "s", "t")
print("Max flow:", flow_val, "Min cut:", cut_val, "Source side:", sorted(reach))

# 3. Hopcroft-Karp Bipartite Maximum Matching
B = kg.Graph([("u1", "v1"), ("u1", "v2"), ("u2", "v2"), ("u3", "v3")])
print("Matching:", kg.bipartite_maximum_matching(B))
```

### 16. Link Prediction &amp; Node Similarity

```python
import kerngraph as kg

K = kg.karate_club_graph()
pairs = [(0, 33), (2, 14), (4, 5)]

print("Common neighbors (0, 33):", kg.common_neighbors(K, 0, 33))
print("Jaccard:", kg.jaccard_coefficient(K, pairs))
print("Adamic-Adar:", [(u, v, round(s, 3)) for u, v, s in kg.adamic_adar_index(K, pairs)])
print("Resource Allocation:", [(u, v, round(s, 3)) for u, v, s in kg.resource_allocation_index(K, pairs)])
print("Preferential Attachment:", kg.preferential_attachment(K, pairs))
```

### 17. DAG Tools, Coloring, *k*-Core, Triangles &amp; Eulerian Circuits

```python
import kerngraph as kg

# DAG operations & SCC condensation
D = kg.DiGraph([("a", "b"), ("b", "c"), ("a", "c"), ("c", "d")])
print("Is DAG:", kg.is_directed_acyclic_graph(D))
print("Lex topo sort:", kg.lexicographical_topological_sort(D))
print("Ancestors of d:", kg.ancestors(D, "d"), "Descendants of a:", kg.descendants(D, "a"))
print("Longest path:", kg.dag_longest_path(D))
print("Transitive reduction edges:", kg.transitive_reduction(D).edges())

# Coloring, k-core, triangles, density, transitivity & Eulerian circuit
C4 = kg.cycle_graph(4)
print("Greedy colors:", kg.greedy_color(C4, strategy="largest_first"))
print("k-core:", kg.core_number(C4), "Density:", round(kg.density(C4), 3))
print("Is Eulerian:", kg.is_eulerian(C4), "Circuit:", kg.eulerian_circuit(C4, source=0))
```

### 18. Pure-Rust Generators &amp; Graph Algebra Operators

```python
import kerngraph as kg

# Generate directly into CsrGraph or IndexedGraph
ba_csr = kg.barabasi_albert_graph(50, 2, seed=1, create_using=kg.CsrGraph)
sbm = kg.stochastic_block_model([10, 10], [[0.7, 0.05], [0.05, 0.7]], seed=7)
grid = kg.grid_2d_graph(3, 4)

# Algebraic operators
G = kg.Graph([("x", "y"), ("y", "z")])
H = kg.Graph([("y", "z"), ("z", "w")])
print("Compose:", kg.compose(G, H).edges())
print("Intersection:", kg.intersection(G, H).edges())
print("Union w/ rename:", kg.union(G, H, rename=("g_", "h_")).nodes())
print("Relabeled:", kg.relabel_nodes(G, {"x": "start"}).nodes())
```

### 19. Zero-Copy NumPy Output (`as_numpy=True`) &amp; 1D Array Ingestion

```python
import numpy as np
import kerngraph as kg

# Fast 1D NumPy array ingestion without Python tuples
idx = kg.IndexedGraph(num_nodes=10_000, directed=False)
srcs = np.arange(0, 9_999, dtype=np.uint32)
dsts = np.arange(1, 10_000, dtype=np.uint32)
idx.add_edges_from_arrays(srcs, dsts)

# Zero-copy writable ndarray on IndexedGraph / CsrGraph
C = idx.to_csr()
pr = C.pagerank(parallel=True, as_numpy=True)
print("Indexed PR shape:", pr["scores"].shape, "writeable:", pr["scores"].flags.writeable)

# Also works on labelled Graph / DiGraph (returns ndarray + aligned labels)
K = kg.karate_club_graph()
dc_arr, dc_labels = K.degree_centrality(as_numpy=True)
print("Labelled degree centrality array:", dc_arr.shape, len(dc_labels))
```

### 20. Upgraded `.kg` Persistence, Label-Aware Mmap &amp; Attribute Transactions

```python
import tempfile
from pathlib import Path
import kerngraph as kg

G = kg.DiGraph(project="kerngraph")
G.add_node((0, 0), kind="origin")
G.add_node((0, 1), kind="sink")
G.add_edge((0, 0), (0, 1), weight=2.5, label="step")

# Atomic transaction with attributes + deletion cleanup
with G.transaction() as tx:
    tx.add_node((1, 0), kind="relay")
    tx.add_edge((0, 1), (1, 0), weight=1.2, label="hop")

with tempfile.TemporaryDirectory() as td:
    snap = Path(td) / "labelled.kg"
    G.save(snap)

    # Full restoration of tuple labels, G.graph, node_attrs, and edge_attrs
    restored = kg.load(snap)
    assert restored.graph["project"] == "kerngraph"
    assert restored.nodes[(0, 0)]["kind"] == "origin"
    assert restored.edges[(0, 0), (0, 1)]["label"] == "step"

    # MmapGraph now decodes labels and can materialize back to DiGraph
    mm = kg.load(snap, mmap=True)
    print("Mmap labels:", mm.labels)
    mat = mm.to_labelled()
    del mm
```

### 21. Immutable Query Builder, Auto-Synced `Graph` Attrs &amp; DataFrame Exports

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("a", "b"), ("b", "c"), ("c", "d")])
G.nodes["a"]["role"] = "lead"
G.nodes["a"]["level"] = 4
G.nodes["b"]["role"] = "engineer"
G.nodes["b"]["level"] = 2

# Scalar attributes on Graph/DiGraph sync automatically into Rust queries
base = G.query().nodes().where(level__gte=2).select("id", "role", "degree").order_by("id")
r1 = base.limit(1).execute()
r2 = base.limit(2).execute()  # Safe: base query is immutable!

print("Top 1:", r1.to_dicts())
print("Top 2 as Pandas:\n", r2.to_pandas())
```

### 22. PyData (Pandas / SciPy Sparse) &amp; Standard Graph Formats (GraphML / EdgeList)

```python
import tempfile
from pathlib import Path
import pandas as pd
import kerngraph as kg

print("Environment:", kg.show_versions())

df = pd.DataFrame({"source": ["a", "b", "c"], "target": ["b", "c", "d"], "weight": [2.0, 4.0, 1.5]})
G = kg.from_pandas_edgelist(df, edge_attr="weight", create_using=kg.DiGraph)
G.nodes["a"]["tier"] = "core"
G.edges["a", "b"]["rel"] = "backbone"

# Zero-loop SciPy CSR bridge
A = kg.to_scipy_sparse_array(G.to_csr())
I_back = kg.from_scipy_sparse_array(A, directed=True)
print("SciPy nnz:", A.nnz, "Reconstructed nodes:", I_back.num_nodes)

# Attribute-preserving GraphML & EdgeList
with tempfile.TemporaryDirectory() as td:
    xml_path = Path(td) / "graph.graphml"
    kg.write_graphml(G, xml_path)
    G_xml = kg.read_graphml(xml_path)
    print("GraphML restored attrs:", G_xml.nodes["a"], G_xml.edges["a", "b"])
```

### 23. `MultiGraph` &amp; `MultiDiGraph` (Keyed Parallel Edges, Persistence &amp; NetworkX Compat)

```python
import tempfile
from pathlib import Path
import kerngraph as kg

mg = kg.MultiGraph(name="routes")
k0 = mg.add_edge("a", "b", weight=2.0, mode="rail")
k1 = mg.add_edge("a", "b", key="air", weight=5.0, carrier="k9")
print("Keys:", k0, k1, "Parallel count:", mg.number_of_edges("a", "b"))

# Live mutable attribute proxy on a specific edge key
mg["a"]["b"]["air"]["delay"] = 15
print("All (a, b) edge data:", mg.get_edge_data("a", "b"))
print("Single key attr:", mg.edges["a", "b", "air"])

# Persist to .kg (preserving labels, string edge keys, and attrs)
with tempfile.TemporaryDirectory() as td:
    snap = Path(td) / "multi.kg"
    mg.save(snap)
    loaded = kg.load(snap)
    print("Loaded type:", type(loaded).__name__, "Carrier:", loaded.edges["a", "b", "air"]["carrier"])

# MultiDiGraph in-edges, reverse, and NetworkX conversion
mdg = kg.MultiDiGraph()
mdg.add_edge("x", "y", key="k1", weight=3.0)
mdg.add_edge("x", "y", key="k2", weight=7.0)
print("In-edges with keys:", mdg.in_edges("y", keys=True))
rev = mdg.reverse()
print("Reversed has k2:", rev.has_edge("y", "x", key="k2"))

nx_mdg = kg.compat.to_networkx(mdg)
back = kg.compat.from_networkx(nx_mdg)
print("Round-trip weight:", back.edge_weight("x", "y", key="k2"))
```

### 24. Zero-Copy Filtered `SubgraphView`

```python
import kerngraph as kg

G = kg.Graph()
G.add_node("a", active=True)
G.add_node("b", active=True)
G.add_node("c", active=False)
G.add_edges_from([("a", "b", 2.0), ("b", "c", 3.0), ("a", "c", 4.0)])

view = G.subgraph_view(filter_node=lambda n: G.nodes[n].get("active", False))
print("Filtered nodes:", list(view.nodes()), "Edges:", list(view.edges()))
print("Zero-copy memory_usage:", view.memory_usage())
print("Edge weight a-b:", view["a"]["b"]["weight"])

materialized = view.copy()
print("Materialized type:", type(materialized).__name__, "Nodes:", materialized.num_nodes)
```

### 25. NetworkX Backend Dispatch (`backend="kerngraph"`), Custom Weight Attrs &amp; Exceptions

```python
import networkx as nx
import kerngraph as kg

# 1. Direct NetworkX backend dispatch into KernGraph's Rust engine
nx_k = nx.karate_club_graph()
pr = nx.pagerank(nx_k, backend="kerngraph")
conn = nx.node_connectivity(nx_k, backend="kerngraph")
cliques = nx.find_cliques(nx_k, backend="kerngraph")
print("Backend PR top:", max(pr, key=pr.get), "Connectivity:", conn, "Cliques:", len(cliques))

# 2. Custom edge weight attribute names on labelled graphs
G = kg.Graph()
G.add_edge("s", "a", cost=1.0, weight=100.0)
G.add_edge("a", "t", cost=1.0, weight=100.0)
G.add_edge("s", "t", cost=10.0, weight=1.0)
G.add_node("isolated")

print("By cost:", kg.shortest_path(G, "s", "t", weight="cost"))
print("By weight:", kg.shortest_path(G, "s", "t", weight="weight"))

# 3. Exceptions compatible with both ValueError and NetworkX exception types
try:
    kg.shortest_path(G, "s", "isolated")
except kg.NetworkXNoPath as err:
    print("Caught NetworkXNoPath (also ValueError & nx.NetworkXNoPath):", isinstance(err, nx.NetworkXNoPath))

try:
    kg.topological_sort(kg.DiGraph([("a", "b"), ("b", "a")]))
except kg.NetworkXUnfeasible as err:
    print("Caught NetworkXUnfeasible:", isinstance(err, nx.NetworkXUnfeasible))
```

### 26. A* Heuristic Search, Bellman-Ford, Floyd-Warshall, Negative Cycles &amp; Eccentricity

```python
import math
import kerngraph as kg

coords = {"a": (0.0, 0.0), "b": (1.0, 0.0), "c": (2.0, 0.0), "d": (1.0, 1.0)}
G = kg.Graph([("a", "b", 1.0), ("b", "c", 1.0), ("b", "d", 1.0), ("d", "c", 1.5)])

def euclid(u, v):
    x1, y1 = coords[u]
    x2, y2 = coords[v]
    return math.hypot(x1 - x2, y1 - y2)

print("A* path:", kg.astar_path(G, "a", "c", heuristic=euclid))
print("A* length:", kg.astar_path_length(G, "a", "c", heuristic=euclid))
print("Eccentricities:", kg.eccentricity(G))
print("Center:", kg.center(G), "Periphery:", kg.periphery(G))

# Negative weights with Bellman-Ford & Floyd-Warshall
D_neg = kg.DiGraph([("s", "a", 4.0), ("s", "b", 5.0), ("b", "a", -2.0), ("a", "c", 1.0)])
print("Bellman-Ford:", kg.bellman_ford(D_neg, "s"))
print("Negative cycle:", kg.negative_edge_cycle(D_neg))
fw = kg.floyd_warshall(D_neg)
print("Floyd-Warshall s->c:", fw["s"]["c"])

D = kg.DiGraph([("a", "b", 1.0), ("a", "c", 1.0), ("b", "d", 1.0), ("c", "d", 1.0), ("b", "c", 0.5)])
print("All shortest paths a->d:", kg.all_shortest_paths(D, "a", "d"))
```

### 27. Cliques, Independent Sets, Cycle Bases, Simple Cycles &amp; DSATUR Coloring

```python
import kerngraph as kg

G = kg.Graph([("a", "b"), ("b", "c"), ("a", "c"), ("c", "d"), ("d", "e"), ("e", "f"), ("d", "f")])
print("Maximal cliques:", kg.find_cliques(G))
print("Clique number:", kg.graph_clique_number(G))
print("Maximal independent set (seed 'a'):", kg.maximal_independent_set(G, nodes=["a"]))
print("Cycle basis:", kg.cycle_basis(G))
print("Find cycle:", kg.find_cycle(G))

D = kg.DiGraph([("a", "b"), ("b", "a"), ("b", "c"), ("c", "d"), ("d", "b")])
print("Directed simple cycles:", kg.simple_cycles(D))

K = kg.karate_club_graph()
dsatur = kg.greedy_color(K, strategy="dsatur")
print("DSATUR color count:", len(set(dsatur.values())))
```

### 28. Max-Flow Dict, Stoer-Wagner Global Min-Cut, Connectivity, Biconnected, Matching &amp; Modularity

```python
import kerngraph as kg

D = kg.DiGraph([("s", "a", 10.0), ("s", "b", 5.0), ("a", "b", 15.0), ("a", "t", 10.0), ("b", "t", 10.0)])
flow_val, flow_dict = kg.maximum_flow(D, "s", "t")
print("Max flow:", flow_val, "From s:", flow_dict["s"])

K = kg.karate_club_graph()
sw_val, (p1, p2) = kg.stoer_wagner(K)
print("Stoer-Wagner global min-cut:", sw_val, "Partition sizes:", len(p1), len(p2))
print("Node connectivity:", kg.node_connectivity(K), "Edge connectivity:", kg.edge_connectivity(K))
print("Biconnected blocks:", len(kg.biconnected_components(K)))
print("Maximal matching edges:", len(kg.maximal_matching(K)))

comms = kg.louvain_communities(K)
print("Multi-level Louvain communities:", len(comms), "Modularity:", round(kg.modularity(K, comms), 4))
```

### 29. Maximum Spanning Tree, Traversal Trees, *k*-Core, Bipartite Projections &amp; Spectral Matrices

```python
import kerngraph as kg

# Maximum spanning tree
G = kg.Graph([("a", "b", 1.0), ("b", "c", 5.0), ("a", "c", 3.0)])
max_st = kg.maximum_spanning_tree(G)
print("Max spanning tree weight:", sum(w for _, _, w in max_st.edges(weights=True)))

# Traversal trees, k-core, k-shell, assortativity, reciprocity, degree histogram
K = kg.karate_club_graph()
bt = kg.bfs_tree(K, 0)
dt = kg.dfs_tree(K, 0)
print("BFS tree edges:", bt.num_edges, "DFS tree edges:", dt.num_edges)
print("4-core nodes:", kg.k_core(K, k=4).num_nodes, "4-shell nodes:", kg.k_shell(K, k=4).num_nodes)
print("Assortativity:", round(kg.degree_assortativity_coefficient(K), 4))
print("Degree histogram[:5]:", kg.degree_histogram(K)[:5])

D = kg.DiGraph([("a", "b"), ("b", "a"), ("b", "c")])
print("Reciprocity:", round(kg.reciprocity(D), 4))

# Bipartite sets & weighted projection
bp = kg.Graph([("u1", "v1"), ("u1", "v2"), ("u2", "v1"), ("u2", "v3")])
s0, s1 = kg.bipartite_sets(bp)
proj = kg.bipartite_weighted_projected_graph(bp, ["u1", "u2"])
print("Bipartite sets:", s0, s1, "Projected weight:", proj.edge_weight("u1", "u2"))

# Spectral matrices & algebraic connectivity (Fiedler value)
A = kg.adjacency_matrix(K)
L = kg.laplacian_matrix(K)
Ln = kg.normalized_laplacian_matrix(K)
print("Matrices:", A.shape, L.shape, Ln.shape, "Algebraic connectivity:", round(kg.algebraic_connectivity(K), 5))
```

### 30. Classic &amp; Random Pure-Rust Generators

```python
import kerngraph as kg

# Classic deterministic structures
hc = kg.hypercube_graph(4)
lad = kg.ladder_graph(5)
wh = kg.wheel_graph(7)
bb = kg.barbell_graph(4, 3)
lol = kg.lollipop_graph(4, 3)
bt = kg.balanced_tree(2, 3)
pet = kg.petersen_graph()
print("Hypercube:", hc.num_nodes, "Petersen:", pet.num_nodes, pet.num_edges, "Balanced tree:", bt.num_nodes)

# Random models
cm = kg.configuration_model([3, 3, 2, 2], seed=7)  # MultiGraph
ed = kg.expected_degree_graph([3.0, 3.0, 2.0, 2.0, 2.0], seed=7)
rr = kg.random_regular_graph(3, 10, seed=7)
plc = kg.powerlaw_cluster_graph(25, 3, 0.5, seed=7)
gnp = kg.fast_gnp_random_graph(30, 0.2, seed=7)
print("Config model type:", type(cm).__name__, "Regular edges:", rr.num_edges, "Holme-Kim edges:", plc.num_edges)
```

### 31. Node-Link JSON, GEXF, GML &amp; Pajek Round-Trip I/O

```python
import tempfile
from pathlib import Path
import kerngraph as kg

D = kg.DiGraph(project="kerngraph")
D.add_node("alice", role="lead")
D.add_node("bob", role="dev")
D.add_edge("alice", "bob", weight=2.5, rel="mentor")

# Node-link JSON dictionary (also works for MultiGraph / MultiDiGraph)
nl = kg.node_link_data(D)
D_nl = kg.node_link_graph(nl)
print("node_link restored:", D_nl.nodes["alice"], D_nl.edges["alice", "bob"])

with tempfile.TemporaryDirectory() as td:
    p = Path(td)
    kg.write_gexf(D, p / "net.gexf")
    D_gexf = kg.read_gexf(p / "net.gexf")

    kg.write_gml(D, p / "net.gml")
    D_gml = kg.read_gml(p / "net.gml")

    kg.write_pajek(D, p / "net.net")
    D_pajek = kg.read_pajek(p / "net.net")
    print("GEXF/GML/Pajek edges:", D_gexf.num_edges, D_gml.num_edges, D_pajek.num_edges)
```

### 32. Polars &amp; Apache Arrow Edge-List and Query Exports

Requires optional `polars` and/or `pyarrow`:

```python
import polars as pl
import pyarrow as pa
import kerngraph as kg

# Polars DataFrame <-> DiGraph
pl_edges = pl.DataFrame({
    "source": ["alice", "bob", "carol"],
    "target": ["bob", "carol", "dave"],
    "weight": [2.0, 3.5, 1.5],
    "rel": ["mentor", "peer", "lead"],
})
G = kg.from_polars_edgelist(pl_edges, edge_attr=["weight", "rel"], create_using=kg.DiGraph)
pl_out = kg.to_polars_edgelist(G)

# Apache Arrow Table <-> DiGraph
arrow_tbl = kg.to_arrow_edgelist(G)
G_arrow = kg.from_arrow_edgelist(arrow_tbl, edge_attr=["weight", "rel"], create_using=kg.DiGraph)

# Export declarative query results directly to Polars or PyArrow
qres = G_arrow.query().nodes().where(degree__gte=1).select("id", "in_degree", "out_degree").execute()
print("Polars rows:", len(qres.to_polars()), "Arrow rows:", qres.to_arrow().num_rows)
```
