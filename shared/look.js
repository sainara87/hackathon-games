/*
 * The look that all four levels share: the gladiator, the sword and shield, Ember, the prison guard
 * and the dungeon stone. Every level loads this file, so a change here shows up everywhere.
 *
 *   const Look = AcademyLook(THREE, renderer);
 *
 * It works with each level's own version of three.js (r147 and up).
 */
window.AcademyLook = function (THREE, renderer) {
'use strict';
const ACCENT = '#00e5ff', TAU = Math.PI * 2, PI = Math.PI, V3 = THREE.Vector3, { Group, Mesh } = THREE;
// Newer versions of three.js convert colors by themselves; older ones need it done here.
const managed = parseInt(THREE.REVISION) >= 152 && THREE.ColorManagement.enabled !== false;
const col = c => { const k = new THREE.Color(c); return managed ? k : k.convertSRGBToLinear(); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); f(q, w, h); const t = new THREE.CanvasTexture(c); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
// The same soft reflections in every level, so the armor shines the same way.
const env = (() => { const e = new THREE.Scene(), box = new THREE.BoxGeometry(5, 5, 5); e.background = col('#8fc4de'); for (const [x, y, z, c] of [[0, 9, 2, '#fff'], [8, 3, 5, '#dff4ff'], [-8, 2, 3, '#bfe6fa'], [0, -8, 0, '#4d6f80'], [3, 2, -9, '#6f9db5']]) { const m = new Mesh(box, new THREE.MeshBasicMaterial({ color: col(c) })); m.position.set(x, y, z); e.add(m); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(e, 0.04).texture; p.dispose(); return t; })();

/* ---------- small building helpers ---------- */
const std = (c, o = {}) => { const q = { roughness: 0.72, envMap: env, envMapIntensity: 0.35, ...o }; if (q.emissive) q.emissive = col(q.emissive); return new THREE.MeshStandardMaterial({ color: col(c), ...q }); };
const mats = {}, mat = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = std(c, o)); };
const metal = c => mat(c, { metalness: 0.75, roughness: 0.3, envMapIntensity: 1.25 }), basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: managed ? c : col(c), toneMapped: false, ...o });
const beamM = (c, o) => basic(c, { transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 });
const M = { gold: metal('#d9a52e'), steel: metal('#b9d3df'), iron: metal('#6d8c9d'), wood: mat('#a8713f'), wood2: mat('#74492a'), spike: metal('#c9d6de'), dark: mat('#1a1720', { roughness: 0.5 }), white: mat('#ffffff', { roughness: 0.25 }) };
const G = { s: new THREE.SphereGeometry(1, 28, 20), b: new THREE.BoxGeometry(1, 1, 1), c: new THREE.CylinderGeometry(1, 1, 1, 24), k: new THREE.ConeGeometry(1, 1, 20), h: new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, PI / 2) };
const cache = {}, geo = (k, f) => cache[k] || (cache[k] = f());
function put(p, g, m, pos = [0, 0, 0], s = 1, r) { const o = new Mesh(g, m); o.position.set(...pos); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
const cap = (r, l) => geo('cap' + r + l, () => new THREE.CapsuleGeometry(r, l, 8, 16)), tor = (r, t, a = TAU) => geo('tor' + r + t + a, () => new THREE.TorusGeometry(r, t, 10, 36, a));
const grp = (p, x = 0, y = 0, z = 0) => { const g = new Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
const starShape = (R, k) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? R * k : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return s; };
const starG = new THREE.ExtrudeGeometry(starShape(1, 0.45), { depth: 0.25, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
const softT = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const glow = (p, c, size, y, a) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softT, color: managed ? c : col(c), transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); s.scale.setScalar(size); s.position.y = y; p.add(s); return s; };

/* ---------- the gladiator ----------
 * Built in pieces, each at its own joint, facing -z. A level hangs the pieces on its own skeleton,
 * so its moves stay as they were. Sizes: hips 0.88 up, knees 0.41 below them, shoulders 1.5 up and
 * 0.4 out, elbows 0.36 below them, hands 0.31 below the elbows, middle of the head 1.82 up. */
function hero() {
  const gold = std('#e6a531', { metalness: 0.6, roughness: 0.3, envMapIntensity: 1.1, emissive: '#7a4300', emissiveIntensity: 0.28 }), dark = std('#8a4f1d', { metalness: 0.4, roughness: 0.5, envMapIntensity: 0.8 }), skin = std('#d79a6a'), leather = std('#7a4326'), red = std('#a62f35'), cyan = std('#00a9c2', { emissive: '#0090a8', emissiveIntensity: 0.4, toneMapped: false }), capeM = std('#0096b0', { emissive: '#0080a0', emissiveIntensity: 0.35, toneMapped: false, side: THREE.DoubleSide });
  const cyl = (a, b, h, n = 16, open) => new THREE.CylinderGeometry(a, b, h, n, 1, open), sph = (r, ...q) => new THREE.SphereGeometry(r, 24, 16, ...q), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const torso = grp(), head = grp();
  put(torso, cyl(0.31, 0.24, 0.62, 24), gold, [0, 1.27, 0], [1, 1, 0.68]); put(torso, sph(0.3), gold, [0, 1.54, 0], [1.05, 0.45, 0.7]);
  for (const k of [-1, 1]) { put(torso, sph(0.15), gold, [k * 0.13, 1.42, -0.15], [1, 0.8, 0.5]); for (const y of [1.24, 1.12]) put(torso, sph(0.07), gold, [k * 0.075, y, -0.165], [1, 0.75, 0.5]); }
  put(torso, cyl(0.26, 0.27, 0.1, 24), leather, [0, 0.98, 0], [1, 1, 0.75]); put(torso, sph(0.07), gold, [0, 0.98, -0.2], [1.1, 1, 0.5]); put(torso, cyl(0.08, 0.09, 0.12), skin, [0, 1.66, 0]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(torso, box(0.12, 0.34, 0.035), i % 2 ? leather : red, [Math.sin(a) * 0.27, 0.79, Math.cos(a) * 0.21], 1, [-0.18 * Math.cos(a), a, 0]); }
  put(head, sph(0.165), skin, [0, -0.01, -0.01]); put(head, sph(0.2, 0, TAU, 0, PI * 0.56), gold, [0, 0.02, 0]); put(head, cyl(0.2, 0.215, 0.13, 24, true), gold, [0, -0.05, 0.015]); put(head, cyl(0.255, 0.29, 0.03, 28), gold, [0, 0.03, -0.01]);
  for (const k of [-1, 1]) { put(head, box(0.03, 0.2, 0.13), gold, [k * 0.155, -0.1, -0.1]); put(head, sph(0.021), std('#16202a', { roughness: 0.3 }), [k * 0.062, -0.035, -0.163]); }
  put(head, box(0.3, 0.03, 0.02), dark, [0, 0.005, -0.2]); put(head, box(0.028, 0.12, 0.03), gold, [0, -0.045, -0.185]); put(head, cyl(0.225, 0.25, 0.09, 24, true), gold, [0, -0.15, 0.04]);
  for (let i = 0; i < 15; i++) { const a = -0.75 + i / 14 * 2.6; put(head, box(0.055, 0.2, 0.075), cyan, [0, Math.cos(a) * 0.31 + 0.02, Math.sin(a) * 0.31], 1, [a, 0, 0]); }
  const arm = k => { const upper = grp(), fore = grp(); put(upper, sph(0.17), gold, [0, 0.03, 0], [1, 0.85, 1]); put(upper, sph(0.13), dark, [k * 0.03, -0.05, 0], [1.1, 0.8, 1.1]); put(upper, cyl(0.075, 0.065, 0.3), skin, [k * 0.02, -0.2, 0]); put(fore, cyl(0.068, 0.055, 0.3), leather, [0, -0.13, 0]); put(fore, sph(0.07), skin, [0, -0.31, 0]); return { upper, fore }; };
  const leg = () => { const thigh = grp(), shin = grp(); put(thigh, cyl(0.115, 0.09, 0.42), skin, [0, -0.2, 0]); put(shin, cyl(0.095, 0.065, 0.4), skin, [0, -0.2, 0]); put(shin, cyl(0.108, 0.078, 0.32), gold, [0, -0.19, -0.012]); put(shin, sph(0.09), gold, [0, -0.01, -0.04]); put(shin, box(0.13, 0.08, 0.29), leather, [0, -0.42, -0.06]); return { thigh, shin }; };
  return { torso, head, right: arm(1), left: arm(-1), legL: leg(), legR: leg(), sword: sword(), shield: shield(), cape: capeM };
}
// The glowing sword. The hand is at the origin and the blade points up.
function sword() {
  const g = grp(), gold = metal('#d9a52e'), leather = mat('#7a4326'), blade = basic('#00dcf6', { fog: false }), edge = basic('#d8fcff', { fog: false });
  put(g, new THREE.CylinderGeometry(0.026, 0.026, 0.2, 12), leather); put(g, G.s, gold, [0, -0.12, 0], 0.045); put(g, G.b, gold, [0, 0.11, 0], [0.24, 0.05, 0.07]);
  for (const [q, m, p, s] of [[G.b, blade, [0, 0.48, 0], [0.085, 0.72, 0.022]], [geo('tip', () => new THREE.ConeGeometry(0.06, 0.16, 4)), blade, [0, 0.92, 0], [1, 1, 0.28]], [G.b, edge, [0, 0.45, 0], [0.02, 0.6, 0.03]]]) put(g, q, m, p, s).castShadow = false;
  for (let i = 0; i < 5; i++) glow(g, ACCENT, 0.5, 0.2 + i * 0.17, 0.42); glow(g, ACCENT, 1.5, 0.5, 0.22); return g;
}
// The round blue shield with a white star. Its face points along +y.
function shield() {
  const g = grp(), gold = metal('#d9a52e'), star = new THREE.ExtrudeGeometry(starShape(0.27, 0.42), { depth: 0.03, bevelEnabled: false }); star.rotateX(-PI / 2); star.rotateY(PI / 2);
  put(g, new THREE.CylinderGeometry(0.4, 0.4, 0.045, 36), mat('#7a4326')); put(g, tor(0.4, 0.035), gold, [0, 0, 0], 1, [PI / 2, 0, 0]);
  put(g, new THREE.CylinderGeometry(0.37, 0.37, 0.02, 36), std('#00a9c2', { emissive: '#0090a8', emissiveIntensity: 0.5, roughness: 0.5, toneMapped: false }), [0, 0.025, 0]); put(g, star, std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.5 }), [0, 0.036, 0]); return g;
}
// Empties a joint of its old shapes and hangs the shared piece there. turn: true for a skeleton that faces +z.
function hang(joint, piece, { turn = false, scale = 1, keep = [] } = {}) { for (const c of [...joint.children]) if (!keep.includes(c)) joint.remove(c); const w = grp(joint); w.add(piece); w.scale.setScalar(scale); if (turn) w.rotation.y = PI; return w; }

