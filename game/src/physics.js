// Aurora Pinball — small 2D physics helpers.
// One job: circles, segments and rotating flippers, nothing about the table.

/** Squared distance between two points. */
export function distSq(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

/**
 * Closest point on segment AB to point P, plus the distance.
 * Returns {x, y, d, t} where t is the 0..1 position along AB.
 */
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = lenSq === 0 ? 0 : ((px - ax) * abx + (py - ay) * aby) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const x = ax + abx * t;
  const y = ay + aby * t;
  return { x, y, d: Math.hypot(px - x, py - y), t };
}

/**
 * Push a circle out of a static segment and reflect its velocity.
 * Returns true when a collision happened.
 */
export function collideSegment(ball, ax, ay, bx, by, restitution) {
  const c = closestOnSegment(ball.x, ball.y, ax, ay, bx, by);
  if (c.d >= ball.r || c.d === 0) return false;
  const nx = (ball.x - c.x) / c.d;
  const ny = (ball.y - c.y) / c.d;
  ball.x += nx * (ball.r - c.d);
  ball.y += ny * (ball.r - c.d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}

/**
 * Push a circle out of a static circle and reflect its velocity.
 * Returns true when a collision happened.
 */
export function collideCircle(ball, cx, cy, cr, restitution) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const d = Math.hypot(dx, dy);
  const min = ball.r + cr;
  if (d >= min || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = cx + nx * min;
  ball.y = cy + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}

/** A flipper: a segment that rotates around a pivot between two angles. */
export class Flipper {
  constructor(side, pivotX, pivotY, length, restAngle, activeAngle) {
    this.side = side; // 'left' | 'right'
    this.px = pivotX;
    this.py = pivotY;
    this.length = length;
    this.restAngle = restAngle;
    this.activeAngle = activeAngle;
    this.angle = restAngle;
    this.prevAngle = restAngle;
    this.angularVel = 0;
    this.pressed = false;
  }

  tip() {
    return {
      x: this.px + Math.cos(this.angle) * this.length,
      y: this.py + Math.sin(this.angle) * this.length,
    };
  }

  /** Step the flipper toward its target angle; snap up fast, fall back slower. */
  update(dt) {
    const target = this.pressed ? this.activeAngle : this.restAngle;
    const speed = this.pressed ? 22 : 9;
    this.prevAngle = this.angle;
    const diff = target - this.angle;
    const step = Math.max(-speed * dt, Math.min(speed * dt, diff));
    this.angle += step;
    this.angularVel = dt > 0 ? (this.angle - this.prevAngle) / dt : 0;
  }

  /**
   * Collide the ball with the flipper segment. The snap adds the tip's
   * surface speed to the ball, which is what makes a flip feel powerful.
   * The segment moves up to ~11 px a step while snapping, so the collision
   * is resolved against four interpolated positions between the previous
   * and current angle — otherwise the ball can tunnel through a flipper
   * that swept past it in one step. Returns the impact speed (0 when no hit).
   */
  collide(ball, restitution) {
    let hit = 0;
    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const a = this.prevAngle + ((this.angle - this.prevAngle) * i) / steps;
      const tipX = this.px + Math.cos(a) * this.length;
      const tipY = this.py + Math.sin(a) * this.length;
      hit = Math.max(hit, this.collideAt(ball, tipX, tipY, restitution));
    }
    return hit;
  }

  collideAt(ball, tipX, tipY, restitution) {
    const c = closestOnSegment(ball.x, ball.y, this.px, this.py, tipX, tipY);
    if (c.d >= ball.r || c.d === 0) return 0;
    const nx = (ball.x - c.x) / c.d;
    const ny = (ball.y - c.y) / c.d;
    ball.x += nx * (ball.r - c.d);
    ball.y += ny * (ball.r - c.d);
    // Surface velocity of the flipper at the contact point.
    const rx = c.x - this.px;
    const ry = c.y - this.py;
    const svx = -this.angularVel * ry;
    const svy = this.angularVel * rx;
    const rvx = ball.vx - svx;
    const rvy = ball.vy - svy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
      // The snap also shoves the ball along the flipper's swing.
      if (this.pressed) {
        ball.vx += svx * 0.55;
        ball.vy += svy * 0.55;
      }
    }
    return Math.abs(vn);
  }
}

/** A ball: position, velocity and radius, stepped with fixed gravity. */
export function makeBall(x, y, r) {
  return { x, y, vx: 0, vy: 0, r, spin: 0 };
}

export function stepBall(ball, dt, gravity, maxSpeed) {
  ball.vy += gravity * dt;
  const drag = Math.max(0, 1 - 0.12 * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > maxSpeed) {
    ball.vx = (ball.vx / speed) * maxSpeed;
    ball.vy = (ball.vy / speed) * maxSpeed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += ball.vx * dt * 0.02;
}
