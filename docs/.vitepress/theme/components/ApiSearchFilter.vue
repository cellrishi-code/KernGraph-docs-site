<script setup lang="ts">
import { computed, ref } from 'vue'

interface ApiEntry {
  name: string
  category: string
  summary: string
  anchor: string
}

const entries: ApiEntry[] = [
  { name: 'Graph(data=None, **attr)', category: 'Graph Classes', summary: 'Undirected mutable graph with arbitrary hashable labels, G.graph metadata, and live views.', anchor: '#graph' },
  { name: 'DiGraph(data=None, **attr)', category: 'Graph Classes', summary: 'Directed mutable graph with predecessors, successors, in_edges/out_edges, and DAG support.', anchor: '#digraph' },
  { name: 'MultiGraph / MultiDiGraph', category: 'Graph Classes', summary: 'Rust-backed undirected/directed multigraphs with keyed parallel edges, live proxies, and .kg persistence.', anchor: '#multigraph-multidigraph' },
  { name: 'SubgraphView', category: 'Live Views', summary: 'Zero-copy lazy filtered graph view via G.subgraph_view(filter_node=..., filter_edge=...).', anchor: '#subgraphview' },
  { name: 'IndexedGraph(num_nodes=0, directed=False)', category: 'Graph Classes', summary: 'Unlabelled dense integer-ID mutable graph with add_edges_from_arrays and TypedPropertyStore.', anchor: '#indexedgraph' },
  { name: 'CsrGraph', category: 'Graph Classes', summary: 'Immutable CSR graph with from_edges, from_csr_arrays, to_csr_arrays, and to_labelled.', anchor: '#csrgraph' },
  { name: 'MmapGraph', category: 'Graph Classes', summary: 'Read-only memory-mapped CSR graph with .labels and .to_labelled().', anchor: '#mmapgraph' },
  { name: 'GraphProtocol', category: 'Graph Classes', summary: 'Runtime-checkable structural typing protocol satisfied by KernGraph graph classes.', anchor: '#graphprotocol' },
  { name: 'NodeView / EdgeView / MultiEdgeView / AdjacencyView / DegreeView', category: 'Live Views', summary: 'Lazy NetworkX-compatible views with live mutable node/edge/key attribute proxies and fast nbunch.', anchor: '#live-views' },
  { name: 'bfs / dfs / bfs_edges / dfs_edges / bfs_tree / dfs_tree', category: 'Algorithms', summary: 'Iterative BFS & DFS traversals, edge iterators, and DiGraph traversal trees.', anchor: '#shared-graph-inspection-analytics-methods' },
  { name: 'shortest_path / astar_path / dijkstra / bellman_ford / floyd_warshall', category: 'Algorithms', summary: 'Bi-BFS, A*, Dijkstra, Bellman-Ford, negative_edge_cycle, Floyd-Warshall, k_shortest_paths, eccentricity/center/periphery.', anchor: '#functional-algorithms-and-operators' },
  { name: 'pagerank / hits / eigenvector_centrality / katz_centrality', category: 'Algorithms', summary: 'Link analysis & spectral centralities with personalization, weights, and as_numpy=True.', anchor: '#functional-algorithms-and-operators' },
  { name: 'degree / closeness / harmonic / betweenness / edge_betweenness', category: 'Algorithms', summary: 'Node and edge centrality metrics with Rayon multicore parallelism and zero-copy NumPy.', anchor: '#functional-algorithms-and-operators' },
  { name: 'louvain_communities / modularity / label_propagation_communities', category: 'Algorithms', summary: 'Multi-level Louvain, modularity evaluation, and weighted Label Propagation community detection.', anchor: '#functional-algorithms-and-operators' },
  { name: 'maximum_flow / minimum_cut / stoer_wagner / node_connectivity / edge_connectivity', category: 'Algorithms', summary: 'Dinic max-flow / s-t min-cut, Stoer-Wagner global min-cut, Menger connectivity, biconnected_components, matching.', anchor: '#functional-algorithms-and-operators' },
  { name: 'find_cliques / graph_clique_number / maximal_independent_set / simple_cycles / cycle_basis', category: 'Algorithms', summary: 'Bron-Kerbosch maximal cliques, maximal independent sets, Johnson simple cycles, Paton cycle basis, find_cycle.', anchor: '#functional-algorithms-and-operators' },
  { name: 'common_neighbors / jaccard / adamic_adar / resource_allocation / preferential_attachment', category: 'Link Prediction', summary: 'Neighborhood similarity and link prediction scorers over sorted Rust neighbor sets.', anchor: '#functional-algorithms-and-operators' },
  { name: 'greedy_color / k_core / k_shell / bipartite_sets / adjacency_matrix / laplacian_matrix / algebraic_connectivity', category: 'Algorithms', summary: 'DSATUR coloring, k-core/k-shell, assortativity, reciprocity, bipartite projections, and SciPy spectral matrices.', anchor: '#functional-algorithms-and-operators' },
  { name: 'complete_graph .. hypercube_graph .. configuration_model .. powerlaw_cluster_graph', category: 'Generators & Operators', summary: '22 pure-Rust generators (24 exports) with as_labelled=False and create_using support.', anchor: '#rust-graph-generators' },
  { name: 'compose / union / intersection / disjoint_union / complement / reverse / relabel_nodes', category: 'Generators & Operators', summary: 'Algebraic graph composition, set operations, complement, reversal, and relabeling.', anchor: '#functional-algorithms-and-operators' },
  { name: 'BackendInterface (backend="kerngraph") & Exceptions', category: 'Interoperability', summary: 'Direct NetworkX dispatch (`nx.pagerank(G, backend="kerngraph")`) and NetworkXNoPath / NetworkXUnfeasible exceptions.', anchor: '#networkx-backend-dispatch-exceptions' },
  { name: 'kerngraph.load / G.save / G.transaction', category: 'Persistence', summary: '.kg snapshots with __kg_meta_v2__ attrs, FLAG_MULTIGRAPH, label-aware mmap, and atomic WAL transactions.', anchor: '#persistence-transactions' },
  { name: 'G.query() / CompiledQuery / QueryResult', category: 'Query Engine', summary: 'Immutable fluent Rust query builder with auto-synced attrs and .to_pandas/.to_polars/.to_arrow.', anchor: '#querybuilder-compiledquery-queryresult' },
  { name: 'G.layout() / G.visualize() / G.draw() / G.show()', category: 'Visualization', summary: 'Rust layouts, sampling/LOD/community prep, and interactive HTML5 explorer with search & arrows.', anchor: '#visualization-api' },
  { name: 'GEXF / GML / Pajek / node_link_data / GraphML / Pandas / Polars / Arrow / SciPy / compat', category: 'Interoperability', summary: 'Exchange formats, DataFrame/Arrow/SciPy CSR bridges, and NetworkX compat (including multigraphs).', anchor: '#interoperability-and-file-i-o' },
  { name: 'show_versions() / kerngraph.utils', category: 'Utilities', summary: 'Package diagnostics, process RSS measurement, and Python container memory estimation.', anchor: '#kerngraph-utils' },
]

