<script setup lang="ts">
import { computed, ref } from 'vue'
import { BENCHMARK_ROWS, type BenchmarkRow } from '../data/benchmarkReportData'

const search = ref('')
const selectedCategory = ref('All')
const selectedWinner = ref('All')
const selectedScale = ref('All')
const sortBy = ref('default')

const categories = [
  'All',
  'construction',
  'traversal',
  'parallel',
  'shortest-path',
  'centrality',
  'analysis',
  'modification',
  'serialization',
]

const winners = [
  { label: 'All', value: 'All' },
  { label: 'KernGraph', value: 'Kerngraph' },
  { label: 'KG (NX failed / timeout)', value: 'Kerngraph (NX failed)' },
  { label: 'NetworkX', value: 'NetworkX' },
  { label: 'Tie', value: 'Tie' },
  { label: 'Not Supported', value: 'NOT SUPPORTED' },
]

const scales = [
  { label: 'All Scales', value: 'All' },
  { label: 'small_*', value: 'small_' },
  { label: 'medium_*', value: 'medium_' },
  { label: 'large_*', value: 'large_' },
  { label: 'very_large_*', value: 'very_large_' },
]

function resetFilters() {
  search.value = ''
  selectedCategory.value = 'All'
  selectedWinner.value = 'All'
  selectedScale.value = 'All'
  sortBy.value = 'default'
}

const hasActiveFilters = computed(
  () =>
    search.value.trim() !== '' ||
    selectedCategory.value !== 'All' ||
    selectedWinner.value !== 'All' ||
    selectedScale.value !== 'All' ||
    sortBy.value !== 'default',
)

const filtered = computed<BenchmarkRow[]>(() => {
  const q = search.value.trim().toLowerCase()
  const rows = BENCHMARK_ROWS.filter((r) => {
    const matchCat = selectedCategory.value === 'All' || r.category === selectedCategory.value
    const matchWin = selectedWinner.value === 'All' || r.winner === selectedWinner.value
    const matchScale = selectedScale.value === 'All' || r.dataset.startsWith(selectedScale.value)
    const matchQuery =
      !q ||
      r.dataset.toLowerCase().includes(q) ||
      r.operation.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      r.winner.toLowerCase().includes(q) ||
      r.status.toLowerCase().includes(q)
    return matchCat && matchWin && matchScale && matchQuery
  })

  if (sortBy.value === 'default') return rows

  const numDesc = (a: number | null, b: number | null) => {
    if (a === null && b === null) return 0
    if (a === null) return 1
    if (b === null) return -1
    return b - a
  }

  return [...rows].sort((a, b) => {
    switch (sortBy.value) {
      case 'speedup-desc':
        return numDesc(a.speedupVal, b.speedupVal)
      case 'nx-desc':
        return numDesc(a.nxVal, b.nxVal)
      case 'kg-desc':
        return numDesc(a.kgPyVal, b.kgPyVal)
      case 'rust-desc':
        return numDesc(a.rustVal, b.rustVal)
      case 'mem-desc':
        return numDesc(a.memRedVal, b.memRedVal)
      case 'nodes-desc':
        return b.v - a.v || b.e - a.e
      default:
        return 0
    }
  })
})

function badgeClass(winner: string): string {
  if (winner === 'Kerngraph') return 'kg-badge-brand'
  if (winner === 'Kerngraph (NX failed)') return 'kg-badge-timeout'
  if (winner === 'NetworkX') return 'kg-badge-nx'
  if (winner === 'Tie') return 'kg-badge-tie'
  return 'kg-badge-muted'
}
</script>

