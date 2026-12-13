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
  { name: 'IndexedGraph(num_nodes=0, directed=False)', category: 'Graph Classes', summary: 'Unlabelled dense integer-ID mutable graph with add_edges_from_arrays and TypedPropertyStore.', anchor: '#indexedgraph' },
  { name: 'CsrGraph', category: 'Graph Classes', summary: 'Immutable CSR graph with from_edges, from_csr_arrays, to_csr_arrays, and to_labelled.', anchor: '#csrgraph' },
  { name: 'MmapGraph', category: 'Graph Classes', summary: 'Read-only memory-mapped CSR graph with .labels and .to_labelled().', anchor: '#mmapgraph' },
  { name: 'GraphProtocol', category: 'Graph Classes', summary: 'Runtime-checkable structural typing protocol satisfied by all five graph classes.', anchor: '#graphprotocol' },
  { name: 'NodeView / EdgeView / AdjacencyView / DegreeView', category: 'Live Views', summary: 'Lazy NetworkX-compatible views with live mutable node/edge attribute proxies and fast nbunch.', anchor: '#live-views' },
  { name: 'bfs / dfs / bfs_edges / dfs_edges', category: 'Algorithms', summary: 'Iterative BFS & DFS traversals returning order and parent maps across all graph types.', anchor: '#shared-graph-inspection-analytics-methods' },
  { name: 'shortest_path / dijkstra / bellman_ford / k_shortest_paths', category: 'Algorithms', summary: 'Bidirectional BFS, Dijkstra, Bellman-Ford, Yen k-shortest paths, all_simple_paths, and APSP.', anchor: '#functional-algorithms-and-operators' },
  { name: 'pagerank / hits / eigenvector_centrality / katz_centrality', category: 'Algorithms', summary: 'Link analysis & spectral centralities with personalization, weights, and as_numpy=True.', anchor: '#functional-algorithms-and-operators' },
  { name: 'degree / closeness / harmonic / betweenness / edge_betweenness', category: 'Algorithms', summary: 'Node and edge centrality metrics with Rayon multicore parallelism and zero-copy NumPy.', anchor: '#functional-algorithms-and-operators' },
  { name: 'louvain_communities / label_propagation_communities', category: 'Algorithms', summary: 'Modularity-optimizing Louvain and weighted Label Propagation community detection.', anchor: '#functional-algorithms-and-operators' },
  { name: 'maximum_flow_value / minimum_cut / bipartite_maximum_matching', category: 'Algorithms', summary: 'Dinic max-flow / s-t min-cut and Hopcroft-Karp O(E sqrt(V)) bipartite matching.', anchor: '#functional-algorithms-and-operators' },
  { name: 'common_neighbors / jaccard / adamic_adar / resource_allocation / preferential_attachment', category: 'Link Prediction', summary: 'Neighborhood similarity and link prediction scorers over sorted Rust neighbor sets.', anchor: '#functional-algorithms-and-operators' },
  { name: 'greedy_color / condensation / core_number / eulerian_circuit', category: 'Algorithms', summary: 'Graph coloring, SCC condensation, k-core, triangles, transitivity, density, trees, and Eulerian.', anchor: '#functional-algorithms-and-operators' },
  { name: 'complete_graph .. erdos_renyi_graph .. karate_club_graph', category: 'Generators & Operators', summary: '11 pure-Rust graph generators with as_labelled=False and create_using support.', anchor: '#rust-graph-generators' },
  { name: 'compose / union / intersection / disjoint_union / complement / reverse / relabel_nodes', category: 'Generators & Operators', summary: 'Algebraic graph composition, set operations, complement, reversal, and relabeling.', anchor: '#functional-algorithms-and-operators' },
  { name: 'kerngraph.load / G.save / G.transaction', category: 'Persistence', summary: '.kg snapshots with __kg_meta_v2__ attrs, label-aware mmap, and atomic WAL transactions.', anchor: '#persistence-transactions' },
  { name: 'G.query() / CompiledQuery / QueryResult', category: 'Query Engine', summary: 'Immutable fluent Rust query builder with auto-synced attrs and .to_pandas/.to_polars/.to_arrow.', anchor: '#querybuilder-compiledquery-queryresult' },
  { name: 'G.layout() / G.visualize() / G.draw() / G.show()', category: 'Visualization', summary: 'Rust layouts, sampling/LOD/community prep, and interactive HTML5 explorer with search & arrows.', anchor: '#visualization-api' },
  { name: 'Pandas / Polars / PyArrow / SciPy / GraphML / EdgeList / compat', category: 'Interoperability', summary: 'DataFrame, Arrow, SciPy CSR, GraphML, EdgeList, CSV/JSON, and NetworkX adapters.', anchor: '#interoperability-and-file-i-o' },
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
