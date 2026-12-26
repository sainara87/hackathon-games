// ---------------------------------------------------------------- THE 3D WORLD
const T = THREE, U = 1 / 40, TAU = Math.PI * 2, calm = matchMedia("(prefers-reduced-motion: reduce)");
const LOOK = { fog: 0x2560A8, sky: ["#07123A", "#174A94", "#4C9ADF"], key: 0xDCEEFF, glow: "#00E5FF" };
// Each part of the forest has its own colors, so you can tell where you have been.
const ZONES = [{ leaf: [0x1F7F6B, 0x2C9C74, 0x1B6480], trunk: 0x74707C, grass: 0x48B95A }, { leaf: [0x2458A8, 0x2F78C0, 0x1F6E96], trunk: 0x6E7488, grass: 0x4FAE8E }, { leaf: [0x1470B0, 0x1E92C8, 0x2A5FA8], trunk: 0x6478A0, grass: 0x3FB08A }, { leaf: [0x2F9A50, 0x56B04A, 0x1F8A6A], trunk: 0x8A6A62, grass: 0x66C24E }];
const zone = (x, z) => ZONES[(Math.floor(Math.atan2(x, z) / Math.PI * 2 + 2 + Math.sin(Math.hypot(x, z) / 17) * .35) + 4) % 4];
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

const gl = new T.WebGLRenderer({ canvas: $("wood"), antialias: true, powerPreference: "high-performance" });
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.25;
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .1, 260);
scene.fog = new T.Fog(LOOK.fog, 12, 64);
const hemi = new T.HemisphereLight(0xBFE0FF, 0x2A4A50, 1.5), key = new T.DirectionalLight(0xffffff, 2.6);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .04;
Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
const lamp = new T.PointLight(0x8FD0FF, 9, 9, 1.6); scene.add(hemi, key, key.target, lamp);

// ---- small building helpers
const tint = (g, c, m) => { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); g.userData = { c: new T.Color(c) }; return g; };
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
function join(list) { // Many coloured shapes become one, which draws fast.
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = P.slice(), C = P.slice(); let k = 0;
  for (const g of list) { P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); const c = g.userData.c;
    for (let i = 0; i < g.attributes.position.count; i++) C.set([c.r, c.g, c.b], (k + i) * 3); k += g.attributes.position.count; }
  const o = new T.BufferGeometry(); o.setAttribute("position", new T.BufferAttribute(P, 3)); o.setAttribute("normal", new T.BufferAttribute(N, 3)); o.setAttribute("color", new T.BufferAttribute(C, 3)); return o;
}
// Trees and bushes turn see-through where they would hide the hero.
const heroView = { value: new T.Vector3(0, 0, -6) };
const seeThrough = m => { m.onBeforeCompile = q => { q.uniforms.heroView = heroView; q.fragmentShader = q.fragmentShader.replace("void main() {", `uniform vec3 heroView; void main() {
  { vec3 p = -vViewPosition; float k = dot(p, heroView) / dot(heroView, heroView); if (k < .9) { float f = smoothstep(.9, 2.1, length(p - heroView * k)); if (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .0058)))) >= f) discard; } }`); }; return m; };
const paint = seeThrough(new T.MeshLambertMaterial({ vertexColors: true })), shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .35 });
const sph = (r, c, m, a = 14, b = 10) => tint(new T.SphereGeometry(r, a, b), c, m), cyl = (r1, r2, h, c, m, n = 14) => tint(new T.CylinderGeometry(r1, r2, h, n), c, m),
  cone = (r, h, c, m, n = 7) => tint(new T.ConeGeometry(r, h, n), c, m), box = (w, h, d, c, m) => tint(new T.BoxGeometry(w, h, d), c, m), tor = (r, t, c, m, arc = TAU, n = 18) => tint(new T.TorusGeometry(r, t, 8, n, arc), c, m);
const mesh = (g, m = paint, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
function canvasTex(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const softTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.25, "#fff8"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const beamTex = canvasTex(64, 128, g => { const r = g.createLinearGradient(0, 0, 64, 0); r.addColorStop(0, "#fff0"); r.addColorStop(.5, "#fff"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = "destination-in"; const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, "#fff"); v.addColorStop(1, "#fff0"); g.fillStyle = v; g.fillRect(0, 0, 64, 128); });
const swirlTex = canvasTex(256, 256, g => { g.translate(128, 128); g.lineCap = "round"; const r = g.createRadialGradient(0, 0, 0, 0, 0, 128); r.addColorStop(0, "#fff"); r.addColorStop(.35, "#00e5ff"); r.addColorStop(1, "#1b55d8"); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 127, 0, TAU); g.fill();
  for (let k = 0; k < 5; k++) { g.rotate(TAU / 5); g.strokeStyle = "#ffffffaa"; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 11, d = i * 3; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); } });
function halo(c, size, op = .6) { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false })); s.scale.setScalar(size); return s; }

// ---- shapes used again and again
const G = {};
G.trunk = (() => { const p = [[2.1, 0], [1.25, 1], [.85, 3], [.72, 8], [.6, 15], [.42, 24]].map(q => new T.Vector2(...q)); return new T.LatheGeometry(p, 9); })();
const crown = detail => { const r = rnd(8), l = []; for (let k = 0; k < 6; k++) { const g = new T.IcosahedronGeometry(1.7 + r() * 1.2, detail); l.push(tint(g, new T.Color().setScalar(.75 + r() * .45), mat4((r() - .5) * 5.4, k * .55 - 1, (r() - .5) * 5.4, r() * 3, r() * 3, 0, 1, .72, 1))); }
  const g = join(l), P = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); N.setXYZ(i, v.x * .8, v.y * .8 + .35, v.z * .8); } return g; }; G.crown = crown(2); G.crownFar = crown(1);
