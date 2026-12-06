<script setup lang="ts">
/**
 * Step-through BFS / DFS on the exact example graphs used in the algorithm pages,
 * following the same rules KernGraph documents:
 *   BFS  - FIFO queue; a node is marked visited when it is *discovered*.
 *   DFS  - explicit LIFO stack; a node is marked visited when it is *popped*; neighbours
 *          are pushed in reverse so the first neighbour in adjacency order pops first.
 */
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ algorithm: 'bfs' | 'dfs' }>()

interface Step {
  note: string
  current: string | null
  frontier: string[] // BFS: front -> back. DFS: top of stack first.
  visited: string[] // visit order so far
  seen: string[] // discovered/queued (BFS) so far
  tree: [string, string][] // tree edges found so far (parent, child)
  info: Record<string, string> // BFS distances / DFS parents so far
  look?: [string, string][] // edges examined this step
}

const isBfs = props.algorithm === 'bfs'

// Same examples as the "Python Example" blocks on the traversal page.
const nodes = isBfs ? ['A', 'B', 'C', 'D', 'E'] : ['0', '1', '2', '3', '4']
const edges: [string, string][] = isBfs
  ? [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'E']]
  : [['0', '1'], ['0', '2'], ['1', '3'], ['2', '4']]
const directed = !isBfs
const root = nodes[0]
const pos: Record<string, [number, number]> = {
  [nodes[0]]: [180, 34],
  [nodes[1]]: [96, 104],
  [nodes[2]]: [264, 104],
  [nodes[3]]: [96, 174],
  [nodes[4]]: [264, 174],
}

const adj = (u: string) =>
  edges.flatMap(([a, b]) => (a === u ? [b] : !directed && b === u ? [a] : []))

function build(): Step[] {
  const out: Step[] = []
  const tree: [string, string][] = []
  const info: Record<string, string> = {}
  const visited: string[] = []

  if (isBfs) {
    const seen = [root]
    const queue = [root]
    info[root] = '0'
    out.push({
      note: `Mark ${root} visited at distance 0 and push it onto the queue.`,
      current: null,
      frontier: [...queue],
      visited: [],
      seen: [...seen],
      tree: [],
      info: { ...info },
    })
    while (queue.length) {
      const u = queue.shift()!
      visited.push(u)
      const found: string[] = []
      const look: [string, string][] = []
      for (const v of adj(u)) {
        look.push([u, v])
        if (!seen.includes(v)) {
          seen.push(v)
          queue.push(v)
          info[v] = String(Number(info[u]) + 1)
          tree.push([u, v])
          found.push(v)
        }
      }
      out.push({
        note: found.length
          ? `Pop ${u} from the front. Newly discovered: ${found.join(', ')} at distance ${Number(info[u]) + 1}. They go to the back of the queue.`
          : `Pop ${u} from the front. Every neighbour is already discovered, so nothing is added.`,
        current: u,
        frontier: [...queue],
        visited: [...visited],
        seen: [...seen],
        tree: [...tree],
        info: { ...info },
        look,
      })
    }
    out.push({
      note: `The queue is empty. Visit order: ${visited.join(', ')}. Each node's distance is its hop count from ${root}.`,
      current: null,
      frontier: [],
      visited: [...visited],
      seen: [...seen],
      tree: [...tree],
      info: { ...info },
    })
  } else {
    const stack = [root]
    const seen = [root]
    out.push({
      note: `Push ${root} onto the stack.`,
      current: null,
      frontier: [...stack].reverse(),
      visited: [],
      seen: [...seen],
      tree: [],
      info: {},
    })
    while (stack.length) {
      const u = stack.pop()!
      if (visited.includes(u)) {
        out.push({
          note: `Pop ${u}: already visited, skip it.`,
          current: u,
          frontier: [...stack].reverse(),
          visited: [...visited],
          seen: [...seen],
          tree: [...tree],
          info: { ...info },
        })
        continue
      }
      visited.push(u)
      const pushed: string[] = []
      const look: [string, string][] = []
      for (const v of [...adj(u)].reverse()) {
        look.push([u, v])
        if (!visited.includes(v)) {
          stack.push(v)
          if (!(v in info)) {
            info[v] = u
            tree.push([u, v])
          }
          if (!seen.includes(v)) seen.push(v)
          pushed.push(v)
        }
      }
      out.push({
        note: pushed.length
          ? `Pop ${u} from the top and visit it. Push ${pushed.join(', ')} in reverse adjacency order, so ${pushed[pushed.length - 1]} will pop first.`
          : `Pop ${u} from the top and visit it. It has no unvisited neighbours, so we backtrack.`,
        current: u,
        frontier: [...stack].reverse(),
        visited: [...visited],
        seen: [...seen],
        tree: [...tree],
        info: { ...info },
        look,
      })
    }
    out.push({
      note: `The stack is empty. Visit order: ${visited.join(', ')}.`,
      current: null,
      frontier: [],
      visited: [...visited],
      seen: [...seen],
      tree: [...tree],
      info: { ...info },
    })
  }
  return out
}

