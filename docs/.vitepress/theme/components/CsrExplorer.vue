<script setup lang="ts">
/**
 * Interactive version of the CSR layout figure: pick a node and see exactly which slice of
 * `destinations` holds its out-neighbours. Data is the figure's own example (V=4, E=5).
 */
import { computed, ref } from 'vue'

const offsets = [0, 2, 3, 5, 5]
const destinations = [1, 2, 2, 0, 3]
const weights = [2.0, 1.5, 1.0, 3.0, 0.5]
const pos: [number, number][] = [
  [52, 52],
  [208, 52],
  [90, 138],
  [214, 138],
]

const u = ref(0)
const lo = computed(() => offsets[u.value])
const hi = computed(() => offsets[u.value + 1])
const slice = computed(() => destinations.slice(lo.value, hi.value))

// Edge list in CSR order, so index k lines up with destinations[k].
const edges = destinations.map((v, k) => ({ k, from: offsets.findIndex((_, i) => k >= offsets[i] && k < offsets[i + 1]), to: v }))

function path(from: number, to: number) {
  const [x1, y1] = pos[from]
  const [x2, y2] = pos[to]
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  const nx = -dy / len
  const ny = dx / len
  // Antiparallel pairs (0->2 and 2->0) are bowed apart so both stay visible.
  const bow = edges.some((e) => e.from === to && e.to === from) ? 7 : 0
  const r = 17
  const sx = x1 + (dx / len) * r + nx * bow
  const sy = y1 + (dy / len) * r + ny * bow
  const ex = x2 - (dx / len) * (r + 6) + nx * bow
  const ey = y2 - (dy / len) * (r + 6) + ny * bow
  return `M${sx},${sy} L${ex},${ey}`
}

function onKey(e: KeyboardEvent, v: number) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    u.value = v
  }
}
</script>

<template>
  <figure class="kg-csr kg-glass">
    <div class="kg-csr-grid">
      <svg class="kg-csr-graph" viewBox="0 0 270 190" role="group" aria-label="Directed example graph. Select a node.">
        <defs>
          <marker id="kg-csr-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L8 5 L0 9z" fill="currentColor" />
          </marker>
        </defs>
        <path
          v-for="e in edges"
          :key="e.k"
          :d="path(e.from, e.to)"
          class="kg-csr-edge"
          :class="{ 'is-on': e.from === u }"
          marker-end="url(#kg-csr-arr)"
        />
        <g
          v-for="(p, v) in pos"
          :key="v"
          class="kg-csr-node"
          :class="{ 'is-on': u === v }"
          :transform="`translate(${p[0]},${p[1]})`"
          role="button"
          tabindex="0"
          :aria-pressed="u === v"
          :aria-label="`Node ${v}`"
          @click="u = v"
          @keydown="onKey($event, v)"
        >
          <circle r="17" />
          <text y="5" text-anchor="middle">{{ v }}</text>
        </g>
      </svg>

      <div class="kg-csr-arrays">
        <div class="kg-csr-arr">
          <span class="kg-csr-name">offsets</span>
          <div class="kg-csr-cells">
            <span
              v-for="(o, i) in offsets"
              :key="i"
              class="kg-cell"
              :class="{ 'is-on': i === u || i === u + 1 }"
            ><small>{{ i === 4 ? 'end' : `u=${i}` }}</small>{{ o }}</span>
          </div>
        </div>
        <div class="kg-csr-arr">
          <span class="kg-csr-name">destinations</span>
          <div class="kg-csr-cells">
            <span
              v-for="(d, k) in destinations"
              :key="k"
              class="kg-cell"
              :class="{ 'is-on': k >= lo && k < hi }"
            ><small>[{{ k }}]</small>{{ d }}</span>
          </div>
        </div>
        <div class="kg-csr-arr">
          <span class="kg-csr-name">weights</span>
          <div class="kg-csr-cells">
            <span
              v-for="(w, k) in weights"
              :key="k"
              class="kg-cell"
              :class="{ 'is-on': k >= lo && k < hi }"
            ><small>[{{ k }}]</small>{{ w.toFixed(1) }}</span>
          </div>
        </div>
      </div>
    </div>
    <figcaption class="kg-csr-caption" role="status" aria-live="polite">
      <template v-if="slice.length">
        Neighbours of node <code>{{ u }}</code> are <code>destinations[offsets[{{ u }}]..offsets[{{ u + 1 }}]]</code> =
        <code>destinations[{{ lo }}..{{ hi }}]</code> = <code>[{{ slice.join(', ') }}]</code>. One contiguous read.
      </template>
      <template v-else>
        Node <code>{{ u }}</code> has no out-edges: <code>offsets[{{ u }}]</code> and <code>offsets[{{ u + 1 }}]</code> are both
        <code>{{ lo }}</code>, so its slice <code>destinations[{{ lo }}..{{ hi }}]</code> is empty.
      </template>
      <span class="kg-csr-hint">Select a node to see its slice.</span>
    </figcaption>
  </figure>
</template>
