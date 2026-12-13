# Graph Generators &amp; Operators

KernGraph implements **22 pure-Rust graph generators (24 exported names)** (`crates/kerngraph-core/src/generators/mod.rs`) using an internal SplitMix64 PRNG (zero external RNG dependencies) and **graph algebra operators** (`crates/kerngraph-core/src/algorithms/operators.rs` and `python/kerngraph/algorithms.py`).

## Rust Graph Generators (`python/kerngraph/generators.py`)

Every simple-graph generator supports:
- `as_labelled: bool = True` — returns `Graph`/`DiGraph` by default, or `IndexedGraph` when `as_labelled=False` (eliminating Python label tables for large generated graphs).
- `create_using: Optional[Type] = None` — instantiate directly as `kg.Graph`, `kg.DiGraph`, `kg.IndexedGraph`, or `kg.CsrGraph` (`configuration_model` defaults to `kg.MultiGraph`).

### Classic &amp; Deterministic Generators

| Generator | Description &amp; Complexity |
| :--- | :--- |
| `complete_graph(n, directed=False, ...)` | Complete graph $K_n$ ($O(n^2)$). |
| `cycle_graph(n, directed=False, ...)` | Cycle $C_n$ ($O(n)$). |
| `path_graph(n, directed=False, ...)` | Path $P_n$ ($O(n)$). |
| `star_graph(n, ...)` | Star with $n + 1$ nodes, center `0` connected to `1..=n` ($O(n)$). |
| `grid_2d_graph(m, n, periodic=False, ...)` | $m \times n$ 2D lattice with row-major IDs `r * n + c` ($O(mn)$). |
| `hypercube_graph(n, ...)` | $n$-dimensional hypercube graph with $2^n$ nodes and $n \cdot 2^{n-1}$ edges. |
| `ladder_graph(n, ...)` | Ladder graph of length $n$ ($2n$ nodes, $3n - 2$ edges). |
| `wheel_graph(n, ...)` | Wheel graph with $n$ nodes (hub `0` connected to $C_{n-1}$). |
| `barbell_graph(m1, m2, ...)` | Two $K_{m1}$ cliques connected by a path of $m_2$ nodes. |
| `lollipop_graph(m, n, ...)` | Complete graph $K_m$ joined to a path of $n$ nodes. |
| `balanced_tree(r, h, ...)` | Perfectly balanced $r$-ary tree of height $h$. |
| `petersen_graph(...)` | Classic 3-regular Petersen graph (`10` nodes, `15` edges). |
| `karate_club_graph(...)` | Classic Zachary's Karate Club graph (`34` nodes, `78` undirected edges). |

### Random Graph Models

| Generator | Description &amp; Complexity |
| :--- | :--- |
| `erdos_renyi_graph(n, p, seed=42, directed=False, ...)` | Batagelj-Brandes geometric-skip $G(n, p)$ in **$O(n + m)$ expected time** (aliases: `fast_gnp_random_graph`, `gnp_random_graph`). |
| `gnm_random_graph(n, m, seed=42, directed=False, ...)` | Exact $m$-edge random graph $G(n, m)$ ($O(m)$). |
| `barabasi_albert_graph(n, m, seed=42, ...)` | Scale-free preferential attachment ($1 \le m < n$). |
| `watts_strogatz_graph(n, k, p, seed=42, ...)` | Small-world ring lattice rewiring ($k < n$). |
| `stochastic_block_model(sizes, p, seed=42, directed=False, ...)` | Community-structured random graph from block sizes and probability matrix `p`. |
| `configuration_model(deg_sequence, seed=42, create_using=None)` | Random multigraph (`MultiGraph` by default) matching exact degree sequence `deg_sequence`. |
| `expected_degree_graph(w, seed=42, selfloops=False, ...)` | Chung-Lu random graph with expected node degrees `w`. |
| `random_regular_graph(d, n, seed=42, ...)` | Random $d$-regular graph on $n$ nodes ($dn$ even, $d < n$). |
| `powerlaw_cluster_graph(n, m, p, seed=42, ...)` | Holme-Kim scale-free network with triad formation probability `p`. |

