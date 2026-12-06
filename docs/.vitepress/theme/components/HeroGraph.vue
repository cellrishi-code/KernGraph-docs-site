<script setup lang="ts">
/**
 * Ambient hero: a drifting node-and-edge field that you can poke.
 *  - move the pointer: nearby edges and nodes brighten
 *  - click a node (or press "Run BFS"): a breadth-first wavefront crosses the graph
 *    level by level, drawn in the "you are here" signal colour
 *
 * Rendering is a single <canvas> (no DOM per node), paused when off-screen or when the tab
 * is hidden, and static under prefers-reduced-motion. The canvas is decorative (aria-hidden);
 * the "Run BFS" button is the keyboard path to the same interaction.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

const cv = ref<HTMLCanvasElement>()
const status = ref('Click any node to run a breadth-first search from it.')
const interacted = ref(false)

let engine: Engine | undefined

onMounted(() => {
  const canvas = cv.value
  const hero = canvas?.closest<HTMLElement>('.kg-hero')
  if (!canvas || !hero) return
  engine = createEngine(
    hero,
    canvas,
    (s) => (status.value = s),
    () => (interacted.value = true),
  )
})
onBeforeUnmount(() => engine?.destroy())

function runAgain() {
  interacted.value = true
  engine?.runRandom()
}

/* -------------------------------------------------------------------------- */

interface Engine {
  destroy(): void
  runRandom(): void
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

function createEngine(
  hero: HTMLElement,
  canvas: HTMLCanvasElement,
  say: (s: string) => void,
  onUser: () => void,
): Engine {
  const ctx = canvas.getContext('2d')!
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

  // Timings (ms)
  const STEP = 150 // one BFS level
  const HOLD = 1900 // how long a visited node/edge stays lit
  const RING = 620 // arrival ring

  let W = 0
  let H = 0
  let n = 0
  let ne = 0
  let bx = new Float32Array(0)
  let by = new Float32Array(0)
  let ph = new Float32Array(0)
  let amp = new Float32Array(0)
  let spd = new Float32Array(0)
  let x = new Float32Array(0)
  let y = new Float32Array(0)
  let deg = new Uint8Array(0)
  let ea = new Int32Array(0)
  let eb = new Int32Array(0)
  let adj: number[][] = []

  let lvl = new Int16Array(0)
  let par = new Int32Array(0)
  let bfs: { src: number; t0: number; max: number; reached: number; still: boolean } | null = null

  let px = -9999
  let py = -9999
  let originX = 0
  let originY = 0
  let blue = 'rgb(43,87,207)'
  let signal = 'rgb(194,81,26)'

  let raf = 0
  let visible = true
  let touched = false
  let demoTimer = 0

  const rgb = (token: string) =>
    `rgb(${getComputedStyle(document.documentElement).getPropertyValue(token).trim().split(/\s+/).join(',')})`

  function readColours() {
    blue = rgb('--kg-graph-rgb')
    signal = rgb('--kg-signal-rgb')
  }

  function layout() {
    // A relayout (fonts swapping in, window resize) must not cut a running wave short.
    const carry = bfs ? { src: bfs.src, t0: bfs.t0 } : null
    const r = hero.getBoundingClientRect()
    W = Math.max(1, Math.round(r.width))
    H = Math.max(1, Math.round(r.height))
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // One jittered node per grid cell keeps the field even without clumps.
    const cell = Math.max(76, Math.sqrt((W * H) / 150))
    const cols = Math.ceil(W / cell) + 1
    const rows = Math.ceil(H / cell) + 1
    const rand = mulberry32(0x4b47)
    const px_: number[] = []
    const py_: number[] = []
    for (let r_ = 0; r_ < rows; r_++) {
      for (let c = 0; c < cols; c++) {
        if (rand() < 0.14) continue
        px_.push((c + 0.15 + 0.7 * rand() - 0.5) * cell)
        py_.push((r_ + 0.15 + 0.7 * rand() - 0.5) * cell)
      }
    }
    n = px_.length
    bx = Float32Array.from(px_)
    by = Float32Array.from(py_)
    ph = new Float32Array(n)
    amp = new Float32Array(n)
    spd = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      ph[i] = rand() * Math.PI * 2
      amp[i] = 3 + rand() * 4
      spd[i] = 0.22 + rand() * 0.28
    }
    x = Float32Array.from(bx)
    y = Float32Array.from(by)

    // Edges: each node links to its nearest couple of neighbours (occasionally a third).
    const seen = new Set<number>()
    const A: number[] = []
    const B: number[] = []
    adj = Array.from({ length: n }, () => [])
    deg = new Uint8Array(n)
    const reach = cell * 1.9
    for (let i = 0; i < n; i++) {
      const near: [number, number][] = []
      for (let j = 0; j < n; j++) {
        if (j === i) continue
        const d = Math.hypot(bx[i] - bx[j], by[i] - by[j])
        if (d < reach) near.push([d, j])
      }
      near.sort((p, q) => p[0] - q[0])
      const take = rand() < 0.35 ? 3 : 2
      for (let k = 0; k < Math.min(take, near.length); k++) {
        const j = near[k][1]
        const key = i < j ? i * n + j : j * n + i
        if (seen.has(key)) continue
        seen.add(key)
        A.push(i)
        B.push(j)
        adj[i].push(j)
        adj[j].push(i)
        deg[i]++
        deg[j]++
      }
    }
    ne = A.length
    ea = Int32Array.from(A)
    eb = Int32Array.from(B)
    lvl = new Int16Array(n)
    par = new Int32Array(n)
    bfs = null
    if (carry && carry.src < n) startBfs(carry.src, carry.t0, false)
  }

