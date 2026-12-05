# Centrality & PageRank

KernGraph implements PageRank, degree centrality, closeness centrality, and Brandes betweenness centrality in `crates/kerngraph-core/src/algorithms/centrality.rs`, with Rayon multicore parallelism available for PageRank, closeness, and betweenness.

## PageRank (`pagerank`)

<ComplexityBadge time="O(k · (V + E))" space="O(V) seq / O(V + E) parallel" parallel="Rayon pull-based (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes stationary random-walk importance scores over active vertices using damping factor `alpha` (default `0.85`), maximum iterations `max_iter` (default `100`), and L1 convergence tolerance `tol` (default `1e-6`).

### 2. Conceptual Explanation

At each power-iteration step $t+1$, a random surfer jumps uniformly to any active node with probability $1 - \alpha$, redistributes dangling-node mass (nodes with out-degree $0$), and follows outgoing edges with probability $\alpha$:

$$
R_{t+1}(v) = \frac{1 - \alpha}{N} + \frac{\alpha}{N} \sum_{u : d^+(u) = 0} R_t(u) + \alpha \sum_{u \to v} \frac{R_t(u)}{d^+(u)}
$$

Iteration stops when $\sum_v |R_{t+1}(v) - R_t(v)| < N \cdot \text{tol}$ or `max_iter` iterations are reached.

### 3. How It Works Internally

KernGraph provides two distinct execution strategies controlled by `parallel: bool`:

- **Sequential (`parallel=False`, push-based)**: Uses `CentralityWorkspace` (`current`, `next`), iterating active nodes and pushing `alpha * current[u] / out_deg[u]` into `next[v]`.
- **Parallel (`parallel=True, workers=None | int`, pull-based lock-free)**: Constructs a compact reverse CSR (`in_offsets`, `in_sources`) once, then uses Rayon (`par_iter_mut()`) so each thread computes `next[v]` exclusively from `in_sources[in_offsets[v]..in_offsets[v + 1]]`. Because every thread writes only to its own `next[v]` slot, **zero atomics or locks are required**. If `workers` is specified, a scoped `rayon::ThreadPoolBuilder` is constructed.

::: tip When to use `parallel=True`
Because `pagerank_parallel` builds a reverse CSR (`in_offsets`, `in_sources`) and initializes a Rayon thread pool, small/medium graphs (e.g., 50k nodes, 50 iterations) can be faster with `parallel=False`. Use `parallel=True` on larger graphs or high iteration counts where parallel compute dominates reverse-CSR setup.
:::

### 4. Time Complexity

- Sequential: $O(k \cdot (V + E))$ for $k$ iterations.
- Parallel: $O(V + E)$ reverse-CSR setup + $O(k \cdot (V + E) / P)$ across $P$ workers.

### 5. Space Complexity

- Sequential: $O(V)$ (`current`, `next`, `out_deg`, `active_nodes`).
- Parallel: $O(V + E)$ due to the temporary reverse CSR (`in_offsets`, `in_sources`).

### 6. Python Example

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("hub", "a"), ("hub", "b"), ("hub", "c"), ("hub", "d")])

scores = G.pagerank(alpha=0.85, max_iter=100, tol=1e-6)
print("hub:", round(scores["hub"], 4), "leaf:", round(scores["a"], 4))

# IndexedGraph / CsrGraph returns scores + metadata dict
C = G.to_csr()
res = C.pagerank(alpha=0.85, max_iter=100, tol=1e-6, parallel=True, workers=2)
print("Converged:", res["converged"], "Iters:", res["iterations"])
```

### 7. Expected Output

```text
hub: 0.4757 leaf: 0.1311
Converged: True Iters: 77
```

### 8. Practical Applications

- Ranking node importance in citation networks, web/link graphs, and dependency graphs.

### 9. Limitations

- Current `pagerank` implementation computes unweighted PageRank (edge weights are not used to weight transition probabilities).

---

## Degree Centrality (`degree_centrality`)

<ComplexityBadge time="O(V)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes normalized degree centrality for every active node:

$$
C_D(u) = \frac{\text{deg}(u)}{N - 1}
$$

where $\text{deg}(u) = \text{in\_degree}(u) + \text{out\_degree}(u)$ for directed graphs and $\text{out\_degree}(u)$ for undirected graphs (matching NetworkX convention). Returns `0.0` if $N \le 1$ or the node slot is inactive.

### 2. How It Works Internally

Single linear pass over `0..node_capacity()` reading cached `out_degree` and `in_degree` counters in $O(1)$ per vertex.

### 3. Time & Space Complexity

- **Time**: $O(V)$.
- **Space**: $O(V)$ for the output scores vector.

### 4. Python Example & Output

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([(0, 1), (0, 2), (0, 3), (0, 4)])
print(G.degree_centrality())
# {0: 1.0, 1: 0.25, 2: 0.25, 3: 0.25, 4: 0.25}
```

