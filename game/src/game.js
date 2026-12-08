// Aurora Pinball — the game itself.
// One job: state, scoring, the ramp rail, the plunger and the demo autopilot.

import { TABLE, SCORE, PLUNGER } from './config.js';
import { buildTable } from './table.js';
import { Flipper, makeBall, stepBall, collideSegment, collideCircle, closestOnSegment } from './physics.js';
import { drawFrame } from './render.js';
import { SoundBank } from './audio.js';

/** Deterministic RNG for the demo autopilot (mulberry32). */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Interpolate a point along a polyline with Catmull-Rom smoothing. */
function pointOnPath(points, t) {
  const n = points.length;
  const total = n - 1;
  const f = Math.max(0, Math.min(total - 0.0001, t * total));
  const i = Math.floor(f);
  const u = f - i;
  const p0 = points[Math.max(0, i - 1)];
  const p1 = points[i];
  const p2 = points[Math.min(n - 1, i + 1)];
  const p3 = points[Math.min(n - 1, i + 2)];
  const u2 = u * u;
  const u3 = u2 * u;
  const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3);
  const y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3);
  return { x, y };
}

export class AuroraPinball {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.table = buildTable();
    this.sounds = new SoundBank();
    this.demo = Boolean(options.demo);
    this.rng = mulberry32(options.seed ?? 20261208);
    this.time = 0;
    this.highScore = 0;
    this.flippers = {
      left: new Flipper('left', this.table.flippers.left.px, this.table.flippers.left.py, this.table.flippers.left.length, this.table.flippers.left.rest, this.table.flippers.left.active),
      right: new Flipper('right', this.table.flippers.right.px, this.table.flippers.right.py, this.table.flippers.right.length, this.table.flippers.right.rest, this.table.flippers.right.active),
    };
    this.particles = [];
    this.popups = [];
    this.resetGame();
    this.message = null;
    this.demoTargetPower = 0.85;
    this.demoWait = 0.6;
  }

  resetGame() {
    this.score = 0;
    this.ballsLeft = TABLE.ballsPerGame;
    this.multiplier = 1;
    this.rampLit = [false, false, false, false];
    this.mode = 'title';
    this.plungerPower = 0;
    this.charging = false;
    this.ballSaveUntil = 0;
    this.skillShotArmed = false;
    this.railT = -1;
    this.ball = makeBall(this.table.plunger.x, this.table.plunger.restY, TABLE.ballRadius);
    this.ball.visible = true;
    for (const b of this.table.bumpers) b.flash = 0;
    for (const t of this.table.targets) { t.down = false; t.flash = 0; }
    for (const l of this.table.lanes) l.lit = false;
    this.particles = [];
    this.popups = [];
    this.shake = 0;
    this.ballLostAt = 0;
  }

  startGame() {
    this.resetGame();
    this.mode = 'plunger';
    this.ball.visible = true;
    this.placeBallInLane();
    this.showMessage('BALL 1', 'Hold SPACE — release to launch');
  }

  placeBallInLane() {
    this.ball.x = this.table.plunger.x;
    this.ball.y = this.table.plunger.restY;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.railT = -1;
  }

  showMessage(text, sub, color) {
    this.message = { text, sub: sub || '', color: color || '#ffe066', until: this.time + 1.6 };
  }

  addScore(base, x, y, label) {
    const gained = base * this.multiplier;
    this.score += gained;
    if (this.score > this.highScore) this.highScore = this.score;
    if (x !== undefined) {
      this.popups.push({ x, y, text: `+${gained}${label ? ` ${label}` : ''}`, life: 0.9, maxLife: 0.9, color: '#ffe066' });
    }
    this.skillShotArmed = false;
    return gained;
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const speed = 60 + this.rng() * 180;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        life: 0.45 + this.rng() * 0.25, maxLife: 0.7,
        size: 2 + this.rng() * 3, color,
      });
    }
  }

  setFlipper(side, pressed) {
    const flipper = this.flippers[side];
    if (!flipper) return;
    if (pressed && !flipper.pressed) this.sounds.flipper();
    flipper.pressed = pressed;
  }

  plungerChargeStart() {
    if (this.mode !== 'plunger') return;
    this.charging = true;
  }

  plungerRelease() {
    if (this.mode !== 'plunger' || !this.charging) return;
    this.charging = false;
    const power = this.plungerPower;
    this.plungerPower = 0;
    this.ball.vy = -(PLUNGER.minPower + power * (PLUNGER.maxPower - PLUNGER.minPower));
    this.ball.vx = 0;
    this.mode = 'playing';
    this.ballSaveUntil = this.time + 6;
    this.skillShotArmed = power > 0.85;
    this.sounds.launch();
  }

  launchWithPower(power) {
    if (this.mode !== 'plunger') return;
    this.plungerPower = power;
    this.charging = true;
    this.plungerRelease();
  }

  enterRamp() {
    this.railT = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.addScore(SCORE.ramp, this.table.rampEntry.x, this.table.rampEntry.y - 24, 'RAMP');
    this.sounds.ramp();
    this.burst(this.table.rampEntry.x, this.table.rampEntry.y, '#c77dff', 14);
    const next = this.rampLit.indexOf(false);
    if (next >= 0) this.rampLit[next] = true;
    if (this.rampLit.every(Boolean)) {
      this.rampLit = [false, false, false, false];
      this.multiplier = Math.min(4, this.multiplier + 1);
      this.score += SCORE.rampSet;
      this.showMessage(`MULTIPLIER x${this.multiplier}`, `Ramp set complete — +${SCORE.rampSet}`, '#c77dff');
      this.sounds.bonus();
    }
  }

  drainBall() {
    if (this.time < this.ballSaveUntil) {
      this.showMessage('BALL SAVED', 'The aurora catches it — launch again');
      this.sounds.bonus();
      this.mode = 'plunger';
      this.placeBallInLane();
      return;
    }
    this.ballsLeft -= 1;
    this.sounds.drain();
    this.shake = 6;
    if (this.ballsLeft > 0) {
      this.showMessage(`BALL ${TABLE.ballsPerGame - this.ballsLeft + 1}`, `${this.ballsLeft} ${this.ballsLeft === 1 ? 'ball' : 'balls'} left`);
      this.mode = 'ballLost';
      this.ballLostAt = this.time;
      this.ball.visible = false;
    } else {
      this.mode = 'gameover';
      this.sounds.gameOver();
    }
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 22);
    for (const b of this.table.bumpers) b.flash = Math.max(0, b.flash - dt * 4);
    for (const t of this.table.targets) t.flash = Math.max(0, t.flash - dt * 4);
    for (const s of this.table.slings) s.flash = Math.max(0, (s.flash || 0) - dt * 4);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) {
      p.life -= dt;
      p.y -= 34 * dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);

    if (this.demo) this.runDemo(dt);

    this.flippers.left.update(dt);
    this.flippers.right.update(dt);

    if (this.mode === 'plunger') {
      if (this.charging) {
        this.plungerPower = Math.min(1, this.plungerPower + dt / PLUNGER.chargeSeconds);
      }
      this.ball.x = this.table.plunger.x;
      this.ball.y = this.table.plunger.restY;
      this.ball.vx = 0;
      this.ball.vy = 0;
      return;
    }

    if (this.mode === 'ballLost') {
      if (this.time - this.ballLostAt > 1.2) {
        this.mode = 'plunger';
        this.placeBallInLane();
        this.ball.visible = true;
      }
      return;
    }

    if (this.mode !== 'playing') return;

    // Riding the ramp rail: the ball follows the curve, no collisions.
    if (this.railT >= 0) {
      this.railT += dt / 0.95;
      if (this.railT >= 1) {
        this.railT = -1;
        this.ball.x = this.table.rampExit.x;
        this.ball.y = this.table.rampExit.y;
        this.ball.vx = -160;
        this.ball.vy = 300;
      } else {
        const pos = pointOnPath(this.table.rampPath, this.railT);
        const ahead = pointOnPath(this.table.rampPath, Math.min(1, this.railT + 0.03));
        this.ball.x = pos.x;
        this.ball.y = pos.y;
        const dx = ahead.x - pos.x;
        const dy = ahead.y - pos.y;
        const len = Math.hypot(dx, dy) || 1;
        this.ball.vx = (dx / len) * 520;
        this.ball.vy = (dy / len) * 520;
      }
      return;
    }

    stepBall(this.ball, dt, TABLE.gravity, TABLE.maxSpeed);

    // Walls.
    for (const w of this.table.walls) {
      collideSegment(this.ball, w.x1, w.y1, w.x2, w.y2, TABLE.restitution);
    }

    // Slingshots: a hit kicks the ball away and scores.
    for (const s of this.table.slings) {
      const before = { x: this.ball.x, y: this.ball.y };
      if (collideSegment(this.ball, s.x1, s.y1, s.x2, s.y2, TABLE.restitution)) {
        const c = closestOnSegment(before.x, before.y, s.x1, s.y1, s.x2, s.y2);
        const nx = (before.x - c.x) / (c.d || 1);
        const ny = (before.y - c.y) / (c.d || 1);
        this.ball.vx += nx * 320;
        this.ball.vy += ny * 320 - 60;
        if (!s.flash || s.flash <= 0) {
          s.flash = 1;
          this.addScore(SCORE.sling, this.ball.x, this.ball.y - 14, 'SLING');
          this.sounds.sling();
        }
      }
    }

    // Flippers.
    this.flippers.left.collide(this.ball, TABLE.restitution);
    this.flippers.right.collide(this.ball, TABLE.restitution);

    // Pop bumpers.
    for (const b of this.table.bumpers) {
      const beforeVx = this.ball.vx;
      const beforeVy = this.ball.vy;
      if (collideCircle(this.ball, b.x, b.y, b.r, TABLE.restitution)) {
        const dx = this.ball.x - b.x;
        const dy = this.ball.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        this.ball.vx = beforeVx + (dx / d) * 380;
        this.ball.vy = beforeVy + (dy / d) * 380;
        if (b.flash <= 0) {
          b.flash = 1;
          this.addScore(SCORE.bumper, b.x, b.y - b.r - 8, 'BUMP');
          this.sounds.bumper();
          this.burst(b.x, b.y, '#ff4d6d', 10);
          this.shake = Math.max(this.shake, 3);
        }
      }
    }

    // Drop targets on the left wall.
    for (const t of this.table.targets) {
      if (t.down) continue;
      if (collideSegment(this.ball, t.x, t.y - 14, t.x, t.y + 14, TABLE.restitution)) {
        t.down = true;
        t.flash = 1;
        this.addScore(SCORE.target, t.x + 26, t.y, 'TARGET');
        this.sounds.target();
        this.burst(t.x + 8, t.y, '#06d6a0', 8);
        if (this.table.targets.every((o) => o.down)) {
          this.score += SCORE.allTargets;
          this.showMessage('TARGETS CLEAR', `+${SCORE.allTargets} bonus`);
          this.sounds.bonus();
          for (const o of this.table.targets) o.down = false;
        }
      }
    }

    // Rollover lanes at the top.
    for (const lane of this.table.lanes) {
      if (lane.lit) continue;
      const d = Math.hypot(this.ball.x - lane.x, this.ball.y - lane.y);
      if (d < 13 + this.ball.r) {
        lane.lit = true;
        if (this.skillShotArmed && lane.letter === 'U' && lane.x === 240) {
          this.score += SCORE.skillShot;
          this.showMessage('SKILL SHOT', `+${SCORE.skillShot} — dead centre off the launch`);
          this.sounds.bonus();
        }
        this.addScore(SCORE.lane, lane.x, lane.y - 22, lane.letter);
        this.sounds.lane();
        if (this.table.lanes.every((o) => o.lit)) {
          this.score += SCORE.allLanes;
          this.showMessage('AURORA LIT', `All lanes — +${SCORE.allLanes}`);
          this.sounds.bonus();
          for (const o of this.table.lanes) o.lit = false;
        }
      }
    }

    // Ramp entry: the ball must be travelling up into the mouth.
    if (this.railT < 0) {
      const e = this.table.rampEntry;
      const d = Math.hypot(this.ball.x - e.x, this.ball.y - e.y);
      if (d < e.r + this.ball.r && this.ball.vy < -120) {
        this.enterRamp();
      }
    }

    // Fell back into the plunger lane while slow or falling: re-plunge,
    // no ball lost. A ball still rising out of a launch (vy < 0) never
    // triggers this — it starts at restY 745, below the 730 line.
    if (this.ball.x > this.table.laneDividerX + 4 && this.ball.y > 200) {
      const speed = Math.hypot(this.ball.vx, this.ball.vy);
      if (speed < 170 || (this.ball.y > 730 && this.ball.vy > 0)) {
        this.mode = 'plunger';
        this.placeBallInLane();
        this.showMessage('BACK IN THE LANE', 'Launch again');
        return;
      }
    }

    // The drain, between the flippers.
    if (this.ball.y > this.table.drainY) {
      this.drainBall();
    }
  }

  /** The demo autopilot: starts, launches and flips on its own. */
  runDemo(dt) {
    if (this.mode === 'title') {
      this.demoWait -= dt;
      if (this.demoWait <= 0) {
        this.startGame();
        this.demoTargetPower = 0.7 + this.rng() * 0.3;
      }
      return;
    }
    if (this.mode === 'gameover') {
      this.demoWait -= dt;
      if (this.demoWait <= 0) {
        this.demoWait = 0.6;
        this.startGame();
        this.demoTargetPower = 0.7 + this.rng() * 0.3;
      }
      return;
    }
    if (this.mode === 'plunger') {
      if (!this.charging) {
        this.plungerChargeStart();
      } else if (this.plungerPower >= this.demoTargetPower) {
        this.plungerRelease();
      }
      return;
    }
    if (this.mode !== 'playing') return;
    // Flip when the ball drops toward a flipper.
    const b = this.ball;
    const nearLeft = b.x < 245 && b.y > 600 && b.vy > 0;
    const nearRight = b.x > 235 && b.y > 600 && b.vy > 0;
    this.setFlipper('left', nearLeft);
    this.setFlipper('right', nearRight);
  }

  /** A small, stable snapshot for the determinism check. */
  snapshot() {
    return {
      score: this.score,
      ballsLeft: this.ballsLeft,
      multiplier: this.multiplier,
      mode: this.mode,
      ball: { x: Math.round(this.ball.x * 100) / 100, y: Math.round(this.ball.y * 100) / 100 },
      time: Math.round(this.time * 1000) / 1000,
    };
  }

  render(time) {
    drawFrame(this.ctx, {
      score: this.score,
      ballsLeft: this.ballsLeft,
      multiplier: this.multiplier,
      highScore: this.highScore,
      rampLit: this.rampLit,
      table: this.table,
      ball: this.ball,
      flippers: this.flippers,
      plungerPower: this.plungerPower,
      mode: this.mode,
      particles: this.particles,
      popups: this.popups,
      message: this.message,
      shake: this.shake,
      demo: this.demo,
    }, time);
  }
}
