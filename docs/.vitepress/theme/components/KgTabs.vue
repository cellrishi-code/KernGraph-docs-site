<script setup lang="ts">
/**
 * Generic tabbed view for anything that is not a plain code group:
 * Example / Output / Performance, Quickstart / Advanced, and so on.
 *
 *   <KgTabs :tabs="[{ id: 'basic', label: 'Quickstart' }, { id: 'adv', label: 'Advanced' }]">
 *   <template #basic>
 *
 *   Markdown here (leave blank lines around it).
 *
 *   </template>
 *   <template #adv> ... </template>
 *   </KgTabs>
 *
 * All panels are rendered into the HTML (hidden with v-show) so search indexing,
 * find-in-page fallbacks and no-JS output still contain every tab.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ tabs: { id: string; label: string }[] }>()

const active = ref(props.tabs[0]?.id ?? '')
const list = ref<HTMLElement>()
const buttons = ref<HTMLButtonElement[]>([])
const uid = `kgtabs-${Math.random().toString(36).slice(2, 8)}`
const bar = ref({ x: 0, w: 0, ready: false })
let ro: ResizeObserver | undefined

function place() {
  const i = props.tabs.findIndex((t) => t.id === active.value)
  const el = buttons.value[i]
  if (!el) return
  bar.value = { x: el.offsetLeft, w: el.offsetWidth, ready: true }
}

function select(id: string, focus = false) {
  active.value = id
  if (focus) {
    const i = props.tabs.findIndex((t) => t.id === id)
    nextTick(() => buttons.value[i]?.focus())
  }
}

function onKey(e: KeyboardEvent) {
  const i = props.tabs.findIndex((t) => t.id === active.value)
  const last = props.tabs.length - 1
  let next = -1
  if (e.key === 'ArrowRight') next = i === last ? 0 : i + 1
  else if (e.key === 'ArrowLeft') next = i === 0 ? last : i - 1
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = last
  if (next < 0) return
  e.preventDefault()
  select(props.tabs[next].id, true)
}

watch(active, () => nextTick(place))
onMounted(() => {
  place()
  if (list.value) {
    ro = new ResizeObserver(place)
    ro.observe(list.value)
  }
})
onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div class="kg-tabs">
    <div ref="list" class="kg-tabs-list" role="tablist" @keydown="onKey">
      <button
        v-for="t in tabs"
        :id="`${uid}-tab-${t.id}`"
        :key="t.id"
        ref="buttons"
        type="button"
        role="tab"
        class="kg-tab"
        :class="{ 'is-active': active === t.id, 'no-bar': !bar.ready }"
        :aria-selected="active === t.id"
        :aria-controls="`${uid}-panel-${t.id}`"
        :tabindex="active === t.id ? 0 : -1"
        @click="select(t.id)"
      >
        {{ t.label }}
      </button>
      <span
        class="kg-tabs-bar"
        :class="{ 'is-ready': bar.ready }"
        :style="{ transform: `translate3d(${bar.x}px,0,0) scaleX(${bar.w / 100})` }"
        aria-hidden="true"
      />
    </div>
    <div
      v-for="t in tabs"
      v-show="active === t.id"
      :id="`${uid}-panel-${t.id}`"
      :key="t.id"
      class="kg-tabpanel"
      role="tabpanel"
      tabindex="0"
      :aria-labelledby="`${uid}-tab-${t.id}`"
    >
      <slot :name="t.id" />
    </div>
  </div>
</template>
