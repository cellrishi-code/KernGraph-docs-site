<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onContentUpdated } from 'vitepress'
import { readingPercent, readingScrollable } from '../composables/useReadingProgress'

const fill = ref<HTMLElement>()
const head = ref<HTMLElement>()

// Geometry is cached and only re-measured on resize / content change,
// so the scroll handler never reads layout.
let docTop = 0
let docHeight = 0
let navH = 64
let vw = 0
let vh = 0
let frame = 0
let ro: ResizeObserver | undefined
let observed: Element | null = null

function measure() {
  const doc = document.querySelector<HTMLElement>('.VPDoc .vp-doc')
  vw = window.innerWidth
  vh = window.innerHeight
  if (!doc) {
    docHeight = 0
    readingScrollable.value = false
    paint(0)
    return
  }
  navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64
  const rect = doc.getBoundingClientRect()
  docTop = rect.top + window.scrollY - navH
  docHeight = rect.height
  readingScrollable.value = docHeight > vh - navH + 40
  if (doc !== observed) {
    ro?.disconnect()
    ro = new ResizeObserver(() => schedule(true))
    ro.observe(doc)
    observed = doc
  }
  update()
}

function paint(p: number) {
  if (fill.value) fill.value.style.transform = `scaleX(${p})`
  if (head.value) head.value.style.transform = `translate3d(${p * vw}px,0,0)`
  const pct = Math.round(p * 100)
  if (pct !== readingPercent.value) readingPercent.value = pct
}

function update() {
  frame = 0
  if (!readingScrollable.value) return paint(0)
  const span = docHeight - (vh - navH)
  const p = Math.min(1, Math.max(0, (window.scrollY - docTop) / span))
  paint(p)
}

function schedule(remeasure = false) {
  if (frame) return
  frame = requestAnimationFrame(remeasure ? measure : update)
}

const onScroll = () => schedule()
const onResize = () => schedule(true)

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
  measure()
})
onContentUpdated(() => requestAnimationFrame(measure))
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  ro?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="kg-progress" :class="{ 'is-on': readingScrollable }" aria-hidden="true">
    <div ref="fill" class="kg-progress-fill" />
    <div ref="head" class="kg-progress-head" />
  </div>
</template>
