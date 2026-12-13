# Query Engine

`kerngraph-query` provides a declarative, compiled query engine over any `GraphView` (`Graph`, `DiGraph`, `IndexedGraph`, `CsrGraph`, `MmapGraph`). Queries are constructed fluently in Python via `G.query()`, validated and planned in Rust, and executed with the GIL released.

## Quick Example

```python
import kerngraph as kg

G = kg.Graph()
G.add_edges_from([("alice", "bob"), ("bob", "carol"), ("carol", "dave"), ("bob", "eve")])

res = (
    G.query()
     .nodes()
     .where(degree__gte=2)
     .select("id", "degree")
     .execute()
)
print(res.to_dicts())
# [{'id': 'bob', 'degree': 3}, {'id': 'carol', 'degree': 2}]
print(res.plan_summary)
# CompiledQuery(strategy=FullNodeScan, needs_components=false, early_stop=None)
```

## Query Execution Pipeline

Every query moves through five distinct stages:

<QueryPipelineDiagram />

1. **Query construction (`QueryBuilder` in Python)**: Records target (`nodes`, `edges`, `neighbors`, or `shortest_path`), predicates, selected fields, ordering, limit, subgraph flag, and aggregations. On labelled `Graph` / `DiGraph`, node labels in `seed`, `source`, `target`, `id=...`, and `id__in=[...]` are translated to internal `NodeId` integers before entering Rust.
2. **Validation (`compile_query` in `kerngraph-query`)**:
   - Checks `hops >= 1` for `neighbors` queries.
   - Verifies every referenced field in predicates, `select`, `order_by`, and `aggregate` is valid for the chosen target (`QueryError::UnsupportedField`).
   - Validates operator and numeric type constraints (`QueryError::InvalidPredicate`), e.g. `in` requires a list and numeric fields (`id`, `degree`, `in_degree`, `out_degree`, `component`, `source`, `target`, `weight`, `hop`) require numeric comparison values.
3. **Planning (`CompiledQuery` & `ScanStrategy`)**:
   - Selects `IndexedNodeLookup(Vec<NodeId>)` when targeting `.nodes()` with an `id == x` or `id__in=[...]` predicate.
   - Otherwise selects `FullNodeScan`, `EdgeScan`, `NeighborTraversal`, or `ShortestPathLookup`.
   - Sets `early_stop_limit = spec.limit` **only** when `order_by` is absent, `aggregations` is empty, and `subgraph` extraction is disabled.
   - Sets `needs_components = true` **only** when `"component"` appears in predicates, `select`, `order_by`, or aggregations—avoiding connected-component computation otherwise.
4. **Execution (`execute_compiled` with `py.detach`)**: Streams across the chosen `ScanStrategy`, evaluates predicates, updates streaming aggregation accumulators, collects rows / sort keys / matched entities, sorts by `order_by` if requested, truncates to `limit`, and constructs an induced `CsrGraph` if `.subgraph()` is enabled.
5. **Results (`QueryResult`)**: Returns `.columns`, `.rows`, `.to_dicts()`, `.to_pandas()`, `.to_polars()`, `.to_arrow()`, `.aggregates`, `.subgraph` (a `CsrGraph`, preserving label mappings if the source graph was labelled), and `.plan_summary`.

## Query Targets and Supported Fields

| Target | Builder Method | Supported Fields | Default `select(...)` |
| :--- | :--- | :--- | :--- |
| Nodes | `.nodes()` | `id`, `degree`, `in_degree`, `out_degree`, `component`, any Rust `TypedPropertyStore` key | `["id"]` |
| Edges | `.edges()` | `source`, `target`, `weight` | `["source", "target", "weight"]` |
| Neighborhood | `.neighbors(seed, hops=1, include_seed=False)` | `id`, `degree`, `in_degree`, `out_degree`, `component`, `hop`, any Rust `TypedPropertyStore` key | `["id", "hop"]` |
| Shortest Path | `.shortest_path(source, target, weighted=False)` | `id`, `degree`, `in_degree`, `out_degree`, `component`, any Rust `TypedPropertyStore` key | `["id"]` |

::: info Node properties in queries (auto-synced on `Graph` / `DiGraph`)
Filtering or selecting custom node property keys (such as `.where(role="lead", level__gte=3)` or `.select("id", "role")`) reads directly from Rust's `TypedPropertyStore`. On `IndexedGraph`, set properties with `idx.set_node_property(node, key, value)`. On `Graph` and `DiGraph`, scalar attributes (`int`, `float`, `bool`, `str`) passed to `add_node`, `set_node_attrs`, or live view assignment (`G.nodes["alice"]["role"] = "lead"`) are synced automatically into Rust `TypedPropertyStore`.
:::

## Filtering Predicates

`.where(**predicates)` accepts keyword arguments formatted as `field` (equality) or `field__op`:

