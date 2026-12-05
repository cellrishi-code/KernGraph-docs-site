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

import '@fontsource-variable/newsreader'
import '@fontsource-variable/newsreader/wght-italic.css'
import '@fontsource-variable/source-sans-3'
import '@fontsource-variable/jetbrains-mono'
import './custom.css'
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
  },
} satisfies Theme
