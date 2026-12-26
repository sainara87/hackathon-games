// ---------------------------------------------------------------- PLAYING
let run = newRun(), mode = "wait", modeT = 0, safe = 0, coins = 0, beaten = 0, time = 0, hintText = "", hintT = 0,
  phase = 0, spin = 0, squash = 0, pulls = 0, pullT = -9, note = 0, swordUp = 0, W = 0, H = 0, quality = 1.5, slow = 0,
  eye = new T.Vector3(), aim = new T.Vector3(), yaw = 0, pitch = .34, face = 0, atk = null, touch = matchMedia("(pointer: coarse)").matches;

function fit() {
  const w = $("stage").clientWidth, h = $("stage").clientHeight; if (!w || !h) return; W = w; H = h;
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, quality)); gl.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w < h ? 74 : 58; cam.updateProjectionMatrix(); sparkMat.uniforms.k.value = h * gl.getPixelRatio() * .9;
}
addEventListener("resize", fit);

const swordFar = () => Math.hypot(run.x - goal.x, run.z - goal.z);
function sfx(kind) {
  const A = Academy; if (A.muted || !A.audio) return;
  const t0 = A.audio.currentTime, tone = (f, t, len, vol, type = "sine", to) => {
    const o = A.audio.createOscillator(), g = A.audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0 + t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + t + len);
    g.gain.setValueAtTime(.0001, t0 + t); g.gain.linearRampToValueAtTime(vol, t0 + t + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + t + len);
    o.connect(g).connect(A.audio.destination); o.start(t0 + t); o.stop(t0 + t + len + .02);
  };
  const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  ({ jump: () => tone(300, 0, .18, .09, "sine", 620), double: () => { tone(450, 0, .2, .09, "sine", 980); tone(1400, .05, .25, .03, "triangle"); },
    bounce: () => tone(180, 0, .32, .13, "sine", 760), land: () => tone(140, 0, .08, .05, "sine", 80),
    gem: () => { tone(scale[note % 8], 0, .3, .07, "triangle"); tone(scale[note % 8] * 2, .04, .3, .03); note++; },
    check: () => [523, 659, 784].forEach((f, i) => tone(f, i * .08, .4, .06, "triangle")),
    shield: () => { tone(900, 0, .35, .08, "triangle", 300); tone(1300, .03, .3, .05, "sine", 500); },
    roll: () => { tone(240, 0, .3, .08, "triangle", 110); tone(520, .02, .22, .03, "sine", 260); },
    raise: () => { tone(420, 0, .16, .06, "triangle", 760); }, block: () => { tone(1500, 0, .3, .09, "triangle", 900); tone(2300, 0, .22, .04); tone(190, 0, .16, .14, "square", 90); },
    pull: () => { tone(200 + pulls * 60, 0, .3, .1, "triangle", 300 + pulls * 90); tone(1500 + pulls * 150, .02, .3, .03); },
    slash: () => { tone(900, 0, .16, .07, "sawtooth", 180); }, thrust: () => { tone(260, 0, .14, .1, "triangle", 900); }, smash: () => { tone(160, 0, .22, .16, "square", 50); tone(1200, .02, .2, .04, "triangle", 300); },
    win: () => [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, i * .1, .9, .07, "triangle"); tone(f / 2, i * .1, .9, .04); })
  })[kind]();
}
const words = text => { const w = $("words"); w.textContent = text; w.className = ""; void w.offsetWidth; w.className = "show"; };
const tapSign = on => { $("tapSign").hidden = !on; };
const GOLD = ["#FFC93F", "#FFF3C8", "#00E5FF"], WORDS = [{ move: "Use WASD or the arrow keys", jump: "Press Space", roll: "Press E" }, { move: "Use the stick", jump: "Tap Jump", roll: "Tap Roll" }];
function say(t, hold = 0) { if (hold) hintT = hold; t = t.replace(/\{(\w+)\}/g, (_, k) => WORDS[+touch][k]).replace(/^./, c => c.toUpperCase()); if (t === hintText) return; hintText = t; const h = $("hint"); h.textContent = t; h.classList.remove("pop"); void h.offsetWidth; h.classList.add("pop"); }
// Coins from earlier levels arrive in this page's address as coins=NUMBER, like the items do.
const coinsBefore = Math.max(0, Math.floor(Number(new URLSearchParams(location.hash.slice(1)).get("coins")) || 0));
function counts() { $("gemCount").textContent = coins; $("gems").setAttribute("aria-label", `Coins: ${coins}`); }
function setMode(m) { mode = m; modeT = 0; }
function banner(a, c) { const b = $("banner"); b.className = ""; b.children[0].textContent = a; b.children[1].textContent = c; void b.offsetWidth; b.className = "show"; }

