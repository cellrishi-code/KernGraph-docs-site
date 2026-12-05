<template>
  <div class="kg-diagram-box">
    <svg viewBox="0 0 820 300" width="100%" role="img" aria-label="Memory representation comparison between Python object graphs and KernGraph CSR">
      <!-- Left: Python Object-Heavy Graph -->
      <rect x="16" y="16" width="376" height="266" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-width="1.5" />
      <text x="204" y="40" text-anchor="middle" font-size="13" font-weight="700" fill="var(--vp-c-text-1)">Object-Heavy Python Graph (e.g. NetworkX)</text>
      <text x="204" y="57" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)">Nested PyDicts + PyObject headers + GC tracking</text>

      <rect x="36" y="74" width="336" height="44" rx="3" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" />
      <text x="48" y="93" font-size="11.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">_adj: dict[PyObject, dict]</text>
      <text x="48" y="109" font-size="10.5" fill="var(--vp-c-text-3)">Hash table + boxed PyLong keys per node</text>

      <rect x="36" y="128" width="336" height="58" rx="3" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" />
      <text x="48" y="147" font-size="11.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">adj[u]: dict[v, attr_dict]</text>
      <text x="48" y="163" font-size="10.5" fill="var(--vp-c-text-3)">1 Python dict per node + 1 attribute dict per edge</text>
      <text x="48" y="178" font-size="10.5" fill="var(--vp-c-text-3)">Pointer chasing across scattered heap pages</text>

      <rect x="36" y="196" width="336" height="68" rx="3" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" />
      <text x="48" y="215" font-size="11.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">_node: dict[u, attr_dict]</text>
      <text x="48" y="232" font-size="10.5" fill="var(--vp-c-text-3)">Eager empty dict allocation even without attributes</text>
      <text x="48" y="248" font-size="10.5" fill="var(--vp-c-text-3)">Python GIL held during Python-level traversal loops</text>

      <!-- Right: KernGraph Compact Storage -->
      <rect x="428" y="16" width="376" height="266" rx="4" fill="var(--vp-c-bg)" stroke="var(--vp-c-brand-1)" stroke-width="1.5" />
      <text x="616" y="40" text-anchor="middle" font-size="13" font-weight="700" fill="var(--vp-c-brand-1)">KernGraph Compact Rust Storage (CsrGraph)</text>
      <text x="616" y="57" text-anchor="middle" font-size="11" fill="var(--vp-c-text-3)">Flat contiguous buffers + lazy optional columns</text>

      <rect x="448" y="74" width="336" height="44" rx="3" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
      <text x="460" y="93" font-size="11.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">offsets: Vec&lt;usize&gt;  [8 × (V + 1) B]</text>
      <text x="460" y="109" font-size="10.5" fill="var(--vp-c-text-2)">Single contiguous array indexing neighbor spans</text>

      <rect x="448" y="128" width="336" height="58" rx="3" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
      <text x="460" y="147" font-size="11.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">destinations: Vec&lt;NodeId(u32)&gt;</text>
      <text x="460" y="163" font-size="10.5" fill="var(--vp-c-text-2)">4 bytes per directed entry (8 bytes per undirected edge)</text>
      <text x="460" y="178" font-size="10.5" fill="var(--vp-c-text-2)">Sequential cache-line friendly slice iteration</text>

      <rect x="448" y="196" width="336" height="68" rx="3" fill="var(--vp-c-bg-alt)" stroke="var(--vp-c-border)" />
      <text x="460" y="215" font-size="11.5" font-weight="600" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">weights: None  |  node_props: empty</text>
      <text x="460" y="232" font-size="10.5" fill="var(--vp-c-text-2)">0 bytes allocated until weights/properties are written</text>
      <text x="460" y="248" font-size="10.5" fill="var(--vp-c-text-2)">IndexedGraph uses 0 Python label dict bytes</text>
    </svg>
    <div class="kg-diagram-caption">
      Architectural comparison: per-object Python dictionary allocation vs. contiguous Rust primitive arrays and lazy metadata columns.
    </div>
  </div>
</template>