  function nearest(qx: number, qy: number, within: number) {
    let best = -1
    let bd = within
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(x[i] - qx, y[i] - qy)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return best
  }

  function runBfs(src: number) {
    startBfs(src, performance.now(), true)
    if (!raf) draw(performance.now())
  }

  function startBfs(src: number, t0: number, announce: boolean) {
    lvl.fill(-1)
    par.fill(-1)
    lvl[src] = 0
    const q = [src]
    let max = 0
    for (let h = 0; h < q.length; h++) {
      const u = q[h]
      for (const v of adj[u]) {
        if (lvl[v] < 0) {
          lvl[v] = lvl[u] + 1
          par[v] = u
          if (lvl[v] > max) max = lvl[v]
          q.push(v)
        }
      }
    }
    bfs = { src, t0, max, reached: q.length, still: calm.matches }
    if (announce) {
      say(
        `Breadth-first search from node ${src}: visited ${q.length} of ${n} nodes across ${max} ${max === 1 ? 'level' : 'levels'}.`,
      )
    }
  }

  function draw(now: number) {
    const r = hero.getBoundingClientRect()
    originX = r.left
    originY = r.top
    ctx.clearRect(0, 0, W, H)

    if (!calm.matches) {
      const t = now / 1000
      for (let i = 0; i < n; i++) {
        x[i] = bx[i] + amp[i] * Math.sin(t * spd[i] + ph[i])
        y[i] = by[i] + amp[i] * Math.cos(t * spd[i] * 0.8 + ph[i] * 1.3)
      }
    }

    const mx = px - originX
    const my = py - originY
    const probe = 150

    // Resting edges, brightened near the pointer.
    ctx.strokeStyle = blue
    ctx.lineWidth = 1
    for (let e = 0; e < ne; e++) {
      const a = ea[e]
      const b = eb[e]
      const d = Math.hypot((x[a] + x[b]) / 2 - mx, (y[a] + y[b]) / 2 - my)
      ctx.globalAlpha = 0.17 + (d < probe ? (1 - d / probe) * 0.42 : 0)
      ctx.beginPath()
      ctx.moveTo(x[a], y[a])
      ctx.lineTo(x[b], y[b])
      ctx.stroke()
    }

    // Resting nodes.
    ctx.fillStyle = blue
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(x[i] - mx, y[i] - my)
      const boost = d < 130 ? 1 - d / 130 : 0
      ctx.globalAlpha = 0.5 + boost * 0.45
      ctx.beginPath()
      ctx.arc(x[i], y[i], 2 + (deg[i] >= 4 ? 0.8 : 0) + boost * 1.8, 0, Math.PI * 2)
      ctx.fill()
    }

