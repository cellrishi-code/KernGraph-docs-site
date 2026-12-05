# Examples & Tutorials

All ten examples below use the released `kerngraph` v0.1.0 API and can be run directly in Python.

## 1. Building a Social Network Graph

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

## 2. Finding Connected Components

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([
    ("web-1", "api-1"),
    ("api-1", "db-1"),
    ("batch-1", "queue-1"),
])

comps = G.connected_components()
print("Component count:", len(comps))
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

## 3. Computing Shortest Paths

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

## 4. Running PageRank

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

ranks = G.pagerank(alpha=0.85, max_iter=100, tol=1e-7)
for node, score in sorted(ranks.items(), key=lambda kv: kv[1], reverse=True):
    print(f"{node}: {score:.4f}")
```

## 5. Finding Important Nodes Using Centrality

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

## 6. Building and Querying a Graph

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

## 7. Saving and Loading a Graph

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

## 8. Working with Large Graphs

Use `IndexedGraph`, 2D NumPy arrays (if NumPy is installed), and `to_csr()` to keep memory minimal and traversal cache-friendly:

```python
import kerngraph as kg

N = 100_000
G = kg.IndexedGraph(num_nodes=N, directed=False)
G.add_edges_from([(i, (i + 1) % N) for i in range(N)])

C = G.to_csr()
print("Components:", len(C.connected_components()))
print(C.memory_report())
```

## 9. Using Memory-Mapped Graphs

Save a `CsrGraph` to `.kg` and reopen it read-only with `mmap=True`:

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

## 10. Visualizing Graph Structures

```python
import tempfile
from pathlib import Path
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=600, directed=False)
edges = [(i, i + 1) for i in range(599)] + [(0, i) for i in range(2, 40)]
G.add_edges_from(edges)

# Compute layout coordinates directly in Rust
lay = G.layout(algorithm="force", iterations=25, approx_threshold=200)
print("Layout metadata:", lay.metadata)

# Generate a self-contained interactive HTML explorer with Rust sampling & LOD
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
