export interface Crumb {
  label: string
  link?: string
}

export const SECTION_LABELS: Record<string, string> = {
  'getting-started': 'Getting Started',
  concepts: 'Core Concepts',
  architecture: 'Architecture',
  algorithms: 'Algorithms Reference',
  memory: 'Memory Architecture',
  'query-engine': 'Query Engine',
  persistence: 'Persistence & Transactions',
  visualization: 'Visualization',
  api: 'Python API Reference',
  examples: 'Examples & Tutorials',
  benchmarks: 'Benchmarking',
  reports: 'Reports',
  contributing: 'Contributing',
  roadmap: 'Roadmap & Limitations',
}

export const PAGE_LABELS: Record<string, string> = {
  'getting-started/index': 'Overview & Quickstart',
  'getting-started/graph-types-and-io': 'Graph Types, Views & I/O',
  'algorithms/index': 'Algorithms Overview',
  'algorithms/traversal': 'Traversal (BFS & DFS)',
  'algorithms/shortest-paths': 'Shortest Paths & Routing',
  'algorithms/connectivity': 'Connectivity & Components',
  'algorithms/communities-and-flows': 'Communities, Flows & Matching',
  'algorithms/centrality': 'Centrality & Link Analysis',
  'algorithms/link-prediction': 'Link Prediction & Similarity',
  'algorithms/structure-and-trees': 'Spanning Trees, DAGs & Structure',
  'algorithms/generators-and-operators': 'Generators & Operators',
  'reports/index': 'KernGraph vs NetworkX Report',
  'reports/full-results': 'Complete Results (242 Rows)',
  'reports/ffi-overhead': 'Rust vs Python FFI Overhead',
}