const search = ref('')
const selectedCategory = ref('All')

const categories = ['All', 'Graph Classes', 'Live Views', 'Algorithms', 'Link Prediction', 'Generators & Operators', 'Persistence', 'Query Engine', 'Visualization', 'Interoperability', 'Utilities']

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return entries.filter((item) => {
    const matchCat = selectedCategory.value === 'All' || item.category === selectedCategory.value
    const matchQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    return matchCat && matchQuery
  })
})
</script>

<template>
  <div class="kg-api-filter">
    <div class="kg-api-controls">
      <input
        v-model="search"
        type="search"
        class="kg-api-input"
        placeholder="Filter API symbols (e.g., CsrGraph, louvain, k_shortest_paths, pandas, as_numpy)..."
        aria-label="Filter API symbols"
      />
      <div class="kg-api-tabs">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="kg-api-tab"
          :class="{ active: selectedCategory === cat }"
          @click="selectedCategory = cat"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <div class="kg-api-list">
      <a
        v-for="item in filtered"
        :key="item.name"
        :href="item.anchor"
        class="kg-api-item"
      >
        <div class="kg-api-item-top">
          <code>{{ item.name }}</code>
          <span class="kg-api-cat">{{ item.category }}</span>
        </div>
        <div class="kg-api-desc">{{ item.summary }}</div>
      </a>
      <div v-if="filtered.length === 0" class="kg-api-empty">
        No API symbols match "{{ search }}".
      </div>
    </div>
  </div>
</template>

<style scoped>
.kg-api-filter {
  margin: 18px 0 28px;
  border: 1px solid var(--kg-glass-edge);
  border-radius: var(--kg-radius);
  background: var(--kg-glass-bg);
  -webkit-backdrop-filter: var(--kg-blur);
  backdrop-filter: var(--kg-blur);
  box-shadow: inset 0 1px 0 var(--kg-glass-shine), var(--kg-glass-shadow);
  padding: 16px;
}

.kg-api-controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 12px;
}

.kg-api-input {
  width: 100%;
  padding: 8px 12px;
  font-size: 13.5px;
  font-family: var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--kg-radius);
  outline: none;
}

.kg-api-input:focus-visible {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.kg-api-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.kg-api-tab {
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--kg-radius);
  cursor: pointer;
}

.kg-api-tab.active {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.kg-api-list {
  display: grid;
  grid-template-columns: 1fr;
  max-height: 440px;
  overflow-y: auto;
}

.kg-api-item {
  display: block;
  padding: 11px 4px;
  border-top: 1px solid var(--vp-c-divider);
  text-decoration: none !important;
}

.kg-api-item:hover {
  background: var(--vp-c-brand-soft);
}

.kg-api-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.kg-api-cat {
  font-size: 11px;
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono);
}

.kg-api-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.kg-api-empty {
  padding: 12px;
  font-size: 13px;
  color: var(--vp-c-text-3);
}
</style>