let lastGlade = -1;
function reset() { // A fresh forest: everything is back, and the sword is somewhere new.
  let k; do k = Math.floor(Math.random() * GLADES.length); while (k === lastGlade); lastGlade = k; placeGoal(GLADES[k]); const s0 = GLADES.reduce((a, b) => Math.hypot(b.x - goal.x, b.z - goal.z) > Math.hypot(a.x - goal.x, a.z - goal.z) ? b : a); start.x = s0.x; start.z = s0.z; growTrail();
  vital = healthWas = 1; health.className = ""; Academy.hud(); run = newRun(); safe = 2; coins = coinsBefore; W3.coins.visible = false; beaten = 0; time = 0; pulls = 0; swordUp = 0; spin = 0; note = 0; atk = null; shieldHeld = false; roll = null; rollT = -9; shieldK = 0; blockT = -9; pitch = .34; acc = 0; tapSign(false);
  yaw = face = trail.pts[8].h; hintT = 0; sp.d.forEach(d => d.t = 9); stick.x = stick.y = 0;
  for (const o of [...W3.thorns, ...W3.beasts]) { o.gone = !!o.away; o.m.visible = !o.gone; }
  for (const b of W3.beasts) { b.x = b.home.x; b.z = b.home.z; b.y = land(b.x, b.z); b.t = b.boss ? 0 : Math.random() * 9; b.rest = 0; b.h = 0; if (!b.boss && (Math.hypot(b.x - start.x, b.z - start.z) < 26 || Math.hypot(b.x - goal.x, b.z - goal.z) < 24)) { b.gone = true; b.m.visible = false; } }
  hero.sword.visible = false; fit(); counts(); look(1);
}
// The team's starter code counts three rounds. This level is one big forest, so all three are scored together at the end.
function startRound(n) { if (n > 1) return; reset(); setMode("run"); say("{move}. Follow the lavender flowers!", 6); banner("Find the Glowing Sword", "Follow the lavender flowers"); }
function winLevel() { const pts = [300, 300 * Math.max(.2, Math.min(1, 1 - (time - 100) / 300)), 100 * Academy.hearts]; for (const p of pts) Academy.roundDone(p); }

