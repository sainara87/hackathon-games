// ---------------------------------------------------------------- SETTINGS (easy to change)
const SIZE = 135,       // how far the forest goes from the middle
  SPEED = 7.6,          // how fast the hero runs
  BEASTS = 32, THORNS = 60, REWARD = 10 /* coins for finishing the level */,
  BEAST_SPEED = 4.3, BEAST_SEES = 11, RING = 7; // RING: size of the stone circle round the sword
// ---------------------------------------------------------------- MOVEMENT
const GRAV = 52, JUMP = 18, JUMP2 = 16;
// Gentle hills
const land = (x, z) => 1.1 * Math.sin(x / 13) * Math.cos(z / 15) + .45 * Math.sin(x / 6 + z / 8);
const start = { x: 0, z: 0 }, goal = { x: 0, z: -60 }, PILLARS = 10;
const solids = []; // trunks, rocks and logs: { x, z, r, top }
const newRun = () => ({ x: start.x, z: start.z, y: land(start.x, start.z), vx: 0, vy: 0, vz: 0, ix: 0, iz: 0, jumps: 0, coyote: .1, want: 0, on: true });
function doJump(r) {
  if (r.coyote > 0 && r.jumps === 0) { r.vy = JUMP; r.jumps = 1; r.coyote = 0; r.on = false; return "jump"; }
  if (r.jumps < 2) { r.vy = JUMP2; r.jumps = 2; r.on = false; return "double"; }
  r.want = .14; return null;
}
// Pushes a body out of trunks and rocks. Returns the height of what it stands on.
function pushOut(b, size) {
  let floor = land(b.x, b.z);
  for (const o of solids) { const dx = b.x - o.x, dz = b.z - o.z, R = o.r + size; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.hypot(dx, dz) || .01; if (d >= R) continue;
    if (b.y > o.top - .35) { if (d < o.r + .15) floor = Math.max(floor, o.top); } else { b.x = o.x + dx / d * R; b.z = o.z + dz / d * R; } }
  return floor;
}
function move(r, dt, ev) {
  const ease = Math.min(1, dt * (r.on ? 13 : 7)); r.vx += (r.ix - r.vx) * ease; r.vz += (r.iz - r.vz) * ease;
  r.x += r.vx * dt; r.z += r.vz * dt;
  const far = Math.hypot(r.x, r.z); if (far > SIZE) { r.x *= SIZE / far; r.z *= SIZE / far; r.edge = true; } else r.edge = false;
  const floor = pushOut(r, .34);
  r.vy -= GRAV * dt; r.y += r.vy * dt; r.coyote -= dt; r.want -= dt;
  if (r.y <= floor + (r.on && r.vy <= 0 ? .3 : 0)) { r.y = floor; const v = r.vy; r.vy = 0; if (!r.on && v < -4) ev("land"); r.on = true; r.jumps = 0; r.coyote = .1; if (r.want > 0) { r.want = 0; ev(doJump(r)); } } else r.on = false;
}