G.tuft = join([-2, -1, 0, 1, 2].map(k => cone(.035, .34 + (k % 2 ? .08 : 0), 0xffffff, mat4(k * .06, .14, (k % 2) * .05, 0, 0, -k * .2), 4)));
G.flower = join([cyl(.015, .02, .34, 0x57C080, mat4(0, .17, 0), 5), sph(.05, 0xFFD45E, mat4(0, .36, 0), 8, 6), ...[0, 1, 2, 3, 4].map(k => sph(.065, 0xffffff, mat4(Math.cos(k * TAU / 5) * .085, .35, Math.sin(k * TAU / 5) * .085, 0, 0, 0, 1, .5, 1), 8, 6))]);
G.fern = join(Array.from({ length: 9 }, (_, k) => cone(.09, .95, 0xffffff, new T.Matrix4().makeRotationY(k * TAU / 9).multiply(mat4(.26, .3, 0, 0, 0, -.95, .55, 1, 1.5)), 4)));
G.bramble = (() => { const r = rnd(5), l = []; for (let k = 0; k < 9; k++) { const x = -1.6 + k * .4, R = .42 + r() * .18, z = (r() - .5) * .3, ry = (r() - .5) * 1.8; const m = mat4(x, 0, z, 0, ry, 0); l.push(tor(R, .07, k % 2 ? 0xE0182A : 0xA80E1E, m, Math.PI, 14));
    for (let q = 1; q < 7; q++) { const a = q / 7 * Math.PI; l.push(cone(.055, .24, 0xFFC4D6, m.clone().multiply(mat4(Math.cos(a) * (R + .14), Math.sin(a) * (R + .14), 0, 0, 0, a - Math.PI / 2)), 5)); } l.push(sph(.07, 0xFF4F7E, mat4(x + .1, R * .8, z + .12), 8, 6)); } return join(l); })();
G.lowTrunk = join([tint(new T.CylinderGeometry(.42, .5, 11.4, 16), 0x6E432F, mat4(0, 1.72, 0, 0, 0, Math.PI / 2)), ...[-1, 1].flatMap(d => [cyl(.62, .8, 1.35, 0x7F92B8, mat4(d * 5.35, .6, 0, 0, d, 0), 7), sph(.6, 0x93A6CC, mat4(d * 5.35, 1.25, 0, 0, 0, 0, 1.15, .4, 1.1), 9, 6)]), ...Array.from({ length: 9 }, (_, k) => sph(.38, 0x5FC46A, mat4(-4.4 + k * 1.1, 2.1, (k % 3 - 1) * .12, 0, k, 0, 1.3, .32, .9), 9, 6)), ...Array.from({ length: 12 }, (_, k) => cone(.07, .3 + (k % 3) * .07, 0x4DA45C, mat4(-4.5 + k * .82, 1.2, (k % 2 - .5) * .3, Math.PI, 0, 0), 5))]);
G.log = join([tint(new T.CylinderGeometry(.5, .5, 3.7, 16), 0x7B4B35, mat4(0, .5, 0, 0, 0, Math.PI / 2)), ...[-1, 1].flatMap(d => [tint(new T.CylinderGeometry(.42, .42, .03, 16), 0xF0C68C, mat4(d * 1.86, .5, 0, 0, 0, Math.PI / 2)), tint(new T.CylinderGeometry(.24, .24, .04, 14), 0xB87B48, mat4(d * 1.865, .5, 0, 0, 0, Math.PI / 2))]), ...[-1.2, -.3, .8].map((x, i) => sph(.36, 0x5FC46F, mat4(x, .93, 0, 0, 0, 0, 1.2, .24, .8)))]);
G.ball = join([sph(.68, 0x8A2358), ...Array.from({ length: 26 }, (_, k) => { const y = 1 - (k + .5) / 13, q = Math.sqrt(1 - y * y), a = k * 2.4, v = new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); return cone(.11, .4, 0xFFC4D6, new T.Matrix4().compose(v.clone().multiplyScalar(.82), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v), new T.Vector3(1, 1, 1)), 6); })]);
const column = (h, broken) => [box(1, .22, 1, 0xDCE6FA, mat4(0, .11, 0)), cyl(.36, .4, h, 0xEFF4FF, mat4(0, h / 2 + .2, 0), 12), ...(broken ? [] : [cyl(.52, .38, .24, 0xDCE6FA, mat4(0, h + .3, 0), 12), box(1.05, .18, 1.05, 0xF6F9FF, mat4(0, h + .5, 0))]), tor(.4, .05, 0xC9D6F2, mat4(0, .3, 0, Math.PI / 2))];
G.column = join(column(3.4)); G.ruin = join(column(1.9, true));
G.brazier = join([box(.5, .14, .5, 0xDCE6FA, mat4(0, .07, 0)), cyl(.13, .19, 1.1, 0xEFF4FF, mat4(0, .65, 0), 10), cyl(.36, .14, .28, 0xC99A4A, mat4(0, 1.32, 0), 14), tor(.35, .04, 0xF0C468, mat4(0, 1.46, 0, Math.PI / 2))]);
G.rock = join([tint(new T.DodecahedronGeometry(1.1, 0), 0x8FA6D0, mat4(0, .1, 0, .3, .5, 0, 1.15, .7, 1)), tint(new T.DodecahedronGeometry(.6, 0), 0x6E84B4, mat4(.95, .05, .3, 1, .5, 0)), tint(new T.DodecahedronGeometry(.5, 0), 0x7C93C4, mat4(-.95, .05, .2, .4, 1, 0)), sph(.4, 0x5FC48F, mat4(-.5, .62, .2, 0, 0, .3, 1.2, .2, .8))]);

// The glowing sword. The tip is at the bottom.
function makeSword(c = { blade: 0xBFEAFF, light: 0x00B8E8, power: 1.6, a: 0x00E5FF, b: 0x9FEFFF }) {
  const o = new T.Group(), s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.13, .3); s.lineTo(.1, 1.62); s.lineTo(-.1, 1.62); s.lineTo(-.13, .3);
  const blade = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: c.blade, emissive: c.light, emissiveIntensity: c.power, roughness: .2, metalness: .3 })); blade.position.z = -.015;
  const hilt = new T.Mesh(join([tint(new T.CylinderGeometry(.07, .07, .72, 10), 0xF5C451, mat4(0, 1.68, 0, 0, 0, Math.PI / 2)), sph(.1, 0xF5C451, mat4(.37, 1.68, 0)), sph(.1, 0xF5C451, mat4(-.37, 1.68, 0)), cyl(.055, .055, .42, 0x1F3F9A, mat4(0, 1.95, 0), 10), sph(.12, 0xF5C451, mat4(0, 2.2, 0)), sph(.09, 0x5FD0FF, mat4(0, 1.68, .07))]), shiny);
  const h1 = halo(c.a, 2.6, .5), h2 = halo(c.b, 1.2, .3); h1.position.y = .95; h2.position.y = 1; h1.scale.set(1.7, 3.4, 1); h2.scale.set(.8, 2.4, 1); o.add(blade, hilt, h1, h2); return o;
}

