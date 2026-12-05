<script setup lang="ts">
import { CATEGORY_SUMMARY, REPORT_METADATA } from '../data/benchmarkReportData'

const total = REPORT_METADATA.summary.totalComparisons

const outcomes = [
  { label: 'KernGraph wins', count: REPORT_METADATA.summary.kgWins, pct: ((REPORT_METADATA.summary.kgWins / total) * 100).toFixed(1), tone: 'brand' },
  { label: 'KernGraph (NX >45s timeout)', count: REPORT_METADATA.summary.kgNxTimeout, pct: ((REPORT_METADATA.summary.kgNxTimeout / total) * 100).toFixed(1), tone: 'brand-soft' },
  { label: 'NetworkX wins', count: REPORT_METADATA.summary.nxWins, pct: ((REPORT_METADATA.summary.nxWins / total) * 100).toFixed(1), tone: 'ink' },
  { label: 'Tie (within 5%)', count: REPORT_METADATA.summary.ties, pct: ((REPORT_METADATA.summary.ties / total) * 100).toFixed(1), tone: 'mid' },
  { label: 'Not Supported', count: REPORT_METADATA.summary.notSupported, pct: ((REPORT_METADATA.summary.notSupported / total) * 100).toFixed(1), tone: 'muted' },
]

const topSpeedups = [
  { label: 'bridges', dataset: 'small_random', nx: '0.074417s', kg: '0.000042s', speedup: 1776.07 },
  { label: 'bridges', dataset: 'medium_random', nx: '0.941577s', kg: '0.000689s', speedup: 1366.39 },
  { label: 'average_clustering', dataset: 'small_small_world', nx: '0.082846s', kg: '0.000179s', speedup: 463.99 },
  { label: 'bridges', dataset: 'medium_sparse', nx: '0.698228s', kg: '0.001658s', speedup: 421.09 },
  { label: 'average_clustering', dataset: 'medium_small_world', nx: '1.182471s', kg: '0.003012s', speedup: 392.65 },
]

const maxLog = Math.log10(1776.07 + 1)
function logPct(val: number | null): string {
  if (!val || val <= 0) return '0%'
  return `${Math.max(4, Math.min(100, (Math.log10(val + 1) / maxLog) * 100)).toFixed(1)}%`
}

const activeCategories = CATEGORY_SUMMARY.filter((c) => c.meanSpeedup !== null)
</script>

<template>
  <div class="kg-report-visuals">
    <div class="kg-kpi-grid" role="region" aria-label="Executive summary metrics">
      <div class="kg-kpi-item">
        <div class="kg-kpi-label">KernGraph Wins + NX Timeouts</div>
        <div class="kg-kpi-value">206 <span class="kg-kpi-sub">/ 242</span></div>
        <div class="kg-kpi-note">178 direct wins · 28 NX &gt;45s timeouts</div>
      </div>
      <div class="kg-kpi-item">
        <div class="kg-kpi-label">Python API Speedup vs NX</div>
        <div class="kg-kpi-value">59.01x <span class="kg-kpi-sub">mean</span></div>
        <div class="kg-kpi-note">10.51x median · 1,776.07x peak</div>
      </div>
      <div class="kg-kpi-item">
        <div class="kg-kpi-label">Owned Memory Reduction</div>
        <div class="kg-kpi-value">93.84%</div>
        <div class="kg-kpi-note">Rust-owned bytes vs NetworkX RSS delta</div>
      </div>
      <div class="kg-kpi-item">
        <div class="kg-kpi-label">Correctness &amp; FFI Profile</div>
        <div class="kg-kpi-value">181 <span class="kg-kpi-sub">PASS / 0 FAIL</span></div>
        <div class="kg-kpi-note">FFI share: 68.03% mean · 87.21% median</div>
      </div>
    </div>

    <div class="kg-diagram-box">
      <h4 class="kg-fig-heading">Outcome Distribution Across 242 Comparisons</h4>
      <div class="kg-stacked-bar" role="img" aria-label="Stacked outcome bar: 178 KernGraph wins, 28 KernGraph NX timeout, 2 NetworkX wins, 1 tie, 33 not supported">
        <div
          v-for="item in outcomes"
          :key="item.label"
          class="kg-stacked-seg"
          :class="`tone-${item.tone}`"
          :style="{ width: `${(item.count / total) * 100}%` }"
          :title="`${item.label}: ${item.count} (${item.pct}%)`"
        />
      </div>
      <ul class="kg-legend">
        <li v-for="item in outcomes" :key="item.label" class="kg-legend-item">
          <span class="kg-swatch" :class="`tone-${item.tone}`" />
          <span class="kg-legend-label">{{ item.label }}</span>
          <code class="kg-legend-val">{{ item.count }} ({{ item.pct }}%)</code>
        </li>
      </ul>

      <h4 class="kg-fig-heading kg-fig-heading-spaced">Greatest Measured Speedups (KernGraph Python vs NetworkX)</h4>
      <div class="kg-bars">
        <div v-for="item in topSpeedups" :key="`${item.label}-${item.dataset}`" class="kg-bar-row">
          <div class="kg-bar-meta">
            <span class="kg-bar-name"><code>{{ item.label }}</code> <span class="kg-bar-ds">({{ item.dataset }})</span></span>
            <span class="kg-bar-nums">NX {{ item.nx }} vs KG {{ item.kg }} · <strong>{{ item.speedup.toFixed(2) }}x</strong></span>
          </div>
          <div class="kg-bar-track">
            <div class="kg-bar-fill tone-brand" :style="{ width: `${(item.speedup / 1776.07) * 100}%` }" />
          </div>
        </div>
      </div>

      <div class="kg-diagram-caption">
        Figure 1: Outcome distribution across all 242 benchmark comparisons and the top five measured speedups (bridges and clustering coefficients).
      </div>
    </div>

    <div class="kg-diagram-box">
      <h4 class="kg-fig-heading">Per-Category Mean vs. Peak Speedup (Log Scale)</h4>
      <div class="kg-bars">
        <div v-for="cat in activeCategories" :key="cat.category" class="kg-bar-row">
          <div class="kg-bar-meta">
            <span class="kg-bar-name">
              <code>{{ cat.category }}</code>
              <span class="kg-bar-ds">({{ cat.rows }} rows · {{ cat.kgWins }} wins{{ cat.nxTimeout ? ` + ${cat.nxTimeout} NX timeout` : '' }})</span>
            </span>
            <span class="kg-bar-nums">
              mean <strong>{{ cat.meanSpeedup?.toFixed(2) }}x</strong> · max <strong>{{ cat.maxSpeedup?.toFixed(2) }}x</strong>
            </span>
          </div>
          <div class="kg-dual-track">
            <div class="kg-bar-track">
              <div class="kg-bar-fill tone-brand" :style="{ width: logPct(cat.meanSpeedup) }" :title="`Mean: ${cat.meanSpeedup}x`" />
            </div>
            <div class="kg-bar-track kg-bar-track-thin">
              <div class="kg-bar-fill tone-ink" :style="{ width: logPct(cat.maxSpeedup) }" :title="`Max: ${cat.maxSpeedup}x`" />
            </div>
          </div>
        </div>
      </div>
      <div class="kg-cat-legend">
        <span><span class="kg-swatch tone-brand" /> Category mean speedup</span>
        <span><span class="kg-swatch tone-ink" /> Category peak speedup</span>
        <span class="kg-cat-note">Note: <code>parallel</code> (20 rows) is marked NOT SUPPORTED in NetworkX baseline comparison.</span>
      </div>
      <div class="kg-diagram-caption">
        Figure 2: Per-category speedup distribution on a logarithmic scale ($\log_{10}$) across all supported comparison categories.
      </div>
    </div>
  </div>