const steps = build()
const i = ref(0)
const playing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

const s = computed(() => steps[i.value])
const last = steps.length - 1

function stop() {
  playing.value = false
  clearInterval(timer)
}
function go(n: number) {
  i.value = Math.min(last, Math.max(0, n))
  if (i.value === last) stop()
}
function toggle() {
  if (playing.value) return stop()
  if (i.value === last) i.value = 0
  playing.value = true
  timer = setInterval(() => go(i.value + 1), 1300)
}
function reset() {
  stop()
  i.value = 0
}
onBeforeUnmount(stop)

// Undirected edges match in either orientation; directed edges only as written.
const same = (p: string, c: string, a: string, b: string) => (p === a && c === b) || (!directed && p === b && c === a)
const isTree = (a: string, b: string) => s.value.tree.some(([p, c]) => same(p, c, a, b))
const isLook = (a: string, b: string) => !!s.value.look?.some(([p, c]) => same(p, c, a, b))

function nodeState(v: string) {
  if (s.value.current === v) return 'current'
  if (s.value.visited.includes(v)) return 'visited'
  if (s.value.frontier.includes(v) || (isBfs && s.value.seen.includes(v))) return 'queued'
  return 'idle'
}

// Edge geometry, shortened so lines stop at the node rim (and arrowheads stay visible).
function edgePath([a, b]: [string, string]) {
  const [x1, y1] = pos[a]
  const [x2, y2] = pos[b]
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  const r = 19
  const ex = directed ? 24 : 19
  return `M${x1 + (dx / len) * r},${y1 + (dy / len) * r} L${x2 - (dx / len) * ex},${y2 - (dy / len) * ex}`
}

const frontierLabel = isBfs ? 'Queue' : 'Stack'
const frontierHint = isBfs ? 'front is on the left' : 'top is on the left'
const infoLabel = isBfs ? 'Distance from ' + root : 'Parent'
const infoRows = computed(() => nodes.filter((n) => n in s.value.info))
const uid = `kgp-${props.algorithm}`
</script>

<template>
  <section class="kg-player" :aria-label="`${isBfs ? 'Breadth-first' : 'Depth-first'} search, step by step`">
    <header class="kg-player-head">
      <span class="kg-player-title">{{ isBfs ? 'Breadth-first search' : 'Depth-first search' }}, one step at a time</span>
      <span class="kg-player-count">Step {{ i + 1 }} of {{ steps.length }}</span>
    </header>

    <div class="kg-player-body">
      <svg class="kg-player-graph" viewBox="0 0 360 208" role="img" :aria-label="`Example graph with ${nodes.length} nodes`">
        <defs>
          <marker :id="`${uid}-arr`" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L8 5 L0 9z" fill="currentColor" />
          </marker>
        </defs>
        <path
          v-for="e in edges"
          :key="e.join('-')"
          :d="edgePath(e)"
          class="kg-p-edge"
          :class="{ 'is-tree': isTree(e[0], e[1]), 'is-look': isLook(e[0], e[1]) }"
          :marker-end="directed ? `url(#${uid}-arr)` : undefined"
        />
        <g v-for="v in nodes" :key="v" class="kg-p-node" :class="`is-${nodeState(v)}`" :transform="`translate(${pos[v][0]},${pos[v][1]})`">
          <circle r="17" />
          <text y="5" text-anchor="middle">{{ v }}</text>
        </g>
      </svg>

      <div class="kg-player-state">
        <div class="kg-p-row">
          <span class="kg-p-label">{{ frontierLabel }} <em>({{ frontierHint }})</em></span>
          <div class="kg-p-chips">
            <span v-for="v in s.frontier" :key="v" class="kg-chip">{{ v }}</span>
            <span v-if="!s.frontier.length" class="kg-p-empty">empty</span>
          </div>
        </div>
        <div class="kg-p-row">
          <span class="kg-p-label">Visit order</span>
          <div class="kg-p-chips">
            <span v-for="v in s.visited" :key="v" class="kg-chip is-done">{{ v }}</span>
            <span v-if="!s.visited.length" class="kg-p-empty">none yet</span>
          </div>
        </div>
        <div class="kg-p-row">
          <span class="kg-p-label">{{ infoLabel }}</span>
          <div class="kg-p-chips">
            <span v-for="v in infoRows" :key="v" class="kg-kv"><b>{{ v }}</b>{{ s.info[v] }}</span>
            <span v-if="!infoRows.length" class="kg-p-empty">none yet</span>
          </div>
        </div>
      </div>
    </div>

    <p class="kg-player-note" role="status" aria-live="polite">{{ s.note }}</p>

    <div class="kg-player-controls">
      <button type="button" :disabled="i === 0" @click="stop(); go(i - 1)">Back</button>
      <button type="button" class="is-primary" @click="toggle">{{ playing ? 'Pause' : i === last ? 'Replay' : 'Play' }}</button>
      <button type="button" :disabled="i === last" @click="stop(); go(i + 1)">Next</button>
      <button type="button" :disabled="i === 0" @click="reset">Reset</button>
    </div>
  </section>
</template>