// The hero, the sword and the shield look the same in every level: they come from ../shared/look.js
const Look = AcademyLook(T, gl);
// The glowing sword with its tip at the bottom, s times life size, ready to stand in the stone.
const heroSword = (s, dy) => { const o = new T.Group(), q = Look.sword(); q.rotation.x = Math.PI; q.scale.setScalar(s); q.position.y = dy; o.add(q); return o; };

// The hero: a Roman gladiator, facing away from the camera (toward -z).
const cloth = new T.MeshLambertMaterial({ vertexColors: true });
const makeFighter = (look = {}) => {
  const o = new T.Group(), body = new T.Group(), bro = look.brother, guard = look.guard, [skin, bronze, red, dark, gold, gold2, strapA, strapB] = guard ? [0x2C3048, 0x4C5678, 0x2A1F48, 0x1C1A2C, 0xA9B4D6, 0x6F7BA3, 0x39405E, 0x2B304A] : bro ? [0xB5907A, 0x7D7468, 0x4A3A34, 0x3D2A20, 0x6A6056, 0x8A8074, 0x46322A, 0x57402F] : [0xE0A37A, 0xD9A045, 0xC22B2B, 0x7A4326, 0xF5C451, 0xE9B75C, 0x8A4A2A, 0xA65C32]; o.add(body);
  const add = (list, parent, m = shiny) => { const q = mesh(join(list), m); parent.add(q); return q; };
  add([tint(new T.CylinderGeometry(.33, .24, .52, 18), bronze, mat4(0, 1.12, 0, 0, 0, 0, 1, 1, .72)), sph(.33, bronze, mat4(0, 1.36, 0, 0, 0, 0, 1, .42, .72)), sph(.14, gold2, mat4(.12, 1.26, -.17, 0, 0, 0, 1, .8, .5)), sph(.14, gold2, mat4(-.12, 1.26, -.17, 0, 0, 0, 1, .8, .5)),
    tint(new T.CylinderGeometry(.27, .27, .1, 18), dark, mat4(0, .86, 0, 0, 0, 0, 1, 1, .76)), sph(.07, gold, mat4(0, .86, -.21)), cyl(.1, .11, .12, skin, mat4(0, 1.5, 0))], body);
  add([tint(new T.CylinderGeometry(.24, .39, .34, 18, 1, true), red, mat4(0, .7, 0, 0, 0, 0, 1, 1, .85)), ...Array.from({ length: 12 }, (_, k) => { const a = k * TAU / 12; return box(.12, .34, .03, k % 2 ? strapA : strapB, new T.Matrix4().makeRotationY(a).multiply(mat4(0, .69, .32, -.3))); }), ...Array.from({ length: 12 }, (_, k) => { const a = k * TAU / 12; return sph(.03, gold, new T.Matrix4().makeRotationY(a).multiply(mat4(0, .57, .375)), 6, 5); })], body, cloth).material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const head = new T.Group(); head.position.y = 1.72; body.add(head);
  const crest = Array.from({ length: 17 }, (_, k) => { const a = -.55 + k / 16 * 3.1; return tint(new T.BoxGeometry(.075, .27, .12), k % 2 ? 0x00A0B3 : 0x008094, mat4(0, Math.sin(a) * .37 + .02, -Math.cos(a) * .37, Math.PI / 2 - a, 0, 0)); });
  if (guard) { // A hood with only two glowing eyes inside, and spiked shoulders
    add([sph(.22, 0x05040C, mat4(0, 0, -.01)), tint(new T.SphereGeometry(.31, 22, 14, 0, TAU, 0, 1.95), 0x33265C, mat4(0, .02, .05, .5)), cone(.2, .42, 0x33265C, mat4(0, .2, .25, 2.05), 14), tint(new T.TorusGeometry(.235, .045, 8, 24), 0x4A3A80, mat4(0, .0, -.15, .12, 0, 0, 1, 1.2, 1)), tint(new T.CylinderGeometry(.24, .42, .24, 18, 1), 0x33265C, mat4(0, -.25, .03, 0, 0, 0, 1, 1, .8))], head, cloth);
    const eyes = new T.Mesh(join([-1, 1].map(d => sph(.036, 0xFFFFFF, mat4(d * .08, .0, -.225, 0, 0, d * .35, 1.35, .6, .6), 10, 8))), new T.MeshBasicMaterial({ color: 0xFF3048, fog: false, toneMapped: false })); head.add(eyes); [-1, 1].forEach(d => { const e = halo(0xFF2A48, .3, .8); e.position.set(d * .08, 0, -.27); head.add(e); });
    add([-1, 1].flatMap(d => [cone(.09, .34, gold, mat4(d * .42, 1.56, 0, 0, 0, -d * .5), 8), cone(.07, .24, gold, mat4(d * .53, 1.44, 0, 0, 0, -d * 1.05), 8)]), body);
  } else if (!bro) add([sph(.225, skin, mat4(0, 0, -.015)), tint(new T.SphereGeometry(.265, 20, 12, 0, TAU, 0, 1.75), bronze, mat4(0, .03, .01, .12)), tint(new T.TorusGeometry(.26, .035, 8, 22), 0xF0C468, mat4(0, .04, .0, Math.PI / 2 + .12)), box(.1, .24, .17, bronze, mat4(.21, -.12, -.09, 0, .3, 0)), box(.1, .24, .17, bronze, mat4(-.21, -.12, -.09, 0, -.3, 0)), tint(new T.CylinderGeometry(.26, .34, .12, 18, 1, false, -1.2, 2.4), bronze, mat4(0, -.14, .04)), box(.03, .16, .03, 0xF0C468, mat4(0, -.01, -.245)),
    sph(.032, 0x1B1B3A, mat4(.085, -.02, -.215), 8, 6), sph(.032, 0x1B1B3A, mat4(-.085, -.02, -.215), 8, 6), box(.1, .02, .02, 0x8A3B3B, mat4(0, -.12, -.215))], head), add(crest, head, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x005560, toneMapped: false }));
  else add([sph(.21, skin, mat4(0, 0, -.01, 0, 0, 0, .9, 1.08, .98)), sph(.15, skin, mat4(0, -.11, -.05, 0, 0, 0, .95, .85, 1)), // face and jaw
    tint(new T.SphereGeometry(.226, 22, 12, 0, TAU, 0, 1.6), 0x2B1B14, mat4(0, .02, .04, .42, 0, 0, .95, 1.06, 1)), // short dark hair
    sph(.026, skin, mat4(0, -.03, -.212, .25, 0, 0, .85, 1.6, .9), 8, 6), ...[-1, 1].flatMap(d => [box(.07, .013, .02, 0x2B1B14, mat4(d * .075, .05, -.193, 0, 0, d * -.38)), sph(.026, 0x1A1620, mat4(d * .075, .0, -.19, 0, 0, 0, 1.2, .5, .5), 8, 6)]), // sad brows and tired eyes
    sph(.035, 0x5E4038, mat4(0, -.12, -.188, 0, 0, 0, 1, .22, .4), 8, 6)], head, cloth);
  const lids = add([-1, 1].map(d => sph(.034, 0xA07C68, mat4(d * .075, .008, -.188, 0, 0, d * -.12, 1.2, .62, .62), 8, 6)), head, cloth); lids.visible = false;
  if (bro) { // The only blood: a stain on the stomach, round a broken arrow
    const stain = canvasTex(256, 256, g => { const spot = (x, y, r, c) => { const q = g.createRadialGradient(x, y, r * .55, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + "00"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }; [[128, 100, 74], [96, 120, 50], [158, 124, 54], [122, 148, 56], [170, 92, 36], [84, 88, 32]].forEach(q => spot(...q, "#7A0A0Cff")); [[90, 190, 9], [122, 214, 10], [154, 200, 9]].forEach(([x, y, r]) => { g.strokeStyle = "#7A0A0C"; g.lineCap = "round"; g.lineWidth = r; g.beginPath(); g.moveTo(x, 130); g.lineTo(x, y); g.stroke(); }); spot(128, 96, 34, "#2C0308ff"); });
    const st = new T.Mesh(new T.CylinderGeometry(.312, .256, .33, 24, 1, true, 2.95, 1.9), new T.MeshStandardMaterial({ map: stain, transparent: true, roughness: .5, depthWrite: false })); st.scale.z = .74; st.position.y = 1.045; body.add(st);
    const shaft = mat4(-.2, 1.08, -.12, -Math.PI / 2 + .2, 0, .75); add([cyl(.013, .013, .4, 0x6B4A2E, shaft.clone().multiply(mat4(0, .17, 0)), 6), ...[0, 1, 2].map(k => box(.07, .12, .006, 0x8E939C, shaft.clone().multiply(new T.Matrix4().makeRotationY(k * TAU / 3)).multiply(mat4(.03, .31, 0))))], body, cloth); }
  const limb = (x, y) => { const g = new T.Group(); g.position.set(x, y, 0); body.add(g); return g; };
  const legs = [-1, 1].map(d => { const hip = limb(d * .13, .74); add([tint(new T.CapsuleGeometry(.1, .2, 4, 10), skin, mat4(0, -.17, 0))], hip, cloth); const knee = new T.Group(); knee.position.y = -.35; hip.add(knee);
    add([tint(new T.CapsuleGeometry(.082, .2, 4, 10), skin, mat4(0, -.15, 0)), tint(new T.CylinderGeometry(.105, .09, .25, 12), bronze, mat4(0, -.15, -.015)), sph(.09, bro ? gold2 : 0xF0C468, mat4(0, -.02, -.05), 10, 8), box(.16, .08, .3, dark, mat4(0, -.34, -.05))], knee); return { hip, knee }; });
  const arms = [-1, 1].map(d => { const sh = limb(d * .37, 1.36); add([sph(.16, d > 0 ? bronze : gold2, mat4(0, .02, 0, 0, 0, 0, 1, .85, 1)), tint(new T.CapsuleGeometry(.082, .16, 4, 10), skin, mat4(0, -.17, 0))], sh); const el = new T.Group(); el.position.y = -.31; sh.add(el);
    add([tint(new T.CapsuleGeometry(.07, .14, 4, 10), skin, mat4(0, -.13, 0)), cyl(.09, .08, .17, dark, mat4(0, -.12, 0), 10), sph(.085, skin, mat4(0, -.29, 0), 10, 8)], el); return { sh, el }; });
  const shield = add([tint(new T.SphereGeometry(.5, 24, 8, 0, TAU, 0, .85), 0x2F6BE0, mat4(0, -.33, 0)), tor(.375, .035, gold, mat4(0, 0, 0, Math.PI / 2), TAU, 28)], arms[0].el); shield.position.set(-.1, -.14, 0); shield.rotation.z = Math.PI / 2; shield.rotateY(Math.PI + .1); // A gold star in the middle
  { const p = new T.Shape(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .115 : .275; return new T.Vector2(Math.cos(a) * r, Math.sin(a) * r); })), star = new T.Mesh(new T.ExtrudeGeometry(p, { depth: .07, bevelEnabled: true, bevelSize: .012, bevelThickness: .02, bevelSegments: 2 }).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: gold, roughness: .3, metalness: .45, emissive: 0x6A4A00, emissiveIntensity: .5 })); star.position.y = .1; star.castShadow = true; shield.add(star); }
  const cg = new T.PlaneGeometry(.66, 1.02, 5, 8); cg.translate(0, -.51, 0); const cape = mesh(cg, new T.MeshLambertMaterial(guard || bro ? { color: guard ? 0x3A2A6B : 0x2747A8, side: T.DoubleSide } : { color: 0x00A0B3, emissive: 0x005560, toneMapped: false, side: T.DoubleSide }) /* the theme blue #00E5FF once the lights are on it */); cape.position.set(0, 1.46, .25); body.add(cape);
  const grip = new T.Group(); grip.position.y = -.29; arms[1].el.add(grip); // Both swords are held by the grip, tip away from the hand.
  const sword = makeSword(guard ? { blade: 0x3A2030, light: 0xFF1E3C, power: 1.1, a: 0xFF2A48, b: 0xFF8A9A } : undefined); sword.scale.setScalar(.82); sword.position.y = -1.6; sword.visible = false;
  const wood = mesh(join([box(.13, 1.02, .05, 0xD9A566, mat4(0, .72, 0)), cone(.075, .2, 0xD9A566, mat4(0, .12, 0, Math.PI, 0, 0, 1, 1, .5), 4), box(.42, .08, .1, 0x8A5530, mat4(0, 1.26, 0)), cyl(.04, .04, .3, 0x6B3E26, mat4(0, 1.42, 0), 8), sph(.07, 0x8A5530, mat4(0, 1.58, 0), 8, 6)]), cloth); wood.position.y = -1.42; grip.add(sword, wood);
  const cape0 = cg.attributes.position.array.slice(); scene.add(o);
  return { o, body, head, legs, arms, cape, sword, wood, shield, lids, pose(p) {
    const s = Math.sin(p.phase), still = p.still, r = still ? 0 : 1;
    [0, 1].forEach(i => { const q = i ? 1 : -1, a = p.air ? (i ? 1.15 : -.5) : s * q * .95 * r; legs[i].hip.rotation.x = a; legs[i].knee.rotation.x = p.air ? (i ? -1.5 : -.8) : -Math.max(0, Math.cos(p.phase) * q * -1) * 1.5 * r;
      arms[i].sh.rotation.set(p.air ? (i ? 2.2 : 1) : -s * q * .8 * r + (still ? .05 : 0), 0, q * (p.air ? .5 : .16)); arms[i].el.rotation.x = still ? .25 : 1.25; });
    if (p.raise) { arms[1].sh.rotation.set(Math.PI * p.raise, 0, .12); arms[1].el.rotation.x = 0; head.rotation.x = .3 * p.raise; grip.rotation.x = 0; } else { head.rotation.x = p.sad ? -.5 : 0; grip.rotation.x = still ? .5 : 1.1; }
    let twist = 0, lean = 0;
    if (p.atk) { const k = p.atk.k, e = 1 - (1 - k) ** 3; // Sword moves
      if (p.atk.kind === "slash") { arms[1].sh.rotation.set(1.75 - e * .5, 0, 1.5 - e * 2.5); arms[1].el.rotation.x = .15; grip.rotation.x = .1; twist = .7 - e * 1.5; }
      else { const q = Math.sin(Math.min(1, k * 1.25) * Math.PI); arms[1].sh.rotation.set(.5 + q * 1.1, 0, .05); arms[1].el.rotation.x = 1.4 * (1 - q); grip.rotation.x = 0; twist = q * .5; lean = -q * .3; } }
    body.position.y = p.air || still ? Math.sin(clock * 2.2) * .012 : Math.abs(Math.cos(p.phase)) * .07; body.rotation.x = still ? 0 : p.air ? -.12 : -.2; body.rotation.y = (p.air || still ? 0 : s * .1) + twist; body.rotation.x += lean;
    const P = cg.attributes.position, w = calm.matches ? 0 : 1, blow = still ? .12 : p.air ? .75 + p.vy / 1500 : .62;
    for (let i = 0; i < P.count; i++) { const y = -cape0[i * 3 + 1], x = cape0[i * 3]; P.setXYZ(i, x * (1 + y * .25), -y * Math.cos(blow * .8), y * Math.sin(blow) * 1.05 + Math.sin(clock * (still ? 2 : 9) - y * 5 + x * 3) * .07 * y * w); } P.needsUpdate = true; cg.computeVertexNormals();
  } };
};
const hero = makeFighter(), brother = makeFighter({ brother: true }); brother.o.visible = brother.wood.visible = brother.shield.visible = false;
{ // Dress the hero's skeleton in the shared pieces
  const h = Look.hero(), k = .9, hang = (joint, piece, turn = false, keep = []) => Look.hang(joint, piece, { scale: k, turn, keep });
  hero.head.position.y = 1.82 * k; hang(hero.head, h.head);
  hang(hero.body, h.torso, false, [hero.head, hero.cape, ...hero.legs.map(l => l.hip), ...hero.arms.map(a => a.sh)]);
  hero.legs.forEach((l, i) => { const q = i ? h.legR : h.legL; l.hip.position.set((i ? .13 : -.13) * k, .88 * k, 0); l.knee.position.y = -.41 * k; hang(l.hip, q.thigh, false, [l.knee]); hang(l.knee, q.shin); });
  hero.arms.forEach((a, i) => { const q = i ? h.right : h.left, grip = hero.sword.parent; a.sh.position.set((i ? .4 : -.4) * k, 1.5 * k, 0); a.el.position.y = -.36 * k; hang(a.sh, q.upper, false, [a.el]); hang(a.el, q.fore, false, [grip, hero.shield]); });
  hero.shield.geometry = new T.BufferGeometry(); hang(hero.shield, h.shield, true); hero.sword.clear(); hero.sword.position.y = 0; hero.sword.scale.setScalar(1); hero.sword.add(heroSword(k, 0)); hero.cape.material = h.cape;
}
// The raised shield: the round shield comes forward inside a curved wall of blue light.
const ward = new T.Mesh(new T.SphereGeometry(1.25, 28, 14, 0, TAU, 0, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })), wardRim = new T.Mesh(new T.TorusGeometry(1.25 * Math.sin(1), .025, 6, 48), ward.material); wardRim.position.z = -1.25 * Math.cos(1); ward.add(wardRim); ward.visible = false; scene.add(ward);
const shieldRest = { p: hero.shield.position.clone(), q: hero.shield.quaternion.clone() }, sP = new T.Vector3(), sQ = new T.Quaternion(), sQ2 = new T.Quaternion(), faceOut = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, -1));
function raiseShield(k, bump) { // k: 0 down, 1 up
  const s = hero.shield, el = hero.arms[0].el; s.position.copy(shieldRest.p); s.quaternion.copy(shieldRest.q); s.scale.setScalar(1); ward.visible = k > .02; if (!ward.visible) return;
  hero.arms[0].sh.rotation.set(1.25 * k, 0, .35 * k); el.rotation.x = 1.25 - .55 * k; hero.o.updateMatrixWorld(true);
  sP.set(-.08, 1.12, -.62 + bump * .2); hero.o.localToWorld(sP); el.worldToLocal(sP); s.position.lerp(sP, k); el.getWorldQuaternion(sQ).invert(); hero.o.getWorldQuaternion(sQ2).multiply(faceOut); s.quaternion.slerp(sQ.multiply(sQ2), k); s.scale.setScalar(1 + .35 * k);
  ward.position.copy(hero.o.position); ward.position.y += 1.1; ward.rotation.y = hero.o.rotation.y; ward.scale.setScalar(.6 + .4 * k + bump * .12); ward.material.opacity = k * (.3 + bump * .3);
}
const swoosh = new T.Mesh(new T.RingGeometry(1.0, 2.3, 40, 1, 0, 2.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); scene.add(swoosh);
const stab = new T.Mesh(new T.ConeGeometry(.22, 3, 12, 1, true).rotateX(-Math.PI / 2), swoosh.material.clone()); scene.add(stab);
const blob = new T.Mesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: softTex, color: 0x02081C, transparent: true, opacity: .75, depthWrite: false, fog: false })); scene.add(blob);

