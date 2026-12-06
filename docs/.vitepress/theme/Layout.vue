<script setup lang="ts">
import { nextTick, onMounted } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { onContentUpdated } from 'vitepress'
import Breadcrumbs from './components/Breadcrumbs.vue'
import ReadingProgress from './components/ReadingProgress.vue'
import AsideProgress from './components/AsideProgress.vue'
import { useReveal } from './composables/useReveal'

const { Layout } = DefaultTheme
const reveal = useReveal()

// Content is swapped on every client-side navigation, so (re)arm on each update.
onMounted(() => nextTick(reveal.setup))
onContentUpdated(() => nextTick(reveal.setup))
</script>

<template>
  <Layout>
    <template #layout-top>
      <ReadingProgress />
    </template>
    <template #doc-before>
      <Breadcrumbs />
    </template>
    <template #aside-outline-after>
      <AsideProgress />
    </template>
  </Layout>
</template>
