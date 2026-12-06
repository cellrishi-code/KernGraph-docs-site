---
layout: page
title: KernGraph — Memory-Efficient Graph Computing for Python
description: KernGraph — A memory-efficient graph computing engine for Python, powered by Rust.
---

<div class="kg-home">
  <section class="kg-hero">
    <HeroGraph />
    <div class="kg-hero-inner">
    <div class="kg-hero-copy">
    <div class="kg-hero-mark">
      <img class="kg-hero-logo kg-hero-logo-light" src="/logo.svg" alt="KernGraph logo" width="60" height="60" />
      <img class="kg-hero-logo kg-hero-logo-dark" src="/logo-dark.svg" alt="KernGraph logo" width="60" height="60" />
    </div>
    <h1 class="kg-hero-title">KernGraph — A memory-efficient graph computing engine for Python, powered by Rust.</h1>
    <p class="kg-hero-subtitle">
      KernGraph stores graph topology in compact 32-bit Rust buffers and executes algorithms, declarative queries, binary persistence, and graph layouts in compiled native code while releasing the Python GIL.
    </p>
    <div class="kg-hero-actions">
      <a class="kg-btn-primary" href="/getting-started/">Get started</a>
      <a class="kg-btn-secondary" href="/api/">Python API reference</a>
      <a class="kg-btn-secondary" href="https://github.com/cellrishi-code/KernGraph" target="_blank" rel="noreferrer">GitHub</a>
      <a class="kg-btn-secondary" href="https://pypi.org/project/kerngraph/" target="_blank" rel="noreferrer">PyPI</a>
    </div>
    <InstallCommand />
    <ul class="kg-facts">
      <li>Version 0.1.0</li>
      <li>Python 3.10 or newer</li>
      <li>Rust engine via PyO3</li>
    </ul>
    </div>
    </div>
  </section>

  <section class="kg-section">
    <h2 class="kg-section-title">Why KernGraph exists</h2>
    <div class="kg-columns">
      <div class="kg-entry">
        <h3>The Python object overhead problem</h3>
        <p>
          Pure-Python graph libraries store topology as nested dictionaries of boxed Python objects. Every node, neighbor map, and empty attribute dictionary incurs per-object memory headers, hash table slack, garbage-collector tracking, and pointer chasing, and traversal loops run under the Python GIL.
        </p>
      </div>
      <div class="kg-entry">
        <h3>Rust topology, familiar Python ergonomics</h3>
        <p>
          KernGraph keeps graph topology in contiguous Rust memory using 32-bit <code>NodeId(u32)</code> indices, Compressed Sparse Row (CSR) arrays, bitsets, and lazy property columns. Heavy operations release the GIL via <code>py.detach</code> while exposing a NetworkX-inspired Python API.
        </p>
      </div>
    </div>
  </section>

  <section class="kg-section">
    <h2 class="kg-section-title">Quick example</h2>

<div class="vp-doc">

```python{13-20}
import kerngraph as kg

# Dense integer-ID graph with zero Python label-dictionary overhead
G = kg.IndexedGraph(num_nodes=100_000, directed=False)
G.add_edges_from([(i, (i + 1) % 100_000) for i in range(100_000)])

# Pack into immutable Compressed Sparse Row storage for analytics
C = G.to_csr()
print("Components:", len(C.connected_components()))
print("Owned bytes:", C.memory_usage())

# Run a declarative query compiled and executed in Rust
res = (
    C.query()
     .nodes()
     .where(degree__gte=2)
     .select("id", "degree")
     .limit(5)
     .execute()
)
print(res.to_dicts())
```

</div>

  </section>

  <section class="kg-section">
    <h2 class="kg-section-title">Core capabilities</h2>
    <div class="kg-index">
      <div class="kg-entry">
        <h3>Dual storage engine</h3>
        <p>
          Build dynamically in <code>MutableGraph</code> (<code>Graph</code>, <code>DiGraph</code>, <code>IndexedGraph</code>) with tombstone compaction, then freeze into contiguous <code>CsrGraph</code> arrays.
        </p>
        <a class="kg-entry-link" href="/memory/">Memory architecture</a>
      </div>
      <div class="kg-entry">
        <h3>Native graph algorithms</h3>
        <p>
          BFS, DFS, shortest paths, Dijkstra, Bellman-Ford, WCC/SCC, PageRank, centralities, Kruskal/Prim MST, topological sort, clustering, bridges, and articulation points.
        </p>
        <a class="kg-entry-link" href="/algorithms/">Algorithms reference</a>
      </div>
      <div class="kg-entry">
        <h3>Declarative query engine</h3>
        <p>
          Fluent <code>G.query()</code> builder compiled by <code>kerngraph-query</code> with indexed node lookups, early-stop limits, streaming aggregations, and induced subgraph extraction.
        </p>
        <a class="kg-entry-link" href="/query-engine/">Query engine</a>
      </div>
      <div class="kg-entry">
        <h3>.kg snapshots and mmap</h3>
        <p>
          Versioned binary <code>.kg</code> format with IEEE CRC32 header and payload checksums, atomic writes, read-only <code>MmapGraph</code>, and staged transactions with optional WAL.
        </p>
        <a class="kg-entry-link" href="/persistence/">Persistence and WAL</a>
      </div>
      <div class="kg-entry">
        <h3>Rust graph layouts</h3>
        <p>
          Seven layout algorithms (including spatial-grid Fruchterman-Reingold), degree/BFS/uniform sampling, community aggregation, LOD selection, and optional Plotly/Matplotlib/HTML output.
        </p>
        <a class="kg-entry-link" href="/visualization/">Visualization</a>
      </div>
      <div class="kg-entry">
        <h3>NetworkX interoperability</h3>
        <p>
          Convert existing <code>networkx.Graph</code> and <code>networkx.DiGraph</code> instances via optional <code>kerngraph.compat</code> helpers without making NetworkX a core dependency.
        </p>
        <a class="kg-entry-link" href="/api/#kerngraph-compat">Compat API</a>
      </div>
    </div>
  </section>

  <section class="kg-section">
    <h2 class="kg-section-title">Architecture overview</h2>
    <ArchitectureDiagram />
  </section>

  <section class="kg-section kg-closing">
    <div class="kg-columns">
      <div class="kg-entry">
        <h3>Explore the documentation</h3>
        <p>
          Start with <a href="/getting-started/">Getting Started</a> for installation and your first graph, dive into <a href="/architecture/">Architecture</a> and <a href="/memory/">Memory Design</a> for Rust internals, or inspect <a href="/benchmarks/">Benchmarking</a> and <a href="/roadmap/">Roadmap &amp; Limitations</a> for an honest assessment of current scope.
        </p>
      </div>
      <div class="kg-entry">
        <h3>Links and source</h3>
        <p>
          Source repository: <a href="https://github.com/cellrishi-code/KernGraph" target="_blank" rel="noreferrer">github.com/cellrishi-code/KernGraph</a><br />
          Package distribution: <a href="https://pypi.org/project/kerngraph/" target="_blank" rel="noreferrer">pypi.org/project/kerngraph</a><br />
          License: MIT
        </p>
      </div>
    </div>
  </section>
</div>
