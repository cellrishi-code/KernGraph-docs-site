<script setup lang="ts">
import { computed, ref } from 'vue'

interface ApiEntry {
  name: string
  category: string
  summary: string
  anchor: string
}

const entries: ApiEntry[] = [
  { name: 'Graph()', category: 'Graph Classes', summary: 'Undirected mutable graph with arbitrary hashable Python node labels.', anchor: '#graph' },
  { name: 'DiGraph()', category: 'Graph Classes', summary: 'Directed mutable graph with arbitrary hashable Python node labels.', anchor: '#digraph' },
  { name: 'IndexedGraph(num_nodes=0, directed=False)', category: 'Graph Classes', summary: 'Unlabelled dense integer-ID mutable graph backed directly by Rust MutableGraph.', anchor: '#indexedgraph' },
  { name: 'CsrGraph', category: 'Graph Classes', summary: 'Immutable Compressed Sparse Row graph optimized for cache-friendly analytics.', anchor: '#csrgraph' },
  { name: 'MmapGraph', category: 'Graph Classes', summary: 'Read-only memory-mapped CSR graph backed directly by a .kg file.', anchor: '#mmapgraph' },
  { name: 'kerngraph.load(path, mmap=False, ...)', category: 'Persistence', summary: 'Load a versioned .kg snapshot into memory or as a read-only MmapGraph.', anchor: '#kerngraph-load' },
  { name: 'G.transaction(wal_path=None)', category: 'Persistence', summary: 'Atomic transaction context manager with optional CRC32 WAL.', anchor: '#transactions' },
  { name: 'G.query()', category: 'Query Engine', summary: 'Start a declarative QueryBuilder executed in Rust (kerngraph-query).', anchor: '#querybuilder-compiledquery-queryresult' },
  { name: 'QueryBuilder / CompiledQuery / QueryResult', category: 'Query Engine', summary: 'Fluent filter, projection, ordering, aggregation, and subgraph extraction API.', anchor: '#querybuilder-compiledquery-queryresult' },
  { name: 'G.layout(...) / G.visualize(...) / G.draw() / G.show()', category: 'Visualization', summary: 'Rust layouts and sampling/LOD/community preprocessing with optional renderers.', anchor: '#visualization-api' },
  { name: 'kerngraph.compat.from_networkx / to_networkx', category: 'Interoperability', summary: 'Convert between NetworkX Graph/DiGraph and KernGraph.', anchor: '#kerngraph-compat' },
  { name: 'kerngraph.utils', category: 'Utilities', summary: 'Process RSS measurement and shallow Python label/dict memory estimation.', anchor: '#kerngraph-utils' },
]

const search = ref('')
const selectedCategory = ref('All')

const categories = ['All', 'Graph Classes', 'Persistence', 'Query Engine', 'Visualization', 'Interoperability', 'Utilities']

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
        placeholder="Filter API symbols (e.g., CsrGraph, load, transaction, pagerank)..."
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
