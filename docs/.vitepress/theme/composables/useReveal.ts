import { onBeforeUnmount } from 'vue'

/**
 * Elements that fade/rise in once as they enter the viewport.
 * Deliberately limited to blocks that mark structure (section heads, callouts,
 * figures, code, interactive components); body prose is never animated.
 */
const SELECTOR = [
  '.vp-doc h2',
  '.vp-doc .custom-block',
  '.vp-doc > div > div[class*="language-"]',
  '.vp-doc .vp-code-group',
  '.kg-diagram-box',
  '.kg-complexity-bar',
  '.kg-tabs',
  '.kg-player',
  '.kg-csr',
].join(',')

/**
 * Progressive reveal. Safe by construction:
 *  - nothing is hidden until JS runs, and only elements that are *below* the
 *    fold at that moment are prepared, so there is no flash of hidden content;
 *  - anything already above the viewport (hash jumps, find-in-page, scroll
 *    restoration) is revealed immediately, so content can never get stuck hidden;
 *  - disabled entirely under prefers-reduced-motion.
 */
export function useReveal() {
  let io: IntersectionObserver | undefined

  function teardown() {
    io?.disconnect()
    io = undefined
  }

  function setup() {
    teardown()
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const vh = window.innerHeight
    const targets = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR)).filter(
      (el) => !el.classList.contains('kg-in') && el.getBoundingClientRect().top > vh * 0.92,
    )
    if (!targets.length) return

    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            ;(entry.target as HTMLElement).classList.add('kg-in')
            io?.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.01 },
    )
    for (const el of targets) {
      el.classList.add('kg-reveal')
      io.observe(el)
    }
  }

  onBeforeUnmount(teardown)
  return { setup, teardown }
}
