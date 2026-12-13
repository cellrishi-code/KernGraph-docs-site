# Traversal Algorithms (BFS & DFS)

KernGraph implements iterative Breadth-First Search (`bfs`) and Depth-First Search (`dfs`) in `crates/kerngraph-core/src/algorithms/traversal.rs`.

## Breadth-First Search (`bfs`)

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Explores a graph level-by-level starting from `source`, discovering all reachable vertices in non-decreasing order of unweighted hop distance and recording the BFS spanning-tree parents and hop distances.

### 2. Conceptual Explanation

BFS maintains a FIFO frontier queue. Starting at hop distance $d = 0$ for `source`, every unvisited neighbor of a node at distance $d$ is discovered at distance $d + 1$ and appended to the back of the queue. Because edges have unit hop cost, the first time a vertex is reached is guaranteed to be a shortest unweighted path from `source`.

Step through it on the same graph used in the Python example below:

<TraversalPlayer algorithm="bfs" />

### 3. How It Works Internally

1. Validates `graph.has_node(source)` (raises `KeyError` if missing).
2. Prepares `TraversalWorkspace`: resets a `CompactBitset` (`visited`, 1 bit per node), clears `queue: VecDeque<NodeId>`, and fills `parents` and `distances` (`Vec<u32>`) with `u32::MAX`.
3. Marks `source` visited, sets `distances[source] = 0`, and pushes `source` onto `ws.queue`.
4. Pops nodes from the front of `ws.queue` using `graph.out_neighbors_slice(u)` (fast contiguous slice path on `CsrGraph`, `MmapCsrGraph`, and un-tombstoned `MutableGraph`) or `graph.visit_out_neighbors(u, ...)`, marking new neighbors atomically via `ws.visited.test_and_set(vi)`.
5. Releases the Python GIL with `py.detach` during Rust execution.

### 4. Time Complexity

$O(V + E)$ in the reachable component, where $V$ is `node_capacity()` (for workspace reset) and $E$ is the number of traversed adjacency entries.

### 5. Space Complexity

$O(V)$ for `visited` (`CompactBitset`, $\approx V/8$ bytes), `parents` ($4V$ bytes), `distances` ($4V$ bytes), `queue`, and `order`.

### 6. Python Example

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("A", "B"), ("A", "C"), ("B", "D"), ("C", "E")])

res = G.bfs("A")
print("Order:", res["order"])
print("Distances:", res["distances"])
print("Parents:", res["parents"])
```

### 7. Expected Output

```text
Order: ['A', 'B', 'C', 'D', 'E']
Distances: {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 2}
Parents: {'A': None, 'B': 'A', 'C': 'A', 'D': 'B', 'E': 'C'}
```

*(Note: on `IndexedGraph` / `CsrGraph` / `MmapGraph`, `parents` and `distances` are `list`s of length `node_capacity()` with `None` for root parent or unreachable nodes.)*

### 8. Practical Applications

- Computing hop distances and shortest paths in unweighted networks.
- Discovering reachable subgraphs from a seed node.
- Level-by-level social or dependency expansion.

### 9. Limitations

- Ignores edge weights; use `dijkstra()` or `bellman_ford()` for weighted shortest paths.
- Traversal order among neighbors at the same level reflects underlying adjacency order (insertion/sorted order in `MutableGraph` / `CsrGraph`).

---

## Depth-First Search (`dfs`)

<ComplexityBadge time="O(V + E)" space="O(V)" graphTypes="Graph, DiGraph, IndexedGraph, CsrGraph, MmapGraph" />

### 1. What It Does

Explores as far as possible along each branch from `source` before backtracking, returning both the visitation `order` and the DFS spanning-tree `parents` across all graph types (`Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, and `MmapGraph`).

For NetworkX-style edge iteration and tree construction, you can also use `kg.bfs_edges(G, source)`, `kg.dfs_edges(G, source)`, `kg.bfs_tree(G, source)`, and `kg.dfs_tree(G, source)`, which reconstruct exact branching tree edges from `parents` (and return a directed `DiGraph` spanning tree for `bfs_tree` / `dfs_tree`).

### 2. Conceptual Explanation

DFS uses a LIFO stack rather than a FIFO queue, plunging down outgoing edges from the most recently discovered vertex until no unvisited neighbors remain, then backtracking.

Here is the directed graph from the Python example below, one pop at a time:

<TraversalPlayer algorithm="dfs" />

### 3. How It Works Internally

KernGraph uses an **explicit iterative stack** (`ws.stack: Vec<NodeId>`) rather than Rust call-stack recursion, preventing stack overflows on deep graphs (such as million-node chains):

1. Pushes `source` onto `ws.stack`.
2. Pops `u`; skips if `ws.visited.test_and_set(u)` is `false` (already visited).
3. Collects `u`'s neighbors into a reused `scratch_nbrs` buffer and pushes unvisited neighbors onto `ws.stack` in **reverse order**, so the first neighbor in adjacency order is popped first.
4. Sets `ws.parents[vi]` when a neighbor is first queued if not already assigned.

### 4. Time Complexity

$O(V + E)$ for reachable vertices and edges (plus $O(V)$ workspace preparation over `node_capacity()`).

### 5. Space Complexity

$O(V + d_{\max})$ for `visited`, `parents`, `ws.stack` (in the worst case up to $O(V + E)$ duplicate stack entries before filtering on pop), and `scratch_nbrs` ($O(\text{max degree})$).

### 6. Python Example

```python
import kerngraph as kg

G = kg.DiGraph()
G.add_edges_from([("root", "a"), ("a", "b"), ("root", "c")])

res = G.dfs("root")
print("Order:", res["order"])
print("Parents:", res["parents"])
print("DFS tree edges:", kg.dfs_edges(G, "root"))
print("BFS tree edges:", kg.bfs_edges(G, "root"))

bt = kg.bfs_tree(G, "root")
dt = kg.dfs_tree(G, "root")
print("BFS tree DiGraph edges:", bt.edges())
print("DFS tree DiGraph edges:", dt.edges())
```

### 7. Expected Output

```text
Order: ['root', 'a', 'b', 'c']
Parents: {'root': None, 'a': 'root', 'b': 'a', 'c': 'root'}
DFS tree edges: [('root', 'a'), ('a', 'b'), ('root', 'c')]
BFS tree edges: [('root', 'a'), ('a', 'b'), ('root', 'c')]
BFS tree DiGraph edges: [('root', 'a'), ('root', 'c'), ('a', 'b')]
DFS tree DiGraph edges: [('root', 'a'), ('root', 'c'), ('a', 'b')]
```

*(Note: on `IndexedGraph` / `CsrGraph` / `MmapGraph`, `parents` is a `list` indexed by `NodeId` with `None` for the root or unvisited nodes.)*

### 8. Practical Applications

- Reachability analysis and graph exploration.
- Foundation for cycle detection, Tarjan's strongly connected components, bridges, and articulation points.

### 9. Limitations

- Does not produce shortest paths; use `bfs()` or `shortest_path()` for minimum-hop paths.
- `dfs()` explores neighbors according to the graph's underlying adjacency order.
