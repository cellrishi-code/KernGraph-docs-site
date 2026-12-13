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
      KernGraph stores graph topology in compact 32-bit Rust buffers and executes 100+ graph algorithms, multigraphs, zero-copy views, NetworkX backend dispatch, declarative queries, binary persistence, PyData interop, and interactive layouts in compiled native code while releasing the Python GIL.
    </p>
    <div class="kg-hero-actions">
      <a class="kg-btn-primary" href="/getting-started/">Get started</a>
      <a class="kg-btn-secondary" href="/getting-started/#what-s-new-in-v0-3-1">What’s new in v0.3.1</a>
      <a class="kg-btn-secondary" href="/api/">Python API reference</a>
      <a class="kg-btn-secondary" href="https://github.com/cellrishi-code/KernGraph" target="_blank" rel="noreferrer">GitHub</a>
    </div>
    <InstallCommand />
    <ul class="kg-facts">
      <li>Version 0.3.1 (PyPI)</li>
      <li>Python 3.10 – 3.14</li>
      <li>Rust + PyO3 + Rayon</li>
      <li>PEP 561 Typed</li>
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
          KernGraph keeps graph topology in contiguous Rust memory using 32-bit <code>NodeId(u32)</code> indices, Compressed Sparse Row (CSR) arrays, bitsets, and lazy property columns. Heavy operations release the GIL via <code>py.detach</code> while exposing NetworkX-compatible live views, functional algorithms, and zero-copy NumPy outputs.
        </p>
      </div>
    </div>
  </section>

  <section class="kg-section">
    <h2 class="kg-section-title">Quick example</h2>

<div class="vp-doc">

```python{1-25}
import kerngraph as kg

# 1. Familiar NetworkX-style graphs with live views & functional algorithms
G = kg.Graph([("alice", "bob", 1.5), ("bob", "carol", 2.0), ("carol", "dave")], name="team")
G.nodes["alice"]["role"] = "lead"         # Live proxy synced to Rust query columns
G["alice"]["bob"]["weight"] = 2.5         # Live edge weight/attr mutation

scores = kg.pagerank(G)
routes = kg.k_shortest_paths(G, "alice", "dave", k=2, weight="weight")

# 2. High-scale analytics without Python dicts + zero-copy NumPy output
big = kg.erdos_renyi_graph(100_000, 0.0001, seed=42, as_labelled=False)
csr = big.to_csr()
pr_np = csr.pagerank(parallel=True, as_numpy=True)
print("Scores ndarray:", pr_np["scores"].shape, "Owned bytes:", csr.memory_usage())

# 3. Declarative query over node attributes & structural metrics
res = (
    G.query()
     .nodes()
     .where(role="lead", degree__gte=1)
     .select("id", "role", "degree")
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
        <h3>Simple, Multi &amp; zero-copy views</h3>
        <p>
          Build dynamically in <code>Graph</code>, <code>DiGraph</code>, <code>MultiGraph</code>, <code>MultiDiGraph</code>, or <code>IndexedGraph</code> with live NetworkX-compatible views (<code>G.nodes</code>, <code>G.edges</code>, <code>G.adj</code>, <code>G.degree</code>), lazy <code>SubgraphView</code> filtering, tombstone compaction, and immutable <code>CsrGraph</code> arrays.
        </p>
        <a class="kg-entry-link" href="/getting-started/graph-types-and-io">Graph types, views &amp; I/O</a>
      </div>
      <div class="kg-entry">
        <h3>100+ native Rust algorithms &amp; NX backend</h3>
        <p>
          Bidirectional BFS, A*, Floyd-Warshall, Yen’s <em>k</em>-shortest paths, Bron-Kerbosch cliques, Johnson simple cycles, HITS/Eigenvector/Katz/Harmonic/Edge-Betweenness, multi-level Louvain, Dinic max-flow / Stoer-Wagner min-cut, spectral matrices, 22 Rust generators, and <code>backend="kerngraph"</code> dispatch in NetworkX.
        </p>
        <a class="kg-entry-link" href="/algorithms/">Algorithms reference</a>
      </div>
      <div class="kg-entry">
        <h3>Declarative query engine</h3>
        <p>
          Immutable fluent <code>G.query()</code> builder compiled by <code>kerngraph-query</code> with attribute auto-sync on <code>Graph</code>/<code>DiGraph</code>, indexed lookups, early-stop limits, streaming aggregations, induced subgraphs, and Pandas/Polars/Arrow export.
        </p>
        <a class="kg-entry-link" href="/query-engine/">Query engine</a>
      </div>
      <div class="kg-entry">
        <h3>.kg v2 metadata, mmap &amp; WAL</h3>
        <p>
          Versioned binary <code>.kg</code> snapshots with IEEE CRC32 checksums, persisted labels/tuples/node &amp; edge attributes, label-aware <code>MmapGraph</code>, and atomic transactions with WAL replay.
        </p>
        <a class="kg-entry-link" href="/persistence/">Persistence and WAL</a>
      </div>
      <div class="kg-entry">
        <h3>PyData, Exchange Formats &amp; NetworkX I/O</h3>
        <p>
          Zero-loop SciPy CSR bridge, vectorized Pandas, Polars, and PyArrow edge-list adapters, GraphML, GEXF, GML, Pajek, <code>node_link_data</code>, EdgeList, CSV/JSON I/O, and <code>kerngraph.compat</code> conversion (including multigraphs).
        </p>
        <a class="kg-entry-link" href="/api/#interoperability-and-file-i-o">Interop &amp; I/O API</a>
      </div>
      <div class="kg-entry">
        <h3>Interactive Rust visualization</h3>
        <p>
          Seven Rust layout algorithms (including spatial-grid Fruchterman-Reingold), sampling, community aggregation, LOD selection, and an interactive HTML5 canvas explorer with node search, tooltips, and directed arrows.
        </p>
        <a class="kg-entry-link" href="/visualization/">Visualization</a>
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
          Start with <a href="/getting-started/">Getting Started</a> for PyPI installation and v0.3.1 / v0.3.0 highlights, walk through runnable snippets in <a href="/examples/">Examples &amp; Tutorials</a>, or dive into <a href="/architecture/">Architecture</a> and <a href="/memory/">Memory Design</a> for Rust internals.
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