### 5. Applications & Limitations

Fast local connectivity ranking; does not capture global bridge/bottleneck roles or multi-hop reachability.

---

## Closeness Centrality (`closeness_centrality`)

<ComplexityBadge time="O(V · (V + E))" space="O(V) seq / O(P · V) parallel" parallel="Rayon per-source (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes Wasserman-Faust closeness centrality using unweighted shortest-path distances.

### 2. Conceptual Explanation

For source $s$ reaching $r$ other nodes with total hop distance $D = \sum_{t \neq s} d(s, t)$:

$$
C(s) = \frac{r}{D} \cdot \frac{r}{N - 1}
$$

The factor $r / (N - 1)$ is the Wasserman-Faust normalization for disconnected graphs (returning `0.0` when $r = 0$).

### 3. How It Works Internally

Runs an unweighted BFS from every active node `s` (independently per source, so `parallel=True` distributes sources across Rayon threads cleanly with zero synchronization).

### 4. Time & Space Complexity

- **Time**: $O(V \cdot (V + E))$.
- **Space**: $O(V)$ sequential; $O(P \cdot V)$ across $P$ parallel workers for per-source `dist` and `queue` buffers.

### 5. Python Example & Output

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([(0, 1), (0, 2), (0, 3), (0, 4)])
print(G.closeness_centrality(parallel=True, workers=2))
# {0: 1.0, 1: 0.5714285714285714, ...}
```

### 6. Applications & Limitations

Identifies nodes that can broadcast quickly to the rest of the network. Uses unweighted hop distances along outgoing edges; quadratic/cubic scaling on large dense graphs.

---

## Betweenness Centrality (`betweenness_centrality`)

<ComplexityBadge time="O(VE) unweighted / O(V(V+E) log V) weighted" space="O(V + E) per active worker" parallel="Rayon per-source reduction (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes Brandes exact betweenness centrality (fraction of shortest paths passing through each node), supporting `normalized: bool = True`, `weighted: bool = False`, `parallel: bool = False`, and `workers: Optional[int] = None`.

### 2. Conceptual Explanation

$$
C_B(v) = \sum_{s \neq v \neq t} \frac{\sigma_{st}(v)}{\sigma_{st}}
$$

where $\sigma_{st}$ is the number of shortest paths from $s$ to $t$ and $\sigma_{st}(v)$ is the number passing through $v$. When `normalized=True` and $N > 2$, scores are scaled by $1 / ((N - 1)(N - 2))$ (directed) or $1 / ((N - 1)(N - 2) / 2)$ (undirected, after halving double-counted undirected pairs).

### 3. How It Works Internally

Implements Brandes' two-phase algorithm per source `s`:

1. **Forward shortest-path DAG pass**: Uses BFS (`weighted=False`) or binary-heap Dijkstra (`weighted=True`, tie tolerance `1e-12`, weights clamped via `.max(0.0)`) to count shortest paths `sigma[w]` and record predecessors `preds[w]`.
2. **Back-propagation pass**: Pops vertices in non-increasing distance order from `stack`, accumulating pair-dependency `delta[v] += (sigma[v] / sigma[w]) * (1.0 + delta[w])`.
3. When `parallel=True`, Rayon maps over active sources and reduces per-source contribution vectors in parallel.

### 4. Time & Space Complexity

- **Time**: $O(V \cdot E)$ unweighted; $O(V \cdot (V + E) \log V)$ weighted.
- **Space**: $O(V + E)$ per active worker thread (`preds` + `sigma` + `delta` + `stack`).

### 5. Python Example & Output

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([(0, 1), (0, 2), (0, 3), (0, 4)])
bc = G.betweenness_centrality(normalized=True, weighted=False, parallel=True, workers=2)
print(bc)
# {0: 1.0, 1: 0.0, 2: 0.0, 3: 0.0, 4: 0.0}
```

### 6. Applications & Limitations

Detects critical bottlenecks and brokerage nodes. Exact all-pairs Brandes centrality is expensive on graphs with hundreds of thousands of nodes (no approximate k-pivot sampling variant is currently implemented).
