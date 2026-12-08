// Aurora Pinball — bootstrap, input and the fixed-step loop.
// One job: wire the canvas, keyboard and mouse to the game and run it.

import { TABLE } from './config.js';
import { AuroraPinball } from './game.js';

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo') === '1';
const seed = Number.parseInt(params.get('seed') ?? '20261208', 10) || 20261208;

const canvas = document.getElementById('table');
const game = new AuroraPinball(canvas, { demo, seed });

// Fit the 480x800 table into the window, keeping its shape.
function fitCanvas() {
  const scale = Math.min(
    (window.innerWidth - 16) / TABLE.width,
    (window.innerHeight - 16) / TABLE.height,
  );
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = `${Math.floor(TABLE.width * scale)}px`;
  canvas.style.height = `${Math.floor(TABLE.height * scale)}px`;
  canvas.width = Math.floor(TABLE.width * scale * dpr);
  canvas.height = Math.floor(TABLE.height * scale * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / TABLE.width, 0, 0, canvas.height / TABLE.height, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---- input: keyboard -------------------------------------------------------

const keys = new Set();

function pressFlipper(side, down) {
  game.sounds.unlock();
  game.sounds.resume();
  game.setFlipper(side, down);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  game.sounds.unlock();
  game.sounds.resume();
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === 'z' || key === 'arrowleft') pressFlipper('left', true);
  if (key === '/' || key === 'arrowright') pressFlipper('right', true);
  if (key === ' ') {
    event.preventDefault();
    if (game.mode === 'title') game.startGame();
    else if (game.mode === 'gameover') game.startGame();
    else game.plungerChargeStart();
  }
  if (key === 'r' && game.mode === 'gameover') game.startGame();
  if (key === 'p' && game.mode === 'playing') game.mode = 'paused';
  else if (key === 'p' && game.mode === 'paused') game.mode = 'playing';
  if (key === 'm') game.sounds.muted = !game.sounds.muted;
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === 'z' || key === 'arrowleft') pressFlipper('left', false);
  if (key === '/' || key === 'arrowright') pressFlipper('right', false);
  if (key === ' ') {
    if (game.mode === 'plunger') game.plungerRelease();
  }
});

// ---- input: mouse ----------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * TABLE.width,
    y: ((event.clientY - rect.top) / rect.height) * TABLE.height,
  };
}

canvas.addEventListener('mousedown', (event) => {
  game.sounds.unlock();
  game.sounds.resume();
  const p = canvasPoint(event);
  if (game.mode === 'title' || game.mode === 'gameover') {
    game.startGame();
    return;
  }
  if (game.mode === 'plunger' && p.x > TABLE.width - 60) {
    game.plungerChargeStart();
    return;
  }
  pressFlipper(p.x < TABLE.width / 2 ? 'left' : 'right', true);
});

window.addEventListener('mouseup', (event) => {
  const p = canvasPoint(event);
  if (game.mode === 'plunger') {
    if (game.charging) game.plungerRelease();
    return;
  }
  pressFlipper(p.x < TABLE.width / 2 ? 'left' : 'right', false);
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

// ---- the loop: fixed 120 Hz steps, render every frame ----------------------

const STEP = 1 / 120;
let accumulator = 0;
let last = performance.now();

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    if (game.mode !== 'paused') game.update(STEP);
    accumulator -= STEP;
  }
  game.render(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- test hooks: the play-test drives the game through these ---------------

window.__pinball = {
  game,
  snapshot: () => game.snapshot(),
  start: () => game.startGame(),
  launch: (power) => game.launchWithPower(power),
  flip: (side, down) => game.setFlipper(side, down),
  state: () => ({
    mode: game.mode,
    score: game.score,
    ballsLeft: game.ballsLeft,
    multiplier: game.multiplier,
    rampLit: [...game.rampLit],
    ball: { x: game.ball.x, y: game.ball.y, vx: game.ball.vx, vy: game.ball.vy },
  }),
};