// ---- far away things that travel with the camera
const far = new T.Group(); scene.add(far);
const moon = new T.Mesh(new T.CircleGeometry(9, 48), new T.MeshBasicMaterial({ color: 0xFFF6DC, fog: false, toneMapped: false })), moonHalo = halo(0xCFE6FF, 74, .6); moon.position.set(34, 47, -165); moonHalo.position.set(34, 47, -166); far.add(moonHalo, moon);

// ---- sparkles: one cloud of points
const MAX = 700, sp = { pos: new Float32Array(MAX * 3), col: new Float32Array(MAX * 3), siz: new Float32Array(MAX), d: Array.from({ length: MAX }, () => ({ t: 9, life: 1 })), i: 0 }, sg = new T.BufferGeometry();
sg.setAttribute("position", new T.BufferAttribute(sp.pos, 3)); sg.setAttribute("color", new T.BufferAttribute(sp.col, 3)); sg.setAttribute("size", new T.BufferAttribute(sp.siz, 1));
const sparkMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 600 }, map: { value: softTex } }, vertexShader: "attribute float size; attribute vec3 color; varying vec3 c; uniform float k; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(90.,size*k/max(.6,-p.z)); gl_Position=projectionMatrix*p; }", fragmentShader: "uniform sampler2D map; varying vec3 c; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(c*(a+a*a),a); }" });
const sparks = new T.Points(sg, sparkMat); sparks.frustumCulled = false; scene.add(sparks);
function burst(x, y, z, n, colors, power = 260, o = {}) {
  if (calm.matches) n = Math.ceil(n / 3); const p = { x, y, z }, v = power * U;
  for (let i = 0; i < n; i++) { const d = sp.d[sp.i = (sp.i + 1) % MAX], a = Math.random() * TAU, b = Math.random() * 2 - 1, q = Math.sqrt(1 - b * b), s = v * (.3 + Math.random() * .7);
    Object.assign(d, { x: p.x + (o.wide || 0) * (Math.random() - .5), y: p.y, z: p.z + (o.wide || 0) * (Math.random() - .5), vx: Math.cos(a) * q * s, vy: b * s + (o.up || 0) * U, vz: Math.sin(a) * q * s, g: (o.g ?? 300) * U, r: (o.r || 5) * .05 * (.6 + Math.random() * .8), t: 0, life: (o.life || .8) * (.6 + Math.random() * .6), c: new T.Color(colors[i % colors.length]) }); }
}
const rings = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.t = 9; m.visible = false; scene.add(m); return m; }); let ringI = 0;
function ring(x, y, z, c, to = 90) { const m = rings[ringI = (ringI + 1) % 6], _ = m.position.set(x, y, z); m.material.color.set(c); m.to = to * U; m.t = 0; }
function sparkle(dt) {
  sp.d.forEach((d, i) => { if (d.t >= d.life) { sp.siz[i] = 0; return; } d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vy -= d.g * dt; const f = 1 - dt * 1.4; d.vx *= f; d.vz *= f; const k = Math.max(0, 1 - d.t / d.life); sp.pos.set([d.x, d.y, d.z], i * 3); sp.col.set([d.c.r * k, d.c.g * k, d.c.b * k], i * 3); sp.siz[i] = d.r * 2.6; });
  for (const a of Object.values(sg.attributes)) a.needsUpdate = true;
  for (const m of rings) { m.t += dt; m.visible = m.t < .55; const k = m.t / .55; m.scale.setScalar(.1 + m.to * (1 - (1 - k) ** 2)); m.material.opacity = Math.max(0, 1 - k) * .9; m.quaternion.copy(cam.quaternion); }
}

