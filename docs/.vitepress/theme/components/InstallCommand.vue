<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'

const props = withDefaults(defineProps<{ command?: string }>(), {
  command: 'pip install kerngraph',
})

const copied = ref(false)
const failed = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(props.command)
    copied.value = true
    failed.value = false
  } catch {
    failed.value = true
    copied.value = false
  }
  clearTimeout(timer)
  timer = setTimeout(() => {
    copied.value = false
    failed.value = false
  }, 1800)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="kg-install kg-glass">
    <code class="kg-install-cmd"><span class="kg-install-prompt" aria-hidden="true">$</span>{{ command }}</code>
    <button type="button" class="kg-install-copy" @click="copy">
      {{ copied ? 'Copied' : failed ? 'Copy failed' : 'Copy' }}
    </button>
    <span class="kg-sr" role="status" aria-live="polite">{{ copied ? 'Command copied to clipboard' : '' }}</span>
  </div>
</template>

<style scoped>
.kg-install {
  display: inline-flex;
  align-items: stretch;
  max-width: 100%;
  background: var(--kg-glass-bg);
  border: 1px solid var(--kg-glass-edge);
  border-radius: var(--kg-radius);
  box-shadow: inset 0 1px 0 var(--kg-glass-shine), var(--kg-glass-shadow);
}

.kg-install-cmd {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  font-family: var(--vp-font-family-mono);
  font-size: 14px;
  color: var(--vp-c-text-1);
  white-space: nowrap;
  overflow-x: auto;
}

.kg-install-prompt {
  color: var(--vp-c-text-3);
  user-select: none;
}

.kg-install-copy {
  padding: 0 16px;
  min-width: 5.5rem;
  font-family: var(--vp-font-family-base);
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  border-left: 1px solid var(--kg-glass-edge);
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.kg-install-copy:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.kg-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