function onMove(kind) {
  if (!kind) return; sfx(kind); const { x, y, z } = run;
  if (kind === "jump") { squash = -.22; burst(x, y, z, 7, ["#8FE89A", "#FFFFFF"], 90, { r: 3, life: .4 }); }
  if (kind === "double") { spin = 1; ring(x, y + .6, z, "#00E5FF", 60); burst(x, y + .3, z, 14, GOLD, 170, { r: 4, life: .6 }); }
  if (kind === "land") { squash = .25; burst(x, y, z, 6, ["#8FE89A", "#FFFFFF"], 80, { r: 3, life: .35, up: 30 }); }
}
// ---- sword moves and controls
function jump() { if (Academy.over) return; if (mode === "sword") pull(); else if (mode === "run") onMove(doJump(run)); }
function swing(kind) {
  if (Academy.over) return; if (mode === "sword") return pull(); if (mode !== "run" || shieldHeld || roll || atk && atk.t < .24) return;
  atk = { kind, t: 0 }; sfx(kind);
  if (kind === "thrust") { run.vx -= Math.sin(face) * 4; run.vz -= Math.cos(face) * 4; }
}
function strike(o) { // The big beast and the guard take several hits.
  if ((atk.hits ||= new Set()).has(o) || clock - (o.hurt ?? -9) < .6) return; atk.hits.add(o); o.hurt = clock; o.hp--; o.m.bar.show(o.hp);
  const d = Math.hypot(o.x - run.x, o.z - run.z) || 1, busy = o.state === "lift" || o.state === "swing", push = o.boss ? 2.6 : busy ? .3 : 1.5, y = land(o.x, o.z) + 1.5; o.x += (o.x - run.x) / d * push; o.z += (o.z - run.z) / d * push; if (o.guard && !busy) { o.state = "reel"; o.t = 0; } if (o.boss) o.rest = 1;
  sfx("smash"); burst(o.x, y, o.z, 40, o.guard ? ["#FFF6A0", "#FFFFFF", "#FF3B6B"] : ["#FF3B6B", "#E07BFF", "#FFF6A0"], 380, { up: 100, r: 7 }); if (o.hp > 0) return words("Hit!");
  o.gone = true; beaten++; sfx("win"); burst(o.x, y, o.z, 90, ["#B44BE0", "#E07BFF", "#FFF6A0"], 520, { up: 160, r: 8 });
  if (o.boss) { o.m.visible = false; words("You beat it!"); return say("Nice! Keep following the lavender flowers", 3); }
  o.fell = clock; trail.dome.visible = false; const gy = land(goal.x, goal.z) + 1.5; ring(goal.x, gy, goal.z, "#C79BFF", 260); burst(goal.x, gy, goal.z, 80, ["#C79BFF", "#FFFFFF", "#00E5FF"], 420, { up: 90, r: 7 }); words("You beat the guard!"); say("The sword is yours! Go and take it", 3);
}
// Hold C to keep the shield up. It stops every hit from a creature or the guard, but you walk slowly and can't strike.
let shieldHeld = false, shieldK = 0, blockT = -9;
// E rolls quickly the way you are moving. Nothing can hurt you during the roll.
const ROLL = { time: .5, speed: 13, rest: .3 }; let roll = null, rollT = -9;
function startRoll() {
  if (Academy.over || mode !== "run" || roll || !run.on || clock - rollT < ROLL.rest) return; const go = Math.hypot(run.ix, run.iz) > 1, h = go ? Math.atan2(-run.ix, -run.iz) : face;
  roll = { t: 0, x: -Math.sin(h), z: -Math.cos(h) }; face = h; atk = null; sfx("roll"); burst(run.x, run.y + .2, run.z, 10, ["#8FE89A", "#FFFFFF"], 120, { r: 4, life: .45 });
}
function rolling(dt) {
  if (!roll) return; roll.t += dt; const v = ROLL.speed * (1 - .45 * roll.t / ROLL.time); run.ix = run.vx = roll.x * v; run.iz = run.vz = roll.z * v;
  if (roll.t >= ROLL.time && !underBar(run)) { roll = null; rollT = clock; }
}
const shieldUp = () => shieldHeld && !atk && !roll && mode === "run" && !Academy.over;
function holdShield(on) { if (on && !shieldHeld && mode === "run" && !Academy.over) sfx("raise"); shieldHeld = on; }
function blocked(x, z) { // True when the shield stopped the hit.
  if (!shieldUp()) return false; if (clock - blockT < .3) return true; blockT = clock; const d = Math.hypot(run.x - x, run.z - z) || 1; run.vx += (run.x - x) / d * 2; run.vz += (run.z - z) / d * 2; sfx("block"); words("Blocked!");
  const bx = run.x - (run.x - x) / d, bz = run.z - (run.z - z) / d; burst(bx, run.y + 1.2, bz, 26, ["#00E5FF", "#FFFFFF", "#FFF3C8"], 320, { r: 5, life: .5 }); ring(bx, run.y + 1.2, bz, "#00E5FF", 110); return true;
}
function faceFoe(dt) { // Behind the shield, the gladiator turns toward the nearest danger.
  let f = null, b = 9; for (const o of [trail.guard, ...W3.beasts]) if (!o.gone) { const d = Math.hypot(o.x - run.x, o.z - run.z); if (d < b) { b = d; f = o; } }
  if (f) { const w = Math.atan2(run.x - f.x, run.z - f.z) - face; face += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 14); }
}
function hitCheck() { // While the blade is moving, see what it hits.
  const slash = atk.kind === "slash", far = slash ? 2.7 : 3.9, fx = -Math.sin(face), fz = -Math.cos(face);
  const hit = o => { const dx = o.x - run.x, dz = o.z - run.z, d = Math.hypot(dx, dz); return !o.gone && d < far + (o.boss ? 1.2 : o.guard ? .5 : 0) && Math.abs(run.y - land(o.x, o.z)) < 3 && (d < 1.1 || (dx * fx + dz * fz) / d > (slash ? .1 : .72)); };
  for (const o of [trail.guard, ...W3.beasts, ...W3.thorns]) if (hit(o)) {
    if (o.boss || o.guard) { strike(o); continue; }
    o.gone = true; o.m.visible = false; sfx("smash"); const y = land(o.x, o.z) + .7; burst(o.x, y, o.z, 50, { beast: ["#B44BE0", "#E07BFF", "#FFF6A0"], thorn: ["#FF2A3C", "#A80E1E", "#FFC2C8"] }[o.kind], 400, { up: 120, g: 600, r: 6 }); ring(o.x, y, o.z, "#00E5FF", 100);
    words({ beast: "Got it!", thorn: "Cleared!" }[o.kind]); if (o.kind !== "thorn") beaten++;
  }
}
function pull() {
  if (modeT < .5 || pulls >= 5) return; const y = W3.goal.position.y + 1.4;
  pulls++; pullT = clock; sfx("pull"); burst(goal.x, y, goal.z, 12 + pulls * 5, GOLD, 200 + pulls * 40, { up: 80 }); ring(goal.x, y + .8, goal.z, "#FFF3C8", 60 + pulls * 14);
  if (pulls === 5) { setMode("won"); tapSign(false); sfx("win"); say("You did it!"); burst(goal.x, y + 1, goal.z, 90, GOLD, 520, { up: 160, life: 1.5, r: 7 }); banner("The Glowing Sword!", "It chose you."); }
  else say(["", "It moved! Keep going!", "It's coming loose!", "Almost free!", "One more pull!"][pulls]);
}
const keys = new Set(), stick = { x: 0, y: 0 }, MOVES = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
function steer(dt) { // Up always means away from the camera.
  const has = d => +[...keys].some(k => MOVES[k] === d); let f = has("f") - has("b") + stick.y, q = has("r") - has("l") + stick.x; const n = Math.hypot(f, q);
  if (n > 1) { f /= n; q /= n; } if (n < .15) f = q = 0; const c = Math.cos(yaw), s = Math.sin(yaw);
  const pace = SPEED * (shieldUp() ? .45 : 1); run.ix = (-s * f + c * q) * pace; run.iz = (-c * f - s * q) * pace;
  if (run.ix || run.iz) { const w = Math.atan2(-run.ix, -run.iz); face += Math.atan2(Math.sin(w - face), Math.cos(w - face)) * Math.min(1, dt * 14); if (!drag) yaw += Math.sin(w - yaw) * dt * .9; } // The view slowly follows your turns.
}
addEventListener("keydown", e => {
  if (Academy.over || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
  if (MOVES[c] || c === "Space" || c === "KeyZ" || c === "KeyX" || c === "KeyC" || c === "KeyE") e.preventDefault(); else return;
  if (MOVES[c]) keys.add(c); else if (c === "KeyC") { if (!e.repeat) holdShield(true); } else if (c === "KeyE") { if (!e.repeat) startRoll(); } else if (!e.repeat) c === "Space" ? jump() : swing(c === "KeyZ" ? "slash" : "thrust");
});
addEventListener("keyup", e => { keys.delete(e.code); if (e.code === "KeyC") holdShield(false); if (e.code === "Space" && !Academy.over) e.preventDefault(); });
addEventListener("blur", () => { keys.clear(); holdShield(false); });
// Hold and drag to turn the view.
let drag = null;
const stage = $("stage");
stage.addEventListener("pointerdown", e => { if (e.pointerType === "touch") useTouch(); if (mode === "sword") pull(); if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId) return; const k = touch ? .008 : .0055; yaw -= (e.clientX - drag.x) * k; pitch = Math.max(.02, Math.min(1.1, pitch + (e.clientY - drag.y) * k * .7)); drag.x = e.clientX; drag.y = e.clientY; });
for (const n of ["pointerup", "pointercancel"]) stage.addEventListener(n, e => { if (drag && drag.id === e.pointerId) drag = null; });
stage.addEventListener("contextmenu", e => e.preventDefault());
// Touch controls
const pad = $("pad"), knob = $("knob"); let padId = null;
const padMove = e => { const b = pad.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } stick.x = x; stick.y = -y; knob.style.transform = `translate(${x * R * .6}px, ${y * R * .6}px)`; };
pad.addEventListener("pointerdown", e => { e.stopPropagation(); padId = e.pointerId; pad.setPointerCapture(padId); padMove(e); });
pad.addEventListener("pointermove", e => { if (e.pointerId === padId) padMove(e); });
for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, () => { padId = null; stick.x = stick.y = 0; knob.style.transform = ""; });
[["bJump", jump], ["bSlash", () => swing("slash")], ["bThrust", () => swing("thrust")]].forEach(([id, f]) => $(id).addEventListener("pointerdown", e => { e.stopPropagation(); f(); }));
$("bRoll").addEventListener("pointerdown", e => { e.stopPropagation(); startRoll(); });
$("bShield").addEventListener("pointerdown", e => { e.stopPropagation(); $("bShield").setPointerCapture(e.pointerId); holdShield(true); }); for (const n of ["pointerup", "pointercancel"]) $("bShield").addEventListener(n, () => holdShield(false));
function useTouch() { if (!touch) touch = true; $("stage").classList.add("touch"); } if (touch) useTouch();
$("hudSound").addEventListener("pointerup", () => setTimeout(() => $("hudSound").blur()));