// ---- the forest, built once
const W3 = { parts: [], beasts: [], thorns: [], pillars: [] };
G.beast = join([sph(.52, 0x4A1F6E, mat4(0, .6, 0), 18, 14), ...Array.from({ length: 30 }, (_, k) => { const y = 1 - (k + .5) / 15, q = Math.sqrt(1 - y * y), a = k * 2.4, v = new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (v.z < -.55) return null; return cone(.1, .36, k % 2 ? 0xB44BE0 : 0xE07BFF, new T.Matrix4().compose(v.clone().multiplyScalar(.64).add(new T.Vector3(0, .6, 0)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v), new T.Vector3(1, 1, 1)), 6); }).filter(Boolean),
  ...[-1, 1].flatMap(d => [sph(.15, 0xFFF6A0, mat4(d * .19, .72, -.42), 12, 8), sph(.075, 0x1A0A2A, mat4(d * .18, .72, -.55), 8, 6), box(.24, .05, .06, 0x2A0F44, mat4(d * .19, .9, -.5, 0, 0, d * .45)), sph(.15, 0x34134F, mat4(d * .25, .08, -.05, 0, 0, 0, 1, .6, 1.4), 10, 6)]), ...[-1, 0, 1].map(k => cone(.045, .13, 0xffffff, mat4(k * .11, .42, -.5, Math.PI, 0, 0), 5))]);
