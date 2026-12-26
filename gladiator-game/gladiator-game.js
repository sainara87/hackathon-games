/*
 * Gladiator and the Dragon: a 3D mini game. Needs three.js (global THREE) loaded first.
 * Beat three warriors, then face the boss: the dragon. Beat it down and you see its chain: it is a
 * prisoner too. Put the sword away, earn its trust, and fly out together.
 *
 *   const game = GladiatorGame.mount(element, {   // element needs a height
 *     difficulty: 'normal',  // 'easy', 'normal' or 'hard'
 *     sound: true,           // effects and music
 *     music: true,           // false keeps the effects but drops the music
 *     autostart: false,      // true skips the title screen
 *     escapeScene: true,     // false ends once the chain breaks, if the main game shows the escape
 *     onFall(result) {},     // the gladiator was beaten; the game offers another try by itself
 *     onTamed(result) {},    // the dragon trusts the gladiator (the ending is about to play)
 *     onEnd(result) {}       // the ending is over: carry on with the main game here
 *   });
 *   game.destroy();          // removes the game and its listeners
 *
 * result = { tamed: true | false, falls, seconds }
 */
(function (root) {
'use strict';

/* ================= RULES: change the feel of the game here =================
 * Distances are metres, times are frames (60 a second), angles are radians. */
const RULES = {
  arena: 11,
  hero: { hp: 100, regen: 0.6, regenDelay: 26, walk: 0.085, jump: 0.34, gravity: 0.0125, air: 0.15, over: 2.9, radius: 0.4 }, // jumps clear the dragon: 'over' is the height of its back,
  slash: { cost: 12, start: 7, active: 4, end: 24, dmg: 9, reach: 1.6, guard: 14, stop: 4 },
  heavy: { cost: 26, start: 16, active: 5, end: 40, dmg: 18, reach: 2.4, guard: 34, stop: 8 }, // the thrust: slower, longer and stronger
  dodge: { cost: 20, frames: 26, safeFrom: 1, safeTo: 18, speed: 0.19 },
  parryWindow: 8, parryRest: 24,
  dragon: { hp: 215, surrender: 70, regen: 0.6, regenDelay: 26, walk: 0.045, turn: 0.032, radius: 2, armour: 60 },
  bite: { cost: 18, start: 20, active: 5, end: 48, dmg: 16, near: 0, far: 5.6, arc: 0.6, guard: 16 },
  fire: { cost: 38, start: 38, active: 44, end: 100, dmg: 5, near: 3, far: 11, arc: 0.3, guard: 7, every: 6 },
  gust: { cost: 22, start: 14, active: 6, end: 42, dmg: 3, near: 0, far: 6, arc: 1.1, guard: 10 },
  tail: { cost: 18, start: 18, active: 8, end: 44, dmg: 11, near: 0, far: 6.2, arc: 1.5, guard: 14 }, // measured from behind: jump it
  leap: { cost: 24, frames: 46, height: 2.6, dmg: 10, radius: 4 },
  // The three villains take turns: 'turn' is the pause between their attacks
  jailer: { hp: 36, walk: 0.05, radius: 0.35, start: 28, active: 5, end: 62, dmg: 8, reach: 2, arc: 0.8, guard: 12, turn: 30 },
  trust: { calm: 0.3, near: 4.9, evade: 7, parry: 12, bitten: 6 }
};
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'block', 'slash', 'heavy', 'dodge'];
const LINE = 140; // frames that each line of story stays up
const STORY = ['It is down. One more strike.', 'But look at its neck. A chain. It is a prisoner too.', 'You put away your sword.'];
const NAME = 'Ember', // what the gladiator calls the dragon once it is tamed
  END = { snap: 220, mount: 290, rise: 352, sky: 530, end: 770 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ================= SIMULATION: no drawing, no randomness ===================
 * step([hero, dragon]) takes { mx, mz, jump, block, slash, heavy, dodge } each,
 * where mx and mz are the wanted direction across the floor. */
function createSim(opts) {
  const o = Object.assign({ escapeScene: true }, opts);
  const base = (x, z, ang, hp) => ({ x, z, y: 0, vx: 0, vz: 0, vy: 0, ang, hp, st: 100, rest: 0, state: 'idle', t: 0, landed: false, met: false, buf: null, bufT: 0, stun: 0, tired: 0, walk: 0, pace: 0 });
  const hero = () => Object.assign(base(0, 7.5, Math.PI, RULES.hero.hp), { sinceBlock: 99, parryOk: false, rx: 0, rz: 1 });
  const beast = asleep => Object.assign(base(0, asleep ? -6 : -2.5, 0, RULES.dragon.hp), { armour: 0, state: asleep ? 'sleep' : 'idle' });
  const jailer = i => Object.assign(base([-2.6, 0, 2.6][i], [0.6, -0.8, 0.6][i], 0, RULES.jailer.hp), { kind: i, side: i % 2 ? 1 : -1, last: -i });
  // phase: intro > guards > wake > fight > turn > bond > tamed > end, with 'fallen' when the gladiator is beaten
  const s = { hero: hero(), dragon: beast(true), foes: [0, 1, 2].map(jailer), pause: 60, phase: 'intro', pt: 0, act: 'guards', trust: 0, falls: 0, frames: 0, chained: true, events: [] };
  const prev = [{}, {}];
  const emit = (type, who, extra) => { const f = typeof who === 'string' ? s[who] : who; s.events.push(Object.assign({ type, who, x: f.x, y: f.y, z: f.z }, extra)); };
  const go = (f, state) => { f.state = state; f.t = 0; f.landed = false; f.met = false; };
  const phase = p => { s.phase = p; s.pt = 0; };
  const stun = (f, n) => { f.stun = n; f.buf = null; go(f, 'stun'); };
  const addTrust = n => { s.trust = clamp(s.trust + n, 0, 100); };
  const push = (f, a, v) => { f.vx = Math.sin(a) * v; f.vz = Math.cos(a) * v; };
  const drag = (f, k) => { f.vx *= k; f.vz *= k; };
  const gap = () => Math.hypot(s.hero.x - s.dragon.x, s.hero.z - s.dragon.z);
  const toHero = () => Math.atan2(s.hero.x - s.dragon.x, s.hero.z - s.dragon.z);
  const alive = () => s.foes.filter(f => f.state !== 'ko'), apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  // Who the gladiator faces: the villain about to strike, or else the nearest one, or else the dragon.
  s.target = () => { const l = s.act === 'guards' ? alive() : []; return l.find(f => f.state === 'strike' && f.t < RULES.jailer.start + 5 && apart(f, s.hero) < 4) || l.sort((a, b) => apart(a, s.hero) - apart(b, s.hero))[0] || s.dragon; };
  function spend(f, who, cost, delay) {
    if (f.st < cost) { if (!f.tired) emit('tired', who); f.tired = 24; return false; }
    f.st -= cost; f.rest = delay; return true;
  }
  function recover(f, r, frozen) { f.t++; if (f.tired) f.tired--; if (f.rest) f.rest--; else if (!frozen) f.st = Math.min(100, f.st + r.regen); }
  const turnTo = (f, a, rate) => { f.ang += clamp(wrap(a - f.ang), -rate, rate); };

  function heroAct(inp) {
    const f = s.hero, r = RULES.hero, bond = s.phase === 'bond', ground = f.y <= 0, foe = s.target(), facing = angle(f, foe);
    recover(f, r, f.state === 'block'); f.sinceBlock++;
    const len = Math.hypot(inp.mx || 0, inp.mz || 0), mx = len ? (inp.mx || 0) / len : 0, mz = len ? (inp.mz || 0) / len : 0;
    f.pace = 0;
    if (f.state === 'slash' || f.state === 'heavy') {
      const a = RULES[f.state];
      if (ground) drag(f, 0.8);
      if (f.t < a.start) turnTo(f, facing, 0.3);
      if (f.t === a.start - 2 && ground) push(f, f.ang, f.state === 'heavy' ? 0.17 : 0.1);
      if (f.t === a.start) emit('swing', 'hero', { heavy: f.state === 'heavy' });
      if (f.t >= a.end) go(f, 'idle');
    } else if (f.state === 'dodge') {
      const v = RULES.dodge.speed * (f.t < 19 ? 1 : 0.4); f.vx = f.rx * v; f.vz = f.rz * v;
      if (f.t >= RULES.dodge.frames) go(f, 'idle');
    } else if (f.state === 'stun') {
      if (ground) drag(f, 0.88); if (f.t >= f.stun) go(f, 'idle');
    } else if (f.state === 'block') { drag(f, 0.7); turnTo(f, facing, 0.25); if (!inp.block) { f.sinceBlock = 0; go(f, 'idle'); } }
    else if (f.state === 'calm') { drag(f, 0.7); turnTo(f, facing, 0.25); if (!inp.slash || inp.block || !bond) go(f, 'idle'); }
    if (/idle|block|calm/.test(f.state)) {
      const b = f.buf;
      if (b === 'dodge' && ground && spend(f, 'hero', RULES.dodge.cost, r.regenDelay)) {
        f.rx = len ? mx : -Math.sin(facing); f.rz = len ? mz : -Math.cos(facing); f.ang = Math.atan2(f.rx, f.rz); f.buf = null; go(f, 'dodge'); emit('dodge', 'hero');
      } else if (!bond && (b === 'slash' || b === 'heavy') && spend(f, 'hero', RULES[b].cost, r.regenDelay)) { f.buf = null; go(f, b); }
      else if (b === 'jump' && ground) { f.buf = null; f.vy = r.jump; f.y = 0.001; f.vx = mx * r.air; f.vz = mz * r.air; go(f, 'idle'); emit('jump', 'hero'); }
      else if (inp.block && ground) { if (f.state !== 'block') { f.parryOk = f.sinceBlock > RULES.parryRest; go(f, 'block'); } }
      else if (bond && inp.slash && ground && f.state === 'idle') go(f, 'calm');
      else if (f.state === 'idle') {
        const k = ground ? 0.35 : 0.14, v = ground ? r.walk : r.air; if (ground || len) { f.vx += (mx * v - f.vx) * k; f.vz += (mz * v - f.vz) * k; }
        if (len) { turnTo(f, Math.atan2(mx, mz), 0.22); f.walk++; f.pace = 1; } else if (apart(f, foe) < 7) turnTo(f, facing, 0.1);
      }
    }
    if (f.bufT && --f.bufT === 0) f.buf = null;
  }

  const DRAGON_MOVE = { slash: 'bite', heavy: 'fire', dodge: 'gust', tail: 'tail' };
  function dragonAct(inp) {
    const f = s.dragon, r = RULES.dragon, a = RULES[f.state], ground = f.y <= 0, want = toHero();
    recover(f, r, f.state === 'guard'); if (f.armour) f.armour--; f.pace = 0;
    if (DRAGON_MOVE.slash === f.state || /fire|gust|tail/.test(f.state)) {
      drag(f, 0.8);
      if (f.t < a.start && f.state !== 'tail') turnTo(f, want, f.t < a.start - 8 ? 0.03 : 0.006);
      else if (f.state === 'fire' && f.t < a.start + a.active) turnTo(f, want, 0.009);
      if (f.state === 'bite' && f.t === a.start - 3) push(f, f.ang, 0.13);
      if (f.t === a.start) emit(f.state, 'dragon');
      if (f.t >= a.end) {
        // Keeping your nerve near an attack that misses earns some trust.
        if (s.phase === 'bond' && !f.met && gap() < 7.5) { addTrust(RULES.trust.evade); emit('trust', 'hero'); }
        go(f, 'idle');
      }
    } else if (f.state === 'stun') { drag(f, 0.85); if (f.t >= f.stun) { go(f, 'idle'); f.armour = r.armour; } }
    else if (f.state === 'guard') { drag(f, 0.7); turnTo(f, want, 0.02); if (!inp.block) go(f, 'idle'); }
    else if (f.state === 'leap') {
      const u = f.t / RULES.leap.frames; f.y = Math.max(0, Math.sin(u * Math.PI) * RULES.leap.height);
      if (u >= 1) {
        f.y = 0; f.vx = f.vz = 0; go(f, 'idle'); emit('land', 'dragon');
        if (s.hero.y < 0.35 && gap() < RULES.leap.radius) wound({ dmg: RULES.leap.dmg, guard: 18, stun: 24, push: 0.2, kind: 'stomp' });
      }
    }
    if (f.state === 'idle' || f.state === 'guard') {
      const b = f.buf, m = DRAGON_MOVE[b];
      if (m && spend(f, 'dragon', RULES[m].cost, r.regenDelay)) { f.buf = null; go(f, m); emit('ready', 'dragon', { move: m }); }
      else if (b === 'jump' && spend(f, 'dragon', RULES.leap.cost, r.regenDelay)) {
        f.buf = null; go(f, 'leap'); f.vx = (inp.mx || 0) * 0.11; f.vz = (inp.mz || 0) * 0.11; emit('flap', 'dragon');
      } else if (inp.block) { if (f.state !== 'guard') go(f, 'guard'); }
      else if (f.state === 'idle') {
        turnTo(f, want, r.turn); const moving = inp.mx || inp.mz;
        f.vx += ((inp.mx || 0) * r.walk - f.vx) * 0.15; f.vz += ((inp.mz || 0) * r.walk - f.vz) * 0.15;
        if (moving || Math.abs(wrap(want - f.ang)) > 0.05) { f.walk++; f.pace = 1; }
      }
    }
    if (f.bufT && --f.bufT === 0) f.buf = null;
  }

  function physics(f, who) {
    f.x += f.vx; f.z += f.vz;
    if (who === 'hero' && (f.y > 0 || f.vy > 0)) { f.vy -= RULES.hero.gravity; f.y += f.vy; if (f.y <= 0) { f.y = 0; f.vy = 0; emit('land', who); } }
    const max = RULES.arena - (who === 'dragon' ? 3 : 0.5), d = Math.hypot(f.x, f.z);
    if (d > max) { f.x *= max / d; f.z *= max / d; }
  }

  // Every way the dragon can hurt the gladiator goes through here.
  function wound(a) {
    const h = s.hero, d = a.from || s.dragon, away = angle(d, h), bond = s.phase === 'bond';
    if (h.state === 'dodge' && h.t >= RULES.dodge.safeFrom && h.t <= RULES.dodge.safeTo) return false;
    const at = { x: h.x - Math.sin(away) * 0.5, y: h.y + 1.1, z: h.z - Math.cos(away) * 0.5 };
    if (h.state === 'block' && Math.abs(wrap(away + Math.PI - h.ang)) < 1.3) {
      if ((a.kind === 'bite' || a.kind === 'club') && h.parryOk && h.t <= RULES.parryWindow) {
        h.st = Math.min(100, h.st + 25); stun(d, 64); emit('parry', 'hero', Object.assign(at, { stop: 8 })); if (bond) addTrust(RULES.trust.parry); return true;
      }
      push(h, away, a.push * 0.6); h.rest = RULES.hero.regenDelay;
      if (h.st >= a.guard) { h.st -= a.guard; emit('block', 'hero', Object.assign(at, { stop: a.kind === 'fire' ? 0 : 3, soft: a.kind === 'fire' })); return true; }
      h.st = 0; emit('break', 'hero', Object.assign(at, { stop: 5 })); a = Object.assign({}, a, { stun: 40 });
    }
    d.met = true; h.hp = Math.max(0, h.hp - a.dmg); push(h, away, a.push); if (a.stun) stun(h, a.stun); else if (h.state === 'calm') go(h, 'idle');
    if (bond && a.kind !== 'fire') addTrust(-RULES.trust.bitten);
    emit(a.kind === 'fire' ? 'burn' : 'hurt', 'hero', Object.assign(at, { dmg: a.dmg, stop: a.kind === 'fire' ? 0 : 5 }));
    return true;
  }

  const KICK = { bite: [20, 0.17], gust: [16, 0.36], tail: [22, 0.24], fire: [0, 0.05] };
  function combat() {
    const h = s.hero, d = s.dragon, a = RULES[d.state], dist = gap(), off = wrap(toHero() - d.ang), swing = RULES[h.state];
    // Work out both strikes before applying either, so neither side gets priority.
    const hit = (h.state === 'slash' || h.state === 'heavy') && !h.landed && h.t >= swing.start && h.t < swing.start + swing.active &&
      dist - RULES.dragon.radius < swing.reach && (h.y > 2 || Math.abs(wrap(toHero() + Math.PI - h.ang)) < 1.2) && Math.abs(h.y - d.y) < 4.6; // so you can strike from above
    let claw = null;
    if (KICK[d.state] && d.t >= a.start && d.t < a.start + a.active && dist > a.near && dist < a.far && h.y < 2) {
      const inArc = d.state === 'tail' ? Math.abs(wrap(off - Math.PI)) < a.arc : Math.abs(off) < a.arc, due = d.state === 'fire' ? (d.t - a.start) % a.every === 0 : !d.landed;
      if (inArc && due && !(d.state === 'tail' && h.y > 0.35)) claw = { dmg: a.dmg, guard: a.guard, stun: KICK[d.state][0], push: KICK[d.state][1], kind: d.state };
    }
    if (hit) {
      h.landed = true;
      const heavy = h.state === 'heavy', k = Math.max(0, dist - 1.3), at = { x: h.x - Math.sin(toHero()) * (dist - k), y: h.y + 1.4, z: h.z - Math.cos(toHero()) * (dist - k), stop: swing.stop, heavy, dmg: swing.dmg };
      if (d.state === 'guard' && Math.abs(off) < 1.3) {
        push(h, toHero(), 0.12);
        if (d.st >= swing.guard) { d.st -= swing.guard; d.rest = RULES.dragon.regenDelay; emit('block', 'dragon', at); } else { d.st = 0; stun(d, 70); emit('break', 'dragon', at); }
      } else {
        d.hp = Math.max(RULES.dragon.surrender, d.hp - swing.dmg); emit('hit', 'dragon', at);
        if (heavy && !d.armour && d.state !== 'stun' && d.state !== 'leap') { stun(d, 26); claw = null; }
      }
    }
    if (claw && wound(claw) && d.state !== 'fire') d.landed = true;
  }

  function foesAct() {
    const r = RULES.jailer, h = s.hero, list = alive(), ease = 1 + s.falls * 0.35;
    if (!list.some(f => f.state === 'strike') && --s.pause <= 0) {
      const f = list.filter(q => q.state === 'idle' && apart(q, h) < 4.2).sort((a, b) => a.last - b.last || a.kind - b.kind)[0];
      if (f) { go(f, 'strike'); f.last = s.frames; s.pause = r.turn * ease; emit('ready', f, { move: 'club' }); }
    }
    for (const f of s.foes) {
      f.t++; f.pace = 0; const dist = apart(f, h), a = angle(f, h);
      if (f.state === 'ko') { drag(f, 0.93); if (f.t === 60) emit('poof', f); }
      else if (f.state === 'stun') { drag(f, 0.88); if (f.t >= f.stun) go(f, 'idle'); }
      else if (f.state === 'strike') {
        drag(f, 0.8); if (f.t < r.start - 4) { turnTo(f, a, 0.12); if (dist > 1.7) push(f, a, 0.06); }
        if (f.t === r.start - 2) push(f, f.ang, 0.17); if (f.t === r.start) emit('swing', f, {});
        if (f.t >= r.start && f.t < r.start + r.active && !f.landed && dist < r.reach && h.y < 1.2 && Math.abs(wrap(a - f.ang)) < r.arc && wound({ dmg: r.dmg, guard: r.guard, stun: 16, push: 0.15, kind: 'club', from: f })) { if (f.state === 'strike') f.landed = true; }
        if (f.t >= r.end) go(f, 'idle');
      } else {
        // Keep a ring around the gladiator, drifting sideways while waiting for a turn.
        turnTo(f, a, 0.12); const want = 2.7 + f.kind * 0.35, k = clamp(dist - want, -1, 1), go1 = a + (Math.abs(k) < 0.4 ? f.side * 1.57 : k < 0 ? Math.PI : f.side * 0.35), v = r.walk * (Math.abs(k) < 0.4 ? 0.45 : 1);
        f.vx += (Math.sin(go1) * v - f.vx) * 0.15; f.vz += (Math.cos(go1) * v - f.vz) * 0.15; f.walk++; f.pace = 1;
      }
      physics(f, 'foe');
    }
    // Sword against villains: a slash can catch several at once.
    const swing = RULES[h.state];
    if ((h.state === 'slash' || h.state === 'heavy') && !h.landed && h.t >= swing.start && h.t < swing.start + swing.active) for (const f of list) {
      const a = angle(h, f), heavy = h.state === 'heavy'; if (apart(f, h) > swing.reach + 0.6 || Math.abs(wrap(a - h.ang)) > (heavy ? 0.6 : 1.2) || h.y > 1.8) continue;
      h.landed = true; f.hp -= swing.dmg; const at = { x: f.x, y: 0.9, z: f.z, stop: swing.stop, heavy, dmg: swing.dmg }; emit('hit', f, at);
      if (f.hp <= 0) { f.hp = 0; go(f, 'ko'); push(f, a, 0.24); emit('beaten', f); } else { stun(f, heavy ? 30 : 18); push(f, a, heavy ? 0.2 : 0.13); }
    }
    // Nobody stands inside anybody else.
    const crowd = alive().concat(h.state === 'dodge' || h.y > 1 ? [] : [h]);
    crowd.forEach((p, i) => crowd.slice(i + 1).forEach(q => { const need = 1 - apart(p, q), a = angle(p, q); if (need > 0) { p.x -= Math.sin(a) * need / 2; p.z -= Math.cos(a) * need / 2; q.x += Math.sin(a) * need / 2; q.z += Math.cos(a) * need / 2; } }));
    for (const f of alive()) { const need = 2.6 - apart(f, s.dragon), a = angle(s.dragon, f); if (need > 0) { f.x += Math.sin(a) * need; f.z += Math.cos(a) * need; } }
  }

  function separate() {
    const h = s.hero, d = s.dragon, need = RULES.dragon.radius + RULES.hero.radius - gap(); if (need <= 0 || d.y > 1.5 || h.y - d.y > RULES.hero.over) return;
    const a = toHero(), k = Math.min(need, 0.2); h.x += Math.sin(a) * k; h.z += Math.cos(a) * k;
    if (Math.hypot(h.x, h.z) > RULES.arena - 0.5) { d.x -= Math.sin(a) * k; d.z -= Math.cos(a) * k; }
  }

  function calmDown() {
    const h = s.hero, d = s.dragon;
    if (h.state === 'calm' && gap() < RULES.trust.near && !/bite|fire|gust|tail|leap/.test(d.state)) {
      addTrust(RULES.trust.calm * (d.state === 'stun' || d.st < 30 ? 1.5 : 1)); if (h.t % 24 === 0) emit('soothe', 'dragon');
    }
    if (s.trust >= 100) { phase('tamed'); go(d, 'calm'); go(h, 'calm'); d.vx = d.vz = h.vx = h.vz = h.vy = 0; h.y = 0; emit('tamed', 'dragon'); }
  }
  // For the story scenes the dragon looks toward open floor and the gladiator walks to its head.
  function faceHead(dist) {
    const h = s.hero, d = s.dragon; if (Math.hypot(d.x, d.z) > 5) turnTo(d, Math.atan2(-d.x, -d.z), 0.02); else turnTo(d, toHero(), 0.02);
    const a = toHero(), swing = clamp(wrap(d.ang - a), -0.03, 0.03), r = gap() + clamp(dist - gap(), -0.07, 0.07), n = a + swing, x = d.x + Math.sin(n) * r, z = d.z + Math.cos(n) * r;
    const moved = Math.hypot(x - h.x, z - h.z); h.x = x; h.z = z; h.pace = moved > 0.02 ? 1 : 0; if (h.pace) h.walk++;
    turnTo(h, h.pace ? Math.atan2(x - h.x || Math.sin(n + Math.PI), z - h.z || Math.cos(n + Math.PI)) : n + Math.PI, 0.15);
    const want = h.pace ? 'idle' : 'calm'; if (s.phase === 'tamed' && h.state !== want) { h.state = want; h.t = 0; }
  }

  s.retry = function () {
    const f = s.falls, act = s.act, hp = s.dragon.hp, trust = s.trust;
    s.hero = hero(); s.dragon = beast(act === 'guards'); s.dragon.hp = hp; s.pause = 60;
    s.foes = s.foes.map((f, i) => (f.state === 'ko' ? f : Object.assign(jailer(i), { hp: f.hp }))); s.trust = trust; // progress is kept, so a fall never blocks the main game
    s.falls = f; phase(act);
  };

  s.step = function (inputs) {
    s.events = []; s.pt++;
    const h = s.hero, d = s.dragon, tap = !!inputs[0].slash && !prev[0].slash, live = /guards|fight|bond/.test(s.phase);
    [h, d].forEach((f, i) => {
      if (live) for (const k of ['jump', 'slash', 'heavy', 'dodge', 'tail']) if (inputs[i][k] && !prev[i][k]) { f.buf = k; f.bufT = 10; }
      prev[i] = Object.assign({}, inputs[i]);
    });
    if (s.phase === 'intro') {
      h.t++; d.t++; if (s.pt === 1) emit('intro', 'hero'); s.foes.forEach(f => f.t++);
      if (s.pt >= 170) { phase('guards'); emit('fight', 'hero'); }
    } else if (s.phase === 'guards') {
      s.frames++; d.t++; heroAct(inputs[0]); physics(h, 'hero'); foesAct(); separate();
      if (h.hp <= 0) { s.falls++; phase('fallen'); go(h, 'ko'); emit('fall', 'hero'); }
      else if (!alive().length) { s.act = 'fight'; phase('wake'); h.vx = h.vz = 0; }
    } else if (s.phase === 'wake') {
      // The last villain drops, the dragon gets up, and the gladiator catches their breath.
      h.t++; d.t++; h.pace = 0; drag(h, 0.85); h.vy -= RULES.hero.gravity; h.y = Math.max(0, h.y + h.vy); if (h.y === 0) h.vy = 0; h.x += h.vx; h.z += h.vz;
      if (h.state !== 'idle' && h.t > 40) go(h, 'idle'); turnTo(h, angle(h, d), 0.08); h.hp = Math.min(RULES.hero.hp, h.hp + 1); h.st = 100;
      s.foes.forEach(f => { f.t++; drag(f, 0.93); physics(f, 'foe'); if (f.t === 60) emit('poof', f); });
      if (s.pt === 60) { go(d, 'idle'); emit('wake', 'dragon'); } if (s.pt > 60) turnTo(d, toHero(), 0.03); if (s.pt === 105) emit('roar', 'dragon');
      if (s.pt >= 190) { phase('fight'); emit('fight', 'hero'); }
    } else if (live) {
      s.frames++; heroAct(inputs[0]); dragonAct(inputs[1]); physics(h, 'hero'); physics(d, 'dragon'); separate(); combat();
      if (h.hp <= 0) { s.falls++; phase('fallen'); go(h, 'ko'); emit('fall', 'hero'); }
      else if (s.phase === 'fight' && d.hp <= RULES.dragon.surrender) { s.act = 'bond'; phase('turn'); go(d, 'down'); go(h, 'idle'); d.vx = d.vz = h.vx = h.vz = 0; emit('surrender', 'dragon'); }
      else if (s.phase === 'bond') calmDown();
    } else if (s.phase === 'turn') {
      h.t++; d.t++; h.pace = 0; d.y = Math.max(0, d.y - 0.12); physics(h, 'hero'); if (s.pt > 20) faceHead(5.4);
      if (tap && s.pt % LINE > 25) s.pt = (Math.floor(s.pt / LINE) + 1) * LINE - 1;
      if (s.pt >= LINE * STORY.length) { phase('bond'); h.hp = RULES.hero.hp; h.st = d.st = 100; go(d, 'idle'); go(h, 'idle'); emit('bond', 'dragon'); }
    } else if (s.phase === 'fallen') {
      h.t++; d.t++; drag(h, 0.9); physics(h, 'hero'); d.y = Math.max(0, d.y - 0.12); d.pace = 0; if (d.t > 60 && !/idle|sleep/.test(d.state)) go(d, 'idle'); s.foes.forEach(f => { f.t++; f.pace = 0; drag(f, 0.85); if (f.t > 60 && !/idle|ko/.test(f.state)) go(f, 'idle'); });
      if (tap && s.pt > 50) s.retry();
    } else if (s.phase === 'tamed') {
      h.t++; d.t++; d.y = Math.max(0, d.y - 0.12); h.pace = d.pace = 0; if (s.pt < END.mount) faceHead(4.5);
      if (s.pt === END.snap) { s.chained = false; emit('snap', 'dragon', { stop: 6 }); }
      if (s.pt === END.mount) { if (o.escapeScene) emit('jump', 'hero'); else { phase('end'); emit('end', 'dragon'); } }
      if (s.pt >= END.rise) {
        // Hover to the middle of the pit first, then climb out through the open roof, never through the stone.
        const k = s.pt - END.rise, near = 1 - 0.06 * Math.min(1, k / 20); d.x *= near; d.z *= near; d.y = 1.5 * Math.min(1, k / 50) + (k > 70 ? Math.pow((k - 70) / 24, 2) : 0);
        if ((s.pt - END.rise) % 26 === 1) emit('flap', 'dragon');
      }
      if (s.pt === END.sky) emit('sky', 'dragon');
      if (s.pt === END.end) { phase('end'); emit('end', 'dragon'); }
    } else { h.t++; d.t++; }
    return s.events;
  };
  return s;
}

/* ================= DRAGON BRAIN: presses the same buttons a player would === */
function createDragonAI(random, difficulty) {
  const rnd = random || Math.random, calmness = { easy: 1.5, hard: 0.65 }[difficulty] || 1;
  let wait = 50, plan = null, hold = 0, seen = 0, dir = 1;
  return function (s) {
    const h = s.hero, d = s.dragon, dist = Math.hypot(h.x - d.x, h.z - d.z), a = Math.atan2(h.x - d.x, h.z - d.z), off = Math.abs(wrap(a - d.ang)), out = {};
    const walk = (ang, k = 1) => { out.mx = Math.sin(ang) * k; out.mz = Math.cos(ang) * k; };
    if (s.phase !== 'fight' && s.phase !== 'bond') { wait = 50; plan = null; return out; }
    const bond = s.phase === 'bond', ease = calmness * (1 + s.falls * 0.3) * (bond ? 1.5 + s.trust / 60 : 1), swinging = h.state === 'slash' || h.state === 'heavy';
    if (swinging && h.t < seen && dist < 4.6 && off < 1.2 && !plan && rnd() < 0.3) { plan = 'block'; hold = 30; }
    seen = swinging ? h.t : 99;
    if (plan) {
      if (hold-- > 0) { if (plan === 'near') walk(a); else if (plan === 'circle') walk(a + dir * 1.5); else { out[plan] = true; if (plan === 'jump') walk(a, Math.min(1, dist / 5.5)); } return out; }
      plan = null; wait = (14 + rnd() * 30) * ease; return out;
    }
    if (wait-- > 0) { if (!bond && dist > 5) walk(a); return out; }
    if (d.st < 40 || (bond && rnd() < s.trust / 130)) { wait = 50 * ease; return out; }
    const r = rnd(); hold = 3; dir = rnd() < 0.5 ? 1 : -1;
    if (off > 1.7 && dist < 6) plan = r < 0.75 ? 'tail' : 'jump';
    else if (off > 0.7) wait = 8;
    else if (dist > 5.6) { if (r < 0.55) plan = 'heavy'; else if (r < 0.75) plan = 'jump'; else { plan = 'near'; hold = 40; } }
    else if (r < 0.58) plan = 'slash'; else if (r < 0.76) plan = 'dodge'; else if (r < 0.88) plan = 'jump'; else { plan = 'circle'; hold = 40; }
    return out;
  };
}

/* ================= SHAPES ================================================== */
const ACCENT = '#00e5ff';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, n) => lerp(a, b, clamp(n, 0, 1));
const mat = (color, rough = 0.75, metal = 0, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
function mesh(geo, material, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
const UP = V(0, 1, 0), tmp = V(0, 0, 0);
// A limb is a capsule stretched between two joints.
const limb = (r0, r1, material, parent) => mesh(new THREE.CylinderGeometry(r1, r0, 1, 12), material, parent);
function stretch(m, a, b) { tmp.subVectors(b, a); const len = tmp.length() || 0.001; m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len)); }
// Where the elbow or knee goes for two bones of length l1 and l2, bending toward pole.
function bend(a, b, l1, l2, pole) {
  const d = V(0, 0, 0).subVectors(b, a), len = Math.min(d.length(), (l1 + l2) * 0.999); d.normalize();
  const k = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return a.clone().addScaledVector(d, k).addScaledVector(p, h);
}
const glowTexture = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

// The gladiator's blade: a slightly lighter shade of the accent colour, with a soft halo around it.
const BLADE = '#7ff4ff';
let halo;
function glowBlade(parent, r0, r1, len, y) {
  halo = halo || glowTexture(); const parts = [];
  // Solid blade: opaque, lit from inside, so nothing shows through it. The halo sits behind its front faces.
  const core = mesh(new THREE.CylinderGeometry(r0 * 1.25, r1 * 1.25, len, 4), new THREE.MeshStandardMaterial({ color: BLADE, emissive: BLADE, emissiveIntensity: 0.72, roughness: 0.35, metalness: 0, flatShading: true, toneMapped: false, fog: false }), parent, 0, y, 0); core.scale.z = 0.45; core.castShadow = core.receiveShadow = false;
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: ACCENT, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.46); s.position.y = y + (i / 5 - 0.5) * len; parent.add(s); parts.push([s.material, 0.3]); }
  const light = new THREE.PointLight(ACCENT, 3, 4.5, 1.6); light.position.y = y; parent.add(light);
  return time => { const k = 1 + Math.sin(time / 14) * 0.18; for (const [m, v] of parts) m.opacity = v * k; light.intensity = 3 * k; };
}

