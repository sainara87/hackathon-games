// ---------------------------------------------------------------- THE OPENING STORY (words are easy to change)
const STORY = [
  { shot: "wide", text: "The battle is over. At the edge of the Mystical Forest, two brothers say goodbye." },
  { shot: "brother", who: "Your brother", text: "Brother... it hurts to breathe. I... I don't have long." },
  { shot: "hero", who: "You", text: "No, no... stay with me! Please, hold on." },
  { shot: "brother", who: "Your brother", text: "Listen... find the legendary sword. It is... deep in this forest.", reach: true },
  { shot: "close", who: "Your brother", text: "Use it... to fight the dragon... Ember..." },
  { shot: "hero", who: "You", text: "Brother? ...Brother! I will find it. I promise.", gone: true }
];
let page_ = 0, pageT = 0, reach = 0, gone = 0;
const pool = new T.Mesh(join([[0, 0, .3], [.2, .08, .2], [-.19, .1, .17], [.05, -.2, .16], [-.1, -.13, .2], [.36, .2, .05]].map(([x, z, r]) => tint(new T.CylinderGeometry(r, r, .012, 24), 0x560A08, mat4(x, 0, z)))), new T.MeshStandardMaterial({ vertexColors: true, roughness: .25 })); pool.visible = false; scene.add(pool);
const drips = [0, 1].map(() => { const d = new T.Mesh(new T.SphereGeometry(.018, 8, 8).scale(1, 1.7, 1), new T.MeshStandardMaterial({ color: 0x6E0A16, roughness: .25 })); d.visible = false; scene.add(d); return d; }); // from the wound to the ground
function startStory() {
  reset(); setMode("story"); page_ = 0; pageT = 0; reach = gone = 0; showPage(); look(1);
}
function showPage() {
  const q = STORY[page_]; pageT = 0;
  if (!q) { $("overlay").innerHTML = `<div id="story" class="quest"><div class="lv-title"><h1 class="lv-name">Level 1</h1><p class="lv-sub">Find the sword</p><button id="storyNext">Continue</button></div></div>`; $("storyNext").onclick = endStory; return; }
  if (!$("line")) { $("overlay").innerHTML = `<div id="story"><button id="skip" class="second">Skip story</button><div id="line" aria-live="polite"><b></b><p></p><small></small></div></div>`; $("skip").onclick = e => { e.stopPropagation(); endStory(); }; }
  const l = $("line"); l.children[0].textContent = q.who || ""; l.children[1].textContent = q.text; l.children[2].textContent = touch ? "Tap to continue" : "Press Space to continue"; l.classList.remove("in"); void l.offsetWidth; l.classList.add("in");
}
function nextPage() { if (mode !== "story" || page_ >= STORY.length) return; page_++; showPage(); }
function endStory() { setMode("wait"); introCard(); look(1); }
$("overlay").addEventListener("click", e => { if (mode === "story" && e.target.tagName !== "BUTTON" && (touch || e.pointerType === "touch")) nextPage(); });
addEventListener("keydown", e => { if (mode !== "story" || e.repeat || e.target.tagName === "BUTTON" || !["Space", "Enter"].includes(e.code)) return; e.preventDefault(); page_ < STORY.length ? nextPage() : endStory(); });
function playStory(dt) {
  const q = STORY[page_]; pageT += dt; // Each line waits for the player.
  reach += ((q && q.reach ? 1 : 0) - reach) * Math.min(1, dt * 3); if (!q || q.gone) gone = Math.min(1, gone + dt * .8);
  if (gone > .3 && Math.random() < dt * 9) burst(run.x, run.y + .6, run.z, 1, ["#C79BFF", "#BFEAFF"], 40, { g: -45, life: 3, r: 3, wide: 2.2 });
}
// In the scene, "forward" is the way the hero faces.
const inScene = (side, up, ahead) => [run.x + Math.cos(face) * side - Math.sin(face) * ahead, land(run.x, run.z) + up, run.z - Math.sin(face) * side - Math.cos(face) * ahead];
function storyShot() {
  const k = (STORY[page_] || { shot: "wide" }).shot, z = W < H ? 1.45 : 1, push = calm.matches ? 0 : Math.min(1, pageT / 6) * .35;
  const [a, b] = { wide: [[1.2, 1.5, 4.3 - push], [-.05, .35, .3]], brother: [[-.9, 1.5, 2.6 - push], [-.35, .62, .4]], hero: [[1, 1.05, 2.8 - push], [0, .72, .2]], close: [[-.5, 1.4, 1.9 - push], [-.48, .62, .45]] }[k];
  return [inScene(b[0] + (a[0] - b[0]) * z, b[1] + (a[1] - b[1]) * z, b[2] + (a[2] - b[2]) * z), inScene(b[0], b[1] - (W < H ? .25 : .12), b[2])];
}
const B1 = new T.Vector3(), B2 = new T.Vector3(), B3 = new T.Vector3(), BM = new T.Matrix4();
function poseStory(on) {
  brother.o.visible = pool.visible = on; hero.shield.visible = !on; if (!on) { drips.forEach(d => { d.visible = false; }); hero.head.rotation.y = 0; return; } const t = calm.matches ? 0 : clock, gasp = Math.max(0, Math.sin(t * 1.7)) ** 3 * (.7 + .3 * Math.sin(t * .6)) * (1 - gone), breath = gasp * .022, shake = Math.sin(t * 23) * .02 * (1 - gone);
  // Hero: kneeling, both arms under his brother
  hero.wood.visible = false; hero.body.position.y = -.43; hero.body.rotation.x = -.16 + Math.sin(t * 1.3) * .01; hero.head.rotation.x = -.24; hero.head.rotation.z = 0; hero.head.rotation.y = .45;
  hero.legs[0].hip.rotation.x = -.15; hero.legs[0].knee.rotation.x = -1.45; hero.legs[1].hip.rotation.x = 1.45; hero.legs[1].knee.rotation.x = -1.5;
  hero.arms[0].sh.rotation.set(.75, 0, -.35); hero.arms[0].el.rotation.x = .75; hero.arms[1].sh.rotation.set(.7, 0, .3); hero.arms[1].el.rotation.x = .7;
  // Brother: lying across his lap, head raised
  brother.pose({ phase: 0, vy: 0, still: true, air: false }); const c = Math.cos(.42), s = Math.sin(.42); B2.set(-c, s, 0); B3.set(-s, -c, 0); B1.crossVectors(B2, B3); BM.makeBasis(B1, B2, B3); brother.o.quaternion.setFromRotationMatrix(BM).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), face));
  brother.o.position.set(...inScene(1.08, .12 + breath, .5)); brother.cape.visible = false; brother.lids.visible = true; brother.lids.position.y = gone > .15 ? -.012 : Math.sin(t * .9) > .93 ? -.01 : .009; brother.head.rotation.set(.12 + gasp * .1 + gone * .22, .35 * (1 - gone) + gone * .95, gone * .15); brother.body.rotation.x += gasp * .05; brother.body.position.y = 0;
  brother.legs[0].hip.rotation.x = .12; brother.legs[1].hip.rotation.x = .5; brother.legs[0].knee.rotation.x = -.1; brother.legs[1].knee.rotation.x = -.75;
  const lift = reach * (1 - gone); brother.arms[0].sh.rotation.set(-.25 + lift * 2 + shake * lift, 0, -.55 + lift * .35); brother.arms[0].el.rotation.x = .3 + lift * .4; brother.arms[1].sh.rotation.set(.5 * (1 - gone) + shake, 0, .12 - gone * .1); brother.arms[1].el.rotation.x = 1.75 - gone * .9;
  brother.o.updateMatrixWorld(true); const q = brother.body.localToWorld(B1.set(-.3, 1.0, .04)), low = land(q.x, q.z) + .11; pool.position.set(q.x, low, q.z); pool.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(land(q.x - .4, q.z) - land(q.x + .4, q.z), .8, land(q.x, q.z - .4) - land(q.x, q.z + .4)).normalize());
  drips.forEach((d, i) => { const k = (clock * .55 + i * .5) % 1; d.position.set(q.x + i * .05, q.y + (low - q.y) * Math.min(1, k * k * 5), q.z + i * .04); d.visible = k * k * 5 < 1; });
}
// The story plays first, then How to play.
const introCard = () => { cardIntro.call(Academy); const b = document.createElement("button"); b.className = "second"; b.textContent = "Watch story again"; b.onclick = startStory; $("go").after(b); }, cardIntro = Academy.intro;
let told = false; Academy.intro = function () { if (told) return introCard(); told = true; startStory(); };

