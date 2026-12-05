<script setup lang="ts">
defineProps<{
  time: string
  space: string
  gilFree?: boolean
  parallel?: string
  graphTypes?: string
}>()
</script>

<template>
  <div class="kg-complexity-bar">
    <div class="kg-metric">
      <span class="kg-metric-label">Time</span>
      <code>{{ time }}</code>
    </div>
    <div class="kg-metric">
      <span class="kg-metric-label">Space</span>
      <code>{{ space }}</code>
    </div>
    <div v-if="gilFree !== false" class="kg-metric">
      <span class="kg-metric-label">Execution</span>
      <span class="kg-tag">Rust · GIL released</span>
    </div>
    <div v-if="parallel" class="kg-metric">
      <span class="kg-metric-label">Parallelism</span>
      <span class="kg-tag">{{ parallel }}</span>
    </div>
    <div v-if="graphTypes" class="kg-metric">
      <span class="kg-metric-label">Graph Support</span>
      <span class="kg-tag-muted">{{ graphTypes }}</span>
    </div>
  </div>
</template>

<style scoped>
.kg-complexity-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  padding: 12px 14px;
  margin: 14px 0 20px;
  background: var(--kg-glass-bg);
  -webkit-backdrop-filter: var(--kg-blur);
  backdrop-filter: var(--kg-blur);
  border: 1px solid var(--kg-glass-edge);
  border-left: 2px solid var(--vp-c-brand-1);
  border-radius: var(--kg-radius);
  box-shadow: inset 0 1px 0 var(--kg-glass-shine);
  font-size: 13px;
}

.kg-metric {
  display: flex;
  align-items: center;
  gap: 7px;
}

.kg-metric-label {
  color: var(--vp-c-text-3);
  font-weight: 500;
}

.kg-tag {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  padding: 1px 6px;
  border-radius: var(--kg-radius);
}

.kg-tag-muted {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-text-2);
}
</style>
