<script setup lang="ts">
import { readingPercent, readingScrollable } from '../composables/useReadingProgress'

function toTop() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
}
</script>

<template>
  <div v-if="readingScrollable" class="kg-aside-progress">
    <span class="kg-aside-pct"><span class="kg-aside-num">{{ readingPercent }}</span>% read</span>
    <button type="button" class="kg-aside-top" :disabled="readingPercent < 3" @click="toTop">
      Back to top
    </button>
  </div>
</template>