// Health is a number from 0 to 1. The team's three hearts (used for the stars) follow it.
const DAMAGE = { spikes: .05, ball: .12, beast: .12, monster: .2, guard: .25 }; // the guard: 3 hits take 3/4 of the bar
let vital = 1;
function damage(d) {
  vital = vital - d < .01 ? 0 : vital - d; const lost = Academy.hearts - Math.ceil(vital * 3 - 1e-6);
  if (lost > 0) for (let i = 0; i < lost && !Academy.over; i++) Academy.mistake(); else { Academy.sound("bad"); Academy.hud(); }
}
function eatApple() { // Brings health back up to 5/6.
  const a = trail.apple; a.gone = true; a.m.visible = false; vital = TRAIL.heal; Academy.hearts = Math.ceil(vital * 3); Academy.hud(); health.className = ""; void health.offsetWidth; health.className = "heal"; sfx("check"); words("Health restored!"); say("The golden apple restored your health!", 2.5);
  const y = land(a.x, a.z) + 1.5; burst(a.x, y, a.z, 60, ["#FFD23F", "#FFF6C8", "#00E5FF"], 380, { up: 120, r: 7 }); ring(a.x, y, a.z, "#FFD23F", 160);
}
function hurt(x, z, why, much = 1 / 3) {
  if (safe > 0 || roll) return; const s = $("stage"); if (!calm.matches) { s.classList.remove("shake"); void s.offsetWidth; s.classList.add("shake"); }
  const d = Math.hypot(run.x - x, run.z - z) || 1; run.vx = (run.x - x) / d * 13; run.vz = (run.z - z) / d * 13; run.vy = 7; run.on = false; safe = 2;
  burst(run.x, run.y + 1, run.z, 26, ["#FF6B7F", "#FFC2D0"], 280); damage(much); if (Academy.over) return setMode("lost"); words("Ouch!"); say(why, 3);
}
function creatures(dt) {
  let warn = "";
  for (const b of W3.beasts) { if (b.gone) continue; const dx = run.x - b.x, dz = run.z - b.z, d = Math.hypot(dx, dz); b.t += dt; if (d > 45) continue;
    let tx, tz, v = 0; b.rest -= dt; if (b.boss && d < 12 && !b.seen) { b.seen = true; say("Kill the spiky monster!", 2); } if (b.boss && b.seen && d < 34) warn = "boss"; if (d < (b.boss ? b.seen ? 34 : 12 : BEAST_SEES) && b.rest < 0 && swordFar() > (b.boss ? RING + 8 : RING)) { tx = dx; tz = dz; v = BEAST_SPEED; if (!b.boss) warn ||= "beast"; } else { const a = Math.sin(b.t * .4) * 3; tx = b.home.x + Math.sin(a) * 3 - b.x; tz = b.home.z + Math.cos(a) * 3 - b.z; v = 1.6; }
    const n = Math.hypot(tx, tz) || 1; if (n > .3) { b.x += tx / n * v * dt; b.z += tz / n * v * dt; const w = Math.atan2(-tx, -tz); b.h += Math.atan2(Math.sin(w - b.h), Math.cos(w - b.h)) * Math.min(1, dt * 8); }
    const g = Math.hypot(b.x - goal.x, b.z - goal.z); if (g < RING + 1.4) { b.x = goal.x + (b.x - goal.x) / g * (RING + 1.4); b.z = goal.z + (b.z - goal.z) / g * (RING + 1.4); }
    b.y = land(b.x, b.z); pushOut(b, b.boss ? .9 : .5); if (b.boss) stopAtBars(b); b.v = v; if (d < (b.boss ? 1.9 : 1.05) && Math.abs(run.y - b.y) < (b.boss ? 2.3 : 1.1)) { b.rest = 1.6; if (blocked(b.x, b.z)) { const n = d || 1; b.x -= dx / n * 2; b.z -= dz / n * 2; } else hurt(b.x, b.z, b.boss ? "Ouch! Hit it, then back away" : "Watch out for the thorn beasts!", b.boss ? DAMAGE.monster : DAMAGE.beast); } }
  for (const o of W3.thorns) if (!o.gone) { const dx = run.x - o.x, dz = run.z - o.z; if (dx * dx + dz * dz > 25) continue; warn ||= "thorn"; if (Math.abs(dx * o.cos - dz * o.sin) < 2.1 && Math.abs(dx * o.sin + dz * o.cos) < .75 && run.y - land(o.x, o.z) < 1.3) hurt(o.x + (dx * o.cos - dz * o.sin) * o.cos, o.z - (dx * o.cos - dz * o.sin) * o.sin, "Ouch! Stay away from the red spikes", DAMAGE.spikes); }
  for (const b of trail.balls) { const q = ballAt(b), d = Math.hypot(run.x - b.x, run.z - b.z); if (d < 9) warn ||= "ball"; if (Math.hypot(run.x - q.x, run.z - q.z) < 1.1 && Math.abs(run.y + .8 - q.y) < 1.5 && !blocked(q.x, q.z)) hurt(q.x, q.z, "Wait for the spiky ball to swing away", DAMAGE.ball); }
  if (moveGuard(dt)) warn = "guard";
  if (trail.bars.some(b => { const q = atBar(b, run); return Math.abs(q.across) < BAR.half && q.ahead < 0 && q.ahead > -7; }) && warn !== "boss") warn = "bar";
  { const a = trail.apple, d = Math.hypot(run.x - a.x, run.z - a.z); if (!a.gone && d < 11 && warn !== "boss") { warn = "apple"; if (d < 1.5 && vital < TRAIL.heal - .001) eatApple(); } }
  if (trail.dome.visible && swordFar() < 3.5) { const d = swordFar() || 1; run.x = goal.x + (run.x - goal.x) / d * 3.5; run.z = goal.z + (run.z - goal.z) / d * 3.5; }
  return warn;
}
let stuck = 0;
function guide(dt, warn) { // Always show what to do next.
  hintT -= dt; const d = swordFar(), lesson = offTrail < 5 && trail.lessons.find(l => trail.i < l.i + 2 && l.i - trail.i < 24); stuck = warn === "bar" && Math.hypot(run.vx, run.vz) > 1 && trail.bars.some(b => { const q = atBar(b, run); return q.ahead < 0 && q.ahead > -1; }) ? stuck + dt : 0;
  if (lesson && warn !== "boss") return say(lesson.text, 1);
  if (hintT > 0) return;
  if (warn === "boss") return say("Kill the spiky monster!", 1); if (warn === "guard") return say("Defeat the guard to win the glowing sword!", 1); if (d < RING + 4) return say("There it is! Run to the sword");
  if (warn === "apple") return say(vital < TRAIL.heal - .001 ? "A golden apple! It will restore your health" : "A golden apple! It restores your health when you're hurt", 1);
  if (stuck > 2) return say("{roll} to roll under!", 1.5); // only if someone can't get past
  if (run.edge) return say("The forest ends here. Turn around!", 2);
  if (warn === "beast" || warn === "ball") return say({ beast: "A thorn beast is chasing you!", ball: "Wait for the spiky ball to swing away" }[warn], 1);
  say(offTrail > 6 ? "Follow the arrow back to the purple flowers" : d < 30 ? "The sword is close! Keep following the flowers" : "Follow the lavender flowers", 1);
}
function step(dt) {
  steer(dt); rolling(dt); if (shieldUp()) faceFoe(dt); time += dt; safe -= dt; if (atk) { atk.t += dt; if (atk.t > .06 && atk.t < .3) hitCheck(); if (atk.t > .42) atk = null; }
  move(run, dt, onMove); if (!roll) stopAtBars(run); trackTrail(); const warn = creatures(dt); if (mode !== "run") return;
  guide(dt, warn);
  if (swordFar() < 2.5 && run.on && !trail.dome.visible) { setMode("sword"); atk = null; $("tapSign").textContent = touch ? "TAP" : "SPACE"; tapSign(true); say(touch ? "Tap again and again to pull the sword free!" : "Press Space again and again to pull the sword free!"); }
}
let acc = 0;
function update(dt) {
  clock += dt; modeT += dt; squash *= Math.exp(-dt * 11); spin = Math.max(0, spin - dt * 2.2);
  if (mode === "run") { acc = Math.min(acc + dt, .1); while (acc > 1 / 60 - 1e-6 && mode === "run") { acc -= 1 / 60; step(1 / 60); } if (run.on) phase += dt * Math.hypot(run.vx, run.vz) * 1.55; }
  if (mode === "sword" || mode === "won") { const k = Math.min(1, dt * 7); run.x += (goal.x - run.x) * k; run.z += (goal.z + 1.75 - run.z) * k; run.y += (land(run.x, run.z) - run.y) * k; face -= Math.atan2(Math.sin(face), Math.cos(face)) * k; }
  if (mode === "lost" || mode === "won" && Academy.over) run.y += (land(run.x, run.z) - run.y) * Math.min(1, dt * 8);
  if (mode === "won") {
    swordUp = Math.min(1, modeT / 1.1); const { x, y, z } = run;
    if (modeT > 1.05 && modeT - dt <= 1.05) { ring(x, y + 2.4, z, "#BFEAFF", 260); burst(x, y + 2.5, z, 70, ["#00E5FF", "#FFFFFF", "#FFC93F"], 420, { life: 1.3 }); Academy.sound("good"); }
    if (!Academy.over && Math.random() < dt * 26) burst(x, y + 5.8, z, 3, GOLD, 60, { g: 130, life: 2, wide: 9 });
    const n = Math.max(0, Math.min(REWARD, Math.floor((modeT - 2) / .16))); if (!Academy.over && coinsBefore + n > coins) { coins = coinsBefore + n; counts(); sfx("gem"); burst(x, y + 1.2, z, 6, GOLD, 170, { r: 4, life: .5 }); if (n === 1) words(`+${REWARD} coins!`); }
    if (modeT > 4.8 && !Academy.over) winLevel();
  }
  if (mode === "lost" && Academy.over && modeT > 2.6) { Academy.start(); return; }
  if (mode === "story") playStory(dt);
  tuneCheck();
}
const M = new T.Object3D();
function look(k) { // The camera follows behind, and swings round to show the sword.
  let p, q; const y = land(run.x, run.z), tall = W < H;
  if (mode === "story") [p, q] = storyShot();
  else if (mode === "wait") { const a = (calm.matches ? 0 : Math.sin(clock * .25) * .5) + .5 - face, o = W > 900 ? 1.25 : 0; p = [run.x + Math.sin(a) * 4.2, y + 1.7, run.z - Math.cos(a) * 4.2]; q = [run.x + Math.cos(a) * o, y + (tall ? .1 : 1.05), run.z + Math.sin(a) * o]; }
  else if (mode === "won") { const a = calm.matches ? .85 : 1.05 - Math.min(1, modeT / 3) * .3, d = tall ? 5.6 : 4.8; p = [run.x + Math.sin(a) * d, y + 1.7, run.z - Math.cos(a) * d]; q = [run.x, y + 1.75, run.z]; }
  else if (mode === "sword") { const d = tall ? 1.25 : 1; p = [run.x + 3 * d, y + 2.4 * d, run.z + 2.9 * d]; q = [goal.x - .3, y + 1.3, goal.z]; }
  else { const d = tall ? 7.4 : 6.6; const sx = Math.sin(yaw), sz = Math.cos(yaw), cp = Math.cos(pitch);
    const h = cp * d; p = [run.x + sx * h, 0, run.z + sz * h]; p[1] = Math.max(land(p[0], p[2]) + .5, run.y * .6 + y * .4 + 1.3 + Math.sin(pitch) * d); q = [run.x - sx * 3, run.y * .7 + y * .3 + 1.15, run.z - sz * 3]; }
  eye.lerp(new T.Vector3(...p), k); aim.lerp(new T.Vector3(...q), k); cam.position.copy(eye); cam.lookAt(aim);
}
function draw(dt) {
  const t = calm.matches ? 0 : clock, r = run;
  look(mode === "run" ? Math.min(1, dt * 13) : Math.min(1, dt * 3.2)); const cx = cam.position.x, cz = cam.position.z;
  cam.updateMatrixWorld(); heroView.value.set(r.x, r.y + 1, r.z).applyMatrix4(cam.matrixWorldInverse);
  far.position.set(cx, 0, cz); key.position.set(r.x + 9, r.y + 26, r.z - 8); key.target.position.set(r.x, r.y, r.z); lamp.position.set(r.x, r.y + 2.4, r.z);
  for (const q of W3.parts) { const d = Math.hypot(q.x - cx, q.z - cz); q.im.visible = d < q.reach && d >= q.from; }
  for (const b of W3.beasts) if (!b.gone) { const d = Math.hypot(b.x - cx, b.z - cz); b.m.visible = d < 60; if (d > 60) continue; const h = Math.abs(Math.sin(clock * (b.v > 2 ? 9 : 4) + b.t)); b.m.position.set(b.x, b.y + h * (b.v > 2 ? .35 : .12), b.z); b.m.rotation.y = b.h; const z = b.boss ? 2.3 * (clock - (b.hurt ?? -9) < .25 ? .8 : 1) : 1; b.m.body.scale.set(z * (1 + (1 - h) * .1), z * (.92 + h * .12), z * (1 + (1 - h) * .1)); }
  { const a = trail.apple; if (!a.gone) { a.m.visible = Math.hypot(a.x - cx, a.z - cz) < 60; a.fruit.rotation.y = t * 1.6; a.fruit.position.y = 1.6 + Math.sin(t * 2.4) * .15; } }
  for (const o of W3.thorns) o.m.visible = !o.gone && Math.hypot(o.x - cx, o.z - cz) < 62;
  if (W3.coins.visible = mode === "won" && modeT > 1.1 && modeT < 4) { // The reward circles the hero, then drops in one coin at a time.
    for (let i = 0; i < REWARD; i++) { const a = i / REWARD * TAU + t * 1.8, k = Math.max(0, Math.min(1, (modeT - 1.7 - i * .16) / .4)), q = 1.7 * (1 - k); M.position.set(r.x + Math.sin(a) * q, r.y + 1.25 + Math.sin(t * 3 + i) * .1, r.z + Math.cos(a) * q); M.rotation.y = t * 4 + i; M.scale.setScalar(k >= 1 ? 0 : Math.min(1, (modeT - 1.1) * 4)); M.updateMatrix(); W3.coins.setMatrixAt(i, M.matrix); } W3.coins.instanceMatrix.needsUpdate = true; }
  for (const q of trail.parts) q.im.visible = q.n > 0 && Math.hypot(q.x - cx, q.z - cz) < 58;
  for (const b of trail.balls) { b.m.visible = Math.hypot(b.x - cx, b.z - cz) < 62; const q = ballAt(b); b.ball.position.set(q.s, q.y - b.y, 0); b.ball.rotation.z = q.s * .07; } trail.dome.rotation.y = t * .3; trail.dome.scale.setScalar(1 + Math.sin(t * 2) * .015); trail.glow.material.opacity = .45 + .08 * Math.sin(t * 2); drawTrail(t); drawGuard(dt);
  W3.flies.position.y = Math.sin(t * .7) * .4; W3.flies.material.opacity = .65 + .3 * Math.sin(t * 2.3);
  const sd = swordFar(), glow = mode === "won" ? Math.max(.06, .22 - modeT * .15) : Math.max(0, Math.min(1, (80 - sd) / 25)) * .24; dim = trail.guard.met && mode === "run" ? .3 : 1; W3.goal.visible = sd < 70; W3.shaft.material.opacity = glow * dim; W3.beacon.material.opacity = glow * dim * (mode === "won" ? .5 : 1.6);
  { const s = W3.sword, j = clock - pullT < .3 && !calm.matches ? Math.sin(clock * 70) * .05 : 0; s.visible = !(mode === "won" && swordUp >= 1); if (mode === "won") { const k = swordUp; s.position.set((r.x - goal.x) * k * k, .8 + Math.sin(k * Math.PI) * 2.4 + k * 1.2, (r.z - goal.z) * k * k); s.rotation.y = k * TAU * 2; } else { s.position.set(j, .1 + pulls * .12, 0); s.rotation.y = .5; } }
  // Hero
  const still = ["story", "wait", "sword", "won", "lost"].includes(mode) || Math.hypot(r.vx, r.vz) < .7, p = hero.o.position.set(r.x, r.y, r.z);
  hero.o.rotation.y = face; hero.o.visible = !(safe > 0 && time > 2 && mode === "run" && Math.sin(clock * 22) > .35); hero.o.scale.set(1 + squash * .4, 1 - squash * .5, 1 + squash * .4);
  hero.head.rotation.z = 0; hero.sword.visible = mode === "won" && swordUp >= 1; hero.wood.visible = mode !== "won";
  const kk = atk ? Math.min(1, atk.t / .34) : 0; swoosh.visible = !!atk && atk.kind === "slash" && kk < 1; stab.visible = !!atk && atk.kind === "thrust" && kk < 1;
  if (swoosh.visible) { swoosh.position.set(p.x, p.y + 1.05, p.z); swoosh.rotation.y = face - .5 + (1 - (1 - kk) ** 3); swoosh.material.opacity = .75 * (1 - kk); }
  if (stab.visible) { const d = .8 + kk * 1.6; stab.position.set(p.x - Math.sin(face) * d, p.y + 1.15, p.z - Math.cos(face) * d); stab.rotation.y = face; stab.material.opacity = .8 * (1 - kk); }
  hero.pose({ phase, vy: -r.vy * 40, still, atk: atk && { kind: atk.kind, k: kk }, air: !r.on && mode === "run", raise: mode === "won" ? Math.min(1, modeT / .9) : 0, sad: mode === "lost" });
  shieldK += ((shieldUp() ? 1 : 0) - shieldK) * Math.min(1, dt * 16); raiseShield(shieldK, Math.max(0, 1 - (clock - blockT) / .3)); poseStory(mode === "story");
  const flip = spin > 0 && !calm.matches ? (1 - spin) * TAU : 0; hero.body.rotation.x -= flip; if (flip) { hero.body.position.y += .9 - Math.cos(flip) * .9; hero.body.position.z = Math.sin(flip) * .9; } else hero.body.position.z = 0;
  if (roll && mode === "run") { const k = Math.min(1, roll.t / ROLL.time), a = calm.matches ? .6 : k * TAU, tuck = Math.min(1, Math.sin(k * Math.PI) * 2.2); // curled up in a ball
    hero.legs.forEach(l => { l.hip.rotation.x = 2.1 * tuck; l.knee.rotation.x = -2.2 * tuck; }); hero.arms.forEach(l => { l.sh.rotation.x = 1.2 * tuck; l.el.rotation.x = 1.8 * tuck; }); hero.head.rotation.x = -.6 * tuck; hero.body.rotation.set(-a, 0, 0); hero.body.position.y = 1.05 - Math.cos(a) * 1.05 - .5 * tuck; hero.body.position.z = Math.sin(a) * 1.05; }
  blob.position.set(p.x, land(p.x, p.z) + .1, p.z); blob.scale.setScalar(Math.max(.5, 1 - (p.y - land(p.x, p.z)) / 10)); blob.visible = p.y - land(p.x, p.z) < 8;
  sparkle(dt); gl.render(scene, cam);
}

