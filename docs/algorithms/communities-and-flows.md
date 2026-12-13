# Communities, Flows &amp; Matching

KernGraph implements modularity-based and propagation-based community detection in `crates/kerngraph-core/src/algorithms/community.rs`, and Dinic max-flow, s-t min-cut, and Hopcroft-Karp bipartite maximum matching in `crates/kerngraph-core/src/algorithms/flow.rs`.

## Louvain Community Detection (`louvain_communities`)

<ComplexityBadge time="O(iter · (V + E))" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Partitions nodes into communities by greedily maximizing Newman-Girvan modularity $Q$ with configurable `resolution: float = 1.0` and `max_iter: int = 20`.

- `kg.louvain_communities(G, resolution=1.0, max_iter=20)` returns `List[Set[node]]` (NetworkX convention).
- `G.louvain_communities(resolution=1.0, max_iter=20)` returns `{"communities": List[List[node]], "modularity": float}`.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

K = kg.karate_club_graph()
res = K.louvain_communities(resolution=1.0, max_iter=20)
print("Communities:", len(res["communities"]), "Modularity Q:", round(res["modularity"], 4))

# Functional NetworkX-compatible signature returning List[Set]
sets = kg.louvain_communities(K)
print("Largest community size:", max(len(c) for c in sets))
```

```text
Communities: 6 Modularity Q: 0.3614
Largest community size: 11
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

## Maximum Flow (`maximum_flow_value` / `max_flow`) &amp; Minimum Cut (`minimum_cut`)

<ComplexityBadge time="O(V² · E) worst / O(E√V) unit caps (Dinic)" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.maximum_flow_value(G, s, t)` (or `G.max_flow(s, t)`) computes the maximum flow from `s` to `t` using **Dinic's blocking-flow algorithm**, treating edge weights as capacities (`1.0` for unweighted edges, negative weights clamped to `0.0`).
- `kg.minimum_cut(G, s, t)` (or `G.minimum_cut(s, t)`) computes the minimum *s*-*t* cut value and partitions nodes into `(reachable, non_reachable)` sets by running a BFS on Dinic's residual graph from `s`.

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

flow = kg.maximum_flow_value(D, "s", "t")
cut_val, (reach, non_reach) = kg.minimum_cut(D, "s", "t")
print("Max flow:", flow, "Min cut:", cut_val)
print("Cut partition:", sorted(reach), "|", sorted(non_reach))
```

```text
Max flow: 15.0 Min cut: 15.0
Cut partition: ['s'] | ['a', 'b', 't']
```

---

## Bipartite Maximum Matching (`bipartite_maximum_matching`)

<ComplexityBadge time="O(E · √V)" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes a maximum-cardinality matching in a bipartite graph using the **Hopcroft-Karp algorithm**. If `top_nodes=None`, KernGraph automatically discovers a valid 2-coloring across components via `is_bipartite()` (raising `ValueError` if an odd cycle exists).

- `kg.bipartite_maximum_matching(G, top_nodes=None)` returns a symmetric `dict[u, v]` mapping each matched node to its partner.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

B = kg.Graph([("u1", "v1"), ("u1", "v2"), ("u2", "v2"), ("u3", "v3")])
matching = kg.bipartite_maximum_matching(B, top_nodes=["u1", "u2", "u3"])
print("Matched pairs:", {u: matching[u] for u in ["u1", "u2", "u3"]})
```

```text
Matched pairs: {'u1': 'v1', 'u2': 'v2', 'u3': 'v3'}
```
