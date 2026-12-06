# KernGraph Official Documentation Website

This directory contains the static documentation website for **KernGraph** (`docs-site/`), built with [VitePress](https://vitepress.dev/).

## Directory Structure

```text
docs-site/
├── package.json
├── tsconfig.json
├── README.md
└── docs/
    ├── .vitepress/
    │   ├── config.ts                    # Navigation, sidebar, local search, footer
    │   └── theme/
    │       ├── index.ts                 # Theme entry, font imports, component registration
    │       ├── Layout.vue               # Doc layout with breadcrumbs
    │       ├── custom.css               # Design tokens, typography, glass surfaces, doc styling
    │       ├── home.css                 # Editorial home page layout
    │       ├── data/navigation.ts       # Breadcrumb section & page titles
    │       └── components/              # SVG diagrams, API filter, badges, install-command copy button
    ├── public/logo.svg                  # KernGraph SVG mark
    ├── index.md                         # Home page
    ├── getting-started/                 # Installation, quickstart, graph types, I/O
    ├── concepts/                        # Graph theory, Mutable vs CSR, storage basics
    ├── architecture/                    # Layered execution, Rust crates, PyO3 & GIL
    ├── algorithms/                      # Categorized algorithm reference + workspaces
    ├── memory/                          # Memory model, formulas, MemoryReport vs RSS
    ├── query-engine/                    # Declarative query AST, planner, execution
    ├── persistence/                     # .kg v1 format, CRC32, mmap, transactions & WAL
    ├── visualization/                   # Rust layouts, sampling, LOD, Python backends
    ├── api/                             # Searchable Python API reference
    ├── examples/                        # Runnable end-to-end tutorials
    ├── benchmarks/                      # Methodology, commands, measured sample run
    ├── contributing/                    # Dev setup, Rust/Python tests, principles
    └── roadmap/                         # Implemented vs partial vs planned features
```

## Design System

The theme combines classical editorial typography with selective glassmorphism.

- **Type:** Newsreader (headings), Source Sans 3 (body), JetBrains Mono (code), self-hosted via `@fontsource-variable/*` packages, so no external font requests.
- **Colour:** cool paper and ink with a single copper accent. All colours are CSS variables defined at the top of `custom.css`; the SVG diagrams read the same variables, so retheming happens in one place.
- **Glass:** applied only to floating surfaces (navigation, menus, search, callouts, figures, install panel) via `--kg-glass-*` tokens. Code blocks and tables stay solid. Browsers without `backdrop-filter` fall back to a more opaque surface.
- **Motion:** colour/border transitions only; `prefers-reduced-motion` is respected.

## Local Development (Windows PowerShell)

```powershell
cd docs-site
npm install
npm run docs:dev
```

VitePress starts a local dev server (by default on `http://localhost:5173`).

## Production Build & Preview

```powershell
cd docs-site
npm run docs:build
npm run docs:preview
```

The static production bundle is emitted to `docs-site/docs/.vitepress/dist`.

## Deployment

Because `npm run docs:build` produces purely static HTML, CSS, and JavaScript files in `docs/.vitepress/dist` with no backend server required, it can be deployed directly to:

- **GitHub Pages** (`peaceiris/actions-gh-pages` or `actions/deploy-pages` publishing `docs-site/docs/.vitepress/dist`)
- **Cloudflare Pages** / **Netlify** / **Vercel** (build command: `npm run docs:build`, output directory: `docs/.vitepress/dist`, root directory: `docs-site`)
- Any static object store or web server (Nginx, Caddy, S3).

## Theme architecture

The site is VitePress with a custom theme in `docs/.vitepress/theme/`.

| File | Role |
| :--- | :--- |
| `custom.css` | Design tokens (palette, type, glass), graph-paper background, document typography |
| `enhance.css` | Interactive layer: reading progress, outline rail, code blocks, tabs, stepper, CSR explorer, reveal, print and reduced-motion rules |
| `home.css` | Home page stage and sections |
| `Layout.vue` | Wraps the default layout: progress bar, breadcrumbs, aside readout, scroll reveal |
| `composables/` | `useReadingProgress` (shared state), `useReveal` (scroll reveal) |

**Colour meaning.** Blue (`--vp-c-brand-*`, from the logo) is structure: links, nodes, edges, rules. Copper (`--kg-signal`) means "you are here": the active outline node, the current sidebar page, the reading-progress head, and the BFS wavefront. Keep that distinction when adding components.

### Doc components

````md
<!-- Tabs for anything that is not a plain code group. Panels are real markdown. -->
<KgTabs :tabs="[{ id: 'example', label: 'Example' }, { id: 'output', label: 'Output' }]">
<template #example>

```python
print("hello")
```

</template>
<template #output>

Any markdown here.

</template>
</KgTabs>

<!-- Step through BFS or DFS on the same graphs as the algorithm pages -->
<TraversalPlayer algorithm="bfs" />
<TraversalPlayer algorithm="dfs" />

<!-- Interactive CSR layout (V=4, E=5 example from the figure) -->
<CsrExplorer />
````

Leave a blank line before and after markdown inside `<template #id>` blocks. Expandable deep-dives use the built-in `::: details Title` container, which is styled in `enhance.css`. Highlight code lines with ` ```python{2,4-6} ` or a trailing `// [!code highlight]`.

### Motion rules

Animate only `transform` and `opacity`; nothing runs on scroll except the progress bar's transform; every effect is disabled under `prefers-reduced-motion`; the hero canvas pauses when off-screen or in a hidden tab. Math is rendered at build time by `markdown-it-mathjax3`.
