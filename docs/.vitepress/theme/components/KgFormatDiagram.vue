<template>
  <div class="kg-diagram-box">
    <svg viewBox="0 0 820 250" width="100%" role="img" aria-label=".kg binary snapshot format v1 layout">
      <!-- Header bar -->
      <text x="16" y="26" font-size="12.5" font-weight="700" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">48-Byte Little-Endian Header (offsets 0..48)</text>
      <g transform="translate(16, 36)" font-family="var(--vp-font-family-mono)" font-size="10.5">
        <rect x="0" y="0" width="110" height="46" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="55" y="19" text-anchor="middle" font-weight="700" fill="var(--vp-c-text-1)">MAGIC (8B)</text>
        <text x="55" y="36" text-anchor="middle" fill="var(--vp-c-brand-1)">"KERNGRPH"</text>

        <rect x="110" y="0" width="85" height="46" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="152" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">ver (4B)</text>
        <text x="152" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">u32 = 1</text>

        <rect x="195" y="0" width="90" height="46" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="240" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">flags (4B)</text>
        <text x="240" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">6 bitflags</text>

        <rect x="285" y="0" width="105" height="46" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="337" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">num_nodes</text>
        <text x="337" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">u64 (8B)</text>

        <rect x="390" y="0" width="105" height="46" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="442" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">num_edges</text>
        <text x="442" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">u64 (8B)</text>

        <rect x="495" y="0" width="95" height="46" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="542" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">meta_len</text>
        <text x="542" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">u64 (8B)</text>

        <rect x="590" y="0" width="98" height="46" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="639" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">body_crc32</text>
        <text x="639" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">u32 (4B)</text>

        <rect x="688" y="0" width="100" height="46" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="738" y="19" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">hdr_crc32</text>
        <text x="738" y="36" text-anchor="middle" fill="var(--vp-c-text-3)">bytes 0..44</text>
      </g>

      <!-- Payload -->
      <text x="16" y="114" font-size="12.5" font-weight="700" fill="var(--vp-c-text-1)" font-family="var(--vp-font-family-mono)">8-Byte Aligned Payload (covered by payload_crc32)</text>
      <g transform="translate(16, 124)" font-family="var(--vp-font-family-mono)" font-size="10.5">
        <rect x="0" y="0" width="105" height="58" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
        <text x="52" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">metadata</text>
        <text x="52" y="42" text-anchor="middle" fill="var(--vp-c-text-3)">JSON + pad8</text>

        <rect x="105" y="0" width="120" height="58" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="165" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">CSR offsets</text>
        <text x="165" y="42" text-anchor="middle" fill="var(--vp-c-text-2)">u64 × (N+1)</text>

        <rect x="225" y="0" width="130" height="58" fill="var(--vp-c-brand-soft)" stroke="var(--vp-c-brand-1)" />
        <text x="290" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">CSR dests</text>
        <text x="290" y="42" text-anchor="middle" fill="var(--vp-c-text-2)">u32 × M + pad8</text>

        <rect x="355" y="0" width="115" height="58" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-dasharray="4 3" />
        <text x="412" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">weights?</text>
        <text x="412" y="42" text-anchor="middle" fill="var(--vp-c-text-3)">f64 × M (opt)</text>

        <rect x="470" y="0" width="105" height="58" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-dasharray="4 3" />
        <text x="522" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">alive_mask?</text>
        <text x="522" y="42" text-anchor="middle" fill="var(--vp-c-text-3)">Mutable only</text>

        <rect x="575" y="0" width="108" height="58" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-dasharray="4 3" />
        <text x="629" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">node_props?</text>
        <text x="629" y="42" text-anchor="middle" fill="var(--vp-c-text-3)">Typed columns</text>

        <rect x="683" y="0" width="105" height="58" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" stroke-dasharray="4 3" />
        <text x="735" y="24" text-anchor="middle" font-weight="600" fill="var(--vp-c-text-1)">labels_blob?</text>
        <text x="735" y="42" text-anchor="middle" fill="var(--vp-c-text-3)">JSON (strict)</text>
      </g>

      <!-- Footer note -->
      <rect x="16" y="198" width="788" height="36" rx="3" fill="var(--vp-c-bg)" stroke="var(--vp-c-border)" />
      <text x="28" y="220" font-size="11.5" fill="var(--vp-c-text-2)" font-family="var(--vp-font-family-mono)">
        MmapCsrGraph maps offsets, dests, and weights zero-copy when aligned on little-endian CPUs.
      </text>
    </svg>
    <div class="kg-diagram-caption">
      Binary <code>.kg</code> snapshot v1 layout. Header and payload are each protected by IEEE 802.3 CRC32 checksums; dashed blocks are omitted when unused.
    </div>
  </div>
</template>
