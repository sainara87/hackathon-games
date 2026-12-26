// ---------------------------------------------------------------- MUSIC
// Two looping tunes, made by music/make_music.py: calm for exploring and the story, fighting for the beast and the guard.
const MUSIC = { calm: { volume: .5, length: 160 / 3, sound: "//CALM//" }, fight: { volume: .6, length: 192 / 7, sound: "//FIGHT//" } }, LEAD = .25; // LEAD: extra seconds before and after the loop
const music = { fighting: false };
// Browsers only allow sound after the first click, tap or key.
async function wakeMusic() {
  const A = Academy; if (A.muted) return; A.audio = A.audio || new AudioContext(); if (!document.hidden) A.audio.resume(); if (music.on) return; music.on = true;
  for (const k of ["calm", "fight"]) { const b = Uint8Array.from(atob(MUSIC[k].sound), q => q.charCodeAt(0)); music[k] = await A.audio.decodeAudioData(b.buffer); if (k === "calm") startTune(k, 2.5); }
}
function startTune(kind, fade) {
  const c = Academy.audio, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = music[kind]; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + MUSIC[kind].length; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MUSIC[kind].volume, t + fade); s.connect(g).connect(c.destination); s.start(0, LEAD);
  if (music.now) { const { s: s0, g: g0 } = music.now; g0.gain.cancelScheduledValues(t); g0.gain.setTargetAtTime(0, t, fade / 3); s0.stop(t + fade * 2 + .5); } music.now = { kind, s, g };
}
function tuneCheck() { // Fighting music only while the big beast or the guard is after you.
  const a = trail.boss, g = trail.guard; music.fighting = mode === "run" && (a.seen && !a.gone && Math.hypot(a.x - run.x, a.z - run.z) < 30 || g.met && !g.gone && swordFar() < GUARD.sees + 3);
  const want = music.fighting ? "fight" : "calm"; if (music.now && music[want] && music.now.kind !== want && !Academy.muted) startTune(want, want === "fight" ? .35 : 2);
}
for (const n of ["pointerup", "click", "keydown"]) addEventListener(n, wakeMusic);
document.addEventListener("visibilitychange", () => { const c = Academy.audio; if (c && !Academy.muted) document.hidden ? c.suspend() : c.resume(); });
