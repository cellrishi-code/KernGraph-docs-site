# Communities, Flows &amp; Matching

KernGraph implements multi-level Louvain modularity optimization, modularity scoring, and propagation-based community detection in `crates/kerngraph-core/src/algorithms/community.rs`, plus Dinic max-flow / s-t min-cut, Stoer-Wagner global min-cut, Hopcroft-Karp bipartite maximum matching, and greedy maximal matching in `crates/kerngraph-core/src/algorithms/flow.rs`.

## Louvain Community Detection (`louvain_communities`, `modularity`)

<ComplexityBadge time="O(iter · (V + E))" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

Partitions nodes into communities by running **multi-level Louvain** (Phase 1 local modularity optimization + Phase 2 community coarsening) maximizing Newman-Girvan modularity $Q$ with configurable `resolution: float = 1.0`, `max_iter: int = 20`, and custom edge weight attribute `weight: Optional[str] = "weight"`.

- `kg.louvain_communities(G, resolution=1.0, max_iter=20, weight="weight")` returns `List[Set[node]]` (NetworkX convention).
- `G.louvain_communities(resolution=1.0, max_iter=20)` returns `{"communities": List[List[node]], "modularity": float}`.
- `kg.modularity(G, communities, weight="weight", resolution=1.0)` computes the modularity $Q$ of any user-supplied partition.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

K = kg.karate_club_graph()
res = K.louvain_communities(resolution=1.0, max_iter=20)
print("Communities:", len(res["communities"]), "Modularity Q:", round(res["modularity"], 4))

# Functional NetworkX-compatible signature returning List[Set]
sets = kg.louvain_communities(K)
print("Modularity via kg.modularity:", round(kg.modularity(K, sets), 4))
print("Largest community size:", max(len(c) for c in sets))
```

---

## Label Propagation Communities (`label_propagation_communities`)

<ComplexityBadge time="O(iter · (V + E))" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Runs asynchronous-order weighted label propagation in Rust for up to `max_iter` passes (`15` by default), breaking early as soon as labels stabilize. Each node adopts the neighbor community label with the largest accumulated edge weight (deterministic tie-break on smaller label ID).

### 2. Python Example

```python
import kerngraph as kg

S = kg.stochastic_block_model([15, 15], [[0.7, 0.02], [0.02, 0.7]], seed=7)
comms = kg.label_propagation_communities(S, max_iter=20)
print("Detected clusters:", [len(c) for c in comms])
```

---

## Maximum Flow (`maximum_flow`, `maximum_flow_value`), Minimum Cut &amp; `stoer_wagner`

<ComplexityBadge time="O(V² · E) Dinic / O(VE + V² log V) Stoer-Wagner" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.maximum_flow(G, s, t, capacity="weight")` returns `(flow_value, flow_dict)` containing both the maximum flow value and per-edge positive flows `{u: {v: flow}}` using **Dinic's blocking-flow algorithm**.
- `kg.maximum_flow_value(G, s, t)` (or `G.max_flow(s, t)`) returns only the scalar maximum flow value (`float`), treating edge weights as capacities (`1.0` for unweighted edges, negative weights clamped to `0.0`).
- `kg.minimum_cut(G, s, t)` (or `G.minimum_cut(s, t)`) computes the minimum *s*-*t* cut value and partitions nodes into `(reachable, non_reachable)` sets by running a BFS on Dinic's residual graph from `s`.
- `kg.stoer_wagner(G, weight="weight")` computes the **global minimum cut** of an undirected weighted graph, returning `(cut_value, (part1, part2))`.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

D = kg.DiGraph([
    ("s", "a", 10.0),
    ("s", "b", 5.0),
    ("a", "b", 15.0),
    ("a", "t", 10.0),
    ("b", "t", 10.0),
])

flow_val, flow_dict = kg.maximum_flow(D, "s", "t")
cut_val, (reach, non_reach) = kg.minimum_cut(D, "s", "t")
print("Max flow:", flow_val, "Out of s:", flow_dict["s"])
print("s-t Min cut:", cut_val, "Partition:", sorted(reach), "|", sorted(non_reach))

K = kg.karate_club_graph()
sw_val, (p1, p2) = kg.stoer_wagner(K)
print("Karate Club global min-cut:", sw_val, "Sizes:", len(p1), len(p2))
```

---

## Matching (`bipartite_maximum_matching`, `maximal_matching`)

<ComplexityBadge time="O(E · √V) Hopcroft-Karp / O(V + E) Maximal" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.bipartite_maximum_matching(G, top_nodes=None)` computes a maximum-cardinality matching in a bipartite graph using the **Hopcroft-Karp algorithm** (auto-detecting a 2-coloring via `is_bipartite()` if `top_nodes=None`), returning a symmetric `dict[u, v]`.
- `kg.maximal_matching(G)` finds a maximal edge matching (set of disjoint edges `(u, v)`) in any undirected graph as `Set[Tuple[node, node]]`.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

B = kg.Graph([("u1", "v1"), ("u1", "v2"), ("u2", "v2"), ("u3", "v3")])
matching = kg.bipartite_maximum_matching(B, top_nodes=["u1", "u2", "u3"])
print("Bipartite max matching:", {u: matching[u] for u in ["u1", "u2", "u3"]})

K = kg.karate_club_graph()
mm = kg.maximal_matching(K)
print("Maximal matching edges:", len(mm))
```