### Generator Examples

```python
import kerngraph as kg

# 1. Fast O(n + m) Erdos-Renyi directly as an unlabelled IndexedGraph
er = kg.erdos_renyi_graph(100_000, 0.0001, seed=42, as_labelled=False)

# 2. Target a specific graph class with create_using
ba_csr = kg.barabasi_albert_graph(500, 3, seed=1, create_using=kg.CsrGraph)
ws_idx = kg.watts_strogatz_graph(200, 4, 0.2, seed=1, create_using=kg.IndexedGraph)
kc_di  = kg.karate_club_graph(create_using=kg.DiGraph)

# 3. Classic structures
hc = kg.hypercube_graph(4)      # 16 nodes, 32 edges
pet = kg.petersen_graph()       # 10 nodes, 15 edges
tree = kg.balanced_tree(2, 3)   # 15 nodes, 14 edges

# 4. Random models (multigraph configuration model, Chung-Lu, regular, Holme-Kim)
cm = kg.configuration_model([3, 3, 2, 2], seed=7)  # returns kg.MultiGraph
rr = kg.random_regular_graph(3, 10, seed=7)
plc = kg.powerlaw_cluster_graph(25, 3, 0.5, seed=7)
sbm = kg.stochastic_block_model([20, 20], [[0.6, 0.02], [0.02, 0.6]], seed=7)
print("Hypercube:", hc.num_nodes, "CM type:", type(cm).__name__, "SBM edges:", sbm.num_edges)
```

---

## Graph Operators (`compose`, `union`, `intersection`, `disjoint_union`, `complement`, `reverse`, `relabel_nodes`)

All operators run in Rust (`CsrGraph`) when given unlabelled graphs (`IndexedGraph`, `CsrGraph`, `MmapGraph`), or preserve labels and node/edge attributes when given labelled `Graph` / `DiGraph` instances.

| Operator | Semantics |
| :--- | :--- |
| `kg.compose(G, H)` | Union of nodes and edges across `G` and `H` (edges/attrs in `H` overwrite `G` on overlap). |
| `kg.union(G, H, rename=("", ""))` | Like `compose`, optionally prefixing node labels from `G` and `H` with `rename=(p1, p2)` to keep namespaces distinct. |
| `kg.intersection(G, H)` | Nodes and edges present in both `G` and `H`. |
| `kg.disjoint_union(G, H)` | Relabels nodes to disjoint contiguous integers `0..(V_G + V_H - 1)` and combines both graphs. |
| `kg.complement(G)` | Returns the complement graph containing all missing non-self edges. |
| `kg.reverse(G, copy=True)` | Reverses edge directions on a directed graph (supports `copy=False` in-place on `DiGraph`). |
| `kg.relabel_nodes(G, mapping, copy=True)` | Remaps node labels on a `Graph` or `DiGraph` according to `mapping`. |

### Operator Examples

```python
import kerngraph as kg

G = kg.Graph([("a", "b"), ("b", "c")])
H = kg.Graph([("b", "c"), ("c", "d")])

print("Compose edges:", kg.compose(G, H).edges())
print("Intersection edges:", kg.intersection(G, H).edges())
print("Union w/ rename:", kg.union(G, H, rename=("g_", "h_")).nodes())
print("Disjoint union nodes:", kg.disjoint_union(G, H).num_nodes)
print("Complement of C4:", kg.complement(kg.cycle_graph(4)).edges())
print("Relabeled:", kg.relabel_nodes(G, {"a": "alpha"}).nodes())
```

```text
Compose edges: [('a', 'b'), ('b', 'c'), ('c', 'd')]
Intersection edges: [('b', 'c')]
Union w/ rename: ['g_a', 'g_b', 'g_c', 'h_b', 'h_c', 'h_d']
Disjoint union nodes: 6
Complement of C4: [(0, 2), (1, 3)]
Relabeled: ['alpha', 'b', 'c']
```