G.bush = (() => { const l = []; for (let k = 0; k < 5; k++) l.push(tint(new T.IcosahedronGeometry(.62, 2), new T.Color().setScalar(.8 + k * .08), mat4(Math.cos(k * 1.3) * .6, .3 + (k % 2) * .25, Math.sin(k * 1.3) * .5))); const g = join(l), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, P.getX(i) * .6, P.getY(i) * .7 + .3, P.getZ(i) * .6); return g; })();
G.crystal = join([[0, 0, .24, 1.3, 0], [.3, .1, .17, .8, -.35], [-.28, .12, .16, .9, .32], [.05, -.28, .14, .6, .1]].map(([x, z, q, h, t]) => tint(new T.CylinderGeometry(.02, q, h, 5), 0x9FF4FF, mat4(x, h / 2 - .05, z, 0, 0, t))));

// Clearings. The sword is in a different one each time.
const r0 = rnd(4242), GLADES = Array.from({ length: 7 }, (_, k) => { const a = k * TAU / 7 + r0() * .4, d = 72 + (k * 3 % 7) * 6; return { x: Math.sin(a) * d, z: Math.cos(a) * d }; });
const clear = (x, z, q) => Math.hypot(x, z) > 6 + q && GLADES.every(g => Math.hypot(x - g.x, z - g.z) > 9.5 + q);
(function buildForest() {
  const r = rnd(777), d = new T.Object3D(), g = new T.Group(); scene.add(g);
  const spot = (min = 0, max = SIZE - 2) => { const a = r() * TAU, q = Math.sqrt(min * min + r() * (max * max - min * min)); return { x: Math.sin(a) * q, z: Math.cos(a) * q }; };
  W3.spot = spot;
  // Copies are kept in squares, so only the near ones are drawn.
  const many = (geo, all, { size = 24, reach = 74, from = 0, m = paint, cast = false, keep = false } = {}) => { const parts = {}; for (const q of all) (parts[Math.floor(q.x / size) + "," + Math.floor(q.z / size)] ||= []).push(q);
    for (const n in parts) { const list = parts[n], [i, j] = n.split(",").map(Number), im = new T.InstancedMesh(geo, m, list.length); list.forEach((q, k) => { d.position.set(q.x, q.y, q.z); d.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0); d.scale.set(q.s, q.sy || q.s, q.s); d.updateMatrix(); im.setMatrixAt(k, d.matrix); if (keep) (q.refs ||= []).push([im, k, d.matrix.clone()]); im.setColorAt(k, new T.Color(q.c ?? 0xffffff)); });
      im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); W3.parts.push({ im, x: (i + .5) * size, z: (j + .5) * size, reach, from }); } };
  // Ground
  const tg = new T.PlaneGeometry(420, 420, 190, 190).rotateX(-Math.PI / 2), P = tg.attributes.position, C = [], c = new T.Color(), c2 = new T.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, land(x, z)); c.setHex(0); for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) c.add(c2.setHex(zone(x + a, z + b).grass).multiplyScalar(.2)); c.multiplyScalar(.55 + .22 * Math.sin(x * .5) * Math.sin(z * .43) + .12 * Math.sin(x * .17 + z * .21)); C.push(c.r, c.g, c.b); }
  tg.setAttribute("color", new T.Float32BufferAttribute(C, 3)); tg.computeVertexNormals(); const ground = new T.Mesh(tg, new T.MeshLambertMaterial({ vertexColors: true })); ground.receiveShadow = true; g.add(ground);
  // Trees: a loose grid, shaken up, with a thick wall of them at the edge
  const trunks = [], crowns = [];
  for (let gx = -168; gx <= 168; gx += 6.1) for (let gz = -168; gz <= 168; gz += 6.1) {
    const x = gx + (r() - .5) * 5.4, z = gz + (r() - .5) * 5.4, q = Math.hypot(x, z); if (q > 168 || !clear(x, z, 0) || r() < .1) continue;
    const s = .62 + r() * .75, y = land(x, z), k = zone(x, z), ry = r() * 6; trunks.push({ x, y: y - .3, z, s, ry, rx: (r() - .5) * .07, rz: (r() - .5) * .07, c: new T.Color(k.trunk).multiplyScalar(.75 + r() * .5) });
    const tree = trunks[trunks.length - 1]; tree.sol = []; tree.with = []; if (q < SIZE + 3) { const o = { x, z, r: s * 1.02, top: 99 }; solids.push(o); tree.sol.push(o); } const c0 = crowns.length;
    const h = 11 + r() * 6; crowns.push({ x, y: y + h * s + 4.5, z, s: (.95 + r() * .5) * s * 1.15, ry, c: k.leaf[Math.floor(r() * 3)] }); if (r() < .6) crowns.push({ x: x + (r() - .5) * 5, y: y + h * s + 1.5 + 2 * s, z: z + (r() - .5) * 5, s: (.4 + r() * .35) * s * 1.1, ry: r() * 6, c: k.leaf[Math.floor(r() * 3)] });
    tree.with = crowns.slice(c0);
  }
  many(G.trunk, trunks, { keep: true, m: seeThrough(new T.MeshLambertMaterial()), cast: true }); many(G.crown, crowns, { reach: 36, keep: true }); many(G.crownFar, crowns, { from: 36, keep: true });
  const scatter = (n, f, ok = () => true) => { const l = []; for (let i = 0; i < n; i++) { const q = spot(0, SIZE + 8); if (!ok(q)) continue; l.push({ ...q, y: land(q.x, q.z), ry: r() * 6, ...f(q) }); } return l; };
  const free = q => solids.every(o => Math.hypot(o.x - q.x, o.z - q.z) > o.r + 1.6);
  many(G.tuft, scatter(48000, q => ({ s: .9 + r() * 1.3, c: new T.Color(zone(q.x, q.z).grass).multiplyScalar(.75 + r() * .5) })), { size: 12, reach: 34 });
  many(G.fern, scatter(3400, q => ({ s: .9 + r() * .9, c: new T.Color(zone(q.x, q.z).grass).multiplyScalar(.7) })), { size: 16, reach: 46 });
  many(G.flower, scatter(2800, () => ({ s: 1 + r() * .7, c: [0xffffff, 0xBFD8FF, 0xFFF3C8, 0xFFE9A0][Math.floor(r() * 4)] })), { size: 16, reach: 38 });
  W3.bushes = scatter(950, q => ({ s: .8 + r() * .8, c: zone(q.x, q.z).leaf[1] }), q => clear(q.x, q.z, 1)); many(G.bush, W3.bushes, { keep: true, reach: 60, cast: true });
  const cr = scatter(190, () => ({ s: .7 + r() * .9 }), q => clear(q.x, q.z, 0)); many(G.crystal, cr, { reach: 60, m: new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x0088B8, emissiveIntensity: .9 }) });
  const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.Float32BufferAttribute(cr.flatMap(q => [q.x, q.y + .5, q.z]), 3)); g.add(new T.Points(cg, new T.PointsMaterial({ map: softTex, color: 0x00C8F0, size: 3.6, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false })));
  const rocks = scatter(200, () => ({ s: .8 + r() * .8 }), q => clear(q.x, q.z, -2) && free(q)); many(G.rock, rocks, { cast: true, keep: true }); rocks.forEach(o => { o.sol = [{ x: o.x, z: o.z, r: o.s * 1.1, top: o.y + o.s * .75 }]; solids.push(...o.sol); });
  const logs = scatter(130, () => ({ s: 1 + r() * .4 }), q => clear(q.x, q.z, 2) && free(q)); many(G.log, logs, { cast: true, keep: true }); logs.forEach(o => { o.sol = []; for (let k = -2; k <= 2; k++) solids.push({ x: o.x + Math.cos(o.ry) * k * .75 * o.s, z: o.z - Math.sin(o.ry) * k * .75 * o.s, r: .5 * o.s, top: o.y + .95 * o.s }); o.sol = solids.slice(-5); });
  // Old ruins in every clearing
  const ruins = []; for (const q of GLADES) for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + r(), x = q.x + Math.sin(a) * 9.6, z = q.z + Math.cos(a) * 9.6; ruins.push({ x, y: land(x, z) - .1, z, s: 1.3, ry: r() * 3, rz: (r() - .5) * .16 }); const o = { x, z, r: .6, top: 99 }; solids.push(o); ruins[ruins.length - 1].sol = [o]; } many(G.ruin, ruins, { cast: true, keep: true });
  W3.movable = [...trunks, ...W3.bushes, ...rocks, ...logs, ...ruins]; // things that step aside for the trail
  // Moonbeams and fireflies
  const bm = new T.MeshBasicMaterial({ map: beamTex, color: LOOK.key, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  for (let k = 0; k < 160; k++) { const q = spot(), m = new T.Mesh(new T.PlaneGeometry(3 + r() * 3, 26), bm); m.position.set(q.x, 11, q.z); m.rotation.set(0, r() * .8 - .4, -.35); g.add(m); W3.parts.push({ im: m, x: q.x, z: q.z, reach: 62, from: 5 }); }
  const fl = []; for (let i = 0; i < 4600; i++) { const q = spot(); fl.push(q.x, land(q.x, q.z) + .4 + r() * 4.5, q.z); } const fg = new T.BufferGeometry(); fg.setAttribute("position", new T.Float32BufferAttribute(fl, 3)); W3.flies = new T.Points(fg, new T.PointsMaterial({ map: softTex, color: 0xDFFFB0, size: .28, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); g.add(W3.flies);
  // Dangers
  const open = (min, gap) => { let q; for (let k = 0; k < 80; k++) { q = spot(min); if (solids.every(o => Math.hypot(o.x - q.x, o.z - q.z) > o.r + gap) && W3.thorns.every(o => Math.hypot(o.x - q.x, o.z - q.z) > 5) && GLADES.every(o => Math.hypot(o.x - q.x, o.z - q.z) > 10)) break; } return q; };
  for (let i = 0; i < THORNS; i++) { const q = open(12, 1), m = mesh(G.bramble); m.rotation.y = r() * 3; m.position.set(q.x, land(q.x, q.z), q.z); m.scale.set(1.1, 2.3, 1.1); const h = halo(0xFF3030, 3, .25); h.position.y = .4; m.add(h); g.add(m); W3.thorns.push({ ...q, m, kind: "thorn", cos: Math.cos(m.rotation.y), sin: Math.sin(m.rotation.y) }); }
  for (let i = 0; i < BEASTS; i++) { const k = i < 14 ? GLADES[i % 7] : null, q = k ? { x: k.x + (i < 7 ? 11.5 : -11.5), z: k.z + 3 } : open(24, .8), m = new T.Group(), b = mesh(G.beast), h = halo(0xC04BFF, 2.6, .35); h.position.y = .6; m.add(b, h); m.body = b; g.add(m); W3.beasts.push({ home: q, m, kind: "beast" }); }
  W3.coins = new T.InstancedMesh(join([tint(new T.CylinderGeometry(.3, .3, .07, 22), 0xFFC93F, mat4(0, 0, 0, Math.PI / 2)), tor(.28, .035, 0xFFE9A0, mat4(), TAU, 22), box(.07, .26, .1, 0xFFF0B8)]), new T.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .3, emissive: 0xB06A00, emissiveIntensity: .55 }), REWARD); W3.coins.frustumCulled = false; W3.coins.visible = false; g.add(W3.coins);
  // The stone circle and the sword
  const s = W3.goal = new T.Group(); g.add(s); s.add(mesh(G.rock)); W3.sword = heroSword(1.9, 1.9); s.add(W3.sword);
  W3.shaft = new T.Mesh(new T.CylinderGeometry(.6, 2.1, 30, 28, 1, true), new T.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, opacity: .2, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false, fog: false })); W3.shaft.position.y = 15; s.add(W3.shaft); W3.beacon = halo(0x00E5FF, 14, .4); W3.beacon.position.y = 2; s.add(W3.beacon);
  for (let i = 0; i < PILLARS; i++) { const p = mesh(G.column); p.scale.setScalar(1.25); s.add(p); W3.pillars.push(p); }
  scene.background = canvasTex(4, 256, q => { const v = q.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, LOOK.sky[0]); v.addColorStop(.34, LOOK.sky[1]); v.addColorStop(.6, LOOK.sky[2]); v.addColorStop(1, LOOK.sky[2]); q.fillStyle = v; q.fillRect(0, 0, 4, 256); });
  key.color.set(LOOK.key); lamp.color.set(0x7FE8FF);
})();
function placeGoal(q) { // Puts the sword and its open circle of pillars in one clearing.
  goal.x = q.x; goal.z = q.z; const y0 = land(q.x, q.z); W3.goal.position.set(q.x, y0, q.z);
  W3.pillars.forEach((p, i) => { const a = (i + .5) / PILLARS * TAU, x = Math.sin(a) * RING, z = Math.cos(a) * RING; p.position.set(x, land(q.x + x, q.z + z) - y0 - .3, z); solids[W3.first + i] = { x: q.x + x, z: q.z + z, r: .6, top: 99 }; });
}
W3.first = solids.length; // the pillars' own places in the list of solid things
