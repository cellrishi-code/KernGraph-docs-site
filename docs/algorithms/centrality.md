# Centrality &amp; Link Analysis

KernGraph implements PageRank, HITS (Hubs &amp; Authorities), Eigenvector centrality, Katz centrality, Degree centrality, Closeness centrality, Harmonic centrality, Brandes node Betweenness centrality, and Brandes Edge Betweenness centrality in `crates/kerngraph-core/src/algorithms/centrality.rs`, with Rayon multicore parallelism and zero-copy `as_numpy=True` support.

## PageRank (`pagerank`)

<ComplexityBadge time="O(k · (V + E))" space="O(V) seq / O(V + E) parallel" parallel="Rayon pull-based (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes stationary random-walk importance scores over active vertices using damping factor `alpha` (default `0.85`), maximum iterations `max_iter` (default `100`), L1 convergence tolerance `tol` (default `1e-6`), optional **edge weighting** (`weighted=True` / `weight="weight"`), and optional **personalization** vector/dict (`personalization=...`).

### 2. Conceptual Explanation

At each power-iteration step $t+1$, a random surfer restarts according to the personalization distribution $p(v)$ (uniform $1/N$ by default) with probability $1 - \alpha$, redistributes dangling-node mass (nodes with out-degree $0$), and follows outgoing edges with probability $\alpha$:

$$
R_{t+1}(v) = (1 - \alpha) p(v) + \alpha p(v) \sum_{u : d^+(u) = 0} R_t(u) + \alpha \sum_{u \to v} \frac{w_{uv}}{\sum_{z} w_{uz}} R_t(u)
$$

Iteration stops when $\sum_v |R_{t+1}(v) - R_t(v)| < N \cdot \text{tol}$ or `max_iter` iterations are reached.

### 3. How It Works Internally

- **Sequential (`parallel=False`, push-based)**: Uses `CentralityWorkspace` (`current`, `next`), iterating active nodes and pushing into `next[v]`.
- **Parallel (`parallel=True, workers=None | int`, pull-based lock-free)**: Constructs a compact reverse CSR (`in_offsets`, `in_sources`, and optional `in_weights`) once, then uses Rayon (`par_iter_mut()`) so each thread writes exclusively to its own `next[v]` slot with **zero atomics or locks**.
- **Zero-Copy NumPy (`as_numpy=True`)**: Writes `scores` into a single `PyByteArray` and wraps it via `np.frombuffer`, returning a writable `np.ndarray` (plus `'nodes'` label list on labelled `Graph`/`DiGraph`).

::: tip When to use `parallel=True`
Because `pagerank_parallel` builds a reverse CSR (`in_offsets`, `in_sources`) and initializes a Rayon thread pool, small/medium graphs (e.g., 50k nodes, 50 iterations) can be faster with `parallel=False`. Use `parallel=True` on larger graphs or high iteration counts where parallel compute dominates reverse-CSR setup.
:::

### 4. Python Example &amp; Output

```python
import kerngraph as kg

G = kg.Graph([("hub", "a", 2.0), ("hub", "b", 1.0), ("hub", "c", 1.0), ("hub", "d", 1.0)])

# Standard dict output
scores = kg.pagerank(G, alpha=0.85, personalization={"hub": 1.0}, weight="weight")
print("Personalized hub score:", round(scores["hub"], 4))

# Zero-copy writable NumPy ndarray output (works on both labelled and indexed graphs)
pr_np = G.pagerank(parallel=True, workers=2, as_numpy=True)
print("Shape:", pr_np["scores"].shape, "Writeable:", pr_np["scores"].flags.writeable)
```

---

## HITS Hubs &amp; Authorities (`hits`)

<ComplexityBadge time="O(k · (V + E))" space="O(V + E)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Computes Kleinberg's **Hubs and Authorities (HITS)** scores via power iteration (`max_iter=100`, `tol=1e-8`, `normalized=True`).

- `kg.hits(G, ...)` returns `(hubs_dict, authorities_dict)`.
- `G.hits(..., as_numpy=True)` on `IndexedGraph`/`CsrGraph`/`MmapGraph` returns `{"hubs": ndarray, "authorities": ndarray, "iterations": int, "converged": bool}`.

### 2. Python Example &amp; Output

```python
import kerngraph as kg

K = kg.karate_club_graph()
hubs, auth = kg.hits(K)
top = max(hubs, key=hubs.get)
print(f"Top hub node: {top}, hub={hubs[top]:.4f}, auth={auth[top]:.4f}")
```