| Suffix | Operator | Example |
| :--- | :--- | :--- |
| *(none)* or `__eq` | Equal (`==`) | `.where(id=42)` or `.where(degree__eq=3)` |
| `__ne` | Not equal (`!=`) | `.where(component__ne=0)` |
| `__gt` | Greater than (`>`) | `.where(degree__gt=10)` |
| `__gte` | Greater than or equal (`>=`) | `.where(degree__gte=2)` |
| `__lt` | Less than (`<`) | `.where(weight__lt=5.0)` |
| `__lte` | Less than or equal (`<=`) | `.where(hop__lte=2)` |
| `__in` | Membership in list | `.where(id__in=[0, 2, 4])` |

Multiple keyword arguments in `.where(...)` or chained `.where(...)` calls are combined with logical **AND**. (While the Rust `Predicate` enum in `kerngraph-query` also defines `And`, `Or`, and `Not` AST variants, the Python `QueryBuilder.where()` API currently emits conjunctions of field comparisons.)

## Indexed Lookup vs. Full Node Scan

When querying `.nodes()`, the planner inspects predicates for `id` equality or `id__in`:

- **`IndexedNodeLookup`**: `.nodes().where(id=42)` or `.nodes().where(id__in=[10, 20, 30])` probes only those exact `NodeId` slots directly via `graph.has_node(u)` instead of scanning `0..node_capacity()`.
- **`FullNodeScan`**: All other `.nodes()` queries iterate active node IDs across `0..node_capacity()`.

## Early Termination

When `.limit(k)` is combined with no `.order_by(...)`, no `.aggregate(...)`, and no `.subgraph()`:

```python
res = C.query().nodes().where(degree__gte=2).limit(5).execute()
print(res.plan_summary)
# CompiledQuery(strategy=FullNodeScan, needs_components=false, early_stop=Some(5))
```

The executor breaks out of the node or edge scan as soon as `5` matching rows are collected, avoiding a full-graph scan.

## Ordering, Aggregations, and Subgraph Extraction

### Ordering and Limit

```python
top_hubs = (
    G.query()
     .nodes()
     .where(degree__gte=2)
     .select("id", "degree")
     .order_by("degree", descending=True)
     .limit(3)
     .execute()
)
```

### Streaming Aggregations

Supported aggregations are `"count"`, `("sum", field)`, `("min", field)`, `("max", field)`, and `("mean", field)` (or `"avg"`):

```python
stats = (
    G.query()
     .edges()
     .aggregate(edge_count="count", total_weight=("sum", "weight"), avg_weight=("mean", "weight"))
     .execute()
)
print(stats.aggregates)
# {'edge_count': 4.0, 'total_weight': 4.0, 'avg_weight': 1.0}
```

When aggregations are requested without an explicit `.select(...)`, the executor skips storing row tuples in memory (`only_aggs = true`) and accumulates aggregates in streaming variables.

### Induced Subgraph Extraction

Calling `.subgraph()` extracts a `CsrGraph` containing only the matched edges (for `.edges()`) or the induced subgraph over matched nodes (for `.nodes()`, `.neighbors()`, `.shortest_path()`):

```python
nbr_res = (
    G.query()
     .neighbors("alice", hops=2, include_seed=True)
     .select("id", "hop")
     .subgraph()
     .execute()
)
sub_csr = nbr_res.subgraph  # CsrGraph preserving labels from G
print(sub_csr.num_edges)
```

## Immutable Builder & DataFrame / Arrow Exports

`QueryBuilder` methods (`.nodes()`, `.where()`, `.select()`, `.order_by()`, `.limit()`, etc.) return cloned builders rather than mutating in place, so you can safely branch and reuse a base query:

```python
base = G.query().nodes().where(degree__gte=1).order_by("id")
top2 = base.limit(2).execute()
top4 = base.limit(4).execute()

# Export directly to Pandas, Polars, or PyArrow
df = top2.to_pandas()
# pl_df = top2.to_polars()
# arrow_tbl = top2.to_arrow()
```

## Query Compilation and Plan Reuse

Call `.compile()` to build a reusable `CompiledQuery` bound to the graph, then call `.execute()` multiple times:

```python
plan = (
    C.query()
     .nodes()
     .where(degree__gte=5)
     .select("id", "degree")
     .limit(10)
     .compile()
)

res1 = plan.execute()
res2 = plan.execute()
```

In Rust (`kerngraph-query`), `compile_query(spec)` returns a `CompiledQuery` struct whose validated `ScanStrategy`, `early_stop_limit`, and `needs_components` plan can be passed repeatedly to `execute_compiled(graph, &compiled)` without re-validating or re-planning. (In Python, `CompiledQuery.execute()` invokes `native.execute_query(...)`, passing the pre-parsed specification directly to Rust.)
