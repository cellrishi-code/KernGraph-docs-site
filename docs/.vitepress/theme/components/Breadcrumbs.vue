<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import { PAGE_LABELS, SECTION_LABELS, type Crumb } from '../data/navigation'

const route = useRoute()

const crumbs = computed<Crumb[]>(() => {
  const rawPath = route.path
    .replace(/\.html$/, '')
    .replace(/^\/+|\/+$/g, '')

  if (!rawPath) return []

  const items: Crumb[] = [{ label: 'Docs', link: '/' }]
  const parts = rawPath.split('/')
  const section = parts[0]

  if (parts.length === 1) {
    items.push({ label: SECTION_LABELS[section] ?? section })
    return items
  }

  const page = parts[1]
  items.push({
    label: SECTION_LABELS[section] ?? section,
    link: `/${section}/`,
  })

  if (page && page !== 'index') {
    const key = `${section}/${page}`
    items.push({ label: PAGE_LABELS[key] ?? page })
  }

  return items
})
</script>

<template>
  <nav v-if="crumbs.length > 0" class="kg-breadcrumbs" aria-label="Breadcrumb">
    <template v-for="(crumb, idx) in crumbs" :key="crumb.label">
      <span v-if="idx > 0" class="kg-sep" aria-hidden="true">/</span>
      <a v-if="crumb.link" :href="crumb.link" class="kg-crumb-link">{{ crumb.label }}</a>
      <span v-else class="kg-crumb-current">{{ crumb.label }}</span>
    </template>
  </nav>
</template>

<style scoped>
.kg-breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 22px;
  font-size: 13.5px;
  color: var(--vp-c-text-3);
}

.kg-sep {
  color: var(--vp-c-text-3);
  opacity: 0.7;
}

.kg-crumb-link {
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.15s ease;
}

.kg-crumb-link:hover {
  color: var(--vp-c-brand-1);
}

.kg-crumb-current {
  color: var(--vp-c-text-1);
  font-weight: 500;
}
</style>
