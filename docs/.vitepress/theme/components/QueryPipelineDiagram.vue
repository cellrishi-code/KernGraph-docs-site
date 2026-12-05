<template>
  <div class="kg-diagram-box">
    <svg viewBox="0 0 820 175" width="100%" role="img" aria-label="KernGraph query execution pipeline diagram">
      <defs>
        <marker id="q-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-text-3)" />
        </marker>
      </defs>

      <!-- Step 1 -->
      <rect x="14" y="24" width="142" height="114" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="85" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--vp-c-text-1)">1. Construction</text>
      <text x="85" y="68" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">QueryBuilder</text>
      <text x="85" y="88" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">.nodes() / .edges()</text>
      <text x="85" y="104" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">.where(...).select()</text>
      <text x="85" y="120" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">Label → NodeId</text>

      <line x1="156" y1="81" x2="176" y2="81" stroke="var(--vp-c-text-3)" stroke-width="1.5" marker-end="url(#q-arrow)" />

      <!-- Step 2 -->
      <rect x="178" y="24" width="142" height="114" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="249" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--vp-c-text-1)">2. Validation</text>
      <text x="249" y="68" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">compile_query</text>
      <text x="249" y="88" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">Field vs target check</text>
      <text x="249" y="104" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">Numeric type check</text>
      <text x="249" y="120" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">hops &gt;= 1 check</text>

      <line x1="320" y1="81" x2="340" y2="81" stroke="var(--vp-c-text-3)" stroke-width="1.5" marker-end="url(#q-arrow)" />

      <!-- Step 3 -->
      <rect x="342" y="24" width="154" height="114" rx="4" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5" />
      <text x="419" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--vp-c-brand-1)">3. Planning</text>
      <text x="419" y="68" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">CompiledQuery</text>
      <text x="419" y="88" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)">IndexedNodeLookup</text>
      <text x="419" y="104" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)">early_stop_limit</text>
      <text x="419" y="120" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)">needs_components</text>

      <line x1="496" y1="81" x2="516" y2="81" stroke="var(--vp-c-text-3)" stroke-width="1.5" marker-end="url(#q-arrow)" />

      <!-- Step 4 -->
      <rect x="518" y="24" width="142" height="114" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="589" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--vp-c-text-1)">4. Execution</text>
      <text x="589" y="68" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">execute_compiled</text>
      <text x="589" y="88" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">GIL released</text>
      <text x="589" y="104" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">Streaming aggs</text>
      <text x="589" y="120" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">Induced CsrGraph</text>

      <line x1="660" y1="81" x2="680" y2="81" stroke="var(--vp-c-text-3)" stroke-width="1.5" marker-end="url(#q-arrow)" />

      <!-- Step 5 -->
      <rect x="682" y="24" width="124" height="114" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="744" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--vp-c-text-1)">5. Results</text>
      <text x="744" y="68" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">QueryResult</text>
      <text x="744" y="88" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">.rows / .to_dicts()</text>
      <text x="744" y="104" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">.aggregates</text>
      <text x="744" y="120" text-anchor="middle" font-size="10.5" fill="var(--vp-c-text-3)">.plan_summary</text>
    </svg>
    <div class="kg-diagram-caption">
      End-to-end declarative query pipeline: <code>compile()</code> produces a validated plan that can be executed repeatedly without re-planning.
    </div>
  </div>
</template>