// A blue health bar in place of the hearts. Each hit takes away a third.
const health = document.createElement("div"); health.id = "health"; health.innerHTML = "<span>Health</span><div><i></i><b></b></div>"; $("hudHearts").after(health); let healthWas = 1;
const hudShared = Academy.hud;
Academy.hud = function () {
  hudShared.call(this); const k = `${vital * 100}%`; health.querySelector("b").style.width = health.querySelector("i").style.width = k; $("hudHearts").setAttribute("aria-label", `Health: ${Math.round(vital * 100)}%`);
  if (vital < healthWas) { health.className = ""; void health.offsetWidth; health.className = "hit"; } healthWas = vital; health.classList.toggle("low", vital > 0 && vital < .35);
};
// The How to play screen, before the game starts.
const introShared = Academy.intro;
Academy.intro = function () {
  introShared.call(this); const k = (...a) => a.map(t => `<kbd>${t}</kbd>`).join("");
  const rows = touch ? [["Left stick", "Run"], ["Jump", "Jump. Tap again in the air to go higher"], ["Slash", "Swing your sword"], ["Thrust", "Stab forward"], ["Shield", "Hold to block"], ["Roll", "Roll"], ["Hold and drag", "Turn the view"]].map(q => [k(q[0]), q[1]])
    : [[k("W", "A", "S", "D") + " or " + k("↑", "←", "↓", "→"), "Move"], [k("Space"), "Jump. Press twice to go higher"], [k("Z"), "Slash"], [k("X"), "Thrust"], [k("C"), "Shield. Hold it down"], [k("E"), "Roll"], [k("Hold and drag"), "Turn the view with the mouse"]];
  $("overlay").querySelector("ol").outerHTML = `<h2>How to play</h2><dl>${rows.map(q => `<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join("")}</dl><p class="small">If your health runs out, the level starts again.</p>`;
};
// The end screen: a way into level 2, and the "being built" page.
const finishShared = Academy.finish;
Academy.finish = function (won) {
  finishShared.call(this, won);
  const card = $("overlay").querySelector(".card"), again = $("again");
  again.style.display = "none"; // No try again button: after a loss the level starts over by itself.
  if (!won) { card.querySelector("h1").textContent = "Out of health!"; card.querySelector("p").textContent = "The level is starting again..."; if ($("next")) $("next").style.display = "none"; }
  else { const p = document.createElement("p"); p.id = "reward"; p.textContent = `You earned ${REWARD} coins! Total: ${coinsBefore + REWARD}`; card.querySelector(".stars").after(p); }
  if (this.joined) { // The team's message, plus the coin total so far.
    const stars = won ? this.hearts : 0, message = { source: "magic-academy", type: "complete", gameId: GAME.id, won, score: this.score, stars, item: won ? GAME.item.id : null, coins: coinsBefore + (won ? REWARD : 0) };
    $("next").onclick = e => { e.target.disabled = again.disabled = true; window.parent.postMessage(message, "*"); };
  } else if (won) { const b = document.createElement("button"); b.id = "level2"; b.textContent = "Go to level 2"; b.onclick = levelTwo; again.before(b); }
};
function levelTwo() { $("overlay").innerHTML = `<div id="soon"><h1>Level 2 is being built</h1><button class="second" id="back">Back to level 1</button></div>`; $("back").onclick = () => { Academy.intro(); setMode("wait"); reset(); }; }

// Whole screen: starts with Begin, and the corner button switches it.
const page = document.documentElement, canFull = page.requestFullscreen && document.fullscreenEnabled;
const goFull = () => { if (canFull && !document.fullscreenElement) page.requestFullscreen({ navigationUI: "hide" }).catch(() => {}); };
if (canFull) {
  const b = document.createElement("button"); b.id = "full"; b.textContent = "⛶"; b.setAttribute("aria-label", "Full screen"); $("hudSound").before(b);
  b.onclick = () => { document.fullscreenElement ? document.exitFullscreen() : goFull(); b.blur(); };
  $("overlay").addEventListener("click", e => { if (e.target.id === "go") goFull(); });
}

//STORY//
let last = 0, paused = false;
function frame(now) {
  if (!paused) requestAnimationFrame(frame); const raw = (now - last) / 1000 || 0, dt = Math.min(.05, raw); last = now; update(dt); draw(dt);
  // Slow device: draw fewer pixels, then drop shadows.
  slow = raw < .2 ? slow * .97 + raw * .03 : slow; if (slow > .027 && clock > 3 && mode === "run") { slow = 0; if (quality > 1) { quality = 1; fit(); } else if (quality > .8) { quality = .75; fit(); } else if (gl.shadowMap.enabled) { gl.shadowMap.enabled = false; key.castShadow = false; } }
}
reset(); requestAnimationFrame(frame);

