// Aurora Pinball — the table itself.
// One job: every wall, bumper, target, lane, sling and the ramp path,
// with the numbers the physics, scoring and renderer all share.

import { TABLE, FLIPPER, PLUNGER } from './config.js';

/** The ramp's rail: points the ball rides when it takes the ramp. */
export const RAMP_PATH = [
  { x: 400, y: 348 },
  { x: 414, y: 292 },
  { x: 412, y: 228 },
  { x: 388, y: 168 },
  { x: 344, y: 122 },
  { x: 286, y: 98 },
  { x: 226, y: 96 },
  { x: 172, y: 112 },
  { x: 138, y: 142 },
  { x: 122, y: 178 },
];

/** The table's top arc, as wall points from the left wall to the right wall. */
const TOP_ARC = [
  { x: 14, y: 110 },
  { x: 40, y: 70 },
  { x: 90, y: 45 },
  { x: 150, y: 32 },
  { x: 240, y: 28 },
  { x: 330, y: 32 },
  { x: 390, y: 45 },
  { x: 440, y: 70 },
  { x: 466, y: 110 },
];

function arcWalls(points) {
  const walls = [];
  for (let i = 0; i < points.length - 1; i++) {
    walls.push({ x1: points[i].x, y1: points[i].y, x2: points[i + 1].x, y2: points[i + 1].y });
  }
  return walls;
}

/** Build the whole table: walls, bumpers, targets, lanes, slings, flippers. */
export function buildTable() {
  const walls = [
    // Top arc.
    ...arcWalls(TOP_ARC),
    // Left outer wall, down to the lower funnel.
    { x1: 14, y1: 110, x2: 14, y2: 640 },
    // Left funnel guide down to the left flipper.
    { x1: 14, y1: 640, x2: 148, y2: 712 },
    // Right outer wall (the plunger lane's outer side).
    { x1: 466, y1: 110, x2: 466, y2: 760 },
    // Plunger lane floor.
    { x1: 430, y1: 760, x2: 466, y2: 760 },
    // Plunger lane divider: playfield on its left, lane on its right.
    { x1: 430, y1: 120, x2: 430, y2: 640 },
    // Right funnel guide down to the right flipper.
    { x1: 430, y1: 600, x2: 332, y2: 712 },
    // Small lips that close the gap between each funnel and its flipper pivot.
    { x1: 148, y1: 712, x2: 170, y2: 715 },
    { x1: 332, y1: 712, x2: 310, y2: 715 },
  ];

  const slings = [
    // Left slingshot face (kicks the ball back up).
    { x1: 82, y1: 588, x2: 152, y2: 646, sling: 'left' },
    { x1: 152, y1: 646, x2: 152, y2: 690, sling: 'left' },
    // Right slingshot face.
    { x1: 398, y1: 588, x2: 328, y2: 646, sling: 'right' },
    { x1: 328, y1: 646, x2: 328, y2: 690, sling: 'right' },
  ];

  const bumpers = [
    { x: 185, y: 205, r: 26, flash: 0 },
    { x: 295, y: 205, r: 26, flash: 0 },
    { x: 240, y: 292, r: 26, flash: 0 },
  ];

  const targets = [
    { x: 30, y: 380, down: false, flash: 0 },
    { x: 30, y: 420, down: false, flash: 0 },
    { x: 30, y: 460, down: false, flash: 0 },
  ];

  const lanes = [
    { x: 150, y: 122, letter: 'A', lit: false },
    { x: 240, y: 106, letter: 'U', lit: false },
    { x: 330, y: 122, letter: 'R', lit: false },
  ];

  const flippers = {
    left: {
      px: 170, py: 715, length: FLIPPER.length,
      rest: FLIPPER.restAngleLeft, active: FLIPPER.activeAngleLeft,
    },
    right: {
      px: 310, py: 715, length: FLIPPER.length,
      rest: FLIPPER.restAngleRight, active: FLIPPER.activeAngleRight,
    },
  };

  return {
    width: TABLE.width,
    height: TABLE.height,
    walls,
    slings,
    bumpers,
    targets,
    lanes,
    rampPath: RAMP_PATH,
    rampEntry: { x: 400, y: 348, r: 20 },
    rampExit: { x: 122, y: 178 },
    flippers,
    plunger: { x: PLUNGER.laneX, restY: 745 },
    drainY: 782,
    laneDividerX: 430,
  };
}
