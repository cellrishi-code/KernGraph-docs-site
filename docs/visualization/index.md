# Visualization

`kerngraph-viz` separates **compute-heavy layout calculation and large-graph preprocessing** (executed in pure Rust with the GIL released) from **optional rendering backends** (thin Python adapters that import Plotly, Matplotlib, or emit Graphviz DOT / standalone HTML5 Canvas).

## Rust vs. Python Responsibilities

| Stage | Executed In | What Happens |
| :--- | :--- | :--- |
| Layout coordinates (`layout()`) | **Rust** (`kerngraph-viz`) | Computes `[x, y]` positions over any `GraphView` without copying the graph. |
| Large-graph sampling (`sample_for_viz`) | **Rust** (`kerngraph-viz`) | Selects representative nodes/edges (`degree`, `snowball`, `uniform`) preserving `NodeId`. |
| Community aggregation (`aggregate_communities`) | **Rust** (`kerngraph-viz`) | Runs label propagation and collapses communities into supernodes and weighted super-edges. |
| Level-of-detail selection (`lod_select`) | **Rust** (`kerngraph-viz`) | Selects high-degree backbone or BFS local neighborhood around a `focus_node`. |
| Edge bundling controls (`edge_bundle_controls_native`) | **Rust** (`kerngraph-viz`) | Computes quadratic Bezier midpoint control points pulling edges toward graph centroid. |
| Rendering (`visualize()`, `draw()`, `show()`) | **Python** (`visualization.py`) | Formats precomputed Rust coordinates/edges for `plotly`, `matplotlib`, `graphviz`, or standalone `html`. |

## Implemented Layout Algorithms

All seven layouts are available via `G.layout(algorithm=..., iterations=60, seed=42, approx_threshold=400)`:

| Algorithm Name(s) | Behavior & Internal Implementation | Exact vs. Approximate |
| :--- | :--- | :--- |
| `"force"`, `"force_directed"`, `"force-directed"` | Fruchterman-Reingold force-directed layout with linear temperature cooling and $[-1, 1]$ normalization. Uses exact pairwise repulsion $O(V^2 + E)$ when $V \le \text{approx\_threshold}$, and switches automatically to a 2D spatial grid ($3 \times 3$ cell neighborhood repulsion, $O(V + E)$ per iteration) when $V > \text{approx\_threshold}$. | Exact when $V \le \text{approx\_threshold}$; approximate when $V > \text{approx\_threshold}$ |
| `"fruchterman_reingold"`, `"fruchterman-reingold"`, `"fr"` | Explicit alias for Fruchterman-Reingold exact / spatial-grid layout. | Same as above |
| `"spring"` | Spring-embedded Fruchterman-Reingold variant with distinct deterministic seed perturbation (`seed ^ 0x5555`). | Same as above |
| `"circular"`, `"circle"` | Places active nodes evenly around the unit circle $(\cos \theta, \sin \theta)$. | Exact (`is_approximate = False`) |
| `"spectral"` | 40 iterations of orthogonalized power iteration over the lazy random-walk operator $0.5 I + 0.5 D^{-1} A$ with SplitMix64 initialization. | Approximate (`is_approximate = True`) |
| `"hierarchical"`, `"hierarchy"`, `"layered"` | BFS layering seeded from zero-in-degree roots (or node 0 / component roots on undirected/cyclic graphs), spacing nodes uniformly across each horizontal layer. | Exact (`is_approximate = False`) |
| `"community"` | Runs 12 iterations of deterministic label-propagation community detection, arranges community clusters around a circle, and places members in local sub-circles. | Approximate (`is_approximate = True`) |

### Inspecting `LayoutResult`

```python
import kerngraph as kg

G = kg.IndexedGraph(num_nodes=600, directed=False)
G.add_edges_from([(i, i + 1) for i in range(599)] + [(0, i) for i in range(2, 40)])

lay = G.layout(algorithm="force", iterations=30, approx_threshold=200)
print(lay.metadata)
# {'algorithm': 'force_directed', 'iterations': 30, 'is_approximate': True, 'node_count': 600, 'edge_count': 637}

print(lay.positions[0])  # (x, y) tuple for node 0
```

