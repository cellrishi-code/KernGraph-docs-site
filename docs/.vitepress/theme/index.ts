import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import ArchitectureDiagram from './components/ArchitectureDiagram.vue'
import CsrLayoutDiagram from './components/CsrLayoutDiagram.vue'
import MemoryLayoutDiagram from './components/MemoryLayoutDiagram.vue'
import KgFormatDiagram from './components/KgFormatDiagram.vue'
import QueryPipelineDiagram from './components/QueryPipelineDiagram.vue'
import ComplexityBadge from './components/ComplexityBadge.vue'
import ApiSearchFilter from './components/ApiSearchFilter.vue'
import InstallCommand from './components/InstallCommand.vue'
import ReportVisuals from './components/ReportVisuals.vue'
import BenchmarkResultsTable from './components/BenchmarkResultsTable.vue'
import FfiOverheadTable from './components/FfiOverheadTable.vue'
import HeroGraph from './components/HeroGraph.vue'
import KgTabs from './components/KgTabs.vue'
import TraversalPlayer from './components/TraversalPlayer.vue'
import CsrExplorer from './components/CsrExplorer.vue'

import '@fontsource-variable/newsreader'
import '@fontsource-variable/newsreader/wght-italic.css'
import '@fontsource-variable/source-sans-3'
import '@fontsource-variable/jetbrains-mono'
import './custom.css'
import './enhance.css'
import './home.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('ArchitectureDiagram', ArchitectureDiagram)
    app.component('CsrLayoutDiagram', CsrLayoutDiagram)
    app.component('MemoryLayoutDiagram', MemoryLayoutDiagram)
    app.component('KgFormatDiagram', KgFormatDiagram)
    app.component('QueryPipelineDiagram', QueryPipelineDiagram)
    app.component('ComplexityBadge', ComplexityBadge)
    app.component('ApiSearchFilter', ApiSearchFilter)
    app.component('InstallCommand', InstallCommand)
    app.component('ReportVisuals', ReportVisuals)
    app.component('BenchmarkResultsTable', BenchmarkResultsTable)
    app.component('FfiOverheadTable', FfiOverheadTable)
    app.component('HeroGraph', HeroGraph)
    app.component('KgTabs', KgTabs)
    app.component('TraversalPlayer', TraversalPlayer)
    app.component('CsrExplorer', CsrExplorer)
  },
} satisfies Theme
