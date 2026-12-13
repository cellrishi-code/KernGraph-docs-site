# Examples &amp; Tutorials

All examples below use the `kerngraph` `v0.3.0` API and can be run directly in Python. The first ten cover core workflows; **Examples 11–22** demonstrate every new algorithm, view, persistence, query, visualization, and PyData improvement introduced in `v0.2.0`–`v0.3.0`.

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

## v0.3.0 Improvements Examples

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
