// Pure snake game logic. No React, no DOM: every function returns new state.

export const GRID = 20

export const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' }

const same = (a, b) => a.x === b.x && a.y === b.y

// Pick a free cell using a random number in [0, 1), so callers control randomness.
export function spawnFood(snake, rand, size = GRID) {
  const taken = new Set(snake.map((p) => p.y * size + p.x))
  const free = []
  for (let i = 0; i < size * size; i++) if (!taken.has(i)) free.push(i)
  if (free.length === 0) return null
  const i = free[Math.floor(rand * free.length)]
  return { x: i % size, y: Math.floor(i / size) }
}

export function createGame({ wrap = false, size = GRID, rand = Math.random() } = {}) {
  const c = Math.floor(size / 2)
  const snake = [
    { x: c, y: c },
    { x: c - 1, y: c },
    { x: c - 2, y: c },
  ]
  return {
    size,
    snake,
    dir: 'right',
    queue: [], // buffered turns so quick key combos aren't lost between ticks
    food: spawnFood(snake, rand, size),
    score: 0,
    status: 'ready', // ready | running | paused | over | won
    wrap,
  }
}

export function turn(state, dir) {
  if (state.status === 'over' || state.status === 'won') return state
  const last = state.queue.at(-1) ?? state.dir
  if (dir === last || dir === OPPOSITE[last] || state.queue.length >= 2) {
    return state.status === 'ready' ? { ...state, status: 'running' } : state
  }
  return {
    ...state,
    queue: [...state.queue, dir],
    status: state.status === 'ready' ? 'running' : state.status,
  }
}

export function step(state, rand) {
  if (state.status !== 'running') return state
  const [next, ...queue] = state.queue
  const dir = next ?? state.dir
  const { size } = state
  const head = state.snake[0]
  let x = head.x + DIRS[dir].x
  let y = head.y + DIRS[dir].y

  if (state.wrap) {
    x = (x + size) % size
    y = (y + size) % size
  } else if (x < 0 || y < 0 || x >= size || y >= size) {
    return { ...state, dir, queue, status: 'over' }
  }

  const newHead = { x, y }
  const eating = state.food && same(newHead, state.food)
  // The tail moves away this tick unless the snake is growing.
  const body = eating ? state.snake : state.snake.slice(0, -1)
  if (body.some((p) => same(p, newHead))) {
    return { ...state, dir, queue, status: 'over' }
  }

  const snake = [newHead, ...body]
  if (!eating) return { ...state, dir, queue, snake }

  const food = spawnFood(snake, rand, size)
  return {
    ...state,
    dir,
    queue,
    snake,
    food,
    score: state.score + 1,
    status: food ? 'running' : 'won',
  }
}

export function togglePause(state) {
  if (state.status === 'running') return { ...state, status: 'paused' }
  if (state.status === 'paused') return { ...state, status: 'running' }
  return state
}

// Speeds up every 5 points, down to a floor.
export const tickDelay = (score) => Math.max(60, 140 - Math.floor(score / 5) * 10)
