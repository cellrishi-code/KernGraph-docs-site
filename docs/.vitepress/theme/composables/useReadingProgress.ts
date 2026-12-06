import { ref } from 'vue'

/**
 * Shared reading-progress state (0-100, whole numbers).
 * Written by <ReadingProgress /> (the only scroll listener) and read by
 * <AsideProgress /> so the page never has two scroll handlers.
 */
export const readingPercent = ref(0)

/** True when the document is taller than the viewport and progress is meaningful. */
export const readingScrollable = ref(false)
