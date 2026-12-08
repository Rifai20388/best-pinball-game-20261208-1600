// Aurora Pinball — everything the player sees.
// One job: draw the table, the ball, the lights and the HUD on one canvas.

import { COLORS, TABLE, RAMP_LETTERS } from './config.js';

/** Round-rect path helper (works even where ctx.roundRect is missing). */
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function auroraSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  g.addColorStop(0, '#0a1424');
  g.addColorStop(0.45, '#0d1b2e');
  g.addColorStop(1, '#0a1220');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  // Slow aurora ribbons drifting across the top of the table.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 3; i++) {
    const y = 60 + i * 46 + Math.sin(time * 0.4 + i * 2.1) * 10;
    const grad = ctx.createLinearGradient(0, y, TABLE.width, y + 60);
    grad.addColorStop(0, i === 1 ? COLORS.auroraB : COLORS.auroraA);
    grad.addColorStop(0.5, COLORS.auroraC);
    grad.addColorStop(1, i === 1 ? COLORS.auroraA : COLORS.auroraB);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= TABLE.width; x += 24) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + time * 0.7 + i) * 14);
    }
    for (let x = TABLE.width; x >= 0; x -= 24) {
      ctx.lineTo(x, y + 34 + Math.sin(x * 0.02 + time * 0.7 + i) * 14);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWalls(ctx, table) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.wallGlow;
  ctx.lineWidth = 9;
  for (const w of table.walls) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  }
  ctx.strokeStyle = COLORS.wall;
  ctx.lineWidth = 3;
  for (const w of table.walls) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRamp(ctx, table, time) {
  const path = table.rampPath;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // The raised lane the ball rides.
  ctx.strokeStyle = 'rgba(123, 47, 190, 0.35)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.stroke();
  ctx.strokeStyle = COLORS.rampGlow;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 30;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Entry mouth.
  ctx.fillStyle = COLORS.ramp;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RAMP', path[0].x - 4, path[0].y + 30);
  ctx.restore();
}

function drawLanes(ctx, table) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const lane of table.lanes) {
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = lane.lit ? '#ffe066' : '#0e2a44';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = lane.lit ? '#ffe066' : COLORS.lane;
    ctx.stroke();
    ctx.fillStyle = lane.lit ? '#3a2b00' : COLORS.dim;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(lane.letter, lane.x, lane.y + 1);
  }
  ctx.restore();
}