`LayoutResult` exposes `.positions` (`dict[node, (x, y)]`), `.node_ids`, `.x`, `.y`, and `.metadata`. The `metadata["is_approximate"]` flag always reports explicitly when spatial-grid approximation or iterative spectral/community estimation was used.

## Large-Graph Preprocessing

Calling `G.visualize(...)` (or `kerngraph.visualization.prepare_visualization_data(...)`) prevents rendering backends from freezing on graphs larger than `max_nodes` (default `1500`) or `max_edges` (default `4000`):

### 1. Sampling (`sample_for_viz`)

Available natively on `_native.sample_for_viz(max_nodes=1000, max_edges=5000, strategy="degree")`:

- `"degree"` (`"degree_weighted"`): Keeps the top `max_nodes` nodes ranked by total degree (`in_degree + out_degree`).
- `"snowball"` (`"bfs"`, `"snowball_bfs"`): Runs BFS starting from the highest-degree seed (and unvisited seeds if disconnected) until `max_nodes` are collected.
- `"uniform"` (`"random"`): Deterministic strided sampling across active nodes.

Induced edges between sampled nodes are retained up to `max_edges` (prioritizing largest `|weight|`). Original `NodeId` identity is preserved.

### 2. Community Aggregation (`aggregate_communities`)

```python
# Render community overview instead of individual nodes
html_doc = G.visualize(
    layout="community",
    aggregation="community",
    backend="html",
    output_path="communities.html",
)
```

Rust runs label propagation (`detect_communities`), groups nodes into dense community supernodes (`0..K-1`), sums cross-community edge weights into `superedges`, and returns supernode sizes for visual scaling.

### 3. Level-of-Detail Selection (`lod_select`)

When `focus_node` is provided alongside `level_of_detail=True`:

```python
G.visualize(
    layout="force",
    level_of_detail=True,
    focus_node=0,
    max_nodes=250,
    max_edges=600,
    output_path="focus.html",
)
```

Rust runs a local BFS centered on `focus_node` up to `max_nodes` and `max_edges`, rendering the immediate neighborhood around the target node rather than the global graph. When `focus_node=None`, `lod_select` falls back to degree-weighted backbone sampling.

## Optional Rendering Backends

`G.visualize(...)`, `G.draw(...)` (`interactive=False`), and `G.show(...)` (`interactive=True, show=True`) accept `backend`:

| `backend` | Requirement | Output |
| :--- | :--- | :--- |
| `"auto"` (default) | None (uses `plotly` if `interactive=True` and installed; `matplotlib` if `interactive=False` and installed; otherwise falls back to `"html"`) | Automatically picks best available renderer; `.html` `output_path` always selects `"html"`. |
| `"html"` | None (built-in) | Self-contained interactive HTML5 `<canvas>` explorer (**KernGraph Explorer**) with pan/zoom, live node label search (`#search`), hover tooltips (`#tooltip` with weight/degree and neighbor count), click/hover neighborhood focus highlighting, directed arrowheads, and Reset button. |
| `"plotly"` | `pip install "kerngraph[viz]"` (`plotly>=5.0`) | Returns `plotly.graph_objects.Figure` using WebGL `Scattergl` traces; optionally writes HTML if `output_path` is given. |
| `"matplotlib"` | `pip install "kerngraph[matplotlib]"` (`matplotlib>=3.7`) | Returns `(fig)` Matplotlib `Figure` using `LineCollection` + `scatter`; optionally saves image if `output_path` is given. |
| `"graphviz"` | None (returns DOT text; requires external Graphviz to render SVG/PNG) | Returns Graphviz DOT string (`graph KernGraph { ... }` or `digraph KernGraph { ... }`). |