    // BFS wavefront.
    if (bfs) {
      const { t0, still, src, max } = bfs
      ctx.strokeStyle = signal
      ctx.lineWidth = 1.4
      for (let v = 0; v < n; v++) {
        const l = lvl[v]
        if (l <= 0) continue
        const start = t0 + (l - 1) * STEP
        const prog = still ? 1 : clamp01((now - start) / STEP)
        if (prog <= 0) continue
        const fade = still ? 0.85 : 1 - clamp01((now - (start + STEP)) / HOLD)
        if (fade <= 0) continue
        const u = par[v]
        ctx.globalAlpha = 0.72 * fade
        ctx.beginPath()
        ctx.moveTo(x[u], y[u])
        ctx.lineTo(x[u] + (x[v] - x[u]) * prog, y[u] + (y[v] - y[u]) * prog)
        ctx.stroke()
      }

      ctx.fillStyle = signal
      ctx.lineWidth = 1.2
      for (let v = 0; v < n; v++) {
        const l = lvl[v]
        if (l < 0) continue
        const arrive = t0 + l * STEP
        if (!still && now < arrive) continue
        const age = still ? RING : now - arrive
        const fade = still ? 0.85 : 1 - clamp01(age / HOLD)
        if (fade <= 0) continue
        ctx.globalAlpha = 0.9 * fade
        ctx.beginPath()
        ctx.arc(x[v], y[v], v === src ? 4.2 : 2.8, 0, Math.PI * 2)
        ctx.fill()
        if (age < RING) {
          const k = age / RING
          ctx.globalAlpha = (1 - k) * 0.45
          ctx.strokeStyle = signal
          ctx.beginPath()
          ctx.arc(x[v], y[v], 4 + k * 14, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      if (!still && now > t0 + (max + 1) * STEP + HOLD) bfs = null
    }
    ctx.globalAlpha = 1
  }

  function tick(now: number) {
    raf = 0
    draw(now)
    if (shouldRun()) raf = requestAnimationFrame(tick)
  }
  const shouldRun = () => visible && !document.hidden && !calm.matches
  function sync() {
    if (shouldRun()) {
      if (!raf) raf = requestAnimationFrame(tick)
    } else {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      draw(performance.now())
    }
  }

  /* ---- input ---------------------------------------------------------- */
  const onMove = (e: PointerEvent) => {
    px = e.clientX
    py = e.clientY
    hero.classList.toggle('kg-near-node', nearest(px - originX, py - originY, 22) >= 0)
  }
  const onLeave = () => {
    px = py = -9999
    hero.classList.remove('kg-near-node')
  }
  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, input, code, pre')) return
    if (String(window.getSelection())) return // don't hijack text selection
    const i = nearest(e.clientX - originX, e.clientY - originY, (e as PointerEvent).pointerType === 'touch' ? 40 : 28)
    if (i >= 0) {
      touched = true
      onUser()
      runBfs(i)
    }
  }

  /* ---- lifecycle ------------------------------------------------------ */
  let resizeFrame = 0
  const ro = new ResizeObserver((entries) => {
    const box = entries[entries.length - 1].contentRect
    if (Math.abs(box.width - W) < 1 && Math.abs(box.height - H) < 1) return
    cancelAnimationFrame(resizeFrame)
    resizeFrame = requestAnimationFrame(() => {
      layout()
      sync()
    })
  })
  const io = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting
    sync()
  })
  const themeWatch = new MutationObserver(() => {
    readColours()
    if (!raf) draw(performance.now())
  })
  const onVisibility = () => sync()

  readColours()
  layout()
  ro.observe(hero)
  io.observe(hero)
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  hero.addEventListener('pointermove', onMove, { passive: true })
  hero.addEventListener('pointerleave', onLeave, { passive: true })
  hero.addEventListener('click', onClick)
  document.addEventListener('visibilitychange', onVisibility)
  calm.addEventListener('change', sync)
  sync()

  // One orchestrated moment on load: a single wave from the right of the stage.
  if (!calm.matches) {
    demoTimer = window.setTimeout(() => {
      if (!touched && visible) runBfs(nearest(W * 0.74, H * 0.5, Infinity))
    }, 900)
  }

  return {
    runRandom() {
      touched = true
      if (n) runBfs(Math.floor(Math.random() * n))
    },
    destroy() {
      clearTimeout(demoTimer)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(resizeFrame)
      ro.disconnect()
      io.disconnect()
      themeWatch.disconnect()
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
      hero.removeEventListener('click', onClick)
      document.removeEventListener('visibilitychange', onVisibility)
      calm.removeEventListener('change', sync)
    },
  }
}
</script>

<template>
  <div class="kg-graph" aria-hidden="true">
    <canvas ref="cv" />
  </div>
  <div class="kg-graph-readout">
    <span class="kg-graph-status" role="status" :aria-live="interacted ? 'polite' : 'off'">{{ status }}</span>
    <button type="button" class="kg-graph-run" @click="runAgain">Run BFS</button>
  </div>
</template>
