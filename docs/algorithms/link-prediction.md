# Link Prediction &amp; Node Similarity

KernGraph implements five classic neighborhood-based link prediction and structural similarity measures in `crates/kerngraph-core/src/algorithms/similarity.rs`.

All link prediction algorithms execute in compiled Rust over sorted deduplicated neighbor sets (`O(deg(u) + deg(v))` set intersection per pair) with the Python GIL released, and require **undirected** graphs (`Graph`, `IndexedGraph(directed=False)`, undirected `CsrGraph` / `MmapGraph`).

## Available Functions

<ComplexityBadge time="O(|ebunch| · deg_max) / O(V² · deg_max) when ebunch=None" space="O(V + E)" graphTypes="Undirected only (Graph, IndexedGraph, CsrGraph, MmapGraph)" />

| Function | Formula | Output |
| :--- | :--- | :--- |
| `common_neighbors(G, u, v)` | $N(u) \cap N(v)$ | `List[node]` of shared neighbors of `u` and `v`. |
| `jaccard_coefficient(G, ebunch=None)` | $\frac{\|N(u) \cap N(v)\|}{\|N(u) \cup N(v)\|}$ | `List[Tuple[u, v, float]]` (`0.0` if union empty). |
| `adamic_adar_index(G, ebunch=None)` | $\sum_{w \in N(u) \cap N(v)} \frac{1}{\ln \|N(w)\|}$ | `List[Tuple[u, v, float]]` (skips $w$ with degree $\le 1$). |
| `resource_allocation_index(G, ebunch=None)` | $\sum_{w \in N(u) \cap N(v)} \frac{1}{\|N(w)\|}$ | `List[Tuple[u, v, float]]`. |
| `preferential_attachment(G, ebunch=None)` | $\|N(u)\| \cdot \|N(v)\|$ | `List[Tuple[u, v, int]]`. |

::: tip Evaluating specific candidate pairs with `ebunch`
When `ebunch=None`, KernGraph evaluates **all non-edges** $\binom{V}{2} - E$ in the graph. For large graphs, always pass an explicit `ebunch=[(u1, v1), (u2, v2), ...]` of candidate pairs to score only the pairs you care about.
:::

## Python Example &amp; Output

```python
import kerngraph as kg

K = kg.karate_club_graph()
candidates = [(0, 33), (2, 14), (4, 5)]

print("Common neighbors (0, 33):", kg.common_neighbors(K, 0, 33))
print("Jaccard:", kg.jaccard_coefficient(K, candidates))
print("Adamic-Adar:", [(u, v, round(s, 3)) for u, v, s in kg.adamic_adar_index(K, candidates)])
print("Resource Alloc:", [(u, v, round(s, 3)) for u, v, s in kg.resource_allocation_index(K, candidates)])
print("Pref. Attach:", kg.preferential_attachment(K, candidates))
```

```text
Common neighbors (0, 33): [8, 13, 19, 31]
Jaccard: [(0, 33, 0.13793103448275862), (2, 14, 0.09090909090909091), (4, 5, 0.75)]
Adamic-Adar: [(0, 33, 2.711), (2, 14, 0.402), (4, 5, 1.992)]
Resource Alloc: [(0, 33, 0.9), (2, 14, 0.083), (4, 5, 0.646)]
Pref. Attach: [(0, 33, 272), (2, 14, 20), (4, 5, 12)]
```