// Lays an arm or leg piece from joint a to joint b, for a skeleton without joint rotations. fwd is the way its front faces.
const sx = new V3(), sy = new V3(), sz = new V3(), sm = new THREE.Matrix4();
function span(piece, a, b, fwd) { sy.subVectors(a, b).normalize(); sz.copy(fwd).multiplyScalar(-1); sx.crossVectors(sy, sz).normalize(); sz.crossVectors(sx, sy); piece.position.copy(a); piece.quaternion.setFromRotationMatrix(sm.makeBasis(sx, sy, sz)); }

/* ---------- the prison guard (faces +z) ---------- */
function makeMace(){const g=new Group(),iron=metal('#2b3038');put(g,G.c,mat('#07070b',{roughness:1}),[0,.2,0],[.035,.95,.035]);put(g,G.s,iron,[0,.78,0],.19);for(let i=0;i<18;i++){const y=1-2*(i+.5)/18,r=Math.sqrt(1-y*y),q=i*2.4,d=new V3(Math.cos(q)*r,y,Math.sin(q)*r),c=put(g,G.k,M.spike,[d.x*.24,.78+d.y*.24,d.z*.24],[.042,.2,.042]);c.quaternion.setFromUnitVectors(new V3(0,1,0),d)}return g}
function guard(){
 const g=new Group(),tilt=grp(g),legs=[],arms=[],stool=grp(g);stool.scale.y=.74;
 put(stool,G.c,M.wood,[0,.72,-.05],[.42,.09,.42]);for(let i=0;i<3;i++){const a=i*TAU/3+.5;put(stool,G.c,M.wood2,[Math.sin(a)*.28,.34,Math.cos(a)*.28-.05],[.05,.7,.05])}
 const iron=metal('#2b3038'),cloth=mat('#0d0f16',{side:2,roughness:.95}),coat=mat('#151a28',{roughness:.8}),bone=mat('#aeb3a6',{roughness:.6}),pit=mat('#07070b',{roughness:1}),red=basic('#ff1a0a'),halo=beamM('#ff1a0a',.3);
 const b=grp(tilt);
 // long armored legs
 for(const k of[-1,1]){const l=grp(b,k*.19,1.02,0),n=grp(l,0,-.43,0);put(l,cap(.125,.3),coat,[0,-.2,0]);put(n,G.s,iron,[0,.02,.05],[.13,.14,.13]);put(n,G.k,M.spike,[0,.04,.2],[.045,.17,.045],[PI/2,0,0]);put(n,cap(.1,.26),coat,[0,-.22,0]);put(n,G.b,iron,[0,-.24,.07],[.17,.34,.1]);put(n,G.b,pit,[0,-.52,.08],[.19,.13,.42]);put(n,G.k,iron,[0,-.52,.34],[.1,.2,.065],[PI/2,0,0]);legs.push({l,n})}
 // wide shoulders, narrow waist, iron ribs
 put(b,geo('gt',()=>new THREE.CylinderGeometry(.52,.29,.86,24)),coat,[0,1.46,0],[1,1,.62]);put(b,G.s,coat,[0,1.87,0],[.53,.16,.33]);
 for(let i=0;i<4;i++)for(const k of[-1,1])put(b,cap(.026,.22-i*.025),iron,[k*(.19-i*.018),1.74-i*.15,.315-i*.034],1,[.15,k*.45,PI/2+k*.32]);put(b,G.b,iron,[0,1.52,.29],[.06,.6,.06],[.13,0,0]);
 put(b,starG,M.gold,[.27,1.83,.27],.1,[-.2,.35,0]);put(b,G.c,pit,[0,1.05,0],[.32,.12,.24]);put(b,starG,iron,[0,1.05,.24],.12);
 for(let i=0;i<9;i++)put(b,tor(.05,.014),M.spike,[-.4+i*.1,1.62-Math.sin(i/8*PI)*.2-i*.02,.3+Math.sin(i/8*PI)*.05],1,[0,i%2*1.4,.5]);
 // torn coat and cape
 const rag=(gm,row,n,a)=>{const q=gm.attributes.position;for(let i=0;i<n;i++)q.setY(row+i,q.getY(row+i)+(i%2?-a:a*.5)*(1+(i%3)*.3));gm.computeVertexNormals();return gm};
 const tail=put(b,geo('gtail',()=>rag(new THREE.CylinderGeometry(.3,.52,.85,26,3,true,.55,TAU-1.1),81,27,.07)),cloth,[0,.62,0],[1,1,.8]);
 const cape=put(b,geo('gcape',()=>rag(new THREE.CylinderGeometry(.46,.8,1.6,22,4,true,PI/2+.15,PI-.3),92,23,.11)),cloth,[0,1.1,.02],[1,1,.7]);
 for(const k of[-1,1]){const a=grp(b,k*.6,1.84,0),pd=grp(b,k*.6,1.84,0);put(pd,G.h,iron,[k*.02,-.06,0],[.29,.27,.28],[0,0,-k*.3]);put(pd,tor(.27,.025),M.spike,[k*.02,-.06,0],1,[PI/2,-k*.3,0]);for(const [x,y,q,L] of[[-.04,.3,0,.42],[.15,.25,.55,.38],[.29,.1,1.1,.3]])put(pd,G.k,M.spike,[k*x,y,0],[.06,L,.06],[0,0,-k*q]);
  put(a,cap(.09,.34),coat,[k*.04,-.3,0]);const f=grp(a,k*.06,-.56,0);f.rotation.x=-.35;put(f,cap(.08,.26),coat,[0,-.15,0]);put(f,G.c,iron,[0,-.17,0],[.115,.26,.115]);put(f,G.k,M.spike,[k*.12,-.14,-.02],[.035,.2,.035],[0,0,-k*1.3]);put(f,G.s,iron,[0,-.37,0],[.1,.11,.1]);for(let i=0;i<4;i++)put(f,G.k,iron,[(i-1.5)*.05,-.5,.03],[.022,.19,.022],[PI-.25,0,0]);arms.push({a,f})}
 // skull face in a black hood
 const h=grp(b,0,2.24,.04);put(b,G.c,pit,[0,2.0,0],[.12,.24,.12]);put(b,geo('gcol',()=>new THREE.CylinderGeometry(.36,.27,.36,22,1,true,.75,TAU-1.5)),cloth,[0,2.05,0]);
 put(h,G.s,bone,[0,.1,0],[.255,.29,.27]);put(h,G.s,pit,[0,.09,-.06],[.31,.36,.3]);put(h,G.b,bone,[0,-.12,.13],[.26,.17,.2]);for(const k of[-1,1]){put(h,G.s,bone,[k*.15,-.0,.2],[.075,.045,.07],[0,0,k*.35]);put(h,G.s,pit,[k*.105,.12,.215],[.082,.078,.07]);put(h,G.k,pit,[k*.028,-.01,.275],[.02,.07,.02],[0,0,k*.25])}
 const E2=[-1,1].map(k=>{const q=grp(h,k*.1,.12,.275);put(q,cap(.017,.055),red,[0,0,0],1,[0,0,PI/2+k*.38]).castShadow=false;const o=new Mesh(G.s,halo);o.scale.set(.085,.06,.05);q.add(o);return q});
 const ey={set(o){for(const q of E2){q.visible=o>.01;q.scale.set(1,Math.max(.12,o),1)}}},brow=[];
 for(const k of[-1,1])brow.push(put(h,cap(.032,.13),iron,[k*.12,.25,.27],1,[0,0,PI/2+k*.35]));
 const mo=put(h,G.s,red,[0,-.13,.2],[.1,.03,.05]);for(let i=0;i<6;i++){put(h,G.k,M.white,[(i-2.5)*.04,-.09,.245],[.019,.08,.019],[PI,0,0]);put(h,G.k,M.white,[(i-2.5)*.038,-.175,.24],[.018,.07,.018])}
 for(const k of[-1,1]){put(h,G.b,iron,[k*.155,-.14,.15],[.06,.24,.22],[0,k*.25,k*-.12]);put(h,G.k,M.spike,[k*.21,-.17,.17],[.025,.13,.025],[0,0,-k*1.4])}put(h,G.b,iron,[0,-.235,.17],[.27,.06,.2]);
 const X=[];for(const k of[-1,1])for(const r of[-1,1])X.push(put(h,cap(.016,.1),M.white,[k*.105,.12,.29],1,[0,0,r*.8]));
 // horned iron helmet with the police star
 const hel=grp(h,0,.18,0);put(hel,geo('ghel',()=>new THREE.LatheGeometry([[.335,-.02],[.33,.08],[.29,.24],[.19,.38],[.07,.46],[0,.48]].map(q=>new THREE.Vector2(...q)),28)),metal('#2b3038'),[0,.02,-.01]);put(hel,tor(.335,.028),M.spike,[0,.02,-.01],1,[PI/2,0,0]);put(hel,G.k,M.spike,[0,.58,0],[.045,.34,.045]);put(hel,starG,M.gold,[0,.2,.3],.095,[-.3,0,0]);put(hel,G.b,iron,[0,-.09,.31],[.045,.24,.04]);
 for(const k of[-1,1])for(let i=0;i<20;i++){const q=i/19;put(hel,G.s,M.dark,[k*(.3+Math.sin(q*1.7)*.27),.12+q*q*.5,-.02],[.085*(1-q*.85),.085*(1-q*.75)+.02,.085*(1-q*.85)])}
 const bucket=grp(h,0,.12,0);put(bucket,geo('buck',()=>new THREE.CylinderGeometry(.42,.52,.8,28,1,true)),mat('#b9d3df',{metalness:.7,roughness:.35,side:2,envMapIntensity:1.2}),[0,.15,0]);put(bucket,G.c,M.steel,[0,.55,0],[.42,.03,.42]);put(bucket,tor(.52,.03),M.iron,[0,-.25,0],1,[PI/2,0,0]);bucket.rotation.z=.12;
 // spiked mace
 const club=grp(arms[0].f,0,-.4,.02);club.rotation.x=PI/2-.2;club.add(makeMace());
 const aura=new THREE.PointLight(col('#ff2010'),0,5);aura.position.set(0,1.6,.9);g.add(aura);g.scale.setScalar(1.24);
 const keyA=grp(b,-.37,1.0,.27);keyA.add(makeKey(.55));keyA.rotation.z=-PI/2;
 return Object.assign(g,{b,h,keyA,club,arms,legs,update(o){aura.intensity=o.rage?12+Math.sin(o.t*12)*6:0;const {t,eyes:e='open',sit=0,walk=0,arm=0,fall=0,mouth=0,bucket:bk=0,dizzy=0,key=1}=o,br=Math.sin(t*(e==='shut'?1.9:2.2));
  stool.visible=!!o.stool;b.position.set(0,sit?-.3:0,sit?-.02:0);b.rotation.x=sit?.12:.07;tilt.rotation.x=-fall*1.5;tilt.position.y=fall*.3;b.scale.set(1+br*.008,1,1+br*.014);cape.rotation.x=Math.sin(t*2)*.03;tail.scale.y=sit?.45:1;tail.position.y=sit?.86:.62;
  legs.forEach((q,i)=>{const w=Math.sin(walk*9+i*PI)*(walk?.55:0);q.l.rotation.x=sit?-1.45:w;q.l.rotation.z=sit?(i?.18:-.18):0;q.n.rotation.x=sit?1.35:Math.max(0,-w)*.8});
  arms[0].a.rotation.set(-arm,0,-.16);arms[1].a.rotation.set(sit?-.35:-arm*.35-.12,0,.2);
  h.rotation.x=e==='shut'?.42+br*.03:.06;h.rotation.z=dizzy?Math.sin(t*7)*.14:e==='shut'?.12:Math.sin(t*.7)*.05;h.rotation.y=e==='half'?Math.sin(t*9)*.12:0;
  ey.set(dizzy?0:e==='shut'?0:e==='half'?.4:1.15+Math.sin(t*9)*.12);X.forEach(x=>x.visible=!!dizzy&&!bk);brow.forEach((q,i)=>{q.position.y=.235;q.rotation.z=PI/2+(i?1:-1)*(e==='open'?.5:.1)});
  mo.scale.y=mouth?.03+Math.abs(Math.sin(t*15))*.05:e==='shut'?.03+br*.012:.022;hel.visible=!bk;bucket.visible=!!bk;keyA.visible=!!key}})}