<template>
  <div class="kg-report-explorer">
    <div class="kg-filter-panel">
      <div class="kg-filter-top">
        <input
          v-model="search"
          type="search"
          class="kg-filter-input"
          placeholder="Search dataset, operation, category, or status (e.g., bridges, pagerank, large_directed)..."
          aria-label="Filter benchmark comparisons"
        />
        <div class="kg-sort-wrap">
          <label for="kg-bench-sort" class="kg-sort-label">Sort:</label>
          <select id="kg-bench-sort" v-model="sortBy" class="kg-sort-select">
            <option value="default">Original Report Order</option>
            <option value="speedup-desc">Speedup (High → Low)</option>
            <option value="nx-desc">NX Time (Slow → Fast)</option>
            <option value="kg-desc">KG Python Time (Slow → Fast)</option>
            <option value="rust-desc">Rust Time (Slow → Fast)</option>
            <option value="mem-desc">Memory Reduction % (High → Low)</option>
            <option value="nodes-desc">Nodes V (High → Low)</option>
          </select>
        </div>
      </div>

      <div class="kg-filter-group">
        <span class="kg-group-label">Category</span>
        <div class="kg-filter-tabs">
          <button
            v-for="cat in categories"
            :key="cat"
            type="button"
            class="kg-filter-tab"
            :class="{ active: selectedCategory === cat }"
            @click="selectedCategory = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <div class="kg-filter-group">
        <span class="kg-group-label">Winner</span>
        <div class="kg-filter-tabs">
          <button
            v-for="w in winners"
            :key="w.value"
            type="button"
            class="kg-filter-tab"
            :class="{ active: selectedWinner === w.value }"
            @click="selectedWinner = w.value"
          >
            {{ w.label }}
          </button>
        </div>
      </div>

      <div class="kg-filter-group">
        <span class="kg-group-label">Scale</span>
        <div class="kg-filter-tabs">
          <button
            v-for="s in scales"
            :key="s.value"
            type="button"
            class="kg-filter-tab"
            :class="{ active: selectedScale === s.value }"
            @click="selectedScale = s.value"
          >
            {{ s.label }}
          </button>
        </div>
      </div>

      <div class="kg-filter-meta">
        <span>
          Showing <strong>{{ filtered.length }}</strong> of <strong>{{ BENCHMARK_ROWS.length }}</strong> comparisons
        </span>
        <button v-if="hasActiveFilters" type="button" class="kg-reset-btn" @click="resetFilters">
          Reset filters
        </button>
      </div>
    </div>

    <div class="kg-table-scroll">
      <table class="kg-report-table">
        <thead>
          <tr>
            <th>Dataset</th>
            <th class="num">V</th>
            <th class="num">E</th>
            <th>Category</th>
            <th>Operation</th>
            <th class="num">NX(s)</th>
            <th class="num">KG_Py(s)</th>
            <th class="num">Rust(s)</th>
            <th class="num">Speedup</th>
            <th class="num">NX_RSS_D</th>
            <th class="num">KG_Owned</th>
            <th class="num">MemRed%</th>
            <th>Status</th>
            <th>Winner</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in filtered" :key="`${row.dataset}-${row.category}-${row.operation}-${idx}`">
            <td class="mono">{{ row.dataset }}</td>
            <td class="num mono">{{ row.v.toLocaleString('en-US') }}</td>
            <td class="num mono">{{ row.e.toLocaleString('en-US') }}</td>
            <td>{{ row.category }}</td>
            <td class="mono">{{ row.operation }}</td>
            <td class="num mono">{{ row.nx }}</td>
            <td class="num mono">{{ row.kgPy }}</td>
            <td class="num mono">{{ row.rust }}</td>
            <td class="num mono strong">{{ row.speedup }}</td>
            <td class="num mono">{{ row.nxRss }}</td>
            <td class="num mono">{{ row.kgOwned }}</td>
            <td class="num mono">{{ row.memRed }}</td>
            <td class="mono">{{ row.status }}</td>
            <td>
              <span class="kg-badge" :class="badgeClass(row.winner)">{{ row.winner }}</span>
            </td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="14" class="kg-empty-row">
              No benchmark rows match the active filter criteria.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.kg-report-explorer {
  margin: 18px 0 28px;
}

.kg-filter-panel {
  border: 1px solid var(--kg-glass-edge);
  border-radius: var(--kg-radius);
  background: var(--kg-glass-bg);
  -webkit-backdrop-filter: var(--kg-blur);
  backdrop-filter: var(--kg-blur);
  box-shadow: inset 0 1px 0 var(--kg-glass-shine), var(--kg-glass-shadow);
  padding: 16px;
  margin-bottom: 18px;
}

.kg-filter-top {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.kg-filter-input {
  flex: 1 1 280px;
  padding: 8px 12px;
  font-size: 13.5px;
  font-family: var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--kg-radius);
  outline: none;
}

.kg-filter-input:focus-visible,
.kg-sort-select:focus-visible {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.kg-sort-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.kg-sort-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--vp-c-text-3);
}

.kg-sort-select {
  padding: 7px 10px;
  font-size: 13px;
  font-family: var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--kg-radius);
}

.kg-filter-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-top: 8px;
}

.kg-group-label {
  min-width: 66px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--vp-c-text-3);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.kg-filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.kg-filter-tab {
  padding: 3px 9px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-border);
  border-radius: var(--kg-radius);
  cursor: pointer;
}

.kg-filter-tab.active {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.kg-filter-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 12.5px;
  color: var(--vp-c-text-2);
}

.kg-reset-btn {
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  background: transparent;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: var(--kg-radius);
  cursor: pointer;
}

.kg-reset-btn:hover {
  background: var(--vp-c-brand-soft);
}

.kg-table-scroll {
  width: 100%;
  overflow-x: auto;
  border-top: 1px solid var(--vp-c-divider);
}

.kg-report-table {
  width: 100%;
  margin: 0 !important;
  font-size: 0.84rem !important;
  border-collapse: collapse;
}

.kg-report-table th,
.kg-report-table td {
  padding: 7px 11px 7px 0 !important;
  white-space: nowrap;
}

.kg-report-table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.kg-report-table .mono {
  font-family: var(--vp-font-family-mono);
  font-size: 0.79rem;
}

.kg-report-table .strong {
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.kg-badge {
  display: inline-block;
  padding: 1px 7px;
  border-radius: var(--kg-radius);
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 500;
}

.kg-badge-brand {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.kg-badge-timeout {
  color: var(--vp-c-brand-2);
  background: var(--vp-c-brand-soft);
  border: 1px solid color-mix(in srgb, var(--vp-c-brand-1) 30%, transparent);
}

.kg-badge-nx {
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-border);
}

.kg-badge-tie {
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
}

.kg-badge-muted {
  color: var(--vp-c-text-3);
  background: transparent;
  border: 1px solid var(--vp-c-divider);
}

.kg-empty-row {
  padding: 20px 0 !important;
  text-align: center;
  color: var(--vp-c-text-3);
}
</style>
