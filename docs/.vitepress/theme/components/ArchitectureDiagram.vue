<template>
  <div class="kg-diagram-box">
    <svg viewBox="0 0 820 430" width="100%" role="img" aria-label="KernGraph layered architecture diagram">
      <defs>
        <marker id="kg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-text-3)" />
        </marker>
      </defs>

      <!-- Layer 1: Python Application -->
      <rect x="190" y="14" width="440" height="44" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="410" y="34" text-anchor="middle" font-size="13" font-weight="600" fill="var(--vp-c-text-1)">Python Application</text>
      <text x="410" y="49" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)" font-family="var(--vp-font-family-mono)">import kerngraph as kg</text>

      <line x1="410" y1="58" x2="410" y2="82" stroke="var(--vp-c-text-3)" stroke-width="1.5" marker-end="url(#kg-arrow)" />

      <!-- Layer 2: Python API -->
      <rect x="90" y="84" width="640" height="58" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="410" y="104" text-anchor="middle" font-size="13" font-weight="600" fill="var(--vp-c-text-1)">KernGraph Python Package (python/kerngraph/)</text>
      <text x="410" y="124" text-anchor="middle" font-size="11.5" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">
        Graph · DiGraph · IndexedGraph · CsrGraph · MmapGraph · query · visualization · compat
      </text>

      <line x1="410" y1="142" x2="410" y2="168" stroke="var(--vp-c-text-3)" stroke-width="1.5" marker-end="url(#kg-arrow)" />
      <text x="424" y="160" font-size="10.5" fill="var(--vp-c-brand-1)" font-family="var(--vp-font-family-mono)">py.detach(...) releases GIL</text>

      <!-- Layer 3: PyO3 Bindings -->
      <rect x="130" y="170" width="560" height="52" rx="4" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5" />
      <text x="410" y="191" text-anchor="middle" font-size="13" font-weight="600" fill="var(--vp-c-text-1)">kerngraph-python (kerngraph._kerngraph via PyO3 0.30)</text>
      <text x="410" y="210" text-anchor="middle" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">
        NativeMutableGraph · NativeCsrGraph · NativeMmapGraph · PyBuffer extraction · Error mapping
      </text>

      <!-- Connectors to Rust Crates -->
      <line x1="210" y1="222" x2="115" y2="256" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#kg-arrow)" />
      <line x1="340" y1="222" x2="310" y2="256" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#kg-arrow)" />
      <line x1="480" y1="222" x2="510" y2="256" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#kg-arrow)" />
      <line x1="610" y1="222" x2="705" y2="256" stroke="var(--vp-c-text-3)" stroke-width="1.4" marker-end="url(#kg-arrow)" />

      <!-- Layer 4: Rust Engine Crates -->
      <rect x="20" y="258" width="185" height="148" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-brand-1)" stroke-width="1.5" />
      <text x="112" y="280" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--vp-c-brand-1)" font-family="var(--vp-font-family-mono)">kerngraph-core</text>
      <text x="112" y="298" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)">Zero Python deps</text>
      <line x1="34" y1="308" x2="191" y2="308" stroke="var(--vp-c-border)" stroke-width="1" />
      <text x="34" y="326" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· MutableGraph / CsrGraph</text>
      <text x="34" y="344" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· GraphView trait</text>
      <text x="34" y="362" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· CompactBitset</text>
      <text x="34" y="380" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· TypedPropertyStore</text>
      <text x="34" y="398" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Seq + Rayon Algorithms</text>

      <rect x="218" y="258" width="185" height="148" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="310" y="280" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">kerngraph-storage</text>
      <text x="310" y="298" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)">Binary I/O &amp; Mmap</text>
      <line x1="232" y1="308" x2="389" y2="308" stroke="var(--vp-c-border)" stroke-width="1" />
      <text x="232" y="326" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· .kg v1 binary format</text>
      <text x="232" y="344" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· IEEE CRC32 validation</text>
      <text x="232" y="362" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· MmapCsrGraph (RO)</text>
      <text x="232" y="380" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· GraphTransaction</text>
      <text x="232" y="398" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· WAL + replay_wal</text>

      <rect x="416" y="258" width="185" height="148" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="508" y="280" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">kerngraph-query</text>
      <text x="508" y="298" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)">Planner &amp; Executor</text>
      <line x1="430" y1="308" x2="587" y2="308" stroke="var(--vp-c-border)" stroke-width="1" />
      <text x="430" y="326" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· QuerySpec AST</text>
      <text x="430" y="344" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Field/Op validation</text>
      <text x="430" y="362" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· IndexedNodeLookup</text>
      <text x="430" y="380" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Early termination</text>
      <text x="430" y="398" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Aggs &amp; Subgraphs</text>

      <rect x="614" y="258" width="186" height="148" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="707" y="280" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">kerngraph-viz</text>
      <text x="707" y="298" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)">Layout &amp; Sampling</text>
      <line x1="628" y1="308" x2="786" y2="308" stroke="var(--vp-c-border)" stroke-width="1" />
      <text x="628" y="326" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· 7 Rust layouts</text>
      <text x="628" y="344" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Spatial-grid FR</text>
      <text x="628" y="362" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Sampling (deg/BFS/uni)</text>
      <text x="628" y="380" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· Community aggregation</text>
      <text x="628" y="398" font-size="11" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">· LOD selection</text>
    </svg>
    <div class="kg-diagram-caption">
      Execution stack: Python wrappers translate optional labels and delegate topology, algorithms, queries, I/O, and layouts to compiled Rust crates via PyO3.
    </div>
  </div>
</template>