function makeKey(s=1){const g=new Group(),m=mat('#ffcf3f',{metalness:.6,roughness:.28,emissive:'#a86a00',emissiveIntensity:.35,envMapIntensity:1.2});put(g,tor(.16,.045),m,[-.22,0,0]);put(g,G.c,m,[.14,0,0],[.042,.46,.042],[0,0,PI/2]);put(g,G.b,m,[.2,-.09,0],[.06,.15,.05]);put(g,G.b,m,[.32,-.08,0],[.06,.13,.05]);g.scale.setScalar(s);return g}


/* ---------- Ember (faces +z): one smooth skin from tail to skull ---------- */
const V = (x, y, z) => new V3(x, y, z), UP = V(0, 1, 0), tmp = V(0, 0, 0);
function mesh(g, material, parent, x = 0, y = 0, z = 0) { return put(parent, g, material, [x, y, z]); }
const smat = (c, rough = 0.75, metalness = 0, extra) => std(c, { roughness: rough, metalness, ...extra });
const limb = (r0, r1, material, parent) => mesh(new THREE.CylinderGeometry(r1, r0, 1, 12), material, parent);
function stretch(m, a, b) { tmp.subVectors(b, a); const len = tmp.length() || 0.001; m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len)); }
function bend(a, b, l1, l2, pole) {
  const d = V(0, 0, 0).subVectors(b, a), len = Math.min(d.length(), (l1 + l2) * 0.999); d.normalize();
  const k = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return a.clone().addScaledVector(d, k).addScaledVector(p, h);
}
function hornGeo(s) {
  const n = 64, m = 9, c = new THREE.CatmullRomCurve3([V(s * 0.12, 0.16, 0.02), ...Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = -0.3 + t * TAU * 1.25, R = 0.56 - 0.36 * t; return V(s * (0.22 + 0.55 * Math.pow(t, 0.8)), 0.1 + Math.cos(a) * R, -0.36 - Math.sin(a) * R); })]);
  const g = new THREE.TubeGeometry(c, n, 0.17, m), a = g.attributes.position, p = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = Math.pow(1 - i / n, 0.6) * (i % 4 === 3 ? 0.82 : 1) + 0.01; for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; p.fromBufferAttribute(a, q).sub(o).multiplyScalar(k).add(o); a.setXYZ(q, p.x, p.y, p.z); } }
  g.computeVertexNormals(); return g;
}
const HIDE = '#c0222b', HIDE2 = '#d8443a', BELLY = '#f2d9a6', DARK = '#6e1420', WEB = '#b8401f', HORN = '#fbeccb';
function ember(RULES = {}) {
  const FIRE = RULES.fire || { start: 38, active: 44 };
  const g = new THREE.Group(), hide = smat(HIDE, 0.55), dark = smat(DARK, 0.6), horn = smat(HORN, 0.4), fin = smat(WEB, 0.6, 0, { side: THREE.DoubleSide });
  const RINGS = 60, SEG = 18, geo = new THREE.BufferGeometry(), pos = new Float32Array((RINGS + 1) * (SEG + 1) * 3), tint = new Float32Array(pos.length), idx = [];
  const c1 = col(HIDE), c2 = col(BELLY), c3 = col(DARK), cc = new THREE.Color();
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s <= SEG; s++) {
    const up = Math.cos(s / SEG * 6.283); cc.copy(c1); if (up < -0.35) cc.lerp(c2, clamp((-0.35 - up) * 5, 0, 1)); else if (up > 0.8) cc.lerp(c3, (up - 0.8) * 3);
    if (up < -0.5 && r % 3 === 0) cc.multiplyScalar(0.84); cc.toArray(tint, (r * (SEG + 1) + s) * 3);
    if (r < RINGS && s < SEG) { const a = r * (SEG + 1) + s, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(tint, 3)); geo.setIndex(idx);
  const skinMat = smat('#ffffff', 0.55, 0, { vertexColors: true }), skin = mesh(geo, skinMat, g); skin.frustumCulled = false;
  const RAD = [0.04, 0.17, 0.38, 0.78, 1.0, 0.86, 0.5, 0.36, 0.33], curve = new THREE.CatmullRomCurve3(RAD.map(() => V(0, 0, 0)), false, 'centripetal');
  const spikes = []; for (let i = 0; i < 24; i++) { const s = mesh(new THREE.ConeGeometry(0.13, 0.42, 5), fin, g); s.scale.z = 0.5; spikes.push(s); }
  const leaf = mesh(new THREE.OctahedronGeometry(0.42), fin, g); leaf.scale.set(1, 0.18, 1.5);
  // Head
  const head = new THREE.Group(); g.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.42, 24, 18), hide, head); skull.scale.set(0.95, 0.85, 1.1);
  const snout = mesh(new THREE.SphereGeometry(0.3, 22, 16), hide, head, 0, -0.03, 0.55); snout.scale.set(0.9, 0.62, 1.55);
  const nose = mesh(new THREE.SphereGeometry(0.2, 18, 12), smat(HIDE2, 0.55), head, 0, 0.05, 0.86); nose.scale.set(1.05, 0.55, 0.8);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.16, 0.1); head.add(jaw); const chin = mesh(new THREE.SphereGeometry(0.27, 20, 14), smat(BELLY, 0.6), jaw, 0, -0.05, 0.42); chin.scale.set(0.85, 0.4, 1.7); const tongue = mesh(new THREE.SphereGeometry(0.16, 14, 10), smat('#d8455a', 0.5), jaw, 0, 0.04, 0.4); tongue.scale.set(0.8, 0.3, 1.8);
  const eyes = [];
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.035, 8, 8), dark, head, s * 0.09, 0.12, 1.0);
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.ConeGeometry(0.035, 0.13, 6), horn, head, s * (0.2 - i * 0.022), -0.19, 0.5 + i * 0.13); t.rotation.x = Math.PI; if (i < 3) mesh(new THREE.ConeGeometry(0.028, 0.1, 6), horn, jaw, s * 0.17, 0.05, 0.42 + i * 0.14); }
    mesh(hornGeo(s), horn, head); // thick, ridged and curled, like a ram
    for (let i = 0; i < 3; i++) { const f = mesh(new THREE.ConeGeometry(0.1, 0.5 - i * 0.09, 4), fin, head, s * 0.42, -0.02 - i * 0.14, -0.18); f.scale.z = 0.35; f.rotation.set(-1.2, 0, -s * 0.8); }
    const eye = new THREE.Group(); eye.position.set(s * 0.3, 0.11, 0.24); eye.rotation.y = s * 0.85; head.add(eye);
    const white = mesh(new THREE.SphereGeometry(0.13, 18, 14), smat('#ffd34a', 0.25, 0, { emissive: '#ff9d1e', emissiveIntensity: 0.45 }), eye), pupil = mesh(new THREE.SphereGeometry(0.075, 16, 12), smat('#170d10', 0.15), eye, 0, 0, 0.085), shine = mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), eye, 0.03, 0.045, 0.15), lid = mesh(new THREE.SphereGeometry(0.147, 18, 12, 0, 6.283, 0, 1.57), hide, eye);
    eyes.push({ white, pupil, shine, lid, s });
  }
  const throat = new THREE.PointLight(col('#ff8a2a'), 0, 9, 1.6); throat.position.set(0, -0.1, 1.1); head.add(throat);
  const collar = mesh(new THREE.TorusGeometry(0.5, 0.1, 12, 28), smat('#5d6570', 0.4, 0.8), g);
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
  const mats = [skinMat, hide, fin, dark]; const st = { hx: 0, hy: 3.5, hz: 2.9, pitch: 0, jaw: 0, low: 0, up: 0, down: 0, cover: 0, tuck: 0, tail: 0, lid: 0.35, big: 0, roll: 0 };

  function want(d, time, trust, bond) {
    const t = d.t, wave = Math.sin(time / 26), p = { hx: 0, hy: 3.45 + wave * 0.07, hz: 2.75, pitch: 0.15, jaw: 0.04, low: wave * 0.03, up: 0.06, down: 0, cover: 0, tuck: 0, tail: 0, lid: 0.35, big: 0, roll: 0, k: 0.18 };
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
    else if (d.state === 'roar') Object.assign(p, { hy: 3.9, hz: 2.4, pitch: -0.25, jaw: 0.05 + 0.6 * d.roar, up: 0.55 * d.roar, k: 0.2 });
    else if (d.state === 'crouch') Object.assign(p, { hy: 3.0, low: 0.45, lid: 0.1, big: 1, k: 0.16 });
    else if (d.state === 'nuzzle') { const q = Math.sin(d.rub); Object.assign(p, { hx: q * 0.16, hy: 1.52 + Math.cos(d.rub * 2) * 0.05, hz: 4.0, pitch: 0.02, jaw: 0, low: 0.22, lid: d.shy, big: 1, roll: q * 0.3, tail: Math.sin(time / 9) * 0.3, k: 0.1 }); }
    else if (d.state === 'fly') { const f = d.beat !== undefined ? Math.sin(d.beat) : Math.sin(time / 11); Object.assign(p, { up: Math.max(0, f), down: Math.max(0, -f), tuck: 1, hy: 2.9 - f * 0.1, hz: 3.4, low: f * 0.18, lid: 0, big: 1, k: 0.5 }); }
    return p;
  }
  function update(d, time, trust = 0, bond = false, chained = false, flash = 0, dt = 1 / 60) {
    const p = want(d, time, trust, bond); for (const k in st) st[k] += (p[k] - st[k]) * (1 - Math.pow(1 - p.k, dt * 60));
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
    head.position.copy(Hd); head.rotation.set(st.pitch, st.hx * 0.35, st.roll); jaw.rotation.x = st.jaw;
    const blink = Math.floor(time) % 210 < 7 ? 1 : 0;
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
    const glow = d.state === 'fire' ? (d.t < FIRE.start ? d.t / FIRE.start : d.t < FIRE.start + FIRE.active ? 2 : 0) : 0; throat.intensity = glow * 14;
    for (const m of mats) { m.emissive.set(flash > 1 ? '#ffffff' : '#000000'); m.emissiveIntensity = flash > 1 ? 0.55 : 0; }
    g.updateMatrixWorld(true);
  }
  return { group: g, update, body: () => 1.72 - st.low, mouth: () => head.localToWorld(V(0, -0.12, 1.1)), collar: () => collar.getWorldPosition(V(0, 0, 0)), aim: () => V(0, -0.22, 1).transformDirection(head.matrixWorld), seat: () => g.localToWorld(V(0, 1.72 - st.low + 0.02, 0.1)), headAt: () => head.getWorldPosition(V(0, 0, 0)) };
}