function drawTargets(ctx, table) {
  ctx.save();
  for (const t of table.targets) {
    const h = 28;
    const w = 12;
    const x = t.x - w / 2;
    const y = t.y - h / 2;
    ctx.beginPath();
    roundRectPath(ctx, x, y, w, h, 4);
    if (t.down) {
      ctx.fillStyle = '#12333a';
      ctx.fill();
    } else {
      const flash = t.flash > 0 ? 0.6 : 0;
      ctx.fillStyle = COLORS.target;
      ctx.fill();
      ctx.shadowColor = COLORS.target;
      ctx.shadowBlur = 12 + flash * 20;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#eafff6';
    ctx.stroke();
  }
  ctx.restore();
}

function drawBumpers(ctx, table, time) {
  ctx.save();
  for (const b of table.bumpers) {
    const pulse = 1 + Math.sin(time * 3 + b.x) * 0.05;
    const r = b.r * pulse;
    const glow = b.flash > 0 ? 26 : 10;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(b.x - 7, b.y - 8, 2, b.x, b.y, r);
    grad.addColorStop(0, b.flash > 0 ? '#ffffff' : '#ffd6de');
    grad.addColorStop(0.45, COLORS.bumper);
    grad.addColorStop(1, '#8f1d34');
    ctx.fillStyle = grad;
    ctx.shadowColor = COLORS.bumper;
    ctx.shadowBlur = glow;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.bumperRing;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(b.x - 6, b.y - 7, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSlings(ctx, table) {
  ctx.save();
  for (const s of table.slings) {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.strokeStyle = s.flash > 0 ? '#fff3b0' : '#f4a900';
    ctx.shadowColor = '#f4a900';
    ctx.shadowBlur = s.flash > 0 ? 18 : 6;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawFlipper(ctx, flipper) {
  const tip = flipper.tip();
  const dx = tip.x - flipper.px;
  const dy = tip.y - flipper.py;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const w = 9;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(flipper.px + nx * w, flipper.py + ny * w);
  ctx.lineTo(tip.x + nx * w, tip.y + ny * w);
  ctx.arc(tip.x, tip.y, w, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
  ctx.lineTo(flipper.px - nx * w, flipper.py - ny * w);
  ctx.arc(flipper.px, flipper.py, w, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
  ctx.closePath();
  const grad = ctx.createLinearGradient(flipper.px, flipper.py, tip.x, tip.y);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(1, COLORS.flipper);
  ctx.fillStyle = grad;
  ctx.shadowColor = COLORS.flipper;
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.flipperEdge;
  ctx.stroke();
  // Pivot cap.
  ctx.beginPath();
  ctx.arc(flipper.px, flipper.py, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}

function drawPlunger(ctx, table, power) {
  const laneX = table.plunger.x;
  const restY = table.plunger.restY;
  ctx.save();
  // Power gauge beside the lane.
  ctx.fillStyle = '#0e2a44';
  roundRectPath(ctx, laneX + 12, 600, 8, 150, 4);
  ctx.fill();
  if (power > 0) {
    const h = 150 * power;
    const grad = ctx.createLinearGradient(0, 750, 0, 600);
    grad.addColorStop(0, '#ff4d6d');
    grad.addColorStop(0.6, '#ffd166');
    grad.addColorStop(1, '#06d6a0');
    ctx.fillStyle = grad;
    roundRectPath(ctx, laneX + 12, 750 - h, 8, h, 4);
    ctx.fill();
  }
  // The plunger spring and knob under the ball's rest spot.
  ctx.strokeStyle = '#7fa8c9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(laneX - 7, restY + 12);
  ctx.lineTo(laneX - 7, restY + 26 - power * 12);
  ctx.lineTo(laneX + 7, restY + 26 - power * 12);
  ctx.lineTo(laneX + 7, restY + 12);
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH', laneX, 786);
  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.save();
  const grad = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.r + 1);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#dfe9f5');
  grad.addColorStop(1, '#8fa8c9');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(255,255,255,0.7)';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(20,40,70,0.6)';
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Score panel.
  ctx.fillStyle = 'rgba(6, 18, 34, 0.72)';
  roundRectPath(ctx, 8, 8, 300, 52, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('SCORE', 20, 26);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(7, '0'), 20, 52);
  // Multiplier and balls.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('MULTIPLIER', 472, 26);
  ctx.fillStyle = state.multiplier > 1 ? '#ffe066' : COLORS.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`x${state.multiplier}`, 472, 50);
  // RAMP letters under the score panel.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  let lx = 20;
  for (let i = 0; i < RAMP_LETTERS.length; i++) {
    const lit = state.rampLit[i];
    ctx.fillStyle = lit ? '#c77dff' : '#33506e';
    ctx.fillText(RAMP_LETTERS[i], lx, 82);
    lx += 20;
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('RAMP = bonus x2', lx + 6, 82);
  // Balls left, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('BALLS', 20, TABLE.height - 12);
  for (let i = 0; i < state.ballsLeft; i++) {
    ctx.beginPath();
    ctx.arc(66 + i * 18, TABLE.height - 16, 6, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ball;
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`HIGH ${state.highScore}`, 472, TABLE.height - 12);
  ctx.restore();
}

function drawCenterMessage(ctx, state, time) {
  if (!state.message) return;
  const remain = state.message.until - time;
  if (remain <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, remain / 0.4);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.message.color || '#ffe066';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.shadowColor = state.message.color || '#ffe066';
  ctx.shadowBlur = 18;
  ctx.fillText(state.message.text, TABLE.width / 2, 430);
  ctx.shadowBlur = 0;
  if (state.message.sub) {
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(state.message.sub, TABLE.width / 2, 458);
  }
  ctx.restore();
}

function drawOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 10, 20, 0.62)';
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  ctx.textAlign = 'center';
  if (state.mode === 'title') {
    ctx.fillStyle = '#7b2fbe';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.shadowColor = '#7b2fbe';
    ctx.shadowBlur = 26;
    ctx.fillText('AURORA', TABLE.width / 2, 330);
    ctx.fillStyle = '#3fd2ff';
    ctx.shadowColor = '#3fd2ff';
    ctx.fillText('PINBALL', TABLE.width / 2, 392);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Lights of the North — a table of auroras,', TABLE.width / 2, 440);
    ctx.fillText('bumpers and one very tall ramp.', TABLE.width / 2, 464);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to start', TABLE.width / 2, 520);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Z / Left — left flipper      /  or Right — right flipper', TABLE.width / 2, 560);
    ctx.fillText('Hold SPACE in the lane to charge the plunger', TABLE.width / 2, 584);
    ctx.fillText('Mouse: click a side to flip, hold the lane to launch', TABLE.width / 2, 608);
  } else if (state.mode === 'gameover') {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('GAME OVER', TABLE.width / 2, 350);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, TABLE.width / 2, 410);
    ctx.fillStyle = COLORS.text;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(state.score >= state.highScore && state.score > 0 ? 'A new table record!' : `Best on this table: ${state.highScore}`, TABLE.width / 2, 448);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press R to play again', TABLE.width / 2, 510);
  }
  ctx.restore();
}

/** Draw one frame. `state` is the live game state from game.js. */
export function drawFrame(ctx, state, time) {
  ctx.save();
  ctx.clearRect(0, 0, TABLE.width, TABLE.height);
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  auroraSky(ctx, time);
  drawRamp(ctx, state.table, time);
  drawLanes(ctx, state.table);
  drawTargets(ctx, state.table);
  drawBumpers(ctx, state.table, time);
  drawSlings(ctx, state.table);
  drawWalls(ctx, state.table);
  drawPlunger(ctx, state.table, state.plungerPower);
  drawFlipper(ctx, state.flippers.left);
  drawFlipper(ctx, state.flippers.right);
  if (state.ball.visible) drawBall(ctx, state.ball);
  drawParticles(ctx, state.particles);
  drawPopups(ctx, state.popups);
  drawHud(ctx, state);
  drawCenterMessage(ctx, state, time);
  if (state.mode === 'title' || state.mode === 'gameover') drawOverlay(ctx, state);
  if (state.mode === 'plunger' && !state.demo) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(state.plungerPower > 0 ? 'Release to launch!' : 'Hold SPACE to charge the plunger', TABLE.width / 2, 500);
    ctx.restore();
  }
  ctx.restore();
}