---

## Eigenvector Centrality (`eigenvector_centrality`) &amp; Katz Centrality (`katz_centrality`)

<ComplexityBadge time="O(k · (V + E))" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

- `kg.eigenvector_centrality(G, max_iter=100, tol=1e-6, weight=None)`: L2-normalized power iteration ($x_{t+1} = (I + A)x_t / \| \cdot \|_2$). Raises `ValueError` if it fails to converge within `max_iter`.
- `kg.katz_centrality(G, alpha=0.1, beta=1.0, max_iter=1000, tol=1e-6, normalized=True, weight=None)`: Computes attenuated walk centrality $x_{t+1}[v] = \alpha \sum_{u \to v} w_{uv} x_t[u] + \beta$.

### 2. Python Example

```python
import kerngraph as kg

G = kg.karate_club_graph()
ev = kg.eigenvector_centrality(G, max_iter=200)
kz = kg.katz_centrality(G, alpha=0.05, beta=1.0)
print("Top eigenvector:", max(ev, key=ev.get), "Top Katz:", max(kz, key=kz.get))
```

---

## Degree Centrality (`degree_centrality`)

<ComplexityBadge time="O(V)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

Computes normalized degree centrality $C_D(u) = \text{deg}(u) / (N - 1)$ in a single $O(V)$ pass over cached degree counters (`as_numpy=True` returns a `float64` ndarray, or `(ndarray, labels)` on labelled graphs).

```python
import kerngraph as kg

K = kg.karate_club_graph()
arr, labels = K.degree_centrality(as_numpy=True)
print("Array shape:", arr.shape, "Max degree centrality:", round(float(arr.max()), 4))
```

---

## Closeness Centrality (`closeness_centrality`) &amp; Harmonic Centrality (`harmonic_centrality`)

<ComplexityBadge time="O(V · (V + E))" space="O(V) seq / O(P · V) parallel" parallel="Rayon per-source (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

- **`closeness_centrality(parallel=False, workers=None, as_numpy=False)`**: Wasserman-Faust closeness centrality $C(s) = \frac{r}{D} \cdot \frac{r}{N - 1}$ over unweighted shortest-path distances.
- **`harmonic_centrality(parallel=False, workers=None, as_numpy=False)`**: Sum of reciprocal distances $H(v) = \sum_{u \neq v} \frac{1}{d(u, v)}$, well-defined even on disconnected graphs without Wasserman-Faust rescaling.

```python
import kerngraph as kg

G = kg.Graph([(0, 1), (0, 2), (0, 3), (4, 5)])  # Disconnected components
print("Closeness:", kg.closeness_centrality(G, parallel=True))
print("Harmonic:", kg.harmonic_centrality(G, parallel=True))
```

---

## Node &amp; Edge Betweenness Centrality (`betweenness_centrality`, `edge_betweenness_centrality`)

<ComplexityBadge time="O(VE) unweighted / O(V(V+E) log V) weighted" space="O(V + E) per worker" parallel="Rayon per-source reduction (parallel=True, workers=N)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What They Do

Implements exact Brandes two-phase accumulation in Rust (unweighted BFS or weighted binary-heap Dijkstra with `.max(0.0)` weight clamping and `1e-12` tie tolerance):

- `betweenness_centrality(normalized=True, weighted=False, parallel=False, workers=None, as_numpy=False)` — per-node Brandes centrality.
- `edge_betweenness_centrality(normalized=True, weighted=False, parallel=False, workers=None)` — per-edge Brandes centrality (`Dict[Tuple[node, node], float]` via `kg.edge_betweenness_centrality(G, ...)`).

### 2. Python Example &amp; Output

```python
import kerngraph as kg

G = kg.Graph([("a", "b"), ("b", "c"), ("c", "d"), ("b", "e")])
nb = kg.betweenness_centrality(G, normalized=True, parallel=True)
eb = kg.edge_betweenness_centrality(G, normalized=True, parallel=True)
print("Node betweenness:", {k: round(v, 3) for k, v in nb.items()})
print("Top bottleneck edge:", max(eb.items(), key=lambda kv: kv[1]))
```

```text
Node betweenness: {'a': 0.0, 'b': 0.833, 'c': 0.5, 'd': 0.0, 'e': 0.0}
Top bottleneck edge: (('b', 'c'), 0.6)
```
