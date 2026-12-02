# Snake

A classic snake game built with React and Vite. It runs entirely in the browser, with no backend.

## Run

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Controls

| Key            | Action                                    |
| -------------- | ----------------------------------------- |
| Arrows / WASD  | Move (first press starts the game)        |
| Space          | Pause / resume                            |
| R              | Restart                                   |
| T              | Toggle walls / wrap-around (before start) |

On touch screens, swipe on the board or use the on-screen D-pad.

The snake speeds up every 5 points. Your best score is saved in `localStorage`.

## Code

- `src/game.js`: the game rules as pure functions (movement, turn buffering, collisions, food, win/lose)
- `src/App.jsx`: React state, game loop, keyboard and touch input, and canvas rendering