/* ---------- the dungeon ---------- */
const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const brick = () => wrap(canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#6fa4bf';c.fillRect(0,0,w,h);const L=['#a9d6ea','#9ccbe1','#b8e0f0','#93c3da'];let n=5;const r=()=>(n=n*16807%2147483647)/2147483647;for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const X=x*128+(y%2)*64,Y=y*64;c.fillStyle=L[(((x+8)%8===7&&y%2?7:x)*5+y*3+40)%4];c.beginPath();c.roundRect(X+4,Y+4,120,56,9);c.fill();if(y%2&&x===-1){c.beginPath();c.roundRect(X+1028,Y+4,120,56,9);c.fill()}c.fillStyle='#ffffff40';c.fillRect(X+12,Y+8,104,4);c.fillStyle='#4b839f33';c.fillRect(X+12,Y+52,104,5);for(let i=0;i<4;i++){c.fillStyle='#4b839f2e';c.beginPath();c.arc(X+15+r()*96,Y+15+r()*32,1.5+r()*4,0,TAU);c.fill()}}})), flagstone = () => wrap(canvasTex(512,512,(c)=>{c.fillStyle='#5f93ad';c.fillRect(0,0,512,512);const L=['#8fbfd6','#86b6ce','#9ac8dd'];for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.fillStyle=L[(x*2+y*3)%3];c.beginPath();c.roundRect(x*128+3,y*128+3,122,122,10);c.fill();c.fillStyle='#ffffff2b';c.fillRect(x*128+12,y*128+8,100,3)}}));
// A crystal torch for a wall. It sticks out toward +z.
function torch() { const g = grp(); put(g, G.k, M.iron, [0, -0.25, 0], [0.16, 0.6, 0.16], [PI, 0, 0]); put(g, tor(0.17, 0.03), M.gold, [0, 0.04, 0], 1, [PI / 2, 0, 0]); put(g, geo('cry', () => new THREE.OctahedronGeometry(1)), mat(ACCENT, { emissive: ACCENT, emissiveIntensity: 1.1 }), [0, 0.32, 0], [0.15, 0.32, 0.15]).castShadow = false; return g; }

return { hero, sword, shield, hang, span, guard, ember, brick, flagstone, torch, mats: M, col, env };
};
AcademyLook.heartPath = 'M15 27C4 19 2 13 3 9c2-6 9-6 12 0 3-6 10-6 12 0 1 4-1 10-12 18z';
AcademyLook.heart = `<svg viewBox="0 0 30 30"><path d="${AcademyLook.heartPath}" fill="#c62846" stroke="#7a1026" stroke-width="2"/></svg>`;
