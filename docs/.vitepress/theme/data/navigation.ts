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
  contributing: 'Contributing',
  roadmap: 'Roadmap & Limitations',
}

export const PAGE_LABELS: Record<string, string> = {
  'getting-started/index': 'Overview & Quickstart',
  'getting-started/graph-types-and-io': 'Graph Types, Labels & I/O',
  'algorithms/index': 'Algorithms Overview',
  'algorithms/traversal': 'Traversal (BFS & DFS)',
  'algorithms/shortest-paths': 'Shortest Paths',
  'algorithms/connectivity': 'Connectivity & Components',
  'algorithms/centrality': 'Centrality & PageRank',
  'algorithms/structure-and-trees': 'Spanning Trees, DAGs & Structure',
}