/* ================= FIGHTERS: the gladiator (light blue) and three warriors == */
const POSES = {
  idle:  { hr: [-0.42, 1.0, 0.3], sd: [-0.1, 0.8, 0.6], hl: [0.36, 1.12, 0.36], low: 0.04, lean: 0.05, tw: 0 },
  back:  { hr: [-0.62, 1.5, -0.25], sd: [-0.5, 0.7, -0.5], hl: [0.3, 1.15, 0.4], low: 0.08, lean: -0.05, tw: -0.5 },
  cut:   { hr: [0.02, 1.2, 0.72], sd: [0.45, -0.05, 0.9], hl: [0.45, 1.0, 0.1], low: 0.14, lean: 0.22, tw: 0.4 },
  after: { hr: [0.36, 0.95, 0.46], sd: [0.95, -0.25, 0.15], hl: [0.48, 1.0, -0.05], low: 0.12, lean: 0.18, tw: 0.6 },
  draw:  { hr: [-0.42, 1.18, -0.3], sd: [0.12, 0.03, 1], hl: [0.2, 1.2, 0.55], low: 0.14, lean: -0.05, tw: -0.7 },
  stab:  { hr: [-0.05, 1.32, 0.95], sd: [0, 0.03, 1], hl: [0.55, 1.0, -0.2], low: 0.26, lean: 0.35, tw: 0.6 },
  block: { hr: [-0.5, 0.95, -0.02], sd: [-0.2, 0.7, 0.6], hl: [0.08, 1.22, 0.55], low: 0.16, lean: 0.12, tw: -0.25 },
  hurt:  { hr: [-0.7, 1.0, -0.1], sd: [-0.7, -0.4, 0.3], hl: [0.6, 0.95, 0.05], low: 0.14, lean: -0.35, tw: 0.2 },
  roll:  { hr: [-0.3, 0.8, 0.4], sd: [0.2, 0.3, 0.9], hl: [0.25, 0.85, 0.4], low: 0.42, lean: 0.7, tw: 0 },
  reach: { hr: [-0.08, 1.42, 0.72], sd: [0, 0, 1], hl: [0.5, 0.95, -0.1], low: 0.06, lean: 0.12, tw: 0.3 },
  ride:  { hr: [-0.38, 1.62, 0.42], sd: [-0.1, 0.72, 0.68], hl: [0.4, 1.0, 0.25], low: 0, lean: 0.2, tw: 0 },
  cheer: { hr: [-0.45, 2.0, 0.1], sd: [0, 1, 0], hl: [0.4, 1.0, 0.25], low: 0, lean: 0.05, tw: 0 }
};
const mixPose = (p, q, t) => { t = clamp(t, 0, 1); const v = k => p[k].map((n, i) => lerp(n, q[k][i], t)); return { hr: v('hr'), sd: v('sd'), hl: v('hl'), low: lerp(p.low, q.low, t), lean: lerp(p.lean, q.lean, t), tw: lerp(p.tw, q.tw, t) }; };
function heroPose(f) {
  const t = f.t, P = POSES;
  if (f.state === 'slash' || f.state === 'heavy') {
    const a = RULES[f.state], big = f.state === 'heavy', wind = big ? P.draw : P.back, hit = big ? P.stab : P.cut, end = big ? P.stab : P.after;
    if (t < a.start - 2) return mixPose(P.idle, wind, t / (a.start * 0.55));
    if (t < a.start + 2) return mixPose(wind, hit, (t - a.start + 3) / 4);
    if (t < a.start + a.active + 3) return mixPose(hit, end, (t - a.start - 2) / 4);
    return mixPose(end, P.idle, (t - a.start - a.active - 3) / (a.end - a.start - a.active - 3));
  }
  const to = { dodge: ['roll', 4], block: ['block', 4], calm: ['reach', 10], stun: ['hurt', 3], ko: ['hurt', 6], ride: ['ride', 1], cheer: ['cheer', 20] }[f.state];
  return to ? mixPose(P.idle, P[to[0]], t / to[1]) : P.idle;
}
const HERO = { plain: true, main: '#5cc4f2', deep: '#2583bd', glow: ACCENT, lit: 0.55, steel: '#d5dde2', skin: '#d79a6a', weapon: 'sword', shield: 'star', helm: 'crest', cape: true };
const WARRIORS = [
  { main: '#4b2338', deep: '#2b1620', glow: '#c9973f', lit: 0, steel: '#5b6069', skin: '#b97a52', weapon: 'axe', helm: 'horns', beard: '#3a2218', bulk: 1.16, plate: true },
  { main: '#3d4a2c', deep: '#232b1c', glow: '#a9793a', lit: 0, steel: '#8b7a5a', skin: '#8a5a3c', weapon: 'spear', shield: 'round', helm: 'closed', bulk: 1, plate: true, cape: true },
  { main: '#7c2a1d', deep: '#3a1613', glow: '#b9bec6', lit: 0, steel: '#3f444d', skin: '#c98f68', weapon: 'mace', shield: 'round', helm: 'skull', beard: '#17110f', bulk: 1.08, plate: true }
];
function createFighter(o) {
  const g = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(); g.add(body); body.add(torso);
  const skin = mat(o.skin), blue = mat(o.main, 0.55), deep = o.plain ? blue : mat(o.deep, 0.6), steel = mat(o.steel, 0.32, 0.75), leather = mat('#6b4028'), glow = mat(o.glow, 0.4, o.lit ? 0 : 0.6, { emissive: o.glow, emissiveIntensity: o.lit });
  const both = c => { c.side = THREE.DoubleSide; return c; };
  // Torso space: origin at the hips
  const chest = mesh(new THREE.SphereGeometry(0.27, 24, 18), o.plate ? steel : skin, torso, 0, 0.4, 0); chest.scale.set(1.05 * (o.bulk || 1), 1.05, 0.72 * (o.bulk || 1));
  if (o.plate) { for (const s of [-1, 1]) { const m = mesh(new THREE.SphereGeometry(0.13, 16, 12), steel, torso, s * 0.11, 0.46, 0.13); m.scale.z = 0.6; } for (let i = 0; i < 3; i++) { const m = mesh(new THREE.TorusGeometry(0.225 - i * 0.008, 0.035, 8, 26), steel, torso, 0, 0.24 - i * 0.075, 0); m.rotation.x = Math.PI / 2; m.scale.y = 0.8; } const f = mesh(new THREE.SphereGeometry(0.17, 18, 12, 0, 6.283, 0, 1.7), steel, torso, 0.31, 0.5, 0); f.rotation.z = -0.45; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const c = mesh(new THREE.ConeGeometry(0.035, 0.15, 8), glow, torso, s * (0.35 + i * 0.07), 0.65 - i * 0.09, 0); c.rotation.z = -s * (0.5 + i * 0.4); } }
  const waist = mesh(new THREE.CylinderGeometry(0.23, 0.2, 0.34, 20), skin, torso, 0, 0.17, 0); waist.scale.z = 0.76;
  const strap = mesh(new THREE.TorusGeometry(0.29, 0.032, 8, 32), leather, torso, 0, 0.36, 0); strap.rotation.set(0.1, 0.1, 0.9); strap.scale.z = 0.8; strap.rotation.x = Math.PI / 2; strap.rotation.y = 0.8;
  const belt = mesh(new THREE.TorusGeometry(0.21, 0.045, 10, 28), glow, torso, 0, 0.03, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.8;
  mesh(new THREE.CylinderGeometry(0.21, 0.34, 0.36, 24, 1, true), both(mat(o.main, 0.8)), torso, 0, -0.16, 0);
  if (!o.plain) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, s = mesh(new THREE.BoxGeometry(0.07, 0.34, 0.025), i % 2 ? deep : leather, torso, Math.sin(a) * 0.29, -0.15, Math.cos(a) * 0.29); s.rotation.set(0, a, 0); s.rotateX(-0.36); }
  const pad = mesh(new THREE.SphereGeometry(0.16, 18, 12, 0, 6.283, 0, 1.7), steel, torso, -0.31, 0.5, 0); pad.rotation.z = 0.45;
  const cape = mesh(new THREE.PlaneGeometry(0.62, 0.95, 8, 10), both(mat(o.main, 0.85)), torso, 0, 0.08, -0.31), capeRest = (cape.receiveShadow = false, cape.visible = !!o.cape, cape.geometry.attributes.position.array.slice());
  // Head and helmet
  const head = new THREE.Group(); head.position.y = 0.82; torso.add(head);
  mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), skin, head, 0, -0.15, 0); mesh(new THREE.SphereGeometry(0.135, 20, 16), skin, head);
  mesh(new THREE.SphereGeometry(0.172, 24, 16, 0, 6.283, 0, 1.75), steel, head, 0, 0.02, 0); const brim = mesh(new THREE.TorusGeometry(0.185, 0.025, 8, 28), glow, head, 0, 0.03, 0); brim.rotation.x = Math.PI / 2 + 0.1;
  for (const s of [-1, 1]) { const c = mesh(new THREE.BoxGeometry(0.03, 0.17, 0.12), steel, head, s * 0.135, -0.07, 0.06); c.rotation.y = s * 0.5; mesh(new THREE.SphereGeometry(0.02, 8, 8), mat('#22181a'), head, s * 0.052, -0.005, 0.127); }
  mesh(new THREE.BoxGeometry(0.03, 0.13, 0.03), steel, head, 0, -0.01, 0.165);
  if (o.helm === 'horns') for (const s of [-1, 1]) { const h = [V(s * 0.15, 0.08, 0), V(s * 0.31, 0.12, 0), V(s * 0.38, 0.27, 0.02), V(s * 0.35, 0.42, 0.05)]; for (let i = 0; i < 3; i++) stretch(limb(0.05 - i * 0.016, 0.036 - i * 0.015, mat('#e9dcc0', 0.5), head), h[i], h[i + 1]); }
  if (o.helm === 'closed') { const f = mesh(new THREE.CylinderGeometry(0.165, 0.15, 0.24, 24, 1, true, -1.25, 2.5), both(mat(o.steel, 0.35, 0.75)), head, 0, -0.05, 0.015); f.castShadow = true; mesh(new THREE.BoxGeometry(0.23, 0.028, 0.02), mat('#0c0809'), head, 0, 0.0, 0.176); for (let i = -2; i < 3; i++) mesh(new THREE.BoxGeometry(0.012, 0.09, 0.02), mat('#0c0809'), head, i * 0.035, -0.095, 0.166); for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.25, c = mesh(new THREE.BoxGeometry(0.035, 0.1, 0.05), deep, head, 0, 0.03 + Math.cos(a) * 0.2, -Math.sin(a) * 0.2); c.rotation.x = -a; } }
  if (o.helm === 'skull') { const c = mesh(new THREE.ConeGeometry(0.06, 0.26, 10), glow, head, 0, 0.29, 0); c.castShadow = true; for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.05, 0.22, 8), steel, head, s * 0.15, 0.2, 0); w.rotation.z = -s * 0.6; } mesh(new THREE.BoxGeometry(0.24, 0.05, 0.03), steel, head, 0, 0.045, 0.165); }
  if (o.beard) { const b = mesh(new THREE.ConeGeometry(0.115, 0.26, 14), mat(o.beard, 0.95), head, 0, -0.17, 0.075); b.rotation.x = Math.PI - 0.2; b.scale.z = 0.75; const m = mesh(new THREE.CapsuleGeometry(0.022, 0.1, 4, 8), mat(o.beard, 0.95), head, 0, -0.06, 0.137); m.rotation.z = Math.PI / 2; }
  if (o.beard) for (const s of [-1, 1]) { const w = mesh(new THREE.CapsuleGeometry(0.014, 0.055, 4, 6), mat(o.beard, 0.95), head, s * 0.054, 0.026, 0.132); w.rotation.z = Math.PI / 2 + s * 0.35; }
  if (o.helm === 'crest') for (let i = 0; i < 15; i++) { const a = -1.15 + i * 0.19, c = mesh(new THREE.BoxGeometry(0.05, 0.15, 0.055), i % 2 ? blue : deep, head, 0, 0.03 + Math.cos(a) * 0.235, -Math.sin(a) * 0.235); c.rotation.x = -a; }
  // Limbs
  const mk = (r0, r1, m) => limb(r0, r1, m, body), ball = (r, m) => mesh(new THREE.SphereGeometry(r, 14, 12), m, body);
  const big = o.bulk || 1, arm = [0, 1].map(i => ({ u: mk(0.085 * big, 0.07 * big, skin), f: mk(0.068 * big, 0.052 * big, o.plate ? steel : i ? skin : deep), s: ball(0.095, skin), e: ball(0.07, i ? skin : deep), h: ball(0.065, skin) }));
  const leg = [0, 1].map(() => ({ u: mk(0.12, 0.085, skin), f: mk(0.085, 0.06, steel), k: ball(0.092, steel), b: mesh(new THREE.BoxGeometry(0.13, 0.09, 0.27), leather, body) }));
  // Sword and shield
  const sword = new THREE.Group(); body.add(sword);
  const edge = mat('#dfe6ea', 0.2, 0.85), wood = mat('#4d2f1c', 0.85), pole = (len, y) => mesh(new THREE.CylinderGeometry(0.026, 0.028, len, 10), wood, sword, 0, y, 0);
  if (o.weapon === 'axe') { pole(1.15, 0.38); for (const s of [-1, 1]) { const b = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.035, 24, 1, false, -0.75, 1.5), edge, sword, 0, 0.82, s * -0.05); b.rotation.set(0, 0, Math.PI / 2); b.rotation.x = s > 0 ? 0 : Math.PI; } mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 12), steel, sword, 0, 0.82, 0); }
  if (o.weapon === 'spear') { pole(1.9, 0.3); const t = mesh(new THREE.ConeGeometry(0.075, 0.36, 4), edge, sword, 0, 1.42, 0); t.scale.z = 0.35; mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.12, 10), glow, sword, 0, 1.2, 0); }
  if (o.weapon === 'mace') { pole(0.8, 0.25); mesh(new THREE.SphereGeometry(0.13, 18, 14), steel, sword, 0, 0.7, 0); for (let i = 0; i < 12; i++) { const y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y), v = V(Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r), c = mesh(new THREE.ConeGeometry(0.03, 0.11, 8), edge, sword); c.position.copy(v).multiplyScalar(0.16).add(V(0, 0.7, 0)); c.quaternion.setFromUnitVectors(UP, v); } }
  const shine = o.weapon === 'sword' ? glowBlade(sword, 0.02, 0.055, 0.82, 0.55) : null;
  if (o.weapon === 'sword') mesh(new THREE.BoxGeometry(0.24, 0.05, 0.07), glow, sword, 0, 0.12, 0); mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10), leather, sword); mesh(new THREE.SphereGeometry(0.045, 12, 10), glow, sword, 0, -0.12, 0);
  const shield = new THREE.Group(); body.add(shield); if (o.shield === 'round') { const d = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 32), deep, shield, 0, 0, 0.05); d.rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(0.36, 0.035, 10, 36), steel, shield, 0, 0, 0.06); mesh(new THREE.SphereGeometry(0.11, 18, 12), glow, shield, 0, 0, 0.08); for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.022, 8, 6), glow, shield, Math.sin(i * 0.785) * 0.27, Math.cos(i * 0.785) * 0.27, 0.08); }
  if (o.shield === 'star') {
    const dome = mesh(new THREE.SphereGeometry(1, 40, 10, 0, 6.283, 0, 0.47), both(mat(o.main, 0.45, 0.1)), shield, 0, 0, -0.9); dome.rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.452, 0.03, 12, 48), steel, shield);
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? 0.108 : 0.27; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } star.closePath();
    mesh(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), mat('#ffffff', 0.35, 0.1, { emissive: '#bff6ff', emissiveIntensity: 0.35 }), shield, 0, 0, 0.055);
  }
  const trail = mesh(new THREE.RingGeometry(0.85, 1.45, 32, 1, 0, 2.3), new THREE.MeshBasicMaterial({ color: o.lit ? ACCENT : '#ff7a4a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), g); trail.castShadow = trail.receiveShadow = false;
  const streak = mesh(new THREE.ConeGeometry(0.16, 2.1, 12, 1, true), trail.material.clone(), g, -0.05, 1.33, 1.9); streak.rotation.x = Math.PI / 2; streak.castShadow = streak.receiveShadow = false;
  const hurtable = []; g.traverse(m => { if (m.isMesh && m.material.emissive && !hurtable.includes(m.material)) { m.material.userData.e = m.material.emissive.clone(); m.material.userData.i = m.material.emissiveIntensity; hurtable.push(m.material); } });

  let cur = POSES.idle;
  function update(f, time, armed, flash) {
    const want = heroPose(f); cur = mixPose(cur, want, f.state === 'idle' ? 0.25 : 0.7); const p = cur, ride = f.state === 'ride';
    const run = f.pace ? 1 : 0, w = f.walk * 0.24, air = f.y > 0.05 && !ride, breathe = Math.sin(time / 22) * 0.012;
    const hip = 0.95 - p.low + breathe + (run ? Math.abs(Math.sin(w)) * 0.05 - 0.04 : 0), lean = p.lean + run * 0.16;
    body.position.y = 0; body.rotation.set(0, 0, 0);
    if (f.state === 'dodge') { const u = Math.min(1, f.t / 20); body.position.y = 0.55 * (1 - Math.abs(u * 2 - 1) * 0.3); body.rotation.x = u * Math.PI * 2; }
    if (f.state === 'ko') { const u = Math.min(1, f.t / 26); body.rotation.x = -u * u * 1.5; body.position.y = u * 0.12; }
    const base = f.state === 'dodge' ? -0.75 : 0;
    torso.position.set(0, hip + base, 0); torso.rotation.set(lean, p.tw, 0); torso.updateMatrix(); head.rotation.set(-lean * 0.8, -p.tw * 0.8, 0);
    const local = (x, y, z) => V(x, y, z).applyMatrix4(torso.matrix);
    [[-1, p.hr], [1, p.hl]].forEach(([s, h], i) => {
      const a = local(s * 0.31, 0.5, 0), swing = run ? Math.sin(w) * 0.18 * s : 0, b = V(h[0], h[1] + base + breathe - p.low * 0.4, h[2] + swing), e = bend(a, b, 0.31, 0.3, V(s * 0.7, -0.8, -0.5)), A = arm[i];
      stretch(A.u, a, e); stretch(A.f, e, b); A.s.position.copy(a); A.e.position.copy(e); A.h.position.copy(b);
      if (i === 0) { sword.position.copy(b); sword.quaternion.setFromUnitVectors(UP, V(...p.sd).normalize()); }
      else { shield.position.copy(b).add(V(0.02, 0, 0.1)); shield.rotation.set(0, f.state === 'block' ? 0 : 0.5, 0); }
    });
    [-1, 1].forEach((s, i) => {
      const a = V(s * 0.12, hip + base - 0.02, 0), L = leg[i]; let b = V(s * 0.17, 0.09, i ? 0.14 : -0.14);
      if (run) { const q = w + i * Math.PI; b = V(s * 0.12, 0.09 + Math.max(0, Math.cos(q)) * 0.24, Math.sin(q) * 0.4); }
      if (air) b = V(s * 0.15, 0.32, i ? 0.22 : -0.18); if (f.state === 'dodge') b = V(s * 0.12, -0.45, 0.3); if (ride) b = V(s * 0.62, 0.35, 0.25);
      if (/slash|heavy|block/.test(f.state)) b.z *= 2;
      const k = bend(a, b, 0.45, 0.45, V(s * (ride ? 0.8 : 0.1), 0, 1)); stretch(L.u, a, k); stretch(L.f, k, b); L.k.position.copy(k); L.b.position.copy(b).add(V(0, -0.045, 0.05));
    });
    const pos = cape.geometry.attributes.position, blow = ride ? 0.9 : run * 0.45 + (f.state === 'dodge' ? 0.3 : 0) + 0.12;
    for (let i = 0; i < pos.count; i++) { const x = capeRest[i * 3], y = capeRest[i * 3 + 1], u = 0.5 - y / 0.95; pos.setXYZ(i, x * (1 + u * 0.35), y + blow * u * u * 0.4, -u * 0.12 - blow * u * u * 0.8 + Math.sin(time / 9 + u * 5 + x * 4) * 0.05 * u * (1 + blow) - x * x * 0.3); } pos.needsUpdate = true; cape.geometry.computeVertexNormals();
    sword.visible = armed; if (shine) shine(time);
    trail.material.opacity = streak.material.opacity = 0; if (f.state === 'slash' || f.state === 'heavy') { const a = RULES[f.state], k = f.t - a.start; if (k >= -1 && k < 8) { const fade = 1 - Math.max(0, k) / 8; if (f.state === 'slash') { trail.material.opacity = 0.75 * fade; trail.position.set(0, 1.2, 0.1); trail.rotation.set(-Math.PI / 2 - 0.15, 0, -2.6); } else streak.material.opacity = 0.8 * fade; } }
    for (const m of hurtable) { if (flash > 2) { m.emissive.set('#ffffff'); m.emissiveIntensity = 0.7; } else { m.emissive.copy(m.userData.e); m.emissiveIntensity = m.userData.i; } }
  }
  return { group: g, update };
}

// A warrior moves on the same skeleton: this maps its attack onto the gladiator's slash or thrust.
function createWarrior(kind) {
  const look = WARRIORS[kind], w = createFighter(look), r = RULES.jailer, as = look.weapon === 'spear' ? 'heavy' : 'slash', a = RULES[as];
  return { group: w.group, update(f, time, flash) {
    const t = f.t < r.start ? f.t * a.start / r.start : a.start + (f.t - r.start) * (a.end - a.start) / (r.end - r.start);
    w.group.visible = !(f.state === 'ko' && f.t >= 60); w.group.position.set(f.x, f.y, f.z); w.group.rotation.set(0, f.ang, 0);
    w.update(f.state === 'strike' ? Object.assign({}, f, { state: as, t }) : f, time + kind * 31, true, flash);
  } };
}

/* ================= DRAGON: one smooth skin from tail to skull =============== */
const HIDE = '#c8412f', HIDE2 = '#e8714a', BELLY = '#f2d9a6', DARK = '#7c2430', WEB = '#f0a03c', HORN = '#f6e7c6';
function createDragon() {
  const g = new THREE.Group(), hide = mat(HIDE, 0.55), dark = mat(DARK, 0.6), horn = mat(HORN, 0.4), fin = mat(WEB, 0.6, 0, { side: THREE.DoubleSide });
  const RINGS = 60, SEG = 18, geo = new THREE.BufferGeometry(), pos = new Float32Array((RINGS + 1) * (SEG + 1) * 3), col = new Float32Array(pos.length), idx = [];
  const c1 = new THREE.Color(HIDE), c2 = new THREE.Color(BELLY), c3 = new THREE.Color(DARK), cc = new THREE.Color();
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s <= SEG; s++) {
    const up = Math.cos(s / SEG * 6.283); cc.copy(c1); if (up < -0.35) cc.lerp(c2, clamp((-0.35 - up) * 5, 0, 1)); else if (up > 0.8) cc.lerp(c3, (up - 0.8) * 3);
    if (up < -0.5 && r % 3 === 0) cc.multiplyScalar(0.84); cc.toArray(col, (r * (SEG + 1) + s) * 3);
    if (r < RINGS && s < SEG) { const a = r * (SEG + 1) + s, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const skinMat = mat('#ffffff', 0.55, 0, { vertexColors: true }), skin = mesh(geo, skinMat, g); skin.frustumCulled = false;
  const RAD = [0.04, 0.17, 0.38, 0.78, 1.0, 0.86, 0.5, 0.36, 0.33], curve = new THREE.CatmullRomCurve3(RAD.map(() => V(0, 0, 0)), false, 'centripetal');
  const spikes = []; for (let i = 0; i < 24; i++) { const s = mesh(new THREE.ConeGeometry(0.13, 0.42, 5), fin, g); s.scale.z = 0.5; spikes.push(s); }
  const leaf = mesh(new THREE.OctahedronGeometry(0.42), fin, g); leaf.scale.set(1, 0.18, 1.5);
  // Head
  const head = new THREE.Group(); g.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.42, 24, 18), hide, head); skull.scale.set(0.95, 0.85, 1.1);
  const snout = mesh(new THREE.SphereGeometry(0.3, 22, 16), hide, head, 0, -0.03, 0.55); snout.scale.set(0.9, 0.62, 1.55);
  const nose = mesh(new THREE.SphereGeometry(0.2, 18, 12), mat(HIDE2, 0.55), head, 0, 0.05, 0.86); nose.scale.set(1.05, 0.55, 0.8);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.16, 0.1); head.add(jaw); const chin = mesh(new THREE.SphereGeometry(0.27, 20, 14), mat(BELLY, 0.6), jaw, 0, -0.05, 0.42); chin.scale.set(0.85, 0.4, 1.7); const tongue = mesh(new THREE.SphereGeometry(0.16, 14, 10), mat('#d8455a', 0.5), jaw, 0, 0.04, 0.4); tongue.scale.set(0.8, 0.3, 1.8);
  const eyes = [];
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.035, 8, 8), dark, head, s * 0.09, 0.12, 1.0);
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.ConeGeometry(0.035, 0.13, 6), horn, head, s * (0.2 - i * 0.022), -0.19, 0.5 + i * 0.13); t.rotation.x = Math.PI; if (i < 3) mesh(new THREE.ConeGeometry(0.028, 0.1, 6), horn, jaw, s * 0.17, 0.05, 0.42 + i * 0.14); }
    const h = new THREE.CatmullRomCurve3([V(s * 0.2, 0.24, -0.1), V(s * 0.36, 0.55, -0.38), V(s * 0.5, 0.55, -0.8), V(s * 0.56, 0.24, -0.98), V(s * 0.6, 0.02, -0.8)]);
    for (let i = 0; i < 12; i++) { const a = h.getPoint(i / 12), b = h.getPoint((i + 1) / 12), m = limb(0.12 - i * 0.0085, 0.115 - i * 0.0085, horn, head); stretch(m, a, b); m.scale.y *= 1.12; }
    for (let i = 0; i < 3; i++) { const f = mesh(new THREE.ConeGeometry(0.1, 0.5 - i * 0.09, 4), fin, head, s * 0.42, -0.02 - i * 0.14, -0.18); f.scale.z = 0.35; f.rotation.set(-1.2, 0, -s * 0.8); }
    const eye = new THREE.Group(); eye.position.set(s * 0.3, 0.11, 0.24); eye.rotation.y = s * 0.85; head.add(eye);
    const white = mesh(new THREE.SphereGeometry(0.13, 18, 14), mat('#ffd34a', 0.25, 0, { emissive: '#ff9d1e', emissiveIntensity: 0.45 }), eye), pupil = mesh(new THREE.SphereGeometry(0.075, 16, 12), mat('#170d10', 0.15), eye, 0, 0, 0.085), shine = mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), eye, 0.03, 0.045, 0.15), lid = mesh(new THREE.SphereGeometry(0.147, 18, 12, 0, 6.283, 0, 1.57), hide, eye);
    eyes.push({ white, pupil, shine, lid, s });
  }
  const throat = new THREE.PointLight('#ff8a2a', 0, 9, 1.6); throat.position.set(0, -0.1, 1.1); head.add(throat);
  const collar = mesh(new THREE.TorusGeometry(0.5, 0.1, 12, 28), mat('#5d6570', 0.4, 0.8), g);
  // Legs: front pair, then back pair
  const legs = []; for (const [s, z] of [[-1, 0.95], [1, 0.95], [-1, -1.15], [1, -1.15]]) {
    const back = z < 0, L = { s, z, back, u: limb(0.3, 0.2, hide, g), f: limb(0.19, 0.14, hide, g), th: mesh(new THREE.SphereGeometry(back ? 0.52 : 0.42, 18, 14), hide, g), k: mesh(new THREE.SphereGeometry(0.205, 14, 12), hide, g), foot: new THREE.Group() }; g.add(L.foot);
    const p = mesh(new THREE.SphereGeometry(0.25, 16, 12), hide, L.foot, 0, 0.02, 0.08); p.scale.set(1, 0.55, 1.35); for (let i = -1; i < 2; i++) { const c = mesh(new THREE.ConeGeometry(0.06, 0.24, 8), horn, L.foot, i * 0.15, -0.03, 0.42); c.rotation.x = 1.45; } legs.push(L);
  }
  // Wings: shoulder, elbow, wrist, three finger tips, then where the skin meets the body
  const SHAPE = {
    fold: [[0.75, 0.35, -1.1], [0.85, 1.0, 0.15], [0.95, -0.2, -3.1], [0.95, -0.5, -2.6], [0.9, -0.6, -2.0], [0.25, -0.35, -1.6]],
    up: [[1.4, 1.7, -0.1], [3.0, 2.9, 0.5], [5.4, 4.0, -0.7], [4.9, 2.5, -2.1], [3.3, 1.2, -2.7], [0.3, -0.3, -1.9]],
    down: [[1.6, -0.1, 0.2], [3.4, -0.7, 0.9], [5.2, -2.5, 0.1], [4.6, -2.4, -1.7], [3.2, -1.7, -2.4], [0.3, -0.4, -1.9]],
    cover: [[1.5, 0.5, 0.9], [1.5, 1.0, 2.4], [0.1, -0.3, 3.5], [0.2, -1.9, 3.1], [1.0, -2.1, 2.2], [0.5, -0.5, -1.0]]
  };
  const wings = [-1, 1].map(s => {
    const wg = new THREE.BufferGeometry(), wp = new Float32Array(7 * 3); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setIndex([0, 1, 6, 1, 5, 6, 1, 2, 5, 2, 4, 5, 2, 3, 4]);
    const m = mesh(wg, fin, g); m.frustumCulled = false; const bones = [[0, 1, 0.13], [1, 2, 0.1], [2, 3, 0.055], [2, 4, 0.05], [2, 5, 0.05]].map(([a, b, r]) => ({ a, b, m: limb(r, r * 0.55, dark, g) })), claw = mesh(new THREE.ConeGeometry(0.07, 0.35, 8), horn, g);
    return { s, wg, bones, claw };
  });
  const mats = [skinMat, hide, fin, dark]; const st = { hx: 0, hy: 3.5, hz: 2.9, pitch: 0, jaw: 0, low: 0, up: 0, down: 0, cover: 0, tuck: 0, tail: 0, lid: 0.35, big: 0 };

  function want(d, time, trust, bond) {
    const t = d.t, wave = Math.sin(time / 26), p = { hx: 0, hy: 3.45 + wave * 0.07, hz: 2.75, pitch: 0.15, jaw: 0.04, low: wave * 0.03, up: 0.06, down: 0, cover: 0, tuck: 0, tail: 0, lid: 0.35, big: 0, k: 0.18 };
    if (bond) { const u = trust / 100; p.hy -= u * 1.0; p.hz += u * 0.3; p.lid = lerp(0.3, 0, u * 2); p.big = clamp(u * 2 - 0.4, 0, 1); }
    const a = RULES[d.state], k = a ? t - a.start : 0;
    if (d.state === 'bite') { if (k < -3) Object.assign(p, { hy: 3.9, hz: 1.7, jaw: 0.55, up: 0.25, pitch: 0.1 }); else if (k < 9) Object.assign(p, { hy: 1.25, hz: 4.1, jaw: k < 2 ? 0.6 : 0.02, pitch: 0.15, low: 0.2, k: 0.55 }); }
    else if (d.state === 'fire') { if (k < 0) Object.assign(p, { hy: 4.1, hz: 1.5, jaw: 0.12, up: 0.6, pitch: -0.35 }); else if (k < a.active) Object.assign(p, { hy: 2.5, hz: 3.4, jaw: 0.65, up: 0.45, pitch: 0.28, low: 0.12, k: 0.4 }); }
    else if (d.state === 'gust') { Object.assign(p, { hy: 3.7, hz: 2.2, k: 0.35 }); if (k < 0) p.up = 1; else if (k < 16) { p.down = 1; p.up = 0; } }
    else if (d.state === 'tail') { p.tail = k < 0 ? -1.1 : k < 14 ? lerp(-1.1, 1.6, k / 8) : 0; p.tail = Math.min(1.6, p.tail); p.low = 0.15; p.up = 0.25; p.k = k < 0 ? 0.15 : 0.5; p.hx = p.tail * 0.5; }
    else if (d.state === 'guard') Object.assign(p, { cover: 1, hy: 2.4, hz: 2.2, low: 0.2, k: 0.4 });
    else if (d.state === 'leap') { const f = Math.sin(t / 5); Object.assign(p, { up: Math.max(0, f), down: Math.max(0, -f), tuck: 1, k: 0.4 }); }
    else if (d.state === 'stun') Object.assign(p, { hy: 2.1 + wave * 0.1, hz: 3.1, hx: Math.sin(t / 9) * 0.35, jaw: 0.3, low: 0.2, lid: 0.8 });
    else if (d.state === 'sleep') Object.assign(p, { hy: 0.42 + wave * 0.04, hz: 3.7, hx: 0.5, pitch: 0.05, jaw: 0, low: 0.95 + wave * 0.05, down: 0.1, lid: 1, k: 0.2 });
    else if (d.state === 'down') Object.assign(p, { hy: 0.42, hz: 3.9, pitch: 0.05, jaw: 0, low: 0.95, down: 0.35, up: 0.1, lid: t > 175 ? 0.15 : 1, big: 1, k: 0.09 });
    else if (d.state === 'calm') Object.assign(p, { hy: 1.55 + wave * 0.05, hz: 2.55, pitch: 0.1, low: 0.3, lid: t > 30 && t < 110 ? 1 : 0, big: 1, tail: Math.sin(time / 12) * 0.35, k: 0.08 });
    else if (d.state === 'fly') { const f = Math.sin(time / 11); Object.assign(p, { up: Math.max(0, f), down: Math.max(0, -f), tuck: 1, hy: 2.9 - f * 0.1, hz: 3.4, low: f * 0.18, lid: 0, big: 1, k: 0.5 }); }
    return p;
  }
  function update(d, time, trust, bond, chained, flash) {
    const p = want(d, time, trust, bond); for (const k in st) st[k] += (p[k] - st[k]) * p.k;
    const y = 1.72 - st.low, fly = st.tuck, sway = (u, amt) => Math.sin(time / 17 - u * 1.6) * amt + st.tail * u * u * 2.4;
    const T = curve.points, Hd = V(st.hx, st.hy, st.hz);
    T[0].set(sway(1.35, 0.55), lerp(0.42, 1.3, fly) + 0.15 * Math.sin(time / 21), -5.6 + Math.abs(st.tail) * 1.4); T[1].set(sway(1.0, 0.4), lerp(0.45, 1.4, fly), -4.2 + Math.abs(st.tail) * 0.6); T[2].set(sway(0.5, 0.15), y * 0.72, -2.7);
    T[3].set(0, y + 0.02, -1.3); T[4].set(0, y, 0); T[5].set(0, y + 0.18, 1.1); T[6].set(st.hx * 0.3, lerp(y + 0.18, st.hy, 0.52) + 0.08, lerp(1.1, st.hz, 0.5) + 0.32); T[7].set(st.hx * 0.8, st.hy - 0.1, st.hz - 0.42); T[8].set(st.hx, st.hy, st.hz + 0.02);
    const F = V(0, 0, 0), S = V(0, 0, 0), U = V(0, 0, 0), P = V(0, 0, 0); let n = 0, sp = 0;
    for (let r = 0; r <= RINGS; r++) {
      const u = r / RINGS, q = u * (RAD.length - 1), i = Math.min(RAD.length - 2, Math.floor(q)), f = q - i, sm = f * f * (3 - 2 * f), rad = lerp(RAD[i], RAD[i + 1], sm);
      curve.getPoint(u, P); curve.getTangent(u, F); S.crossVectors(UP, F).normalize(); U.crossVectors(F, S);
      for (let s = 0; s <= SEG; s++) { const a = s / SEG * 6.283, x = Math.sin(a) * rad * 0.92, h = Math.cos(a) * rad; pos[n++] = P.x + S.x * x + U.x * h; pos[n++] = P.y + S.y * x + U.y * h; pos[n++] = P.z + S.z * x + U.z * h; }
      if (r > 2 && r < RINGS - 3 && r % 2 === 1 && sp < spikes.length) { const k = spikes[sp++], big = 0.55 + rad * 0.75; k.position.copy(P).addScaledVector(U, rad + 0.1 * big); k.quaternion.setFromUnitVectors(UP, tmp.copy(U).addScaledVector(F, -0.7).normalize()); k.scale.set(0.5 * big, big, big); }
      if (r === 0) { leaf.position.copy(P); leaf.rotation.set(-0.1, Math.atan2(F.x, F.z), 0); }
      if (r === 49) { collar.position.copy(P); collar.quaternion.setFromUnitVectors(V(0, 0, 1), F); collar.visible = chained; collar.scale.setScalar(rad / 0.46); }
    }
    while (sp < spikes.length) spikes[sp++].visible = false;
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    head.position.copy(Hd); head.rotation.set(st.pitch, st.hx * 0.35, 0); jaw.rotation.x = st.jaw;
    const blink = time % 210 < 7 ? 1 : 0;
    for (const e of eyes) { const l = Math.max(st.lid, blink), b = st.big; e.lid.rotation.set(lerp(-0.9, 1.35, l), 0, -e.s * 0.35 * (1 - b)); e.pupil.scale.set(lerp(0.42, 1.2, b), lerp(1.15, 1.2, b), 0.75); e.white.scale.setScalar(lerp(1, 1.12, b)); e.pupil.visible = e.shine.visible = l < 0.85; }
    for (const L of legs) {
      const a = V(L.s * 0.62, y - 0.12, L.z), q = d.walk * 0.13 + (L.s > 0 ? Math.PI : 0) + (L.back ? Math.PI : 0), m = d.pace; let b = V(L.s * (0.82 + st.low * 0.35), 0.16 + Math.max(0, Math.cos(q)) * 0.3 * m, L.z + 0.12 + Math.sin(q) * 0.38 * m);
      b.lerp(V(L.s * 0.6, y - 1.05, L.z - 0.75), fly); const k = bend(a, b, 0.86, 0.82, V(L.s * 0.35, 0, L.back ? 1 : -1));
      stretch(L.u, a, k); stretch(L.f, k, b); L.th.position.copy(a); L.th.scale.set(0.75, 1.1, 1); L.k.position.copy(k); L.foot.position.copy(b); L.foot.rotation.x = fly * 0.8;
    }
    for (const w of wings) {
      const root = V(w.s * 0.5, y + 0.72, 0.75), pts = [root], total = st.up + st.down + st.cover, f = Math.max(0, 1 - total), norm = f + total;
      for (let i = 0; i < 6; i++) { const v = [0, 1, 2].map(c => (SHAPE.fold[i][c] * f + SHAPE.up[i][c] * st.up + SHAPE.down[i][c] * st.down + SHAPE.cover[i][c] * st.cover) / norm); pts.push(V(root.x + v[0] * w.s, root.y + v[1], root.z + v[2])); }
      pts.forEach((v, i) => v.toArray(w.wg.attributes.position.array, i * 3)); w.wg.attributes.position.needsUpdate = true; w.wg.computeVertexNormals();
      for (const b of w.bones) stretch(b.m, pts[b.a], pts[b.b]); w.claw.position.copy(pts[2]).add(V(0, 0.15, 0));
    }
    const glow = d.state === 'fire' ? (d.t < RULES.fire.start ? d.t / RULES.fire.start : d.t < RULES.fire.start + RULES.fire.active ? 2 : 0) : 0; throat.intensity = glow * 14;
    for (const m of mats) { m.emissive.set(flash > 1 ? '#ffffff' : '#000000'); m.emissiveIntensity = flash > 1 ? 0.55 : 0; }
    g.updateMatrixWorld(true);
  }
  return { group: g, update, mouth: () => head.localToWorld(V(0, -0.12, 1.1)), collar: () => collar.getWorldPosition(V(0, 0, 0)), aim: () => V(0, -0.22, 1).transformDirection(head.matrixWorld), seat: () => g.localToWorld(V(0, 1.72 - st.low + 0.02, 0.1)), headAt: () => head.getWorldPosition(V(0, 0, 0)) };
}