</template>

<style scoped>
.kg-report-visuals {
  margin: 22px 0 28px;
}

.kg-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}

.kg-kpi-item {
  padding: 14px 16px;
  background: var(--kg-glass-bg);
  -webkit-backdrop-filter: var(--kg-blur);
  backdrop-filter: var(--kg-blur);
  border: 1px solid var(--kg-glass-edge);
  border-top: 2px solid var(--vp-c-brand-1);
  border-radius: var(--kg-radius);
  box-shadow: inset 0 1px 0 var(--kg-glass-shine);
}

.kg-kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--vp-c-text-3);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.kg-kpi-value {
  margin-top: 6px;
  font-family: var(--kg-serif);
  font-size: 1.7rem;
  font-weight: 600;
  line-height: 1.15;
  color: var(--vp-c-text-1);
}

.kg-kpi-sub {
  font-family: var(--vp-font-family-base);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--vp-c-text-3);
}

.kg-kpi-note {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
}

.kg-fig-heading {
  margin: 0 0 12px !important;
  font-family: var(--kg-serif);
  font-size: 1.08rem !important;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.kg-fig-heading-spaced {
  margin-top: 24px !important;
}

.kg-stacked-bar {
  display: flex;
  height: 18px;
  width: 100%;
  border-radius: var(--kg-radius);
  overflow: hidden;
  border: 1px solid var(--vp-c-border);
  background: var(--vp-c-bg);
}

.kg-stacked-seg {
  height: 100%;
  border-right: 1px solid var(--vp-c-bg);
}

.kg-stacked-seg:last-child {
  border-right: none;
}

.tone-brand { background: var(--vp-c-brand-1); }
.tone-brand-soft { background: color-mix(in srgb, var(--vp-c-brand-1) 48%, var(--vp-c-bg)); }
.tone-ink { background: var(--vp-c-text-2); }
.tone-mid { background: var(--vp-c-text-3); }
.tone-muted { background: var(--vp-c-border); }

.kg-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  list-style: none;
  padding: 0;
  margin: 12px 0 0;
}

.kg-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
  line-height: 1.4 !important;
}

.kg-legend-val {
  font-size: 11.5px;
}

.kg-swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
}

.kg-bars {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.kg-bar-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kg-bar-meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 13px;
}

.kg-bar-ds {
  color: var(--vp-c-text-3);
  font-size: 12px;
}

.kg-bar-nums {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-text-2);
}

.kg-dual-track {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kg-bar-track {
  width: 100%;
  height: 9px;
  background: var(--vp-c-bg-soft);
  border-radius: 2px;
  overflow: hidden;
}

.kg-bar-track-thin {
  height: 5px;
}

.kg-bar-fill {
  height: 100%;
  border-radius: 2px;
}

.kg-cat-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
  margin-top: 14px;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
}

.kg-cat-legend > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.kg-cat-note {
  color: var(--vp-c-text-3);
}

@media (max-width: 959px) {
  .kg-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .kg-kpi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
