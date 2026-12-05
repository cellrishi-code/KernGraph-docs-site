<template>
  <div class="kg-diagram-box">
    <svg viewBox="0 0 820 270" width="100%" role="img" aria-label="Compressed Sparse Row memory layout diagram">
      <defs>
        <marker id="csr-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
        </marker>
      </defs>

      <!-- Left: Example Directed Graph -->
      <rect x="14" y="16" width="210" height="236" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="119" y="38" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--vp-c-text-1)">Directed Example (V=4, E=5)</text>
      <text x="119" y="54" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)" font-family="var(--vp-font-family-mono)">0→1(2.0), 0→2(1.5), 1→2(1.0)</text>
      <text x="119" y="68" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)" font-family="var(--vp-font-family-mono)">2→0(3.0), 2→3(0.5)</text>

      <!-- Graph nodes -->
      <line x1="72" y1="115" x2="152" y2="115" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#csr-arrow)" />
      <line x1="65" y1="128" x2="108" y2="180" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#csr-arrow)" />
      <line x1="162" y1="128" x2="124" y2="180" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#csr-arrow)" />
      <line x1="130" y1="194" x2="174" y2="194" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#csr-arrow)" />

      <circle cx="58" cy="115" r="14" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5" />
      <text x="58" y="120" text-anchor="middle" font-size="12" font-weight="600" fill="var(--vp-c-text-1)">0</text>
      <circle cx="168" cy="115" r="14" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="168" y="120" text-anchor="middle" font-size="12" font-weight="600" fill="var(--vp-c-text-1)">1</text>
      <circle cx="115" cy="194" r="14" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="115" y="199" text-anchor="middle" font-size="12" font-weight="600" fill="var(--vp-c-text-1)">2</text>
      <circle cx="190" cy="194" r="14" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="190" y="199" text-anchor="middle" font-size="12" font-weight="600" fill="var(--vp-c-text-1)">3</text>

      <!-- Right: CSR Arrays -->
      <text x="255" y="34" font-size="12.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">offsets: Vec&lt;usize&gt;  (len = V + 1 = 5)</text>
      <g transform="translate(255, 44)" font-family="var(--vp-font-family-mono)" font-size="12">
        <rect x="0" y="0" width="60" height="32" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="30" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">0</text>
        <rect x="60" y="0" width="60" height="32" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="90" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">2</text>
        <rect x="120" y="0" width="60" height="32" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="150" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">3</text>
        <rect x="180" y="0" width="60" height="32" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="210" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">5</text>
        <rect x="240" y="0" width="60" height="32" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="270" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">5</text>
        <text x="30" y="48" text-anchor="middle" font-size="10" fill="var(--vp-c-text-3)">u=0</text>
        <text x="90" y="48" text-anchor="middle" font-size="10" fill="var(--vp-c-text-3)">u=1</text>
        <text x="150" y="48" text-anchor="middle" font-size="10" fill="var(--vp-c-text-3)">u=2</text>
        <text x="210" y="48" text-anchor="middle" font-size="10" fill="var(--vp-c-text-3)">u=3</text>
        <text x="270" y="48" text-anchor="middle" font-size="10" fill="var(--vp-c-text-3)">end</text>
      </g>

      <text x="255" y="122" font-size="12.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">destinations: Vec&lt;NodeId(u32)&gt;  (4 bytes / entry)</text>
      <g transform="translate(255, 132)" font-family="var(--vp-font-family-mono)" font-size="12">
        <rect x="0" y="0" width="90" height="32" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="45" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">1</text>
        <rect x="90" y="0" width="90" height="32" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="135" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">2</text>
        <rect x="180" y="0" width="90" height="32" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="225" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">2</text>
        <rect x="270" y="0" width="90" height="32" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="315" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">0</text>
        <rect x="360" y="0" width="90" height="32" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="405" y="20" text-anchor="middle" fill="var(--vp-c-text-1)">3</text>
      </g>

      <text x="255" y="196" font-size="12.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">weights: Option&lt;Vec&lt;f64&gt;&gt;  (None = 0 bytes when unweighted)</text>
      <g transform="translate(255, 206)" font-family="var(--vp-font-family-mono)" font-size="12">
        <rect x="0" y="0" width="90" height="30" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="45" y="19" text-anchor="middle" fill="var(--vp-c-text-2)">2.0</text>
        <rect x="90" y="0" width="90" height="30" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="135" y="19" text-anchor="middle" fill="var(--vp-c-text-2)">1.5</text>
        <rect x="180" y="0" width="90" height="30" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="225" y="19" text-anchor="middle" fill="var(--vp-c-text-2)">1.0</text>
        <rect x="270" y="0" width="90" height="30" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="315" y="19" text-anchor="middle" fill="var(--vp-c-text-2)">3.0</text>
        <rect x="360" y="0" width="90" height="30" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="405" y="19" text-anchor="middle" fill="var(--vp-c-text-2)">0.5</text>
      </g>
    </svg>
    <div class="kg-diagram-caption">
      Neighbors of node u=0 reside in the contiguous slice <code>destinations[offsets[0]..offsets[1]]</code> = <code>destinations[0..2]</code> = <code>[1, 2]</code>.
    </div>
  </div>
</template>
