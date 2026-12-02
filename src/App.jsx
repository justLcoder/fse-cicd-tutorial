import { useCallback, useEffect, useReducer, useRef } from 'react'
import { createGame, step, tickDelay, togglePause, turn } from './game'
import './App.css'

const CELL = 24
const KEYS = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
}

function reducer(state, action) {
  switch (action.type) {
    case 'tick': {
      const next = step(state, action.rand)
      return next.score > state.best ? { ...next, best: next.score } : next
    }
    case 'turn':
      return turn(state, action.dir)
    case 'pause':
      return togglePause(state)
    case 'restart':
      return { ...createGame({ wrap: state.wrap, rand: action.rand }), best: state.best }
    case 'toggleWrap':
      return state.status === 'ready' ? { ...state, wrap: !state.wrap } : state
    default:
      return state
  }
}

function readBest() {
  return Number(localStorage.getItem('snake-best')) || 0
}

export default function App() {
  const [game, dispatch] = useReducer(reducer, undefined, () => ({
    ...createGame(),
    best: readBest(),
  }))
  const { best } = game
  const canvasRef = useRef(null)
  const touchStart = useRef(null)

  // Game loop: one timeout per tick, so speed changes apply immediately.
  useEffect(() => {
    if (game.status !== 'running') return
    const id = setTimeout(
      () => dispatch({ type: 'tick', rand: Math.random() }),
      tickDelay(game.score),
    )
    return () => clearTimeout(id)
  }, [game])

  useEffect(() => {
    localStorage.setItem('snake-best', String(best))
  }, [best])

  const restart = useCallback(() => dispatch({ type: 'restart', rand: Math.random() }), [])

  useEffect(() => {
    const onKey = (e) => {
      if (KEYS[e.key]) {
        e.preventDefault()
        dispatch({ type: 'turn', dir: KEYS[e.key] })
      } else if (e.key === ' ') {
        e.preventDefault()
        dispatch({ type: 'pause' })
      } else if (e.key === 'r' || e.key === 'R') {
        restart()
      } else if (e.key === 't' || e.key === 'T') {
        dispatch({ type: 'toggleWrap' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [restart])

  // Draw the board.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const px = game.size * CELL
    const dpr = window.devicePixelRatio || 1
    canvas.width = px * dpr
    canvas.height = px * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    ctx.fillStyle = '#14161c'
    ctx.fillRect(0, 0, px, px)
    ctx.strokeStyle = '#1d2029'
    ctx.lineWidth = 1
    for (let i = 1; i < game.size; i++) {
      ctx.beginPath()
      ctx.moveTo(i * CELL + 0.5, 0)
      ctx.lineTo(i * CELL + 0.5, px)
      ctx.moveTo(0, i * CELL + 0.5)
      ctx.lineTo(px, i * CELL + 0.5)
      ctx.stroke()
    }

    if (game.food) {
      ctx.fillStyle = '#ff7b72'
      ctx.beginPath()
      ctx.arc((game.food.x + 0.5) * CELL, (game.food.y + 0.5) * CELL, CELL * 0.33, 0, Math.PI * 2)
      ctx.fill()
    }

    game.snake.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? '#7ee787' : '#3fb950'
      ctx.beginPath()
      ctx.roundRect(p.x * CELL + 2, p.y * CELL + 2, CELL - 4, CELL - 4, 5)
      ctx.fill()
    })
  }, [game])

  // Swipe controls for touch screens.
  const onTouchStart = (e) => {
    const t = e.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e) => {
    if (!touchStart.current) return
    const t = e.changedTouches[0]
    const dx = t.clientX - touchStart.current.x
    const dy = t.clientY - touchStart.current.y
    touchStart.current = null
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
    dispatch({ type: 'turn', dir })
  }

  const overlay = {
    ready: ['Snake', 'Press an arrow key or swipe to start'],
    paused: ['Paused', 'Press Space to resume'],
    over: ['Game over', `Score ${game.score} · press R to play again`],
    won: ['You win!', `Score ${game.score} · press R to play again`],
  }[game.status]

  return (
    <main className="app">
      <header className="hud">
        <span>Score <strong>{game.score}</strong></span>
        <span>Best <strong>{best}</strong></span>
        <button
          className="mode"
          onClick={() => dispatch({ type: 'toggleWrap' })}
          disabled={game.status !== 'ready'}
          title="Toggle walls / wrap-around (before starting)"
        >
          {game.wrap ? 'Wrap' : 'Walls'}
        </button>
      </header>

      <div
        className="board"
        style={{ width: game.size * CELL, height: game.size * CELL }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
        {overlay && (
          <div className="overlay">
            <h1>{overlay[0]}</h1>
            <p>{overlay[1]}</p>
            {(game.status === 'over' || game.status === 'won') && (
              <button onClick={restart}>Play again</button>
            )}
          </div>
        )}
      </div>

      <div className="dpad" aria-label="Direction controls">
        <button onClick={() => dispatch({ type: 'turn', dir: 'up' })} aria-label="Up">▲</button>
        <button onClick={() => dispatch({ type: 'turn', dir: 'left' })} aria-label="Left">◀</button>
        <button onClick={() => dispatch({ type: 'pause' })} aria-label="Pause">❚❚</button>
        <button onClick={() => dispatch({ type: 'turn', dir: 'right' })} aria-label="Right">▶</button>
        <button onClick={() => dispatch({ type: 'turn', dir: 'down' })} aria-label="Down">▼</button>
      </div>

      <p className="help">Arrows/WASD move · Space pause · R restart · T walls/wrap</p>
    </main>
  )
}
