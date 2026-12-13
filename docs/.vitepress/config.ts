import { defineConfig } from 'vitepress'
import mathjax3 from 'markdown-it-mathjax3'

// Tags emitted by MathJax's SVG output. Vue must treat them as native elements.
const isMathTag = (tag: string) => tag.startsWith('mjx-')

export default defineConfig({
  title: 'KernGraph',
  description: 'A memory-efficient graph computing engine for Python, powered by Rust.',
  lang: 'en-US',
  cleanUrls: true,
  lastUpdated: false,

  // Docs use LaTeX ($O(V + E)$, $$ blocks) throughout; render it at build time.
  markdown: {
    config: (md) => {
      // The plugin's typings target an older markdown-it than VitePress bundles; runtime is fine.
      md.use(mathjax3 as never)
    },
  },
  vue: {
    template: { compilerOptions: { isCustomElement: isMathTag } },
  },

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#2b57cf' }],
  ],

  themeConfig: {
    logo: { light: '/logo.svg', dark: '/logo-dark.svg' },
    siteTitle: 'KernGraph',

    nav: [
      { text: 'Guide', link: '/getting-started/' },
      { text: 'Architecture', link: '/architecture/' },
      { text: 'Algorithms', link: '/algorithms/' },
      { text: 'API Reference', link: '/api/' },
      { text: 'Examples', link: '/examples/' },
      { text: 'Benchmarks', link: '/benchmarks/' },
      { text: 'Reports', link: '/reports/' },
      {
        text: 'v0.3.1',
        items: [
          { text: 'What’s New in v0.3.1', link: '/getting-started/#what-s-new-in-v0-3-1' },
          { text: 'What’s New in v0.3.0', link: '/getting-started/#what-s-new-in-v0-3-0' },
          { text: 'Roadmap & Limitations', link: '/roadmap/' },
          { text: 'Contributing', link: '/contributing/' },
          { text: 'GitHub Repository', link: 'https://github.com/cellrishi-code/KernGraph' },
          { text: 'PyPI Package (v0.3.1)', link: 'https://pypi.org/project/kerngraph/' },
        ],
      },
    ],

    sidebar: [
      {
        text: 'Introduction',
        items: [
          { text: 'Overview', link: '/' },
          { text: 'Getting Started', link: '/getting-started/' },
          { text: 'Graph Types, Views & I/O', link: '/getting-started/graph-types-and-io' },
          { text: 'Core Concepts', link: '/concepts/' },
        ],
      },
      {
        text: 'Internals & Engine',
        items: [
          { text: 'Architecture', link: '/architecture/' },
          { text: 'Memory Architecture', link: '/memory/' },
          { text: 'Query Engine', link: '/query-engine/' },
          { text: 'Persistence & Transactions', link: '/persistence/' },
          { text: 'Visualization', link: '/visualization/' },
        ],
      },
      {
        text: 'Algorithms Reference',
        collapsed: false,
        items: [
          { text: 'Overview & Workspaces', link: '/algorithms/' },
          { text: 'Traversal (BFS & DFS)', link: '/algorithms/traversal' },
          { text: 'Shortest Paths & Routing', link: '/algorithms/shortest-paths' },
          { text: 'Connectivity & Components', link: '/algorithms/connectivity' },
          { text: 'Communities, Flows & Matching', link: '/algorithms/communities-and-flows' },
          { text: 'Centrality & Link Analysis', link: '/algorithms/centrality' },
          { text: 'Link Prediction & Similarity', link: '/algorithms/link-prediction' },
          { text: 'Spanning Trees, DAGs & Structure', link: '/algorithms/structure-and-trees' },
          { text: 'Generators & Operators', link: '/algorithms/generators-and-operators' },
        ],
      },
      {
        text: 'Reference & Guides',
        items: [
          { text: 'Python API Reference', link: '/api/' },
          { text: 'Examples & Tutorials', link: '/examples/' },
          { text: 'Benchmarking', link: '/benchmarks/' },
          { text: 'Contributing', link: '/contributing/' },
          { text: 'Roadmap & Limitations', link: '/roadmap/' },
        ],
      },
      {
        text: 'Reports',
        collapsed: false,
        items: [
          { text: 'KernGraph vs NetworkX Report', link: '/reports/' },
          { text: 'Complete Results (242 Rows)', link: '/reports/full-results' },
          { text: 'Rust vs Python FFI Overhead', link: '/reports/ffi-overhead' },
        ],
      },
    ],

    outline: {
      level: [2, 3],
      label: 'On this page',
    },

    search: {
      provider: 'local',
      options: {
        detailedView: true,
      },
    },

    editLink: {
      pattern: 'https://github.com/cellrishi-code/KernGraph/blob/main/docs-site/docs/:path',
      text: 'View source on GitHub',
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/cellrishi-code/KernGraph' },
    ],

    docFooter: {
      prev: 'Previous',
      next: 'Next',
    },

    footer: {
      message: 'Released under the MIT License. Documentation built for KernGraph v0.3.1.',
      copyright: 'Copyright © KernGraph Contributors',
    },
  },
})