/* ================= PLACES: the dungeon pit and the open sky ================= */
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function paint(w, h, fn, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function createDungeon() {
  const g = new THREE.Group(), r = rng(91), stone = [];
  const wallTex = paint(1024, 512, (c, w, h) => {
    c.fillStyle = '#4b4654'; c.fillRect(0, 0, w, h);
    for (let y = 0, k = 0; y < h; y += 64, k++) for (let x = -(k % 2) * 60; x < w; x += 128) { const l = 48 + r() * 12; c.fillStyle = `hsl(${262 + r() * 22} 9% ${l}%)`; c.beginPath(); c.roundRect(x + 3, y + 3, 122, 58, 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x + 8, y + 5, 112, 4); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + 8, y + 53, 112, 6); for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},.06)`; c.beginPath(); c.arc(x + 8 + r() * 108, y + 8 + r() * 46, 2 + r() * 7, 0, 7); c.fill(); } if (r() < 0.16) { c.fillStyle = 'rgba(110,150,70,.5)'; c.beginPath(); c.ellipse(x + 60, y + 58, 50, 9, 0, 0, 7); c.fill(); } }
  }, 7, 1.6);
  const floorTex = paint(1024, 1024, (c, w) => { c.fillStyle = '#c3a478'; c.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { c.fillStyle = ['rgba(120,92,60,.16)', 'rgba(255,236,196,.2)', 'rgba(90,66,44,.12)'][i % 3]; c.beginPath(); c.ellipse(r() * w, r() * w, 2 + r() * 12, 1 + r() * 5, r() * 3, 0, 7); c.fill(); } }, 3, 3);
  const wallMat = mat('#ffffff', 0.95, 0, { map: wallTex, side: THREE.BackSide }), trim = mat('#8f879a', 0.9), iron = mat('#4a4f58', 0.5, 0.7), wood = mat('#6e4426', 0.85), darkM = mat('#191420', 1);
  const floor = mesh(new THREE.CircleGeometry(14, 64), mat('#ffffff', 1, 0, { map: floorTex }), g); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const wall = mesh(new THREE.CylinderGeometry(13.2, 13.2, 10, 64, 1, true), wallMat, g, 0, 5, 0); wall.castShadow = false;
  const roof = mesh(new THREE.RingGeometry(8.2, 13.4, 64), mat('#575060', 1, 0, { side: THREE.DoubleSide }), g, 0, 10, 0); roof.rotation.x = Math.PI / 2; roof.castShadow = false;
  const lip = mesh(new THREE.TorusGeometry(8.2, 0.35, 10, 64), trim, g, 0, 10, 0); lip.rotation.x = Math.PI / 2;
  for (const y of [0.25, 6.6]) { const b = mesh(new THREE.TorusGeometry(13.05, 0.3, 8, 64), trim, g, 0, y, 0); b.rotation.x = Math.PI / 2; }
  const torches = [], lights = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.283 + 0.314, x = Math.sin(a), z = Math.cos(a); mesh(new THREE.CylinderGeometry(0.5, 0.56, 10, 16), trim, g, x * 12.7, 5, z * 12.7); mesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), trim, g, x * 12.6, 0.25, z * 12.6).rotation.y = a; mesh(new THREE.BoxGeometry(1.4, 0.45, 1.4), trim, g, x * 12.6, 6.6, z * 12.6).rotation.y = a;
    if (i % 2 === 0) { const t = V(x * 11.9, 3.5, z * 11.9), cup = mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.34, 12), iron, g, t.x, t.y - 0.2, t.z); mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), wood, g, t.x, t.y - 0.7, t.z); cup.castShadow = false; torches.push(t); const l = new THREE.PointLight('#ffa24d', 26, 15, 1.7); l.position.set(x * 11.2, 3.9, z * 11.2); g.add(l); lights.push(l); }
  }
  // Cells and the great gate, set between the pillars
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.283, q = new THREE.Group(); q.position.set(Math.sin(a) * 13.0, 0, Math.cos(a) * 13.0); q.rotation.y = a + Math.PI; g.add(q);
    if (i === 5) { mesh(new THREE.BoxGeometry(5.0, 5.4, 0.4), trim, q, 0, 2.7, 0.05); mesh(new THREE.BoxGeometry(4.2, 4.9, 0.4), wood, q, 0, 2.45, 0.15); for (const y of [0.9, 2.5, 4.1]) { mesh(new THREE.BoxGeometry(4.3, 0.24, 0.1), iron, q, 0, y, 0.4); for (let k = -4; k < 5; k++) mesh(new THREE.SphereGeometry(0.07, 8, 6), trim, q, k * 0.48, y, 0.47); } mesh(new THREE.BoxGeometry(0.05, 4.9, 0.1), darkM, q, 0, 2.45, 0.36); }
    else if (i % 2) { mesh(new THREE.BoxGeometry(3.4, 3.8, 0.3), trim, q, 0, 1.9, 0); mesh(new THREE.BoxGeometry(2.7, 3.3, 0.3), darkM, q, 0, 1.65, 0.05); for (let k = -4; k < 5; k++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.3, 8), iron, q, k * 0.3, 1.65, 0.3); for (const y of [1, 2.4]) mesh(new THREE.BoxGeometry(2.7, 0.09, 0.09), iron, q, 0, y, 0.3); }
    else { const b = mesh(new THREE.PlaneGeometry(1.7, 3.2), mat('#8d2430', 0.9, 0, { side: THREE.DoubleSide }), q, 0, 4.6, 0.35); mesh(new THREE.PlaneGeometry(0.9, 0.9), mat('#f0b84a', 0.7), q, 0, 4.9, 0.37).rotation.z = Math.PI / 4; mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), iron, q, 0, 6.2, 0.35).rotation.z = Math.PI / 2; b.castShadow = false; }
  }
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 11 + r() * 1.4, k = 0.12 + r() * 0.3, m = mesh(new THREE.DodecahedronGeometry(k), trim, g, Math.sin(a) * d, k * 0.4, Math.cos(a) * d); m.rotation.set(r() * 3, r() * 3, 0); stone.push(m); }
  const ring = mesh(new THREE.TorusGeometry(0.3, 0.08, 10, 24), iron, g, 0, 0.12, 0); mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.12, 20), iron, g, 0, 0.05, 0); ring.rotation.y = 0.6;
  const beam = mesh(new THREE.CylinderGeometry(7.9, 8.6, 10, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.035, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), g, 0, 5, 0); beam.castShadow = beam.receiveShadow = false;
  return { group: g, torches, lights };
}
function createSky() {
  const g = new THREE.Group(), r = rng(17), puff = new THREE.SphereGeometry(1, 14, 10), white = mat('#ffffff', 1, 0, { emissive: '#bcd9ea', emissiveIntensity: 0.35 }), clouds = [];
  const dome = mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: paint(8, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); [[0, '#2b8fd0'], [0.38, '#7ccdf0'], [0.5, '#fff0c8'], [0.56, '#ffd9a0'], [1, '#ffd9a0']].forEach(([s, k]) => q.addColorStop(s, k)); c.fillStyle = q; c.fillRect(0, 0, w, h); }, 1, 1) }), g); dome.castShadow = dome.receiveShadow = false;
  const sun = mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#fffbe6', fog: false }), g, -70, 26, 140); sun.castShadow = false;
  const land = mesh(new THREE.CircleGeometry(180, 48), mat('#5b9a5e', 1), g, 0, -32, 0); land.rotation.x = -Math.PI / 2;
  const hills = []; for (let i = 0; i < 46; i++) { const k = 8 + r() * 16, a = r() * 6.283, d = 35 + r() * 130, h = mesh(new THREE.SphereGeometry(k, 18, 10), mat(['#4f8d57', '#6aa863', '#417a50'][i % 3], 1), g, Math.sin(a) * d, -33, Math.cos(a) * d); h.scale.y = 0.45; h.castShadow = false; hills.push(h); }
  const keep = new THREE.Group(), st = mat('#8a8296', 0.9); g.add(keep); keep.position.set(16, -27, -28); mesh(new THREE.CylinderGeometry(6, 7, 12, 24), st, keep); for (const [x, z] of [[-6, 0], [6, 0], [0, 6], [0, -6]]) { mesh(new THREE.CylinderGeometry(1.6, 1.8, 17, 14), st, keep, x, 2, z); mesh(new THREE.ConeGeometry(2.2, 4, 14), mat('#8d2430', 0.8), keep, x, 12.4, z); }
  for (let i = 0; i < 20; i++) { const c = new THREE.Group(); for (let k = 0; k < 6; k++) { const m = mesh(puff, white, c, (k - 2.5) * 1.7 + r(), r() * 0.9, r() * 2); m.scale.setScalar(1.3 + r() * 1.4); m.castShadow = m.receiveShadow = false; } c.position.set((i % 2 ? 1 : -1) * (11 + r() * 44), -12 + r() * 26, -90 + i * 10); c.scale.setScalar(0.7 + r() * 0.9); g.add(c); clouds.push(c); }
  g.visible = false; return { group: g, clouds, hills, keep };
}

/* ================= SOUND: music and effects, all synthesised, no files ===== */
// Songs count in sixteenth notes. A chord is [bass note, ...notes]; a tune is, per bar, a list of [start, note, length]. Notes are MIDI numbers.
const CH = { Dm: [38, 62, 65, 69], Eb: [39, 63, 67, 70], Gm: [43, 62, 67, 70], A: [45, 61, 64, 69], Bb: [34, 62, 65, 70], C: [36, 60, 64, 67], F: [41, 60, 65, 69] };
const FRIEND = [[[0, 69, 6], [6, 72, 6], [12, 70, 4]], [[0, 67, 12]], [[0, 65, 4], [4, 69, 4], [8, 74, 8]], [[0, 72, 4], [4, 70, 12]], [[0, 69, 6], [6, 72, 6], [12, 77, 4]], [[0, 76, 8], [8, 72, 8]], [[0, 74, 6], [6, 72, 2], [8, 70, 4], [12, 69, 4]], [[0, 67, 14]]];
const SONGS = {
  title: { bpm: 84, chords: ['Dm', 'Bb', 'Gm', 'A'], big: 'x.........x.....', harp: [0, 1, 2, 3, 2, 1, 2, 1], pad: 1, tune: [[[0, 62, 6], [6, 65, 2], [8, 69, 8]], [[0, 70, 8], [8, 65, 8]], [[0, 67, 6], [6, 70, 2], [8, 67, 8]], [[0, 64, 8], [8, 61, 8]]], voice: 'horn' },
  guards: { bpm: 124, chords: ['Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'Gm', 'A'], big: 'x..x..x...x..x..', mid: '..x..x..x..x..xx', tick: 'x.x.x.x.x.x.x.x.', bass: 'x..x..x.x..x..x.', pad: 0.5, voice: 'horn',
    tune: [[[0, 62, 3], [3, 65, 3], [6, 69, 4], [10, 67, 2], [12, 65, 4]], [[0, 70, 6], [6, 69, 2], [8, 67, 4], [12, 65, 4]], [[0, 67, 3], [3, 69, 3], [6, 67, 2], [8, 64, 8]], [[0, 62, 12]], [[0, 69, 3], [3, 72, 3], [6, 74, 6], [12, 72, 4]], [[0, 70, 4], [4, 72, 2], [6, 70, 2], [8, 65, 8]], [[0, 67, 4], [4, 70, 4], [8, 69, 4], [12, 67, 4]], [[0, 64, 4], [4, 61, 4], [8, 69, 8]]] },
  boss: { bpm: 142, chords: ['Dm', 'Eb', 'Dm', 'C', 'Bb', 'Gm', 'A', 'A'], big: 'x.x...x.x.x...xx', mid: '....x..x....x.xx', tick: 'xxx.xxx.xxx.xxx.', bass: 'x.xx.xx.x.xx.xx.', pad: 0.8, voice: 'horn', stab: 'x.....x.........',
    tune: [[[0, 74, 6], [6, 73, 2], [8, 74, 8]], [[0, 75, 6], [6, 74, 2], [8, 70, 8]], [[0, 69, 4], [4, 74, 4], [8, 77, 8]], [[0, 76, 6], [6, 74, 2], [8, 72, 8]], [[0, 74, 4], [4, 70, 4], [8, 77, 6], [14, 74, 2]], [[0, 70, 8], [8, 67, 8]], [[0, 69, 6], [6, 70, 2], [8, 73, 8]], [[0, 76, 8], [8, 73, 8]]] },
  bond: { bpm: 78, chords: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'], harp: [0, 1, 2, 3, 2, 3, 2, 1], pad: 1, voice: 'flute', tune: FRIEND },
  win: { bpm: 112, chords: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'], big: 'x.....x.x.......', mid: '....x.......x.xx', tick: 'x.x.x.x.x.x.x.x.', harp: [0, 1, 2, 3, 2, 3, 2, 1], bass: 'x.....x.x.....x.', pad: 1, voice: 'both', tune: FRIEND },
  hush: { bpm: 60, chords: ['Dm', 'Bb', 'Gm', 'A'], pad: 1 }
};
function createSound(on, withMusic = true) {
  let ac, noise, master, fx, songs, room, dest, song = null, mood = '', step = 0, nextAt = 0, force = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const api = {
    on,
    wake() {
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, press = ac.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 5; press.connect(ac.destination);
          master = gain(api.on ? 0.68 : 0, press); fx = gain(1.7, master); songs = gain(0.34, master);
          noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          // A stone hall: two seconds of fading echo
          room = ac.createConvolver(); const tail = ac.createBuffer(2, ac.sampleRate * 2, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = tail.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } room.buffer = tail; room.connect(gain(0.3, master));
          const fxEcho = gain(0.2, room), songEcho = gain(0.35, room); fx.connect(fxEcho); songs.connect(songEcho); dest = fx;
        }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
      } catch (e) { ac = null; }
    },
    toggle() { api.on = !api.on; api.wake(); if (ac) master.gain.setTargetAtTime(api.on ? 0.68 : 0, ac.currentTime, 0.03); return api.on; },
    close() { if (ac && ac.close) ac.close().catch(() => {}); ac = null; }
  };
  const env = (out, vol, len, t, attack = 0.003) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(len, attack + 0.02)); g.connect(out); return g; };
  function osc(out, type, f0, f1, len, vol, t, attack) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(env(out, vol, len, t, attack)); o.start(t); o.stop(t + len + 0.05); return o; }
  function air(out, type, f0, f1, q, len, vol, t, attack) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = noise; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); if (f1 !== f0) b.frequency.exponentialRampToValueAtTime(f1, t + len); n.connect(b); b.connect(env(out, vol, len, t, attack)); n.start(t, Math.random()); n.stop(t + len + 0.05); }

  /* ----- effects ----- */
  const tone = (f0, f1, len, vol, type = 'sine', at = 0, attack) => osc(dest, type, f0, f1, len, vol, ac.currentTime + at, attack);
  const hiss = (f0, f1, len, vol, at = 0, attack, q = 0.8, type = 'bandpass') => air(dest, type, f0, f1, q, len, vol, ac.currentTime + at, attack);
  const clang = (f, len, vol, at = 0) => { [1, 2.32, 3.86, 5.41].forEach((m, i) => tone(f * m, f * m * 0.995, len / (1 + i * 0.5), vol / (1 + i), 'triangle', at)); hiss(5200, 3000, 0.05, vol * 1.2, at); };
  const thud = (f, len, vol, at = 0) => { tone(f, f * 0.38, len, vol, 'sine', at); hiss(320, 120, len * 0.7, vol * 0.7, at, 0.003, 0.7, 'lowpass'); };
  const growl = (f0, f1, len, vol, at = 0) => { const t = ac.currentTime + at, l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 3; l.frequency.setValueAtTime(350, t); l.frequency.linearRampToValueAtTime(1300, t + len * 0.35); l.frequency.linearRampToValueAtTime(220, t + len); l.connect(dest); for (const k of [1, 1.03, 0.5]) { const o = osc(l, 'sawtooth', f0 * k, f1 * k, len, vol * 0.5, t, len * 0.15), w = ac.createOscillator(), a = ac.createGain(); w.frequency.value = 24 + k * 5; a.gain.value = f0 * 0.16; w.connect(a); a.connect(o.frequency); w.start(t); w.stop(t + len); } hiss(420, 200, len, vol * 0.8, at, len * 0.2); };
  const grunt = (f, len, vol) => { const t = ac.currentTime; for (const [q, v] of [[620, 1], [1150, 0.5]]) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = 5; b.connect(dest); osc(b, 'sawtooth', f, f * 0.62, len, vol * v * 2, t, 0.02); } };
  const notes = (list, gap, len, vol, type = 'triangle') => list.forEach((n, i) => tone(hz(n), hz(n), len, vol, type, i * gap, 0.01));
  const S = {
    start: () => { clang(520, 0.7, 0.16); thud(110, 0.4, 0.6); }, fight: () => { thud(95, 0.6, 0.9); clang(300, 1.4, 0.16); },
    swing: e => { hiss(e.heavy ? 900 : 700, e.heavy ? 3200 : 2400, 0.16, 0.34, 0, 0.05, 1.4); if (e.who !== 'hero') grunt(120, 0.16, 0.2); },
    hit: e => { hiss(2600, 500, 0.11, 0.9); thud(e.heavy ? 150 : 190, e.heavy ? 0.26 : 0.17, e.heavy ? 1.2 : 0.9); if (e.who !== 'dragon') { clang(760 + Math.random() * 200, 0.22, 0.09); grunt(140 + Math.random() * 30, 0.17, 0.22); } else if (e.heavy) growl(130, 90, 0.35, 0.3); },
    beaten: () => { grunt(150, 0.55, 0.4); thud(120, 0.3, 0.7, 0.32); clang(430, 0.6, 0.1, 0.38); }, poof: () => hiss(900, 300, 0.4, 0.3, 0, 0.1),
    hurt: () => { thud(140, 0.28, 0.9); hiss(1500, 300, 0.12, 0.5); grunt(185, 0.24, 0.32); }, burn: () => hiss(2400, 900, 0.14, 0.22),
    block: e => { if (e.soft) hiss(1200, 600, 0.12, 0.25); else { thud(180, 0.14, 0.6); clang(560 + Math.random() * 120, 0.4, 0.17); } },
    parry: () => { clang(1050, 1.1, 0.26); clang(1580, 0.9, 0.12, 0.03); thud(160, 0.2, 0.6); }, break: () => { thud(130, 0.4, 0.9); clang(300, 0.7, 0.24); hiss(900, 200, 0.35, 0.5); },
    jump: () => { hiss(500, 1300, 0.16, 0.22, 0, 0.04); grunt(210, 0.1, 0.12); }, land: e => (e.who === 'dragon' ? (thud(75, 0.7, 1.2), hiss(260, 90, 0.7, 0.8, 0, 0.01, 0.6, 'lowpass')) : thud(130, 0.12, 0.35)), dodge: () => { hiss(600, 1500, 0.24, 0.26, 0, 0.08); thud(110, 0.1, 0.25, 0.2); },
    step: e => { thud(e.big ? 70 : 125 + Math.random() * 25, e.big ? 0.22 : 0.06, e.big ? 0.4 : 0.12); hiss(e.big ? 500 : 1500, 500, 0.05, e.big ? 0.08 : 0.06); }, chain: () => clang(1500 + Math.random() * 900, 0.12, 0.025), tired: () => grunt(130, 0.28, 0.12), heart: () => { thud(62, 0.16, 0.7); thud(56, 0.18, 0.5, 0.2); },
    ready: e => { if (e.move === 'fire') hiss(300, 2200, 0.62, 0.4, 0, 0.5); else if (e.move !== 'club') growl(85, 130, 0.3, 0.26); }, bite: () => { growl(170, 90, 0.26, 0.5); thud(260, 0.07, 0.6, 0.05); hiss(3000, 1500, 0.04, 0.5, 0.05); },
    fire: () => { hiss(300, 900, 0.9, 1.1, 0, 0.08, 0.4, 'lowpass'); hiss(1300, 700, 0.85, 0.4, 0, 0.1, 0.5); growl(75, 60, 0.8, 0.3); }, gust: () => { hiss(250, 900, 0.55, 0.9, 0, 0.16, 0.7); thud(85, 0.3, 0.5); }, flap: () => { hiss(180, 520, 0.4, 0.75, 0, 0.14, 0.7); thud(75, 0.25, 0.35, 0.1); }, tail: () => { hiss(260, 1400, 0.32, 0.7, 0, 0.12, 1); thud(90, 0.3, 0.5, 0.12); },
    wake: () => growl(60, 110, 1, 0.5), roar: () => { growl(140, 58, 1.7, 0.5); growl(215, 75, 1.4, 0.22, 0.06); hiss(700, 220, 1.6, 0.35, 0, 0.2); }, snore: () => { hiss(160, 240, 1.1, 0.24, 0, 0.6, 1.5); tone(52, 46, 0.9, 0.14, 'triangle', 0, 0.4); }, purr: () => growl(48, 44, 0.7, 0.16),
    fall: () => { grunt(170, 0.6, 0.3); thud(90, 0.5, 0.6, 0.4); clang(380, 0.8, 0.12, 0.5); }, surrender: () => { growl(110, 40, 1.8, 0.4); thud(60, 0.9, 0.7, 0.45); }, bond: () => notes([65, 69, 72], 0.14, 0.7, 0.14),
    soothe: () => { S.purr(); notes([77, 81], 0.1, 0.5, 0.05, 'sine'); }, trust: () => notes([72, 77, 81], 0.08, 0.45, 0.12), tamed: () => { notes([65, 69, 72, 77, 81, 84], 0.11, 1.1, 0.13); growl(90, 120, 0.7, 0.2, 0.3); },
    snap: () => { clang(620, 1.2, 0.34); clang(900, 0.8, 0.2, 0.06); hiss(4000, 900, 0.25, 0.6); for (let i = 0; i < 6; i++) clang(1200 + i * 130, 0.15, 0.06, 0.2 + i * 0.07); }, sky: () => hiss(400, 1400, 1.8, 0.4, 0, 0.8, 0.5), wind: () => hiss(300 + Math.random() * 200, 600, 2.6, 0.12, 0, 1.2, 0.6), ember: () => hiss(2500 + Math.random() * 2500, 1800, 0.02, 0.07)
  };
  api.play = (e, pan = 0) => { if (!api.on || !ac || !S[e.type]) return; try { dest = fx; if (pan && ac.createStereoPanner) { dest = ac.createStereoPanner(); dest.pan.value = clamp(pan, -0.8, 0.8); dest.connect(fx); } S[e.type](e); } catch (err) { /* sound is optional */ } dest = fx; };

  /* ----- instruments ----- */
  const I = {
    big: (o, t, v) => { osc(o, 'sine', 105, 42, 0.42, 0.95 * v, t); air(o, 'lowpass', 500, 120, 0.7, 0.12, 0.6 * v, t); }, mid: (o, t, v) => { osc(o, 'sine', 210, 95, 0.2, 0.42 * v, t); air(o, 'bandpass', 900, 400, 0.8, 0.07, 0.25 * v, t); }, tick: (o, t, v) => air(o, 'highpass', 6500, 6500, 0.7, 0.04, 0.09 * v, t),
    bass: (o, t, n, len) => { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 320; l.connect(o); osc(l, 'sawtooth', hz(n), hz(n), len, 0.34, t, 0.01); osc(o, 'sine', hz(n), hz(n), len, 0.24, t, 0.01); },
    harp: (o, t, n) => { osc(o, 'triangle', hz(n), hz(n), 0.9, 0.17, t); osc(o, 'sine', hz(n + 12), hz(n + 12), 0.4, 0.05, t); },
    pad: (o, t, list, len, v) => { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 750; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + len * 0.25); g.gain.setValueAtTime(v, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.12); l.connect(g); g.connect(o); for (const n of list) for (const c of [-6, 6]) { const w = ac.createOscillator(); w.type = 'sawtooth'; w.frequency.value = hz(n); w.detune.value = c; const a = ac.createGain(); a.gain.value = 0.045; w.connect(a); a.connect(l); w.start(t); w.stop(t + len * 1.15); } },
    horn: (o, t, n, len, v = 1) => { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 1; l.frequency.setValueAtTime(400, t); l.frequency.linearRampToValueAtTime(1700, t + 0.07); l.frequency.linearRampToValueAtTime(900, t + len); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * v, t + 0.04); g.gain.setValueAtTime(0.11 * v, t + len * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.06); l.connect(g); g.connect(o); for (const [k, c] of [[0, -5], [0, 5], [-12, 0]]) { const w = ac.createOscillator(); w.type = 'sawtooth'; w.frequency.value = hz(n + k); w.detune.value = c; w.connect(l); w.start(t); w.stop(t + len + 0.1); } },
    flute: (o, t, n, len, v = 1) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.09); g.gain.setValueAtTime(0.17 * v, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.12); g.connect(o); const w = ac.createOscillator(), h = ac.createOscillator(), hg = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain(); w.type = 'sine'; h.type = 'triangle'; hg.gain.value = 0.25; w.frequency.value = hz(n); h.frequency.value = hz(n + 12); vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz(n) * 0.008, t + 0.4); vib.connect(vg); vg.connect(w.frequency); w.connect(g); h.connect(hg); hg.connect(g); for (const q of [w, h, vib]) { q.start(t); q.stop(t + len + 0.15); } }
  };
  function playStep(s, o, n, t, sec) {
    const i = n % 16, bar = Math.floor(n / 16), chord = CH[s.chords[bar % s.chords.length]], pass = Math.floor(bar / s.chords.length), hitAt = k => s[k] && s[k][i] === 'x';
    if (hitAt('big')) I.big(o, t, i === 0 ? 1 : 0.75); if (hitAt('mid')) I.mid(o, t, 0.6 + force * 0.4); if (hitAt('tick') && (force > 0.4 || i % 4 === 0)) I.tick(o, t, i % 4 ? 0.7 : 1);
    if (hitAt('bass')) I.bass(o, t, chord[0], sec * 1.8); if (hitAt('stab') && bar % 2 === 0) for (const c of chord.slice(1)) I.horn(o, t, c - 12, sec * 1.6, 0.55);
    if (s.harp && i % 2 === 0) I.harp(o, t, chord[1 + s.harp[i / 2] % 3] + (s.harp[i / 2] === 3 ? 12 : 0)); if (s.pad && i === 0) I.pad(o, t, [chord[0] + 12, ...chord.slice(1)], sec * 16, s.pad);
    // The tune rests on every other pass in a long fight, so it stays fresh.
    const sing = s.tune && (s === SONGS.win || s === SONGS.title || (s === SONGS.bond ? force > 0.12 : pass % 2 === (s === SONGS.boss && force > 0.5 ? pass % 2 : 0)));
    if (sing) for (const [at, note, len] of s.tune[bar % s.tune.length]) if (at === i) { if (s.voice !== 'flute') I.horn(o, t, note, len * sec * 0.92); if (s.voice !== 'horn') I.flute(o, t, note + (s.voice === 'both' ? 12 : 0), len * sec * 0.95, s.voice === 'both' ? 0.5 : 1); }
  }
  // Call often with the mood wanted now; ahead is how many seconds of music to line up.
  api.music = (want, intensity = 0, quiet = false, ahead = 0.3) => {
    if (!ac || !withMusic) return; force = intensity;
    try {
      const now = ac.currentTime;
      if (want !== mood) { mood = want; if (song) { const old = song; old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => old.disconnect(), 4000); } song = null; if (SONGS[want]) { song = ac.createGain(); song.gain.value = 1; song.connect(songs); step = 0; nextAt = now + 0.12; } }
      songs.gain.setTargetAtTime(quiet ? 0.1 : 0.34, now, 0.15); if (!song) return;
      const s = SONGS[mood], sec = 15 / s.bpm; if (nextAt < now) nextAt = now + 0.05;
      while (nextAt < now + ahead) { if (api.on) playStep(s, song, step, nextAt, sec); step++; nextAt += sec; }
    } catch (e) { /* music is optional */ }
  };
  return api;
}

/* ================= CONTROLS ================================================ */
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyC: 'block', KeyQ: 'block', KeyZ: 'slash', KeyX: 'heavy', KeyE: 'dodge', Space: 'jump' }; // a click also attacks
const TAKE = END.snap + 16; // when the gladiator takes the sword back
const LEVEL = 'Level 2'; // this game's place in the main game, shown as play starts
const LEGEND = [['WASD', '← ↑ ↓ →', 'Move'], ['Z', 'or click', 'Slash'], ['X', 'Thrust'], ['C', 'Shield'], ['E', 'Roll'], ['Space', 'Jump']];
const CSS = `
.gd3{position:relative;width:100%;height:100%;min-height:300px;overflow:hidden;background:#2b2633;color:#fff;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.gd3 *{box-sizing:border-box;margin:0}
.gd3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block;outline:0;touch-action:none}
.gd3 .hud{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .4s}
.gd3 .hud>div{position:absolute;left:20px;bottom:64px;width:min(320px,60%)}.gd3 .hud>div+div{left:50%;top:14px;bottom:auto;width:min(820px,86%);transform:translateX(-50%);text-align:center}
.gd3 .hud>div+div b{font-size:26px;font-weight:800}.gd3 .hud>div+div .bar:not(.thin){height:22px}
.gd3 .hud b{font-size:18px;text-shadow:0 1px 6px #000}
.gd3 .bar{height:16px;margin-top:4px;background:#1c1420cc;border-radius:8px;overflow:hidden}.gd3 .thin{height:6px;margin-top:5px}
.gd3 .bar i{display:block;height:100%;border-radius:8px;background:#5cc4f2}.gd3 .thin i{background:#00e5ff}
.gd3 .hud>div+div i{background:#e2553c}.gd3 .hud>div+div .thin i{background:#f0a03c}.gd3 .hud.bond>div+div .bar:not(.thin) i{background:#ff9db4}
.gd3 .say{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);width:max-content;max-width:min(640px,92%);padding:12px 22px;text-align:center;font-size:22px;line-height:1.3;background:#17111cd9;border-radius:10px;pointer-events:none}
.gd3 .say:empty{display:none}
.gd3 .big{position:absolute;left:0;right:0;top:16%;padding:0 12px;text-align:center;pointer-events:none;text-shadow:0 3px 22px #000c}
.gd3 .big h1{font-size:clamp(38px,8.5vw,92px);line-height:1;color:#00e5ff;font-weight:800}.gd3 .big p{margin-top:8px;font-size:clamp(18px,2.6vw,28px)}
.gd3 .go{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);min-height:52px;padding:10px 34px;border:0;border-radius:10px;font:inherit;font-size:22px;font-weight:700;color:#06222b;background:#00e5ff;cursor:pointer}
.gd3 .go:focus-visible{outline:3px solid #fff}.gd3 [hidden]{display:none}
.gd3 .keys{position:absolute;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 20px;padding:12px;font-size:16px;background:#17111ccc;pointer-events:none}
.gd3 .keys span{white-space:nowrap}.gd3 kbd{display:inline-block;min-width:26px;padding:1px 7px;margin-right:5px;text-align:center;font:inherit;font-weight:700;color:#06222b;background:#00e5ff;border-radius:5px}
.gd3 .pad{display:none;position:absolute;left:0;right:0;bottom:0;justify-content:space-between;align-items:flex-end;padding:14px;pointer-events:none}
.gd3 .pad div{display:grid;gap:8px;grid-template-columns:repeat(3,54px)}.gd3 .pad button{pointer-events:auto;height:54px;padding:0;border:0;border-radius:14px;font:inherit;font-size:14px;font-weight:700;color:#06222b;background:#00e5ffc9;touch-action:none}
.gd3 .pad button.on{background:#fff}.gd3 .pad .up{grid-column:2}.gd3 .pad .left{grid-column:1}
.gd3 .num{position:absolute;left:0;top:0;font-size:26px;font-weight:800;text-shadow:0 2px 6px #000;pointer-events:none;white-space:nowrap}
.gd3 .corner{position:absolute;right:14px;top:14px;display:flex;gap:8px}.gd3 .full{min-height:44px;padding:6px 14px;border:0;border-radius:8px;font:inherit;font-size:15px;color:#fff;background:#17111ccc;cursor:pointer}.gd3 .full:focus-visible{outline:3px solid #00e5ff}
.gd3.touch .hud>div:first-child{top:92px;bottom:auto;left:7%}.gd3.touch .keys{display:none}.gd3.touch .pad{display:flex}.gd3.touch .say,.gd3.touch .go{bottom:200px}
@media(max-width:1240px){.gd3 .corner{top:auto;bottom:62px}}
@media(max-width:600px){.gd3 .corner{bottom:auto;top:150px}.gd3 .say{font-size:18px}}`;

/* ================= GAME ==================================================== */
function mount(host, options) {
  const o = Object.assign({ difficulty: 'normal', sound: true, music: true, autostart: false, escapeScene: true, fullscreen: true, manual: false }, options);
  const make = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.append(e); return e; };
  const el = make('div', 'gd3', host), style = make('style', '', el); style.textContent = CSS;
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { make('p', 'say', el, 'This game needs 3D graphics (WebGL), which this browser has turned off.'); return { element: el, destroy() { el.remove(); } }; }
  const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute('aria-label', 'Dungeon arena'); el.append(cv);
  const coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); if (coarse) el.classList.add('touch');
  const hud = make('div', 'hud', el), bars = ['Gladiator', 'Dragon'].map(n => { const d = make('div', '', hud), name = make('b', '', d, n), hp = make('i', '', make('div', 'bar', d)), st = make('i', '', make('div', 'bar thin', d)); return { name, hp, st }; });
  const big = make('div', 'big', el), h1 = make('h1', '', big), sub = make('p', '', big), say = make('div', 'say', el), keysBar = make('div', 'keys', el), goBtn = make('button', 'go', el); goBtn.type = 'button';
  for (const row of LEGEND) { const s = make('span', '', keysBar); row.slice(0, -1).forEach(k => make('kbd', '', s, k)); s.append(row[row.length - 1]); }
  const off = [], listen = (t, ev, fn, op) => { t.addEventListener(ev, fn, op); off.push(() => t.removeEventListener(ev, fn, op)); };
  const keys = {}, touch = {}, sound = createSound(!!o.sound, !!o.music);
  const pad = make('div', 'pad', el); let slashButton;
  for (const set of [[['up', '▲'], ['left', '◀'], ['down', '▼'], ['right', '▶']], [['heavy', 'Thrust'], ['jump', 'Jump'], ['dodge', 'Roll'], ['block', 'Block'], ['slash', 'Slash']]]) {
    const box = make('div', '', pad);
    for (const [a, label] of set) {
      const k = make('button', a, box, label); k.type = 'button'; if (a === 'slash') { slashButton = k; k.style.gridColumn = 'span 2'; } if (set.length === 4) k.setAttribute('aria-label', 'Move ' + a);
      const hold = v => ev => { ev.preventDefault(); touch[a] = v; k.classList.toggle('on', v); if (v) { sound.wake(); press(a); } };
      listen(k, 'pointerdown', hold(true)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) listen(k, ev, hold(false)); listen(k, 'contextmenu', ev => ev.preventDefault());
    }
  }

  const corner = make('div', 'corner', el), muteBtn = make('button', 'full', corner, sound.on ? 'Sound on' : 'Sound off'); muteBtn.type = 'button';
  const flipSound = () => { muteBtn.textContent = sound.toggle() ? 'Sound on' : 'Sound off'; };
  listen(muteBtn, 'click', () => { flipSound(); cv.focus({ preventScroll: true }); });
  // Fullscreen is asked for on Play. Some frames refuse it, and the game then simply fills its box.
  const fsNow = () => document.fullscreenElement === el, canFull = !!el.requestFullscreen && document.fullscreenEnabled !== false;
  const goFull = v => { try { const r = v ? el.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* refused */ } };
  const fullBtn = make('button', 'full', corner, 'Full screen'); fullBtn.type = 'button'; fullBtn.hidden = !canFull;
  listen(fullBtn, 'click', () => { goFull(!fsNow()); cv.focus({ preventScroll: true }); });
  listen(document, 'fullscreenchange', () => { fullBtn.textContent = fsNow() ? 'Exit full screen' : 'Full screen'; if (!fsNow()) setPaused(true); });

  /* ----- scene ----- */
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 420), dungeon = createDungeon(), sky = createSky(), hero = createFighter(HERO), dragon = createDragon(), jailers = [0, 1, 2].map(createWarrior);
  dragon.group.scale.setScalar(1.2); // it is the boss
  scene.add(dungeon.group, sky.group, hero.group, dragon.group, ...jailers.map(j => j.group)); const fog = new THREE.Fog('#3a3346', 16, 44); scene.fog = fog; scene.background = new THREE.Color('#a9ddf3');
  const hemi = new THREE.HemisphereLight('#cfeaf6', '#7a5c48', 1.15), sun = new THREE.DirectionalLight('#eafaff', 2.6); sun.position.set(3, 16, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 }); scene.add(hemi, sun, sun.target);
  const link = new THREE.TorusGeometry(0.1, 0.032, 8, 14), chain = Array.from({ length: 44 }, () => mesh(link, mat('#8d959f', 0.35, 0.85), scene));
  const planted = new THREE.Group(); scene.add(planted); { glowBlade(planted, 0.055, 0.035, 0.6, 0.3); const a = mat(ACCENT, 0.4, 0, { emissive: ACCENT, emissiveIntensity: 0.55 }); mesh(new THREE.BoxGeometry(0.24, 0.05, 0.07), a, planted, 0, 0.62, 0); mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10), mat('#6b4028'), planted, 0, 0.74, 0); mesh(new THREE.SphereGeometry(0.045, 12, 10), a, planted, 0, 0.86, 0); planted.rotation.z = 0.12; planted.visible = false; }
  // Particles: soft sprites from one pool
  const soft = glowTexture(), pool = Array.from({ length: 230 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, fog: false })); s.visible = false; scene.add(s); return { s, life: 0 }; }); let next = 0;
  function puff(p, v, color, size, life, op) { const q = pool[next = (next + 1) % pool.length]; Object.assign(q, { life, full: life, size, grow: 0, g: 0, a: 1, drag: 1 }, op); q.v = v; q.s.position.copy(p); q.s.material.color.set(color); q.s.material.blending = q.solid ? THREE.NormalBlending : THREE.AdditiveBlending; q.s.visible = true; }
  const rand = k => (Math.random() - 0.5) * 2 * k, pick = a => a[Math.floor(Math.random() * a.length)];
  const burst = (p, n, colors, speed, size, life, op) => { for (let i = 0; i < n; i++) puff(p, V(rand(speed), rand(speed) + speed * 0.4, rand(speed)), pick(colors), size * (0.5 + Math.random()), life * (0.5 + Math.random()), op); };
  const DUST = ['#c9ad84', '#a88d68', '#e0c8a0'], SPARK = ['#ffffff', '#ffe9a8', ACCENT], WARM = ['#ff9db4', '#ffd3dc', '#ffe9a8'], FIRE = ['#ffd257', '#ff8a2a', '#ff5a1f'];
  const dust = (p, n, speed) => burst(p, n, DUST, speed, 0.6, 34, { solid: true, a: 0.5, grow: 0.02, drag: 0.94, g: -0.0004 });

  let sim, brain, mode, paused, time = 0, freeze = 0, shake = 0, lag = [100, 100], flash = { hero: 0, dragon: 0, f0: 0, f1: 0, f2: 0 }, raf = 0, last = 0, bank = 0, yaw = Math.PI, nums = [], camP = V(0, 3, 12), camT = V(0, 1.5, 0), snapCam = true, skyT = 0, armed = true;
  function reset() { sim = createSim({ escapeScene: o.escapeScene }); brain = createDragonAI(null, o.difficulty); lag = [100, 100]; paused = false; planted.visible = false; planted.rotation.set(0, 0, 0.12); armed = true; snapCam = true; slashButton.textContent = 'Slash'; showSky(false); nums.forEach(n => n.e.remove()); nums = []; }
  function showSky(v) { skyT = 0; if (v) planted.visible = false; nums.forEach(n => n.e.remove()); nums = []; sky.group.visible = v; dungeon.group.visible = !v; scene.fog = v ? null : fog; hemi.intensity = v ? 1.9 : 1.15; snapCam = true; for (const q of pool) { q.life = 0; q.s.visible = false; } }
  function start() { reset(); mode = 'play'; }
  const result = tamed => ({ tamed, falls: sim.falls, seconds: Math.round(sim.frames / 60) });
  function press(a) { if (paused || a !== 'slash') return; if (mode === 'title') { sound.play({ type: 'start' }); start(); } else if (sim.phase === 'end' && sim.pt > 90) { reset(); mode = 'title'; } }
  function setPaused(v) { if (mode === 'play' && sim.phase !== 'end') { paused = v; for (const a of ACTIONS) keys[a] = touch[a] = false; } }
  const typing = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  listen(window, 'keydown', e => {
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) setPaused(!paused); return; }
    if (e.code === 'KeyM') { if (!e.repeat) flipSound(); return; }
    const a = KEYS[e.code]; if (!a) return; e.preventDefault(); if (e.repeat) return; sound.wake(); keys[a] = true; press(a);
  });
  listen(window, 'keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; });
  if (!o.manual) { listen(window, 'blur', () => setPaused(true)); listen(document, 'visibilitychange', () => { if (document.hidden) setPaused(true); }); }
  listen(cv, 'pointerdown', e => { cv.focus({ preventScroll: true }); sound.wake(); if (mode === 'title') return; if (paused) { setPaused(false); return; } if (e.pointerType === 'touch' && mode === 'play' && sim.phase !== 'end' && sim.phase !== 'fallen' && sim.phase !== 'turn') return; touch.slash = true; press('slash'); });
  for (const ev of ['pointerup', 'pointercancel']) listen(window, ev, () => { touch.slash = false; });
  listen(goBtn, 'click', () => { sound.wake(); if (mode === 'title' && o.fullscreen && canFull && !fsNow()) goFull(true); cv.focus({ preventScroll: true }); if (paused) setPaused(false); else if (sim.phase === 'fallen') { if (sim.pt > 50) sim.retry(); } else press('slash'); });
  let padWas = {};
  function readInputs() {
    let p = null; try { p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean)[0]; } catch (e) { /* blocked in some frames */ }
    const b = n => !!(p && p.buttons[n] && p.buttons[n].pressed), ax = p ? p.axes[0] || 0 : 0, ay = p ? p.axes[1] || 0 : 0;
    const now = { left: b(14) || ax < -0.4, right: b(15) || ax > 0.4, up: b(12) || ay < -0.4, down: b(13) || ay > 0.4, jump: b(0), block: b(4) || b(5), slash: b(2), heavy: b(3), dodge: b(1) }, all = {};
    for (const a of ACTIONS) { if (now[a] && !padWas[a]) press(a); all[a] = !!(now[a] || keys[a] || touch[a]); } padWas = now;
    // Arrows are relative to the camera, which looks along yaw.
    const f = (all.up ? 1 : 0) - (all.down ? 1 : 0), r = (all.right ? 1 : 0) - (all.left ? 1 : 0); all.mx = Math.sin(yaw) * f - Math.cos(yaw) * r; all.mz = Math.cos(yaw) * f + Math.sin(yaw) * r;
    return all;
  }

  function number(txt, p, color) { const e = make('div', 'num', el, txt); e.style.color = color; nums.push({ e, p: p.clone(), t: 0 }); }
  function react(e) {
    const p = V(e.x, e.y, e.z), d = sim.dragon; sound.play(e, side(e)); if (e.stop) freeze = e.stop;
    switch (e.type) {
      case 'hit': flash[e.who === 'dragon' ? 'dragon' : 'f' + e.who.kind] = 5; shake = e.heavy ? 0.3 : 0.12; burst(p, e.heavy ? 26 : 14, SPARK, e.heavy ? 0.16 : 0.1, 0.22, 20, { g: 0.004 }); number(String(e.dmg), p, '#ffffff'); break;
      case 'hurt': flash.hero = 6; shake = 0.28; burst(p, 18, ['#ff7a5a', '#ffffff'], 0.12, 0.24, 20, { g: 0.004 }); number(String(e.dmg), p.add(V(0, 0.9, 0)), '#ff9a86'); break;
      case 'burn': flash.hero = 4; shake = 0.1; burst(p, 8, FIRE, 0.06, 0.4, 24, { g: -0.001 }); break;
      case 'block': burst(p, e.soft ? 8 : 14, e.soft ? FIRE : SPARK, e.soft ? 0.12 : 0.1, 0.24, 16); if (!e.soft) shake = 0.1; break;
      case 'break': shake = 0.35; burst(p, 30, SPARK, 0.16, 0.3, 26, { g: 0.004 }); number('Guard break', p.add(V(0, 0.8, 0)), '#ffffff'); break;
      case 'parry': shake = 0.22; burst(p, 34, SPARK, 0.18, 0.3, 26); number('Parry!', p.add(V(0, 1, 0)), ACCENT); break;
      case 'tired': number('Tired', V(e.x, e.who === 'dragon' ? 4.4 : 2.2, e.z), '#ffe9a8'); break;
      case 'land': if (e.who === 'dragon') { shake = 0.4; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; puff(V(e.x + Math.sin(a) * 1.6, 0.2, e.z + Math.cos(a) * 1.6), V(Math.sin(a) * 0.12, 0.02, Math.cos(a) * 0.12), pick(DUST), 1, 34, { solid: true, a: 0.55, grow: 0.03, drag: 0.94 }); } } else dust(p, 5, 0.03); break;
      case 'dodge': case 'jump': dust(p, 7, 0.04); break;
      case 'gust': for (let i = 0; i < 40; i++) { const a = d.ang + rand(1), v = 0.16 + Math.random() * 0.16; puff(V(d.x + Math.sin(a) * 1.8, 0.3 + Math.random() * 1.8, d.z + Math.cos(a) * 1.8), V(Math.sin(a) * v, 0.01, Math.cos(a) * v), pick(DUST), 0.8, 28, { solid: true, a: 0.45, grow: 0.03 }); } break;
      case 'tail': for (let i = 0; i < 20; i++) { const a = d.ang + Math.PI + rand(1.3); puff(V(d.x + Math.sin(a) * 4, 0.2, d.z + Math.cos(a) * 4), V(rand(0.05), 0.03, rand(0.05)), pick(DUST), 0.8, 30, { solid: true, a: 0.5, grow: 0.02 }); } break;
      case 'beaten': shake = 0.25; dust(p, 12, 0.08); break;
      case 'poof': burst(V(e.x, 0.4, e.z), 18, ['#d9d2e6', '#a99fbd', '#ffffff'], 0.05, 0.9, 36, { solid: true, a: 0.7, grow: 0.02, drag: 0.95 }); break;
      case 'wake': shake = 0.3; dust(p, 24, 0.1); break;
      case 'roar': shake = 0.5; break;
      case 'flap': dust(V(e.x, 0.2, e.z), 18, 0.12); break;
      case 'surrender': shake = 0.6; dust(V(e.x, 0.3, e.z), 40, 0.14); break;
      case 'bond': slashButton.textContent = 'Calm'; break;
      case 'soothe': burst(dragon.headAt(), 4, WARM, 0.02, 0.3, 50, { g: -0.0006 }); break;
      case 'trust': number('Trust +', V(e.x, 2.3, e.z), '#ffb6c6'); break;
      case 'fall': shake = 0.4; if (o.onFall) o.onFall(result(false)); break;
      case 'tamed': burst(dragon.headAt(), 40, WARM, 0.06, 0.4, 70, { g: -0.0005 }); if (o.onTamed) o.onTamed(result(true)); break;
      case 'snap': shake = 0.5; burst(dragon.collar(), 60, SPARK, 0.2, 0.3, 36, { g: 0.005 }); break;
      case 'sky': showSky(true); break;
      case 'end': if (o.onEnd) o.onEnd(result(true)); break;
    }
  }
  // How far left or right of the camera something is, for stereo.
  const side = e => (sky.group.visible ? 0 : ((e.x - camP.x) * -Math.cos(yaw) + (e.z - camP.z) * Math.sin(yaw)) / 9);
  function score() {
    const p = sim.phase, d = sim.dragon; let m = 'hush', k = 0;
    if (mode === 'title' || p === 'intro') m = 'title'; else if (p === 'guards') { m = 'guards'; k = 1 - sim.foes.filter(f => f.state !== 'ko').length / 4; } else if (p === 'fight') { m = 'boss'; k = 1 - (d.hp - RULES.dragon.surrender) / (RULES.dragon.hp - RULES.dragon.surrender); }
    else if (p === 'bond' || (p === 'tamed' && sim.pt < END.snap)) { m = 'bond'; k = sim.trust / 100; } else if (p === 'tamed' || p === 'end') m = 'win';
    sound.music(m, k, paused);
  }
  function ambience() {
    const h = sim.hero, d = sim.dragon, p = sim.phase, play = type => sound.play(typeof type === 'string' ? { type } : type);
    if (sky.group.visible) { if (time % 150 === 0) play('wind'); if (skyT % 69 === 17) play('flap'); return; }
    if (Math.random() < 0.05) play('ember'); if (d.state === 'sleep' && mode === 'play' && time % 170 === 0) sound.play({ type: 'snore' }, side(d));
    if (mode !== 'play') return;
    if (h.pace && h.y <= 0 && h.walk % 13 === 6) play('step'); if (d.pace && d.y <= 0 && d.walk % 24 === 12) { sound.play({ type: 'step', big: true }, side(d)); if (sim.chained) sound.play({ type: 'chain' }, side(d)); }
    if (/guards|fight|bond/.test(p) && h.hp > 0 && h.hp < 30 && time % 58 === 0) play('heart');
  }
  const lineNow = () => Math.min(STORY.length - 1, Math.floor(sim.pt / LINE));
  function tick(input) {
    time++; score(); if (paused) return; ambience();
    shake *= 0.9; for (const k in flash) if (flash[k]) flash[k]--;
    for (const q of pool) if (q.life > 0) { q.life--; q.s.position.add(q.v); q.v.multiplyScalar(q.drag); q.v.y -= q.g; if (q.s.position.y < 0.05 && !sky.group.visible) { q.s.position.y = 0.05; q.v.y *= -0.3; } const u = q.life / q.full; q.s.scale.setScalar(q.size + q.grow * (q.full - q.life)); q.s.material.opacity = q.a * Math.min(1, u * 1.6); q.s.visible = q.life > 0; }
    if (!sky.group.visible && !calm && time % 5 === 0) for (const t of dungeon.torches) puff(t, V(rand(0.006), 0.022, rand(0.006)), pick(FIRE), 0.55, 26, { grow: -0.015 }); 
    if (!sky.group.visible && calm && time % 14 === 0) for (const t of dungeon.torches) puff(t, V(0, 0.004, 0), FIRE[1], 0.6, 28);
    if (mode === 'title') { sim.dragon.t++; if (o.autostart) { o.autostart = false; start(); } return; }
    if (freeze) { freeze--; return; }
    if ((sim.phase === 'turn' || sim.phase === 'fallen') && sim.pt < 20 && time % 3) return; // slow motion on the last blow
    sim.step([input, brain(sim)]).forEach(react);
    if (sim.phase === 'turn' && sim.pt === LINE * 2 + 25) { armed = false; const h = sim.hero; planted.position.set(h.x - Math.cos(h.ang) * 0.8, 0, h.z + Math.sin(h.ang) * 0.8); planted.visible = true; burst(planted.position, 10, DUST, 0.03, 0.3, 24, { solid: true }); }
    if (sky.group.visible) skyT++;
    const d = sim.dragon, k = d.t - RULES.fire.start;
    if (d.state === 'fire' && sim.phase !== 'fallen') {
      const m = dragon.mouth(); if (k < 0 && time % 3 === 0) puff(m, V(rand(0.01), 0.01, rand(0.01)), pick(FIRE), 0.4, 14);
      if (k >= 0 && k < RULES.fire.active) { if (!calm) shake = Math.max(shake, 0.05); const a = V(Math.sin(d.ang), 0, Math.cos(d.ang)); for (let i = 0; i < 4; i++) { const v = a.clone().multiplyScalar(0.27 + Math.random() * 0.06); v.x += rand(0.035); v.z += rand(0.035); v.y = -0.062 + rand(0.02); puff(m, v, pick(FIRE), 0.45, 26 + Math.random() * 8, { grow: 0.055, a: 0.85, drag: 0.985, g: -0.0016 }); } }
    }
    const now = [sim.hero.hp, sim.act === 'guards' ? sim.foes.reduce((n, f) => n + f.hp, 0) / RULES.jailer.hp / 3 * 100 : 100 * d.hp / RULES.dragon.hp]; lag = lag.map((v, i) => v + (now[i] - v) * 0.15);
  }

  /* ----- drawing ----- */
  function pose() {
    const p = sim.phase, k = sim.pt, playing = mode === 'play', flying = sky.group.visible, rising = playing && p === 'tamed' && k >= END.rise, d = sim.dragon, h = sim.hero, drop = playing && p === 'end' && flying;
    const D = flying || rising || drop ? Object.assign({}, d, { state: 'fly' }) : d;
    if (flying) { dragon.group.position.set(Math.sin(skyT / 90) * 0.8, Math.sin(skyT / 50) * 0.4, 0); dragon.group.rotation.set(-0.08, 0, Math.sin(skyT / 90) * 0.12); } else { dragon.group.position.set(d.x, d.y, d.z); dragon.group.rotation.set(0, d.ang, 0); }
    dragon.update(D, time, sim.trust, sim.act === 'bond', sim.chained, flash.dragon);
    const seat = dragon.seat(), mounting = playing && p === 'tamed' && k >= END.mount; let H = h;
    if (playing && p === 'tamed' && k >= TAKE && !mounting) { // the gladiator pulls the sword back out of the sand
      const u = clamp((k - TAKE) / 26, 0, 1), e = u * u * (3 - 2 * u), c = Math.cos(h.ang), n = Math.sin(h.ang), side = lerp(-0.8, -0.42, e), front = lerp(0, 0.35, e), grip = V(h.x + c * side + n * front, lerp(0.74, 1.15, e) + Math.sin(u * Math.PI) * 0.35, h.z - n * side + c * front);
      H = Object.assign({}, h, { state: 'idle', t: 60, pace: 0 });
      if (u < 1) { planted.rotation.set(-2.5 * e, h.ang, 0.12 * (1 - e), 'YXZ'); planted.position.copy(grip).sub(V(0, 0.74, 0).applyEuler(planted.rotation)); }
      else if (!armed) { armed = true; planted.visible = false; burst(grip, 12, [ACCENT, '#ffffff'], 0.04, 0.25, 24); sound.play({ type: 'parry' }, 0); }
    }
    if (flying || (mounting && k >= END.mount + 40)) { hero.group.position.copy(seat); hero.group.quaternion.copy(dragon.group.quaternion); H = Object.assign({}, h, { state: flying && skyT > 90 && skyT % 260 < 130 ? 'cheer' : 'ride', t: 60, pace: 0, y: 0 }); if (H.state === 'cheer') H.state = 'ride'; }
    else if (mounting) { const u = (k - END.mount) / 40; hero.group.position.set(lerp(h.x, seat.x, u), lerp(0, seat.y, u) + Math.sin(u * Math.PI) * 1.9, lerp(h.z, seat.z, u)); hero.group.rotation.set(0, h.ang + wrap(d.ang - h.ang) * u, 0); H = Object.assign({}, h, { state: 'idle', pace: 0, y: 1 }); }
    else { hero.group.position.set(h.x, h.y, h.z); hero.group.rotation.set(0, h.ang, 0); }
    hero.update(H, time, armed, flash.hero); jailers.forEach((j, i) => { j.update(sim.foes[i], time, flash['f' + i]); if (flying) j.group.visible = false; });
    const c = dragon.collar(); chain.forEach((m, i) => { m.visible = sim.chained; if (!sim.chained) return; const u = i / (chain.length - 1), sag = Math.sin(u * Math.PI) * Math.max(0.1, 2.6 - Math.hypot(c.x, c.z) * 0.3); m.position.set(c.x * u, Math.max(0.09, lerp(0.15, c.y - 0.35, u) - sag), c.z * u); m.rotation.set(i % 2 * 1.57, Math.atan2(c.x, c.z), 0); });
    if (flying) { sky.clouds.forEach((q, i) => { q.position.z = 90 - ((90 - q.position.z + 0) % 200); }); sky.clouds.forEach((q, i) => { q.position.z = ((i * 10 - skyT * 0.35) % 200 + 200) % 200 - 100; }); sky.keep.position.z = -28 - skyT * 0.1; sky.keep.position.y = -27; }
    dungeon.lights.forEach((l, i) => { l.intensity = calm ? 26 : 24 + Math.sin(time / 5 + i * 2) * 3 + Math.sin(time / 2.3 + i) * 2; });
  }
  function aimCamera() {
    const h = sim.hero, d = sim.dragon, p = sim.phase, k = sim.pt, tall = camera.aspect < 0.9, P = V(0, 0, 0), T = V(0, 0, 0); let speed = 0.12;
    if (sky.group.visible) { const a = skyT / 260 + 0.7, r = tall ? 15 : 10.5; P.set(Math.sin(a) * r, 2.6 + Math.sin(skyT / 120) * 1.2, Math.cos(a) * r); T.set(0, 1.9, 0); }
    else if (mode === 'title') { const a = 0.95 + (calm ? 0 : Math.sin(time / 260) * 0.16), r = tall ? 13 : 9.5; P.set(Math.sin(a) * r, 2.5, Math.cos(a) * r + 1.5); T.set(0, 2.6, 2.4); }
    else if (p === 'intro') { const u = clamp((k - 105) / 65, 0, 1); P.set(lerp(1.6, 1.1, u), lerp(1.3, 3, u), lerp(5.6, 12.3, u)); T.set(0, lerp(1.1, 1.4, u), lerp(-0.5, 0, u)); if (k < 4) snapCam = true; speed = 0.3; yaw = Math.PI; }
    else if (p === 'wake' && k > 35 && k < 165) { if (k === 36) snapCam = true; const a = d.ang + 0.42; P.set(d.x + Math.sin(a) * 10, 1.6, d.z + Math.cos(a) * 10); T.set(d.x, k > 60 ? 3.6 : 1.3, d.z); speed = 0.06; yaw = Math.atan2(d.x - h.x, d.z - h.z); }
    else if (p === 'turn' || p === 'tamed') {
      const a = d.ang + (p === 'turn' ? 1.15 : 1.35), m = V(d.x + Math.sin(d.ang) * 2.6, 0, d.z + Math.cos(d.ang) * 2.6), r = (p === 'turn' && lineNow() === 1 ? 4.6 : k > END.mount && p === 'tamed' ? 8.5 : 6) * (tall ? 1.5 : 1); P.set(m.x + Math.sin(a) * r, 2.2, m.z + Math.cos(a) * r); T.copy(m).setY(1.4 + (p === 'tamed' ? Math.min(11, d.y * 0.9) : -0.3)); speed = 0.05;
      const q = Math.hypot(P.x, P.z); if (q > 11.8) { P.x *= 11.8 / q; P.z *= 11.8 / q; }
      yaw = Math.atan2(d.x - h.x, d.z - h.z);
    } else {
      // Look toward the middle of the villains still standing, then toward the dragon.
      const live = sim.act === 'guards' ? sim.foes.filter(f => f.state !== 'ko') : [], c = live.length ? { x: live.reduce((n, f) => n + f.x, 0) / live.length, z: live.reduce((n, f) => n + f.z, 0) / live.length } : d, few = live.length > 0;
      const want = Math.atan2(c.x - h.x, c.z - h.z), dist = Math.hypot(c.x - h.x, c.z - h.z); if (h.y < 0.3) yaw += wrap(want - yaw) * Math.min(few ? 0.05 : 0.09, dist * 0.012); // hold still during a jump over the dragon
      const r = (tall ? 7.4 : 5.6) + h.y * 0.6, side = tall ? 0.5 : 1.3; P.set(h.x - Math.sin(yaw) * r - Math.cos(yaw) * side, 3.0 + h.y * 0.75, h.z - Math.cos(yaw) * r + Math.sin(yaw) * side);
      const q = Math.hypot(P.x, P.z); if (q > 12) { P.x *= 12 / q; P.z *= 12 / q; P.y += Math.min(2.4, (q - 12) * 0.55); }
      T.set(lerp(h.x, c.x, 0.5), (few ? 1.2 : 1.9) + h.y * 0.3, lerp(h.z, c.z, 0.5));
    }
    if (snapCam) { camP.copy(P); camT.copy(T); snapCam = false; } else { camP.lerp(P, speed); camT.lerp(T, speed * 1.2); }
    camera.position.copy(camP); if (shake > 0.01 && !calm) camera.position.add(V(rand(shake) * 0.5, rand(shake) * 0.5, rand(shake) * 0.5)); camera.lookAt(camT);
  }
  const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, show = (e, v) => { if (e.hidden === v) e.hidden = !v; };
  function interface_() {
    const p = sim.phase, k = sim.pt, h = sim.hero, d = sim.dragon, play = mode === 'play', bond = sim.act === 'bond' && p !== 'turn', flying = sky.group.visible; let a = '', b = '', line = '', go = '';
    hud.style.opacity = play && /guards|fight|bond|turn|fallen/.test(p) ? 1 : 0; hud.classList.toggle('bond', bond); put(bars[1].name, bond ? 'Trust' : sim.act === 'guards' ? 'Warriors' : 'Dragon'); show(bars[1].st.parentNode, sim.act !== 'guards');
    bars[0].hp.style.width = lag[0] + '%'; bars[0].st.style.width = h.st + '%'; bars[1].hp.style.width = (bond ? sim.trust : lag[1]) + '%'; bars[1].st.style.width = d.st + '%';
    if (!play) { a = 'Gladiator'; b = 'and the Dragon'; go = 'Play'; }
    else if (paused) { a = 'Paused'; go = 'Resume'; }
    else if (p === 'intro') { a = LEVEL; line = 'Three warriors guard the dragon. Beat them to reach it.'; }
    else if (p === 'guards' && k < 50) a = 'Fight!';
    else if (p === 'wake' && k > 40) line = k < 100 ? 'The dragon wakes.' : 'It guards the only way out. Defeat it.';
    else if (p === 'fight' && k < 70) a = 'Boss battle!';
    else if (p === 'turn' && k > 20) line = STORY[lineNow()];
    else if (p === 'bond' && (sim.trust < 22 || k < 220)) line = coarse ? 'Stand close and hold Calm.' : 'Stand close and hold Z or click to calm it.';
    else if (p === 'fallen' && k > 50) { a = 'You fall'; go = 'Rise again'; }
    else if (p === 'tamed' && !flying) { line = k < 85 ? 'The dragon trusts you.' : k < END.snap ? `You name the dragon ${NAME}.` : k < TAKE + 20 ? `${NAME}'s chain breaks.` : k < END.mount ? 'You take back your sword.' : k < END.rise + 40 ? `Climb on, ${NAME} is ready to fly.` : ''; if (k >= 85 && k < END.snap) a = NAME; }
    else if (flying && skyT > 50) { a = 'You win!'; b = `You and ${NAME} escaped together.`; if (p === 'end' && k > 90) go = 'Play again'; }
    else if (p === 'end' && !flying) { a = 'You win!'; b = `You tamed ${NAME}.`; if (k > 90) go = 'Play again'; }
    put(h1, a); put(sub, b); put(say, line); put(goBtn, go); show(goBtn, !!go); show(keysBar, !(play && /tamed|end/.test(p))); pad.style.visibility = play && !go && /guards|fight|bond/.test(p) ? 'visible' : 'hidden';
    nums = nums.filter(n => { n.t++; const q = n.p.clone().add(V(0, n.t * 0.012, 0)).project(camera); n.e.style.transform = `translate(${(q.x + 1) / 2 * el.clientWidth}px,${(1 - q.y) / 2 * el.clientHeight}px) translate(-50%,-50%)`; n.e.style.opacity = q.z > 1 ? 0 : Math.min(1, (50 - n.t) / 15); if (n.t < 50) return true; n.e.remove(); return false; });
  }
  function fit() { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 66 : 55; camera.updateProjectionMatrix(); }
  const draw = () => { pose(); aimCamera(); interface_(); renderer.render(scene, camera); };
  const ro = new ResizeObserver(fit); ro.observe(el);
  function frame(now) {
    raf = requestAnimationFrame(frame); bank = Math.min(bank + (last ? now - last : 0), 100); last = now; let ran = false;
    while (bank >= 1000 / 60) { bank -= 1000 / 60; tick(readInputs()); ran = true; if (bank >= 1000 / 60) { pose(); aimCamera(); } }
    if (ran) draw();
  }
  reset(); mode = 'title'; fit(); if (!o.manual) raf = requestAnimationFrame(frame);

  return {
    element: el, restart: start, pause: () => setPaused(true), resume: () => setPaused(false),
    // With manual: true the game waits for you: advance(n) runs n frames, render() draws one.
    advance(n, input) { for (let i = 0; i < n; i++) { tick(input ? Object.assign(readInputs(), input(sim, yaw)) : readInputs()); pose(); aimCamera(); } }, render: draw,
    state: () => ({ mode, paused, phase: sim.phase, trust: Math.round(sim.trust), falls: sim.falls, hero: Object.assign({}, sim.hero), dragon: Object.assign({}, sim.dragon), jailers: sim.foes.map(f => f.hp) }),
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); off.forEach(fn => fn()); sound.close(); scene.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); el.remove(); }
  };
}

const api = { mount, createSound, createSim, createDragonAI, RULES };
if (typeof module === 'object' && module.exports) module.exports = api; else root.GladiatorGame = api;
})(typeof self !== 'undefined' ? self : this);
