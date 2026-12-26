// ---------------------------------------------------------------- THE LAVENDER TRAIL
// Every game grows a new trail from the start to wherever the sword is. It lies flat on the forest floor.
const TRAIL = { curve: 8, spikes: [.1, .27, .4, .86], logs: [.155, .79], balls: [.335, .63], bars: [.21, .47, .71], apple: .75, heal: 5 / 6, beast: .55, bossHits: 2, guardHits: 10 }; // where things sit along it, 0 to 1
G.lavender = join([[0, 0, 1], [.13, .06, .8], [-.11, .09, .86], [.03, -.13, .72]].flatMap(([x, z, k]) => [cyl(.012, .018, .5 * k, 0x5FA878, mat4(x, .25 * k, z), 4), ...[0, 1, 2, 3, 4].map(i => tint(new T.IcosahedronGeometry(.075 - i * .009, 0), i % 2 ? 0xC79BFF : 0xA66BF2, mat4(x, (.42 + i * .1) * k, z, i, i * 2, 0, 1, .9, 1)))]));
// A health bar that floats over someone's head and always faces the camera.
function healthBar(name, full, color) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), tex = new T.CanvasTexture(c); c.width = 512; c.height = 128; tex.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(2.4, .6, 1); s.renderOrder = 5;
  s.show = hp => { // the same gold frame as the bars on the screen
    g.clearRect(0, 0, 512, 128); g.font = "46px MedievalSharp, fantasy"; g.textAlign = "center"; g.lineWidth = 9; g.strokeStyle = "#030816"; g.lineJoin = "round"; g.strokeText(name, 256, 44); g.fillStyle = "#FFFFFF"; g.fillText(name, 256, 44);
    g.fillStyle = "#F0C75A"; g.beginPath(); g.roundRect(16, 64, 480, 52, 26); g.fill(); g.fillStyle = "#14202E"; g.beginPath(); g.roundRect(22, 70, 468, 40, 20); g.fill(); if (hp > 0) { g.fillStyle = color; g.beginPath(); g.roundRect(22, 70, 468 * hp / full, 40, 20); g.fill(); } s.hp = hp; tex.needsUpdate = true; };
  s.show(full); document.fonts.load("46px MedievalSharp").then(() => s.show(s.hp)); return s;
}
const trail = { pts: [], parts: [], bars: [], logs: [], balls: [], spikes: [] };
(function () {
  const m = seeThrough(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x7A3FE0, emissiveIntensity: .55 }));
  for (let i = 0; i < 40; i++) { const im = new T.InstancedMesh(G.lavender, m, 60); im.frustumCulled = false; im.receiveShadow = true; im.visible = false; scene.add(im); trail.parts.push({ im, x: 0, z: 0, n: 0 }); }
  trail.glowGeo = new T.BufferGeometry(); trail.glowGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(3000), 3)); trail.glow = new T.Points(trail.glowGeo, new T.PointsMaterial({ map: softTex, color: 0x9A55FF, size: 1.7, transparent: true, opacity: .42, blending: T.AdditiveBlending, depthWrite: false })); trail.glow.frustumCulled = false; scene.add(trail.glow);
  TRAIL.logs.forEach((_, i) => { const l = mesh(G.log); l.scale.setScalar(1.7); scene.add(l); trail.logs.push({ m: l, first: solids.length }); for (let k = 0; k < 9; k++) solids.push({ x: 999, z: 999, r: .8, top: 0 }); });
  TRAIL.spikes.forEach(() => { const b = mesh(G.bramble), h = halo(0xFF3030, 3.4, .4); h.position.y = .5; b.add(h); b.scale.set(1.15, 2.6, 1.15); scene.add(b); const o = { x: 999, z: 999, m: b, kind: "thorn", cos: 1, sin: 0, onTrail: true }; W3.thorns.push(o); trail.spikes.push(o); });
  TRAIL.balls.forEach((_, i) => { const g = new T.Group(), b = mesh(G.ball), rope = mesh(cyl2(.07, 16), paint, false), h = halo(0xFF5D86, 3.6, .45); b.scale.setScalar(1.15); rope.position.y = 8; b.add(rope, h); g.add(b); scene.add(g); trail.balls.push({ m: g, ball: b, i }); });
  // Fallen trunks held up on stones, with thorns on top: the only way past is to roll under
  TRAIL.bars.forEach(() => { const g = new T.Group(); g.add(mesh(G.lowTrunk)); [-4.4, -1.5, 1.5, 4.4].forEach((x, i) => { const b = mesh(G.bramble); b.position.set(x, 2.15, 0); b.rotation.y = i % 2 * Math.PI; b.scale.set(1.05, 1.9, 1); g.add(b); }); const h = new T.Mesh(new T.PlaneGeometry(10.6, 1.15), new T.MeshBasicMaterial({ map: softTex, color: 0x00E5FF, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); h.position.y = .6; g.add(h); scene.add(g); trail.bars.push({ m: g, x: 999, z: 999, h: 0 }); });
  // The golden apple
  { const g = new T.Group(), a = new T.Mesh(join([sph(.4, 0xFFC21A, mat4(.12, 0, 0, 0, 0, 0, .85, 1, 1), 20, 16), sph(.4, 0xFFC21A, mat4(-.12, 0, 0, 0, 0, 0, .85, 1, 1), 20, 16), cyl(.03, .04, .3, 0x6B432E, mat4(.02, .48, 0, 0, 0, -.2), 6), sph(.16, 0x5FD46A, mat4(.17, .54, 0, 0, 0, .5, 1.3, .25, .7), 10, 6)]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .35, emissive: 0x8A5A00, emissiveIntensity: .7 })), h = halo(0xFFC93F, 3.4, .75), beam = new T.Mesh(new T.CylinderGeometry(.5, .8, 9, 20, 1, true), new T.MeshBasicMaterial({ color: 0xFFD23F, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.position.y = 4.4; a.position.y = h.position.y = 1.6; g.add(a, h, beam); scene.add(g); trail.apple = { m: g, fruit: a, x: 999, z: 999, gone: false }; }
  // The big spiky beast, partway along the path
  const g = new T.Group(), b = mesh(G.beast), h = halo(0xFF4FA0, 6, .4); b.scale.setScalar(2.3); h.position.y = 1.4; g.add(b, h); g.body = b; g.bar = healthBar("Spiky monster", TRAIL.bossHits, "#FF4457"); g.bar.position.y = 3.7; g.add(g.bar); scene.add(g);
  trail.boss = { home: { x: 0, z: 0 }, m: g, kind: "beast", boss: true, hp: 3 }; W3.beasts.push(trail.boss);
  // The hooded guard, right in front of the sword
  const f = makeFighter({ guard: true }); f.o.scale.setScalar(1.5); f.wood.visible = f.shield.visible = false; f.sword.visible = true; f.lids.visible = false;
  const bar = healthBar("Guard", TRAIL.guardHits, "#FF4457"), aura = halo(0x8A5BFF, 4.2, .4); aura.position.set(0, 1.1, .5); f.o.add(aura);
  const arc = swoosh.clone(); arc.material = swoosh.material.clone(); arc.material.color.set(0xFF2A48); arc.scale.setScalar(1.35); scene.add(arc);
  scene.add(bar); trail.guard = { home: { x: 0, z: 0 }, kind: "guard", guard: true, f, m: { bar }, aura, arc };
  trail.dome = new T.Mesh(new T.SphereGeometry(3.1, 32, 20), new T.MeshPhongMaterial({ color: 0xB07CFF, transparent: true, opacity: .34, shininess: 140, specular: 0xffffff, emissive: 0x5A20C0, emissiveIntensity: .5, depthWrite: false })); scene.add(trail.dome);
})();
function cyl2(r, h) { return join([cyl(r, r, h, 0x3F8F5A, null, 8)]); }

// A purple carpet of petals under the flowers makes one unbroken line.
const petalTex = canvasTex(64, 64, g => { const v = g.createLinearGradient(0, 0, 64, 0); v.addColorStop(0, "#fff0"); v.addColorStop(.25, "#fff"); v.addColorStop(.75, "#fff"); v.addColorStop(1, "#fff0"); g.fillStyle = v; g.fillRect(0, 0, 64, 64); });
const carpet = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: petalTex, color: 0x9B5CFF, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide })); carpet.frustumCulled = false; scene.add(carpet);
const wisps = Array.from({ length: 9 }, () => { const w = halo(0xD9B8FF, 1.1, .9); scene.add(w); return w; }); // lights that run along the trail toward the sword
const arrow = new T.Mesh(new T.ShapeGeometry(new T.Shape([[0, .62], [.46, -.2], [.16, -.1], [0, -.05], [-.16, -.1], [-.46, -.2]].map(q => new T.Vector2(...q)))).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xE3C8FF, transparent: true, opacity: .95, side: T.DoubleSide, depthTest: false, fog: false, toneMapped: false })); arrow.renderOrder = 3; scene.add(arrow);
const gone0 = new T.Matrix4().makeScale(0, 0, 0); let moved = [];
const each = (o, f) => { for (const q of [o, ...(o.with || [])]) for (const [im, k, m] of q.refs || []) { im.setMatrixAt(k, f(m)); im.instanceMatrix.needsUpdate = true; } };
function growTrail() { // One gently curving line from the start to the sword. It always moves toward the sword and never branches.
  for (const o of moved) { each(o, m => m); (o.sol || []).forEach((q, i) => { q.x = o.was[i]; }); } moved = [];
  const dx = goal.x - start.x, dz = goal.z - start.z, D0 = Math.hypot(dx, dz), flip = Math.random() < .5 ? 1 : -1, ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); },
    at = t => { const w = Math.sin(t * Math.PI * 3) * TRAIL.curve * flip * ease(t / .15) * ease((1 - t) / .2) / D0; return { x: start.x + dx * t - dz * w, z: start.z + dz * t + dx * w }; };
  const pts = []; let last = at(0), acc_ = 0; for (let i = 1; i <= 6000; i++) { const q = at(i / 6000), l = Math.hypot(q.x - last.x, q.z - last.z); acc_ += l; if (acc_ >= .4) { acc_ = 0; pts.push({ ...q, h: Math.atan2(last.x - q.x, last.z - q.z) }); } last = q; }
  trail.pts = pts.filter(q => Math.hypot(q.x - goal.x, q.z - goal.z) > 3.6); const n = trail.pts.length, o = new T.Object3D(), gp = trail.glowGeo.attributes.position; let gi = 0;
  const near = (x, z, k) => trail.pts.some(q => Math.abs(q.x - x) < k && Math.abs(q.z - z) < k && Math.hypot(q.x - x, q.z - z) < k);
  // Trees, rocks and bushes step aside so you can see where the flowers go.
  for (const q of W3.movable) if (near(q.x, q.z, q.with ? 3.3 + q.s : 2.8)) { moved.push(q); q.was = (q.sol || []).map(a => a.x); (q.sol || []).forEach(a => { a.x = 9999; }); each(q, () => gone0); }
  for (const t of W3.thorns) if (!t.onTrail) { t.away = near(t.x, t.z, 4.5); }
  const V_ = [], UV = [], I = []; trail.pts.forEach((q, i) => { const c = Math.cos(q.h), s = -Math.sin(q.h); [-1.5, -.5, .5, 1.5].forEach((k, j) => { const x = q.x + c * k, z = q.z + s * k; V_.push(x, land(x, z) + .07, z); UV.push(j / 3, i / 4); }); if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = a + 4; I.push(a, a + 1, b, b, a + 1, b + 1); } });
  carpet.geometry.dispose(); carpet.geometry = new T.BufferGeometry(); carpet.geometry.setAttribute("position", new T.Float32BufferAttribute(V_, 3)); carpet.geometry.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); carpet.geometry.setIndex(I);
  const spots = []; trail.pts.forEach((q, i) => { if (i < 4 || TRAIL.spikes.some(f => Math.abs(i - f * (n - 1)) < 4)) return; for (const e of [-1, 1, i % 2 ? -.35 : .35]) { const s = e * (.75 + Math.random() * .4), f = Math.random() * .4; spots.push({ x: q.x + Math.cos(q.h) * s - Math.sin(q.h) * f, z: q.z - Math.sin(q.h) * s - Math.cos(q.h) * f, s: Math.abs(e) < 1 ? .55 : 1.15 }); } });
  trail.parts.forEach((part, k) => { const l = spots.slice(k * 60, k * 60 + 60); part.n = part.im.count = l.length; if (!l.length) return; part.x = l[l.length >> 1].x; part.z = l[l.length >> 1].z; l.forEach((q, i) => { o.position.set(q.x, land(q.x, q.z) - .02, q.z); o.rotation.set(0, Math.random() * 6, (Math.random() - .5) * .2); o.scale.setScalar(q.s * (1 + Math.random() * .35)); o.updateMatrix(); part.im.setMatrixAt(i, o.matrix); }); part.im.instanceMatrix.needsUpdate = true; });
  for (let i = 0; i < spots.length && gi < 1000; i += 3) { const q = spots[i]; gp.setXYZ(gi++, q.x, land(q.x, q.z) + .7, q.z); } trail.glowGeo.setDrawRange(0, gi); gp.needsUpdate = true; trail.planted = spots.length; trail.i = 0;
  // Obstacles
  const spot = f => trail.pts[Math.floor(f * (n - 1))];
  TRAIL.spikes.forEach((f, i) => { const q = spot(f), t = trail.spikes[i], s = i % 2 ? .9 : -.9; t.x = q.x + Math.cos(q.h) * s; t.z = q.z - Math.sin(q.h) * s; t.cos = Math.cos(q.h); t.sin = Math.sin(q.h); t.m.position.set(t.x, land(t.x, t.z), t.z); t.m.rotation.y = q.h; });
  TRAIL.logs.forEach((f, i) => { const q = spot(f), l = trail.logs[i], y = land(q.x, q.z) - .15; l.m.position.set(q.x, y, q.z); l.m.rotation.y = q.h; for (let k = 0; k < 9; k++) { const s = (k - 4) * .66; solids[l.first + k] = { x: q.x + Math.cos(q.h) * s, z: q.z - Math.sin(q.h) * s, r: .8, top: y + 1.62 }; } });
  TRAIL.bars.forEach((f, i) => { const q = spot(f), b = trail.bars[i]; Object.assign(b, { x: q.x, z: q.z, h: q.h }); b.m.position.set(q.x, land(q.x, q.z), q.z); b.m.rotation.y = q.h; });
  { const q = spot(TRAIL.apple), a = trail.apple; Object.assign(a, { x: q.x, z: q.z, gone: false }); a.m.position.set(q.x, land(q.x, q.z), q.z); a.m.visible = true; }
  // Only the first three obstacles say which key to press.
  trail.lessons = [...TRAIL.spikes.map(f => [f, "{jump} to jump over the red spikes!"]), ...TRAIL.logs.map(f => [f, "{jump} to jump over the log!"]), ...TRAIL.bars.map(f => [f, "{roll} to roll under!"])].sort((a, b) => a[0] - b[0]).slice(0, 3).map(([f, text]) => ({ i: Math.floor(f * (n - 1)), text }));
  TRAIL.balls.forEach((f, i) => { const q = spot(f), b = trail.balls[i]; Object.assign(b, { x: q.x, z: q.z, h: q.h, y: land(q.x, q.z) }); b.m.position.set(q.x, b.y, q.z); b.m.rotation.y = q.h; });
  { const q = spot(TRAIL.beast), b = trail.boss; b.home = { x: q.x, z: q.z }; b.hp = TRAIL.bossHits; b.seen = false; b.m.bar.show(b.hp); }
  { const D = Math.hypot(dx, dz), g = trail.guard; g.home = { x: goal.x - dx / D * 4.7, z: goal.z - dz / D * 4.7, h: Math.atan2(dx, dz) }; resetGuard(); }
  trail.dome.visible = true; trail.dome.position.set(goal.x, land(goal.x, goal.z) + .6, goal.z);
}
// The guard stands still until you come close, walks up, lifts the sword (your sign to step back), then swings.
const GUARD = { sees: 14, speed: 3.4, reach: 3, lift: 1, swing: .34, rest: 1.3, wait: 3.6 /* at least this long between swings */ };
function resetGuard() { const g = trail.guard; Object.assign(g, { x: g.home.x, z: g.home.z, h: g.home.h, hp: TRAIL.guardHits, gone: false, state: "stand", t: 0, v: 0, phase: 0, hurt: -9, struck: -9, met: false }); g.m.bar.show(g.hp); }
function moveGuard(dt) { // Returns true while the guard is fighting you.
  const g = trail.guard; if (g.gone) return false; g.t += dt; g.v = 0; const dx = run.x - g.x, dz = run.z - g.z, d = Math.hypot(dx, dz) || 1, fight = swordFar() < GUARD.sees, to = s => { g.state = s; g.t = 0; };
  const turn = (x, z, k) => { const w = Math.atan2(-x, -z) - g.h; g.h += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * k); }, walk = (x, z) => { const n = Math.hypot(x, z) || 1; g.x += x / n * GUARD.speed * dt; g.z += z / n * GUARD.speed * dt; g.v = GUARD.speed; turn(x, z, 9); };
  if (fight && !g.met) { g.met = true; say("Defeat the guard to win the glowing sword!", 2.5); sfx("shield"); }
  if (g.state === "stand") { if (fight) to("walk"); else { const x = g.home.x - g.x, z = g.home.z - g.z; if (Math.hypot(x, z) > .3) walk(x, z); else g.h += Math.atan2(Math.sin(g.home.h - g.h), Math.cos(g.home.h - g.h)) * Math.min(1, dt * 5); } }
  else if (g.state === "walk") { if (!fight) to("stand"); else if (d >= GUARD.reach - .5) walk(dx, dz); else if (clock - g.struck > GUARD.wait) { to("lift"); sfx("thrust"); } else turn(dx, dz, 6); }
  else if (g.state === "lift") { turn(dx, dz, 5); if (g.t > GUARD.lift) { to("swing"); g.hit = false; g.struck = clock; sfx("slash"); } }
  else if (g.state === "swing") { if (!g.hit && g.t > .08 && d < GUARD.reach && Math.abs(run.y - land(g.x, g.z)) < 2 && (-Math.sin(g.h) * dx - Math.cos(g.h) * dz) / d > .2) { g.hit = true; if (blocked(g.x, g.z)) { to("rest"); g.x -= dx / d; g.z -= dz / d; } else hurt(g.x, g.z, "When the guard lifts their sword, step back!", DAMAGE.guard); } if (g.t > GUARD.swing) to("rest"); }
  else if (g.state === "rest") { turn(dx, dz, 3); if (g.t > GUARD.rest) to("walk"); }
  else if (g.state === "reel" && g.t > .4) to("walk");
  g.y = land(g.x, g.z); pushOut(g, .5); const q = Math.hypot(g.x - goal.x, g.z - goal.z) || 1, k = Math.max(4, Math.min(9, q)) / q; g.x = goal.x + (g.x - goal.x) * k; g.z = goal.z + (g.z - goal.z) * k; // stays by the sword
  if (d < 1.1 && run.on) { run.x += dx / d * (1.1 - d); run.z += dz / d * (1.1 - d); }
  return fight;
}
function drawGuard(dt) {
  const g = trail.guard, f = g.f, down = g.gone ? (clock - g.fell) / 1.5 : 0, dist = Math.hypot(g.x - cam.position.x, g.z - cam.position.z); f.o.visible = down < 1 && !(g.gone && mode !== "run") && dist < 62; g.arc.visible = g.m.bar.visible = false; if (!f.o.visible) return;
  g.phase += dt * g.v * 1.3; const k = Math.min(1, g.t / GUARD.swing), lift = g.state === "lift" ? Math.min(1, g.t / .3) : 0, y = land(g.x, g.z);
  f.o.position.set(g.x, y, g.z); f.o.rotation.set(0, g.h, 0);
  g.m.bar.visible = !g.gone && g.met; g.m.bar.position.set(g.x, y + 3.75, g.z);
  f.pose({ phase: g.phase, vy: 0, still: g.v < .5, air: false, raise: g.gone ? 0 : lift * .82, atk: g.state === "swing" && !g.gone ? { kind: "slash", k } : null });
  if (g.state === "reel" && !g.gone) f.body.rotation.x = .45 * Math.sin(Math.min(1, g.t / .5) * Math.PI);
  if (g.gone) { const q = Math.min(1, down * 2.2), e = q * q; f.o.rotation.order = "YXZ"; f.o.rotation.x = e * 1.45; f.o.position.y = y + e * .25 - Math.max(0, down - .6) * 2; if (Math.random() < dt * 40) burst(g.x, y + .6, g.z, 2, ["#C79BFF", "#8A5BFF", "#FFFFFF"], 120, { up: 160, g: -60, life: 1, r: 6, wide: 1.4 }); }
  g.aura.material.opacity = g.gone ? 0 : .38 + .5 * lift; g.aura.material.color.set(lift ? 0xFF2A48 : 0x8A5BFF);
  if (g.state === "swing" && !g.gone) { g.arc.visible = true; g.arc.position.set(g.x, y + 1.3, g.z); g.arc.rotation.y = g.h - .5 + (1 - (1 - k) ** 3); g.arc.material.opacity = .85 * (1 - k); }
}
// Where someone is beside a low trunk: "across" it and "ahead" of it.
const BAR = { half: 6.1, deep: .75 };
const atBar = (b, o) => { const dx = o.x - b.x, dz = o.z - b.z; return { across: Math.cos(b.h) * dx - Math.sin(b.h) * dz, ahead: -Math.sin(b.h) * dx - Math.cos(b.h) * dz }; };
const underBar = o => trail.bars.some(b => { const q = atBar(b, o); return Math.abs(q.across) < BAR.half && Math.abs(q.ahead) < BAR.deep + .1; });
function stopAtBars(o) { for (const b of trail.bars) { const q = atBar(b, o); if (Math.abs(q.across) < BAR.half && Math.abs(q.ahead) < BAR.deep) { const k = (q.ahead < 0 ? -BAR.deep : BAR.deep) - q.ahead; o.x -= Math.sin(b.h) * k; o.z -= Math.cos(b.h) * k; } } }
let offTrail = 0;
function trackTrail() { let b = 1e9; trail.pts.forEach((q, i) => { const d = (q.x - run.x) ** 2 + (q.z - run.z) ** 2; if (d < b) { b = d; trail.i = i; } }); offTrail = Math.sqrt(b); }
function drawTrail(t) { // Running lights, and an arrow over the hero's head that points the way.
  const on = mode === "run"; wisps.forEach((w, i) => { const k = ((clock * .42 + i / wisps.length) % 1), q = trail.pts[Math.min(trail.pts.length - 1, trail.i + Math.floor(5 + k * 85))]; w.visible = on; w.position.set(q.x, land(q.x, q.z) + 1.05, q.z); w.material.opacity = Math.sin(k * Math.PI) * .9; });
  let q = trail.pts[Math.min(trail.pts.length - 1, trail.i + (offTrail > 3 ? 4 : 14))]; if (trail.i > trail.pts.length - 45) q = trail.guard.gone ? goal : trail.guard; const h = Math.atan2(run.x - q.x, run.z - q.z), x = run.x - Math.sin(h) * .5, z = run.z - Math.cos(h) * .5; arrow.visible = on && !music.fighting; arrow.position.set(x, run.y + 2.75, z); arrow.rotation.set(.75, h, 0, "YXZ"); arrow.scale.setScalar(1 + (calm.matches ? 0 : Math.sin(t * 5) * .08));
}
const ballAt = b => { const s = Math.sin(clock * 1.6 + b.i * 2) * 2.6; return { s, x: b.x + Math.cos(b.h) * s, z: b.z - Math.sin(b.h) * s, y: b.y + 1.1 + s * s * .07 }; };
