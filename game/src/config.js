// Aurora Pinball — table constants and scoring.
// One job: every number the table, physics and HUD agree on lives here.

export const TABLE = {
  width: 480,
  height: 800,
  wall: 14,
  ballRadius: 9,
  gravity: 1500,
  maxSpeed: 1400,
  restitution: 0.42,
  airDrag: 0.12,
  ballsPerGame: 3,
};

export const COLORS = {
  felt: '#0d1b2e',
  feltEdge: '#12294a',
  wall: '#3fd2ff',
  wallGlow: 'rgba(63, 210, 255, 0.35)',
  bumper: '#ff4d6d',
  bumperRing: '#ffd166',
  flipper: '#ffe066',
  flipperEdge: '#f4a900',
  ball: '#f8f9fa',
  ramp: '#7b2fbe',
  rampGlow: 'rgba(157, 78, 221, 0.5)',
  target: '#06d6a0',
  lane: '#118ab2',
  text: '#eaf6ff',
  dim: '#7fa8c9',
  auroraA: '#06d6a0',
  auroraB: '#7b2fbe',
  auroraC: '#3fd2ff',
};

export const SCORE = {
  bumper: 100,
  sling: 25,
  target: 50,
  allTargets: 500,
  lane: 25,
  allLanes: 1000,
  ramp: 250,
  rampSet: 1000,
  skillShot: 500,
  ballSave: 0,
};

export const FLIPPER = {
  length: 58,
  restAngleLeft: 0.55, // radians below horizontal, pointing down-left
  restAngleRight: Math.PI - 0.55,
  activeAngleLeft: -0.55,
  activeAngleRight: Math.PI + 0.55,
  snapSpeed: 22, // radians per second while snapping up
  fallSpeed: 9,
  power: 620, // extra ball speed the snap adds at the tip
};

export const PLUNGER = {
  laneX: 452,
  minPower: 260,
  maxPower: 1180,
  chargeSeconds: 1.1,
};

export const RAMP_LETTERS = ['R', 'A', 'M', 'P'];
export const LANE_LETTERS = ['A', 'U', 'R'];
