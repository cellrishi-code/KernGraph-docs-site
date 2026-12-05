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
