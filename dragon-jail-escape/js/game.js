/* ===== TEAM SETTINGS: shared by all four games ===== */
const SHARED={lives:3,accent:'#00e5ff',dragon:'Ember'};
/* Joining the games: the Continue button on the last card sends
   {type:'academy:done', game:'dragon-jail-escape', score, coins:0, completed} to the parent page. */
if(!window.THREE)document.getElementById('sub').textContent='The 3D part did not load. Check the internet connection and reload.';
else{
const $=i=>document.getElementById(i),TAU=Math.PI*2,PI=Math.PI;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k),rnd=(a,b)=>a+Math.random()*(b-a);
const HEART='<svg viewBox="0 0 30 30"><path d="M15 27C4 19 2 13 3 9c2-6 9-6 12 0 3-6 10-6 12 0 1 4-1 10-12 18z" fill="#c62846" stroke="#7a1026" stroke-width="2"/></svg>';
const KEYART='<svg viewBox="0 0 160 80"><g fill="none" stroke="#a87412" stroke-width="18"><circle cx="38" cy="40" r="22"/><path d="M60 40h84M118 40v22M138 40v18"/></g><g fill="none" stroke="#ffcf3f" stroke-width="11"><circle cx="38" cy="40" r="22"/><path d="M60 40h83M118 40v20M138 40v16"/></g></svg>';
const SWORDART='<svg viewBox="0 0 180 70"><path d="M52 24H150L172 35 150 46H52Z" fill="#00e5ff" stroke="#0a2b40" stroke-width="4" stroke-linejoin="round"/><path d="M56 35h100" stroke="#fff" stroke-width="4"/><rect x="42" y="10" width="13" height="50" rx="5" fill="#ffcf3f" stroke="#0a2b40" stroke-width="4"/><rect x="14" y="27" width="28" height="16" fill="#8a5a34" stroke="#0a2b40" stroke-width="4"/><circle cx="11" cy="35" r="8" fill="#ffcf3f" stroke="#0a2b40" stroke-width="4"/></svg>';
const LOCKART='<svg viewBox="0 0 100 96"><path d="M28 44V30a22 22 0 0144 0v14" fill="none" stroke="#2d6a8c" stroke-width="10"/><rect x="14" y="42" width="72" height="50" rx="9" fill="#ef5a43"/><circle cx="50" cy="62" r="8" fill="#0a2b40"/><path d="M46 64h8l3 16H43z" fill="#0a2b40"/></svg>';

/* ---------- sound ---------- */
let ac,master,muted=false,mt=0,mi=0;
function audio(){if(!ac){try{ac=new (window.AudioContext||webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:.7;const lim=ac.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=8;master.connect(lim).connect(ac.destination)}catch{}}ac?.resume?.()}
function tone(f,d=.2,type='sine',v=.2,f2=f,w=0){if(!ac)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime+w;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(0.0001,t);a.gain.linearRampToValueAtTime(v,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(master);o.start(t);o.stop(t+d+.02)}
function noise(d=.3,v=.3,fq=800){if(!ac)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),q=b.getChannelData(0);for(let i=0;i<n;i++)q[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=fq;a.gain.value=v;s.connect(f).connect(a).connect(master);s.start()}
const sfx={
 star(){tone(880,.12,'triangle',.2);tone(1320,.2,'triangle',.18,1320,.07)},
 whistle(){for(let i=0;i<3;i++)tone(2100,.12,'square',.06,2400,i*.14)},
 clang(){noise(.5,.5,2500);tone(190,.7,'square',.12,120);tone(523,.5,'triangle',.12,500)},
 siren(){for(let i=0;i<4;i++){tone(620,.24,'square',.05,940,i*.5);tone(940,.24,'square',.05,620,i*.5+.25)}},
 snore(){tone(75,.7,'sawtooth',.07,110)},
 huh(){tone(200,.22,'triangle',.25,330)},
 caught(){tone(420,.4,'sawtooth',.14,110);noise(.2,.2)},
 cast(){tone(400,.35,'sine',.22,1500)},
 bonk(){tone(260,.25,'square',.16,70);noise(.18,.4,1200)},
 boom(){noise(1,.8,500);tone(90,.8,'sine',.5,35)},
 roar(){tone(160,.8,'sawtooth',.14,70);noise(.7,.2,700)},
 win(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.4,'triangle',.2,f,i*.12))},
 blip(){tone(rnd(480,560),.035,'triangle',.05)}};
const tune=[220,262,330,440,330,262,196,247,294,392,294,247,175,220,262,349,262,220,165,208,247,330,247,208];


/* filtered noise that sweeps from one pitch to another: air, feet, fire, metal */
let hiss;function sweep(d,v,f1,f2,q=1,w=0){if(!ac)return;if(!hiss){hiss=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const c=hiss.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}
 const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+w;s.buffer=hiss;s.loop=true;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f1,t);b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.2);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(master);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
Object.assign(sfx,{
 jump(){tone(240,.24,'triangle',.2,640);sweep(.22,.25,500,1800)},
 land(){tone(120,.14,'sine',.35,55);sweep(.12,.35,700,250)},
 slide(){sweep(.5,.7,2600,500,.8);sweep(.45,.2,5200,2600,4,.03)},
 dodge(){sweep(.25,.35,900,3600,2);tone(880,.12,'triangle',.14,1320,.08)},
 step(){tone(150,.06,'sine',.12,80);sweep(.05,.14,1100,600)},
 sneak(){sweep(.07,.22,900,500)},
 stomp(){tone(85,.18,'sine',.32,42);sweep(.09,.16,2600,1400,5,.02)},
 swing(){sweep(.2,1.1,900,4200,2.5);tone(1900,.12,'sine',.03,2600,.04)},
 blocked(){tone(1250,.16,'square',.06,1100);tone(1870,.22,'triangle',.09,1800);sweep(.06,.4,3500,2200)},
 crunch(){tone(210,.25,'square',.18,55);sweep(.18,.6,1500,300);tone(1400,.18,'triangle',.08,900,.02)},
 shieldUp(){tone(330,.28,'triangle',.16,880);tone(495,.32,'sine',.12,1320,.05);sweep(.25,.15,1200,4500,3)},
 shieldDown(){tone(760,.16,'triangle',.09,340)},
 block(){tone(620,.5,'triangle',.2,590);tone(933,.6,'sine',.14,915);tone(130,.2,'sine',.4,60);sweep(.1,.5,2600,1200)},
 shatter(){sweep(.35,.6,6000,1500,1.5);for(let i=0;i<6;i++)tone(rnd(1500,3400),.14,'triangle',.08,rnd(900,1500),i*.05);tone(300,.4,'sawtooth',.1,70)},
 ouch(){tone(380,.3,'sawtooth',.14,110);tone(100,.2,'sine',.4,50);sweep(.12,.4,1200,400)},
 wrong(){tone(150,.22,'square',.18,125)},
 windup(){tone(80,.7,'sawtooth',.24,230);sweep(.7,.6,250,1100,2)},
 chains(){for(let i=0;i<5;i++){tone(rnd(1700,2900),.08,'square',.035,rnd(1300,1800),i*.06);sweep(.05,.2,4200,3000,4,i*.06)}},
 toss(){sweep(.35,.9,700,2600,2);sfx.chains()},
 rush(){tone(70,.7,'sawtooth',.26,130);sweep(.75,.9,300,1500)},
 bells(){for(let i=0;i<8;i++){const p=[1568,1976,2349][i%3];tone(p,.4,'triangle',.11,p,i*.07);tone(p*2.76,.2,'sine',.04,p*2.76,i*.07)}},
 alarm(){for(let i=0;i<3;i++)tone(700,.2,'square',.16,480,i*.22)},
 key(){tone(2100,.12,'triangle',.12,2300);tone(2700,.2,'triangle',.12,2600,.09);sfx.chains()},
 unlock(){tone(1100,.04,'square',.1,700);tone(700,.05,'square',.12,400,.14);tone(170,.7,'sawtooth',.05,310,.3);sweep(.6,.12,900,1500,8,.3)},
 flap(){sweep(.36,.8,260,620,.8)},
 rise(){[220,277,330,440].forEach((q,i)=>tone(q,2.6,'sine',.09,q*1.5,i*.25));sweep(3.4,.3,300,1700)}});

/* ---------- renderer ---------- */
const {Group,Mesh,Vector3:V3,Color}=THREE;
let gl;try{gl=new THREE.WebGLRenderer({canvas:$('cv'),antialias:true})}catch{$('sub').textContent='This game needs 3D graphics (WebGL), which this browser has turned off.';throw 0}
gl.setPixelRatio(Math.min(devicePixelRatio||1,1.75));gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.1,300);
sc.background=new Color('#a9dcf5');sc.fog=new THREE.Fog('#a9dcf5',26,95);
const hemi=new THREE.HemisphereLight('#e8f8ff','#6f9db5',2.1);sc.add(hemi);
const sun=new THREE.DirectionalLight('#fff3dc',2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});sc.add(sun,sun.target);
{const e=new THREE.Scene();e.background=new Color('#8fc4de');for(const [x,y,z,c] of[[0,9,2,'#fff'],[8,3,5,'#dff6ff'],[-8,2,4,'#9fe9ff'],[0,-9,0,'#476a7c']]){const m=new Mesh(new THREE.BoxGeometry(7,3,7),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);e.add(m)}
 const p=new THREE.PMREMGenerator(gl);sc.environment=p.fromScene(e,.04).texture}
let W=0,H=0;function size(){W=$('stage').clientWidth;H=$('stage').clientHeight;if(!W||!H)return;gl.setSize(W,H,false);cam.aspect=W/H;cam.fov=clamp(2*Math.atan(Math.tan(.366)*1.35/Math.min(cam.aspect,1.35))*180/PI,42,66);cam.updateProjectionMatrix()}
new ResizeObserver(size).observe($('stage'));

/* ---------- building blocks ---------- */
const mats={};
const mat=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]||(mats[k]=new THREE.MeshStandardMaterial({color:c,roughness:.72,envMapIntensity:.35,...o}))};
const metal=c=>mat(c,{metalness:.75,roughness:.3,envMapIntensity:1.25});
const M={skin:mat('#c98f62'),pink:mat('#f0bd97'),bronze:mat('#f2b01e',{metalness:.7,roughness:.26,envMapIntensity:1.1,emissive:'#7a4300',emissiveIntensity:.35}),trim:metal('#8a4a10'),gold:metal('#d9a52e'),steel:metal('#b9d3df'),iron:metal('#6d8c9d'),leather:mat('#7a4a2a'),wood:mat('#a8713f'),wood2:mat('#74492a'),navy:mat('#1b2740'),navy2:mat('#111a2e'),spike:metal('#c9d6de'),dark:mat('#1a1720',{roughness:.5}),ink:mat('#0a1c2a',{roughness:.35}),white:mat('#ffffff',{roughness:.25}),accent:mat(SHARED.accent,{emissive:SHARED.accent,emissiveIntensity:.35}),coral:mat('#a3161f',{roughness:.45}),coral2:mat('#560c14'),belly:mat('#c98a4a'),mouth:mat('#5b1f1a'),hair:mat('#2b1a14'),blue:mat('#8fd0ef'),stone:mat('#a9d3e6'),stone2:mat('#86b9d2')};
const G={s:new THREE.SphereGeometry(1,28,20),b:new THREE.BoxGeometry(1,1,1),c:new THREE.CylinderGeometry(1,1,1,24),k:new THREE.ConeGeometry(1,1,20),h:new THREE.SphereGeometry(1,28,14,0,TAU,0,PI/2)};
const cache={};const geo=(k,f)=>cache[k]||(cache[k]=f());
function put(p,g,m,pos=[0,0,0],s=1,r){const o=new Mesh(g,m);o.position.set(...pos);Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const cap=(r,l)=>geo('cap'+r+l,()=>new THREE.CapsuleGeometry(r,l,8,16));
const tor=(r,t,a=TAU)=>geo('tor'+r+t+a,()=>new THREE.TorusGeometry(r,t,10,36,a));
const grp=(p,x=0,y=0,z=0)=>{const g=new Group();g.position.set(x,y,z);p.add(g);return g};
const starG=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*TAU/10+PI/2,q=i%2?.45:1;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}return new THREE.ExtrudeGeometry(s,{depth:.25,bevelSize:.08,bevelThickness:.08,bevelSegments:2})})();
const canvasTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};

function eyes(p,x,y,z,r,look=0,o=null){const L=[];for(const k of[-1,1]){const e=grp(p,k*x,y,z);put(e,G.s,M.white,[0,0,0],[r,r*1.15,r*.6]);const pu=put(e,G.s,M.ink,[look*k,0,r*.42],[r*.55,r*.68,r*.3]);put(e,G.s,M.white,[r*.2,r*.28,r*.68],r*.16);L.push({e,pu})}
 if(o)for(const [i,q] of L.entries()){const k=i?1:-1;q.e.children[0].material=o.white;q.pu.scale.x=r*o.slit;q.pu.material=o.pupil;q.e.children[2].visible=false;put(q.e,G.s,o.lid,[0,r*.72,r*.12],[r*1.35,r*.55,r*.85],[0,0,k*.42])}
 return{set(open,wide=1){for(const q of L)q.e.scale.set(1,Math.max(.08,open)*wide,1)}}}

/* ---------- gladiator (faces +z) ---------- */
function makeMace(){const g=new Group(),iron=metal('#2b3038');put(g,G.c,mat('#07070b',{roughness:1}),[0,.2,0],[.035,.95,.035]);put(g,G.s,iron,[0,.78,0],.19);for(let i=0;i<18;i++){const y=1-2*(i+.5)/18,r=Math.sqrt(1-y*y),q=i*2.4,d=new V3(Math.cos(q)*r,y,Math.sin(q)*r),c=put(g,G.k,M.spike,[d.x*.24,.78+d.y*.24,d.z*.24],[.042,.2,.042]);c.quaternion.setFromUnitVectors(new V3(0,1,0),d)}return g}
function makeHero(){
 const g=new Group(),legs=[],arms=[];
 for(const k of[-1,1]){const l=grp(g,k*.17,.78,0);put(l,cap(.12,.38),M.skin,[0,-.34,0]);put(l,G.c,M.bronze,[0,-.47,.015],[.135,.3,.145]);put(l,G.s,M.bronze,[0,-.3,.09],[.09,.09,.06]);put(l,G.b,M.leather,[0,-.74,.06],[.21,.09,.38]);put(l,G.b,M.leather,[0,-.66,.1],[.2,.04,.1]);legs.push(l)}
 const b=grp(g);
 for(let i=0;i<14;i++){const a=i/14*TAU,s=grp(b,Math.sin(a)*.3,.92,Math.cos(a)*.25);s.rotation.y=a;const q=put(s,G.b,i%2?M.leather:M.blue,[0,-.19,.05],[.125,.4,.035],[-.22,0,0]);put(q,G.s,M.trim,[0,-.36,.7],[.3,.1,.7])}
 put(b,cap(.3,.3),M.bronze,[0,1.18,0],[1.08,1,.86]);
 put(b,G.s,M.bronze,[-.15,1.32,.2],[.17,.13,.1]);put(b,G.s,M.bronze,[.15,1.32,.2],[.17,.13,.1]);
 for(const y of[1.1,1.0])for(const k of[-1,1])put(b,G.s,M.bronze,[k*.08,y,.235],[.08,.05,.05]);
 put(b,G.s,M.accent,[0,1.4,.29],.065);put(b,tor(.31,.04),M.leather,[0,.93,0],[1,.88,1.6],[PI/2,0,0]);put(b,G.s,M.trim,[0,.93,.29],[.09,.08,.04]);
 for(const k of[-1,1]){const a=grp(b,k*.39,1.42,0);put(a,G.h,M.bronze,[k*.02,-.03,0],[.2,.17,.2],[0,0,-k*.35]);put(a,tor(.185,.022),M.trim,[k*.02,-.04,0],1,[PI/2,-k*.35,0]);for(const [x,y,q] of[[.02,.24,0],[.15,.17,.7],[.22,.04,1.25]])put(a,G.k,M.bronze,[k*x,y,0],[.05,.2,.05],[0,0,-k*q]);put(a,cap(.095,.2),M.skin,[k*.03,-.2,0]);const f=grp(a,k*.04,-.36,0);f.rotation.x=-.5;put(f,cap(.085,.2),M.skin,[0,-.14,0]);put(f,G.c,M.bronze,[0,-.13,0],[.105,.2,.105]);put(f,G.s,M.skin,[0,-.33,0],.105);arms.push({a,f})}
 // glowing gladius in the right hand
 const blade=new THREE.MeshStandardMaterial({color:'#d8fbff',emissive:SHARED.accent,emissiveIntensity:.5,roughness:.2,metalness:.2}),sw=grp(arms[0].f,0,-.34,0);sw.rotation.x=PI/2-.25;
 put(sw,G.c,M.leather,[0,0,0],[.035,.22,.035]);put(sw,G.s,M.trim,[0,-.14,0],.055);put(sw,G.b,M.trim,[0,.12,0],[.24,.05,.08]);put(sw,G.b,blade,[0,.46,0],[.1,.64,.03]);put(sw,geo('tip',()=>new THREE.ConeGeometry(.0707,.18,4)),blade,[0,.87,0],[1,1,.3],[0,PI/4*0,0]);const tip=grp(sw,0,.95,0);
 // soft halo that always faces the camera, plus real light on whatever is near the blade
 const haloM=new THREE.SpriteMaterial({map:canvasTex(128,128,c=>{const q=c.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#7df4ff');q.addColorStop(.2,'#1fe9ffb0');q.addColorStop(.5,'#00d8f54a');q.addColorStop(1,'#00e5ff00');c.fillStyle=q;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,fog:false}),halo=[.2,.36,.52,.68,.84,.98].map((y,i)=>{const q=new THREE.Sprite(haloM);q.position.y=y;q.userData.s=i>4?.56:.74;sw.add(q);return q}),swL=new THREE.PointLight(SHARED.accent,3,4.5,1.6);swL.position.y=.6;sw.add(swL);
 const mace=grp(arms[0].f,0,-.34,0);mace.rotation.x=PI/2-.25;mace.scale.setScalar(1.2);mace.add(makeMace());mace.visible=false;
 // shield
 const sh=grp(arms[1].f,.12,-.2,.02);sh.rotation.set(.4,.35,PI/2);put(sh,G.c,M.bronze,[0,0,0],[.36,.05,.36]);put(sh,G.c,M.blue,[0,-.03,0],[.31,.05,.31]);put(sh,starG,M.trim,[0,-.05,0],.15,[PI/2,0,0]);
 // head
 const h=grp(b,0,1.74,0);put(h,G.c,M.skin,[0,-.2,0],[.11,.16,.11]);put(h,G.s,M.skin,[0,.03,0],[.27,.28,.26]);put(h,G.s,M.skin,[0,-.01,.26],[.045,.04,.045]);
 put(h,G.s,M.ink,[0,-.01,.03],[.285,.27,.265]);const glowM=new THREE.MeshBasicMaterial({color:SHARED.accent});const slits=[-1,1].map(k=>put(h,cap(.02,.1),glowM,[k*.105,.05,.29],1,[0,k*.35,PI/2+k*.32]));
 const ey={set(o,w=1){for(const q of slits)q.scale.set(Math.max(.15,o)*w,1,1)}},mo={scale:{}};put(h,G.b,M.bronze,[0,-.05,.3],[.05,.3,.05]);
 for(const k of[-1,1])put(h,G.k,M.bronze,[k*.33,.2,0],[.06,.34,.06],[0,0,-k*.95]);
 put(h,G.h,M.bronze,[0,.08,-.01],[.32,.33,.32]);put(h,tor(.315,.035),M.trim,[0,.1,-.01],1,[PI/2,0,0]);
 for(const k of[-1,1])put(h,G.b,M.bronze,[k*.265,-.06,.07],[.045,.3,.2],[0,-k*.25,0]);put(h,G.b,M.bronze,[0,-.02,-.27],[.4,.24,.06],[.25,0,0]);
 put(h,tor(.38,.075,PI),M.accent,[0,.09,-.02],[1.05,1.05,.75],[0,PI/2,0]);
 // cape
 const cg=new THREE.PlaneGeometry(.78,1.15,8,10);cg.translate(0,-.575,0);{const q=cg.attributes.position;for(let i=0;i<9;i++)q.setY(90+i,i%2?-1.22:-1.02+(i%3)*.05)}const cape=put(b,cg,mat('#12466b',{side:2}),[0,1.5,-.27]);const base=cg.attributes.position.array.slice();
 return Object.assign(g,{legs,arms,h,ey,mo,tip,blade,b,update(o){const {t,mood='ok',arm=0,lit=0,walk=0,ride=0,air=0,sl=0,shield=0,mace:hm=0}=o;sw.visible=!hm;mace.visible=!!hm;
  b.position.y=Math.sin(t*2.6)*.012;h.rotation.y=Math.sin(t*.8)*.08;h.rotation.x=mood==='scared'?-.08:0;
  legs.forEach((l,i)=>{l.rotation.x=ride?-1.25:sl?(i?-.55:-.1):air?(i?-.95:.55):Math.sin(walk*10+i*PI)*.6*(walk?1:0);l.rotation.z=ride?(i?.55:-.55):0});
  arms[0].a.rotation.set(-arm,0,-.12);if(shield){arms[1].a.rotation.set(-1.4,0,-.45);sh.rotation.set(.33,0,.3);sh.position.set(-.05,-.42,-.08);sh.scale.setScalar(1.55)}else{arms[1].a.rotation.set(mood==='happy'?-.5:-.35+Math.sin(t*2.6)*.03,0,.22);sh.rotation.set(.4,.35,PI/2);sh.position.set(.12,-.2,.02);sh.scale.setScalar(1)}
  const bl=t%3.7<.12;ey.set(bl?0:1,mood==='scared'?1.35:1);mo.scale.y=mood==='scared'?.06:mood==='happy'?.05:.02;mo.scale.x=mood==='scared'?.045:.075;
  {const u=lit?1.5+Math.sin(t*22)*.2:1+Math.sin(t*3.2)*.14;blade.emissiveIntensity=.9*u;haloM.opacity=Math.min(1,.82*u);swL.intensity=4.5*u*u;for(const q of halo)q.scale.setScalar(q.userData.s*(.75+.3*u))}
  const p=cg.attributes.position.array;for(let i=0;i<p.length;i+=3){const d=-base[i+1];p[i]=base[i]*(1+d*.25);p[i+2]=-d*(ride?.9:.22)-Math.sin(t*(ride?9:2.4)+d*4+base[i]*3)*.06*d}cg.attributes.position.needsUpdate=true;cg.computeVertexNormals()}})}

/* ---------- police guard (faces +z) ---------- */
function makeGuard(){
 const g=new Group(),tilt=grp(g),legs=[],arms=[],stool=grp(g);stool.scale.y=.74;
 put(stool,G.c,M.wood,[0,.72,-.05],[.42,.09,.42]);for(let i=0;i<3;i++){const a=i*TAU/3+.5;put(stool,G.c,M.wood2,[Math.sin(a)*.28,.34,Math.cos(a)*.28-.05],[.05,.7,.05])}
 const iron=metal('#2b3038'),cloth=mat('#0d0f16',{side:2,roughness:.95}),coat=mat('#151a28',{roughness:.8}),bone=mat('#aeb3a6',{roughness:.6}),pit=mat('#07070b',{roughness:1}),red=new THREE.MeshBasicMaterial({color:'#ff1a0a'}),halo=beamM('#ff1a0a',.3);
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
 const aura=new THREE.PointLight('#ff2010',0,5);aura.position.set(0,1.6,.9);g.add(aura);g.scale.setScalar(1.24);
 const keyA=grp(b,-.37,1.0,.27);keyA.add(makeKey(.55));keyA.rotation.z=-PI/2;
 return Object.assign(g,{b,h,keyA,club,update(o){aura.intensity=o.rage?12+Math.sin(o.t*12)*6:0;const {t,eyes:e='open',sit=0,walk=0,arm=0,fall=0,mouth=0,bucket:bk=0,dizzy=0,key=1}=o,br=Math.sin(t*(e==='shut'?1.9:2.2));
  stool.visible=!!o.stool;b.position.set(0,sit?-.3:0,sit?-.02:0);b.rotation.x=sit?.12:.07;tilt.rotation.x=-fall*1.5;tilt.position.y=fall*.3;b.scale.set(1+br*.008,1,1+br*.014);cape.rotation.x=Math.sin(t*2)*.03;tail.scale.y=sit?.45:1;tail.position.y=sit?.86:.62;
  legs.forEach((q,i)=>{const w=Math.sin(walk*9+i*PI)*(walk?.55:0);q.l.rotation.x=sit?-1.45:w;q.l.rotation.z=sit?(i?.18:-.18):0;q.n.rotation.x=sit?1.35:Math.max(0,-w)*.8});
  arms[0].a.rotation.set(-arm,0,-.16);arms[1].a.rotation.set(sit?-.35:-arm*.35-.12,0,.2);
  h.rotation.x=e==='shut'?.42+br*.03:.06;h.rotation.z=dizzy?Math.sin(t*7)*.14:e==='shut'?.12:Math.sin(t*.7)*.05;h.rotation.y=e==='half'?Math.sin(t*9)*.12:0;
  ey.set(dizzy?0:e==='shut'?0:e==='half'?.4:1.15+Math.sin(t*9)*.12);X.forEach(x=>x.visible=!!dizzy&&!bk);brow.forEach((q,i)=>{q.position.y=.235;q.rotation.z=PI/2+(i?1:-1)*(e==='open'?.5:.1)});
  mo.scale.y=mouth?.03+Math.abs(Math.sin(t*15))*.05:e==='shut'?.03+br*.012:.022;hel.visible=!bk;bucket.visible=!!bk;keyA.visible=!!key}})}
function makeKey(s=1){const g=new Group(),m=mat('#ffcf3f',{metalness:.6,roughness:.28,emissive:'#a86a00',emissiveIntensity:.35,envMapIntensity:1.2});put(g,tor(.16,.045),m,[-.22,0,0]);put(g,G.c,m,[.14,0,0],[.042,.46,.042],[0,0,PI/2]);put(g,G.b,m,[.2,-.09,0],[.06,.15,.05]);put(g,G.b,m,[.32,-.08,0],[.06,.13,.05]);g.scale.setScalar(s);return g}

/* ---------- dragon (faces +z) ---------- */
/* a tapered tube along a curve, with growth rings near the root */
const hornG=(()=>{const n=80,m=14,c=new THREE.CatmullRomCurve3([[.13,.24,.02],...Array.from({length:13},(_,i)=>{const k=i/12,t=1.45+k*5.5,R=.47-.24*k;return[.22+.5*Math.pow(k,.7),.16+R*Math.sin(t),-.2+R*Math.cos(t)]})].map(p=>new V3(...p))),q=new THREE.TubeGeometry(c,n,1,m),p=q.attributes.position,o=new V3(),v=new V3();
 for(let i=0;i<=n;i++){const k=i/n,w=.165*Math.pow(1-k,.6)*(1+(k<.85?.08*Math.sin(k*110):0))+.004;c.getPointAt(k,o);for(let j=0;j<=m;j++){const x=i*(m+1)+j;v.fromBufferAttribute(p,x).sub(o).multiplyScalar(w).add(o);p.setXYZ(x,v.x,v.y,v.z)}}
 q.computeVertexNormals();return q})(),cream=mat('#fbeccb',{roughness:.42,emissive:'#6b5836',emissiveIntensity:.3});
const EMBER={skin:M.coral,edge:M.coral2,belly:M.belly,wing:mat('#7d1a1c',{side:2})};
const EVIL={evil:1,skin:mat('#43206b',{roughness:.45,metalness:.15,envMapIntensity:.6}),edge:mat('#150a24',{roughness:.5}),belly:mat('#24123c',{roughness:.6}),wing:mat('#7c1040',{side:2,emissive:'#7a0030',emissiveIntensity:.3})};
function makeDragon(P=EMBER){
 const g=new Group(),b=grp(g),tail=[],neck=[],legs=[];
 put(b,G.s,P.skin,[0,1.02,0],[.62,.62,.95]);put(b,G.s,P.belly,[0,.9,.1],[.5,.54,.88]);
 for(let i=0;i<13;i++){const r=.4*(1-i/14);tail.push(put(b,G.s,P.skin,[0,.95,-.75-i*.2],r));if(i%2)put(tail[i],G.k,P.belly,[0,1.15,0],[.35,.7,.35])}
 put(tail[12],geo('arrow',()=>new THREE.ConeGeometry(1,1,4)),P.edge,[0,0,-6],[5,8,1.6],[-PI/2,0,0]);
 for(let i=0;i<6;i++){const k=i/5,r=lerp(.42,.27,k);neck.push(put(b,G.s,P.skin,P.evil?[0,1.22+k*.42,.7+k*.8]:[0,1.25+k*.85,.68+Math.sin(k*2)*.32],r));put(b,G.s,P.belly,P.evil?[0,1.12+k*.42,.7+k*.8]:[0,1.2+k*.85,.68+Math.sin(k*2)*.32+r*.32],r*.8);put(neck[i],G.k,P.belly,[0,.7,-.85],[.22,.6,.22],[-.8,0,0])}
 for(let i=0;i<4;i++)put(b,G.k,P.belly,[0,1.65-Math.abs(i-1.5)*.05,.4-i*.32],[.1,.26,.1],[-.25,0,0]);
 for(const [x,z] of[[-.42,.5],[.42,.5],[-.44,-.45],[.44,-.45]]){const l=grp(b,x,.8,z);put(l,G.s,P.skin,[0,-.05,0],[.25,.34,.3]);put(l,cap(.15,.3),P.skin,[0,-.4,.02]);put(l,G.s,P.skin,[0,-.7,.1],[.2,.12,.27]);for(const k of[-1,0,1])put(l,G.k,P.belly,[k*.11,-.74,.34],[.045,.13,.045],[PI/2,0,0]);legs.push(l)}
 const h=P.evil?grp(b,0,1.78,1.75):grp(b,0,2.32,1.05);put(h,G.s,P.skin,[0,.05,0],[.42,.4,.44]);put(h,G.s,P.skin,[0,-.06,.42],[.31,.24,.36]);put(h,G.s,P.belly,[0,-.16,.36],[.29,.17,.38]);
 for(const k of[-1,1]){put(h,G.s,M.ink,[k*.11,.06,.735],.032);if(P.evil){put(h,G.k,M.spike,[k*.24,.6,-.36],[.1,1.15,.1],[-.95,0,-k*.35]);put(h,G.k,M.spike,[k*.4,.34,-.34],[.075,.8,.075],[-1.1,0,-k*.9]);put(h,G.k,M.spike,[k*.36,-.2,-.1],[.06,.5,.06],[-1.3,0,-k*1.5]);put(h,G.k,P.edge,[k*.1,.24,.62],[.05,.26,.05],[.5,0,-k*.2])}else put(h,hornG,cream,[0,0,0],[k,1,1]);put(h,G.k,P.edge,[k*.45,.1,-.12],[.12,.36,.05],[-.3,0,-k*1.2]);for(let i=0;i<5;i++)put(h,G.k,M.white,[k*(.25-i*.045),-.2+(i===4?-.03:0),.3+i*.1],P.evil?[.042,i===4?.34:.2,.042]:[.032,i===4?.2:.12,.032],[PI,0,0]);0}
 const ey=eyes(h,.2,.17,.33,.14,-.02,{white:P.evil?mat('#ff2408',{emissive:'#ff1400',emissiveIntensity:1.6}):mat('#ffd21f',{emissive:'#ff9a00',emissiveIntensity:.7}),pupil:M.ink,lid:P.edge,slit:.16});
 const ws=new THREE.Shape();ws.moveTo(0,0);ws.quadraticCurveTo(.7,.95,1.9,1.05);ws.quadraticCurveTo(1.68,.5,1.95,.05);ws.quadraticCurveTo(1.5,.2,1.3,-.35);ws.quadraticCurveTo(.95,-.1,.7,-.6);ws.quadraticCurveTo(.4,-.3,0,-.4);
 const wg=new THREE.ShapeGeometry(ws,14),wm=P.wing,wings=[];
 for(const k of[-1,1]){const w=grp(b,k*.35,1.42,.1);w.scale.x=k;const i=grp(w);i.rotation.set(-1.05,0,0);put(i,wg,wm);for(const [x,y] of[[1.9,1.05],[1.95,.05],[1.3,-.35]]){const L=Math.hypot(x,y);put(i,G.c,P.edge,[x/2,y/2,0],[.035,L,.035],[0,0,Math.atan2(y,x)-PI/2])}wings.push(w)}
 const mouth=grp(h,0,-.22,.82);
 if(P.evil){// spiked back and tail, claws on the wings, a glowing throat, a police collar
  for(let i=0;i<6;i++)put(neck[i],G.k,M.spike,[0,.95,-1.0],[.24,1.5,.24],[-.9,0,0]);for(let i=1;i<12;i+=2)put(tail[i],G.k,M.spike,[0,1.2,0],[.26,1.3,.26],[-.4,0,0]);for(const k of[-1,1])put(tail[12],G.k,M.spike,[k*2.2,.4,-3],[.9,5.5,.9],[-.5,0,-k*1.1]);
  for(const w of wings)for(const [x,y] of[[1.9,1.05],[1.95,.05],[1.3,-.35]])put(w.children[0],G.k,M.spike,[x*1.05,y*1.05,0],[.06,.34,.06],[0,0,Math.atan2(y,x)-PI/2]);
  for(const k of[-1,1]){const e=new Mesh(G.s,beamM('#ff1a08',.22));e.position.set(k*.2,.17,.42);e.scale.setScalar(.17);h.add(e)}const m=new Mesh(G.s,beamM('#ff5a10',.6));m.scale.set(.2,.1,.2);mouth.add(m);
  put(b,tor(.4,.06),M.iron,[0,1.38,1.0],1,[.45,0,0]);put(b,starG,M.gold,[0,1.0,1.2],.2,[.15,0,0])}
 return Object.assign(g,{b,h,mouth,update(o){const {t,flap=1,mood='ok',fly=0}=o;b.position.y=Math.sin(t*2)*.02;h.rotation.y=Math.sin(t*.9)*.18;h.rotation.z=mood==='happy'?Math.sin(t*2)*.12:0;
  tail.forEach((q,i)=>{const k=i/12;q.position.x=Math.sin(t*2.2-i*.33)*.55*k*k*1.4;q.position.y=lerp(.95,fly?1:.35,Math.sin(Math.min(1,k*1.3)*PI/2))+k*k*.5});
  legs.forEach(l=>l.rotation.x=fly?.9:0);const f=Math.sin(t*flap*3);wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.35+f*(fly?.7:.12+flap*.08)));
  ey.set(t%4<.13?0:mood==='happy'?.92:1)}})}

/* ---------- jail set ---------- */
const jail=grp(sc),yard=grp(sc);
const brick=canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#6fa4bf';c.fillRect(0,0,w,h);const L=['#a9d6ea','#9ccbe1','#b8e0f0','#93c3da'];let n=5;const r=()=>(n=n*16807%2147483647)/2147483647;for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const X=x*128+(y%2)*64,Y=y*64;c.fillStyle=L[(((x+8)%8===7&&y%2?7:x)*5+y*3+40)%4];c.beginPath();c.roundRect(X+4,Y+4,120,56,9);c.fill();if(y%2&&x===-1){c.beginPath();c.roundRect(X+1028,Y+4,120,56,9);c.fill()}c.fillStyle='#ffffff40';c.fillRect(X+12,Y+8,104,4);c.fillStyle='#4b839f33';c.fillRect(X+12,Y+52,104,5);for(let i=0;i<4;i++){c.fillStyle='#4b839f2e';c.beginPath();c.arc(X+15+r()*96,Y+15+r()*32,1.5+r()*4,0,TAU);c.fill()}}});
brick.wrapS=brick.wrapT=THREE.RepeatWrapping;
const flag=canvasTex(512,512,(c)=>{c.fillStyle='#5f93ad';c.fillRect(0,0,512,512);const L=['#8fbfd6','#86b6ce','#9ac8dd'];for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.fillStyle=L[(x*2+y*3)%3];c.beginPath();c.roundRect(x*128+3,y*128+3,122,122,10);c.fill();c.fillStyle='#ffffff2b';c.fillRect(x*128+12,y*128+8,100,3)}});flag.wrapS=flag.wrapT=THREE.RepeatWrapping;
const plane=(p,w,h,tex,ru,rv,pos,rot)=>{const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*ru,u.getY(i)*rv);const m=put(p,g,mat('#ffffff',{map:null,roughness:.9}).clone(),pos,1,rot);m.material.map=tex;m.castShadow=false;return m};
plane(jail,28,7.5,brick,7,3.75,[6,3.75,-4],[0,0,0]);plane(jail,28,7.5,brick,7,3.75,[6,3.75,8.5],[0,PI,0]);for(const [x,q] of[[-8,1],[20,-1]])plane(jail,12.5,7.5,brick,3.125,3.75,[x,3.75,2.25],[0,q*PI/2,0]);plane(jail,28,12.5,flag,14,6.25,[6,0,2.25],[-PI/2,0,0]);
{const c=put(jail,new THREE.PlaneGeometry(28,12.5),mat('#6b9fba'),[6,7.5,2.25],1,[PI/2,0,0]);c.castShadow=false}
for(let i=0;i<10;i++){const q=put(jail,G.b,M.wood2,[-6+i*2.8,7.3,2.25],[.34,.36,12.5]);q.castShadow=false}
// barred window
for(const wx of[-4.6,8.6,14.6]){const windw=grp(jail,wx,3.3,-3.98);put(windw,new THREE.PlaneGeometry(1.7,1.6),new THREE.MeshBasicMaterial({color:'#e4f8ff'}),[0,0,.02]).castShadow=false;put(windw,G.b,M.stone,[0,-.92,.12],[2.2,.24,.4]);put(windw,G.b,M.stone,[0,.92,.08],[2.1,.24,.3]);for(const k of[-1,1])put(windw,G.b,M.stone,[k*.96,0,.08],[.24,1.8,.3]);for(const x of[-.5,0,.5])put(windw,G.c,M.iron,[x,0,.12],[.055,1.7,.055])}
const beamM=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending,side:2});
{const g=new THREE.BufferGeometry(),a=[[-5.4,4.1,-3.9],[-3.8,4.1,-3.9],[-3.8,2.5,-3.9],[-5.4,2.5,-3.9]],z=[[-3.9,.02,1.8],[-1.9,.02,1.8],[-1.9,.02,-.6],[-3.9,.02,-.6]],p=[];for(let i=0;i<4;i++){const j=(i+1)%4;for(const q of[a[i],a[j],z[j],a[i],z[j],z[i]])p.push(...q)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));jail.add(new Mesh(g,beamM('#ffffff',.07)))}
// hay bed, chains, barrels
put(jail,G.b,M.wood,[-5.6,.22,-2.9],[2.6,.3,1.5]);put(jail,cap(.38,1.7),mat('#e8c26a'),[-5.6,.5,-2.9],[1,1,.7],[0,.0,PI/2]);put(jail,cap(.2,.5),M.blue,[-6.5,.85,-2.9],1,[PI/2,0,0]);
for(let i=0;i<7;i++)put(jail,tor(.09,.025),M.iron,[-2.4,3.6-i*.17,-3.88],1,[0,i%2*PI/2,0]);put(jail,tor(.17,.04),M.iron,[-2.4,2.32,-3.86]);
for(const [x,z,s] of[[18.4,-2.8,1],[19.3,-2.1,.9],[18.9,-1.2,.75]]){const q=grp(jail,x,0,z);q.scale.setScalar(s);put(q,geo('bar',()=>new THREE.LatheGeometry([[0,0],[.45,0],[.56,.3],[.6,.65],[.56,1],[.45,1.3],[0,1.3]].map(v=>new THREE.Vector2(...v)),24)),M.wood);for(const y of[.28,1.02])put(q,tor(.565,.035),M.iron,[0,y,0],1,[PI/2,0,0])}
// poster
put(jail,new THREE.PlaneGeometry(1.5,1.9),(()=>{const m=mat('#ffffff',{roughness:.95}).clone();m.map=canvasTex(300,380,(c)=>{c.fillStyle='#fbf0cf';c.fillRect(0,0,300,380);c.strokeStyle='#0a2b40';c.lineWidth=8;c.strokeRect(10,10,280,360);c.fillStyle='#0a2b40';c.textAlign='center';c.font='bold 38px Verdana';c.fillText('NO DRAGON',150,64,250);c.fillText('TAMING',150,106,250);c.fillStyle='#ef5a43';c.beginPath();c.ellipse(140,230,62,40,0,0,TAU);c.ellipse(200,180,32,26,0,0,TAU);c.fill();c.beginPath();c.moveTo(130,210);c.lineTo(80,140);c.lineTo(170,196);c.fill();c.beginPath();c.moveTo(90,220);c.lineTo(50,270);c.lineTo(110,255);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(208,176,8,0,TAU);c.fill();c.strokeStyle='#b8321e';c.lineWidth=14;c.beginPath();c.arc(150,212,88,0,TAU);c.moveTo(90,150);c.lineTo(212,274);c.stroke();c.fillStyle='#0a2b40';c.font='bold 24px Verdana';c.fillText('Dragon Law, rule 1',150,345,250)});return m})(),[5.1,2.5,-3.95],1,[0,0,-.03]).castShadow=false;
// magic crystal torches
const torch=[];for(const [x,z] of[[2.9,-3.75],[-.6,-3.75]]){const q=grp(jail,x,2.6,z);put(q,G.k,M.iron,[0,-.25,0],[.16,.6,.16],[PI,0,0]);put(q,tor(.17,.03),M.gold,[0,.04,0],1,[PI/2,0,0]);const c=put(q,geo('cry',()=>new THREE.OctahedronGeometry(1)),new THREE.MeshStandardMaterial({color:SHARED.accent,emissive:SHARED.accent,emissiveIntensity:1.3}),[0,.32,0],[.15,.32,.15]);c.castShadow=false;const l=new THREE.PointLight(SHARED.accent,4,8);l.position.set(0,.4,.5);q.add(l);torch.push({c,l})}
for(const x of[6.8,12,17]){const q=grp(jail,x,2.6,-3.75);put(q,G.k,M.iron,[0,-.25,0],[.16,.6,.16],[PI,0,0]);put(q,tor(.17,.03),M.gold,[0,.04,0],1,[PI/2,0,0]);const c=put(q,geo('cry'),new THREE.MeshStandardMaterial({color:SHARED.accent,emissive:SHARED.accent,emissiveIntensity:1.3}),[0,.32,0],[.15,.32,.15]);c.castShadow=false;torch.push({c,l:{}})}
// gate
const gate=grp(jail,-1.2,0,0),frameG=grp(jail,-1.2,0,0);const GAPZ=1.6;for(let z=-3.7;z<8.4;z+=.62){const cutB=Math.abs(z-GAPZ)<1;put(gate,G.c,M.iron,[0,cutB?2.95:2.4,z],[.05,cutB?3.7:4.8,.05]);if(cutB)put(gate,G.k,M.spike,[0,1.03,z],[.05,.16,.05],[PI,0,(z-GAPZ)*.3])}for(const y of[3.35,4.6])put(gate,G.b,M.iron,[0,y,2.25],[.1,.12,12.3]);put(gate,G.b,M.iron,[0,.3,-1.65],[.1,.12,4.5]);put(gate,G.b,M.iron,[0,.3,5.5],[.1,.12,5.8]);put(gate,G.b,M.iron,[0,1.2,GAPZ],[.1,.12,2.1]);put(gate,G.b,M.iron,[.02,1.35,3.7],[.18,.6,.5]);put(gate,G.b,M.gold,[.1,1.35,3.7],[.06,.42,.34]);put(gate,G.s,M.ink,[.13,1.4,3.7],[.03,.06,.06]);
put(frameG,G.b,M.stone,[0,6.1,2.25],[.5,2.8,12.5]);put(frameG,G.b,M.stone,[0,2.6,-3.8],[.55,5.2,.4]);
// things that fall on the guard
const bucketP=grp(jail);put(bucketP,geo('buck',()=>new THREE.CylinderGeometry(.42,.52,.8,28,1,true)),mat('#b9d3df',{metalness:.7,roughness:.35,side:2,envMapIntensity:1.2}));put(bucketP,G.c,M.steel,[0,-.38,0],[.5,.04,.5]);put(bucketP,tor(.44,.022,PI),M.iron,[0,.38,0]);bucketP.children[0].rotation.x=PI;const rope=put(jail,G.c,M.wood,[2.4,5.95,0],[.025,2.7,.025]);
const shelf=grp(jail,4.6,3.9,-3.6);put(shelf,G.b,M.wood,[0,0,0],[1.8,.1,.7]);for(const k of[-.7,.7])put(shelf,G.b,M.wood2,[k,-.2,-.05],[.1,.35,.5]);
const books=['#ef5a43','#3f9f7b','#ffcf3f'].map((c,i)=>{const q=grp(jail);put(q,G.b,mat(c),[0,0,0],[.9,.2,.66]);put(q,G.b,mat('#fff5da'),[.03,0,.02],[.88,.14,.66]);return q});
// hole blown in the back wall
const hole=grp(jail,.9,1.9,-3.96);{const s=new THREE.Shape();for(let i=0;i<14;i++){const a=i/14*TAU,r=1.75+(i%2?.35:0)+(i%3)*.12;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.max(-1.9,Math.sin(a)*r))}put(hole,new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:'#071a26',fog:false})).castShadow=false;for(let i=0;i<20;i++){const a=i/20*TAU;put(hole,geo('rock',()=>new THREE.DodecahedronGeometry(1)),i%2?M.stone:M.stone2,[Math.cos(a)*2.05,Math.max(-1.75,Math.sin(a)*2.05),.05],[.3+i%3*.07,.24,.26],[i,i*2,0])}}
// cracks that spread with every hit
const cracks=[0,1,2].map(t=>{const g=grp(jail,.9,1.75,-3.955),m=new THREE.MeshBasicMaterial({color:'#0b2230'});for(let i=0;i<9;i++){let q=i/9*TAU+.3,x=Math.cos(q)*t*.62,y=Math.sin(q)*t*.62;for(let k=0;k<3;k++){const w=q+Math.sin(i*7.3+k*4.1+t*2.7)*.75,L=.27,nx=x+Math.cos(w)*L,ny=y+Math.sin(w)*L;put(g,G.b,m,[(x+nx)/2,(y+ny)/2,0],[L*1.1,.075-t*.014-k*.008,.02],[0,0,w]).castShadow=false;x=nx;y=ny}}return g});
const maceG=grp(jail);maceG.add(makeMace());maceG.scale.setScalar(1.3);
const spotC=new Mesh(new THREE.ConeGeometry(1,1,28,1,true),beamM('#ffd84a',.2));spotC.geometry.translate(0,-.5,0);jail.add(spotC);
const key=makeKey(1);jail.add(key);const halo=new Mesh(G.s,beamM(SHARED.accent,.22));halo.scale.setScalar(.42);key.add(halo);
const ray=new Mesh(G.c,beamM(SHARED.accent,.55));sc.add(ray);

const cuffs=[0,1,2].map(()=>grp(jail));for(const cuff of cuffs){for(const k of[-1,1])put(cuff,tor(.17,.045),M.steel,[k*.24,0,0]);put(cuff,G.b,M.iron,[0,0,0],[.14,.05,.05]);}
const GX=17,GZ=.5,WIREX=1,heist=grp(jail),CR=[[-.05,-1.3],[2,2.75],[3.5,-1.4],[3.55,3.3],[1.95,-2.7],[2.1,6],[5.6,5.7],[6,-2.3],[9.1,-2.1],[9.1,4.3],[11.8,-2.2],[11.7,4.6],[14.4,3.7],[14.5,-1.9]];
const PIT=[7,8.4],BALLX=10.6,BALLL=5.9,DOOR=[-1.05,3.65],LASX=13;
for(const [i,[x,z]] of CR.entries()){const m=grp(heist,x,0,z);m.rotation.y=i*.35;put(m,G.b,M.wood,[0,.55,0],[1.05,1.1,1.05]);for(const y of[.09,1.01])put(m,G.b,M.wood2,[0,y,0],[1.12,.14,1.12]);for(const q of[0,1])put(m,G.b,M.wood2,[0,.55,0],q?[1.1,.13,1.3]:[1.3,.13,1.1],q?[.8,0,0]:[0,0,.8]).scale.multiplyScalar(.86)}
{const w=put(heist,G.c,new THREE.MeshBasicMaterial({color:'#ff5a2a'}),[WIREX,.34,2.25],[.018,12.4,.018],[PI/2,0,0]);w.castShadow=false}
const bells=[];for(let i=0;i<12;i++){const m=grp(heist,WIREX,.34,-3.2+i*1.02);put(m,G.k,M.gold,[0,-.1,0],[.09,.18,.09]);put(m,G.s,M.gold,[0,-.2,0],.035);bells.push(m)}
for(const z of[-3.85,8.35]){put(heist,G.c,M.iron,[WIREX,.3,z],[.06,.6,.06])}
const eyesL=[2.6,4.9].map((x,i)=>{const m=grp(heist,x,0,0),d=new Mesh(new THREE.CircleGeometry(.85,32),new THREE.MeshBasicMaterial({color:'#ff2a18',transparent:true,opacity:.45,depthWrite:false}));d.rotation.x=-PI/2;d.position.y=.04;m.add(d);const c=new Mesh(new THREE.CylinderGeometry(.08,.85,4.6,28,1,true),beamM('#ff3b1f',.22));c.position.y=2.3;m.add(c);const o=grp(m,0,4.7,0);put(o,G.s,M.dark,[0,0,0],.24);const p=new Mesh(G.s,new THREE.MeshBasicMaterial({color:'#ff2a18'}));p.scale.setScalar(.13);p.position.y=-.16;o.add(p);for(const k of[-1,1])put(o,G.k,M.dark,[k*.3,.08,0],[.12,.4,.05],[0,0,-k*1.2]);return{m,x,i}});
// floor spikes: jump across
{const w=PIT[1]-PIT[0],m=(PIT[0]+PIT[1])/2,q=put(heist,G.b,mat('#0d2230',{roughness:1}),[m,.012,2.25],[w,.02,12.4]);q.castShadow=false;for(const x of PIT)put(heist,G.b,M.stone2,[x,.04,2.25],[.12,.09,12.4]);
 const n=4*21,im=new THREE.InstancedMesh(G.k,M.spike,n),o=new THREE.Object3D();for(let i=0;i<n;i++){o.position.set(PIT[0]+.22+(i%4)*.32,.24,-3.7+(i>>2)*.6+(i%2)*.25);o.scale.set(.09,.5,.09);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=true;im.frustumCulled=false;heist.add(im)}
// doorway with a swinging spiked ball: wait, then run
for(const [z0,z1] of[[-4,DOOR[0]-.45],[DOOR[1]+.45,8.5]]){put(heist,G.b,M.stone,[BALLX,1.2,(z0+z1)/2],[.7,2.4,z1-z0]);put(heist,G.b,M.stone2,[BALLX,2.47,(z0+z1)/2],[.9,.16,z1-z0+.1])}
const swing=grp(heist,BALLX,7.3,(DOOR[0]+DOOR[1])/2);{put(swing,G.c,M.iron,[0,-BALLL/2,0],[.05,BALLL,.05]);const q=grp(swing,0,-BALLL,0);put(q,G.s,M.dark,[0,0,0],.52);const up=new V3(0,1,0);for(let i=0;i<22;i++){const y=1-2*(i+.5)/22,w=Math.sqrt(1-y*y),t=i*2.4,d=new V3(w*Math.cos(t),y,w*Math.sin(t)),k=put(q,G.k,M.spike,[d.x*.6,d.y*.6,d.z*.6],[.09,.34,.09]);k.quaternion.setFromUnitVectors(up,d)}}
const swingA=lt=>Math.sin(lt*1.55)*.5,ballZ=lt=>swing.position.z+Math.sin(swingA(lt))*BALLL;
// laser curtain: slide under
const lasM=new THREE.MeshBasicMaterial({color:'#ff3b2a'}),lasG=beamM('#ff2a18',.3);for(const y of[1.12,1.5,1.88,2.26]){put(heist,G.c,lasM,[LASX,y,2.25],[.022,12.3,.022],[PI/2,0,0]).castShadow=false;put(heist,G.c,lasG,[LASX,y,2.25],[.075,12.3,.075],[PI/2,0,0]).castShadow=false}
for(const z of[-3.8,8.3]){put(heist,G.b,M.dark,[LASX,1.35,z],[.34,2.7,.34]);put(heist,G.s,lasM,[LASX,2.8,z],.13)}
const slamM=beamM('#ff3b1f',.0);slamM.blending=THREE.NormalBlending;const slam=new Mesh(new THREE.CircleGeometry(1.95,40),slamM);slam.rotation.x=-PI/2;slam.position.y=.03;jail.add(slam);
const slamR=new Mesh(new THREE.RingGeometry(1.87,1.97,48),new THREE.MeshBasicMaterial({color:'#ff3b1f'}));slam.add(slamR);slamR.position.z=.01;
const goal=new Mesh(new THREE.RingGeometry(.62,.8,40),new THREE.MeshBasicMaterial({color:SHARED.accent}));goal.rotation.x=-PI/2;goal.position.y=.035;jail.add(goal);const goalB=new Mesh(new THREE.CylinderGeometry(.75,.75,1.6,32,1,true),beamM(SHARED.accent,.25));goalB.rotation.x=PI/2;goalB.position.z=.8;goal.add(goalB);
const dome=new Mesh(new THREE.SphereGeometry(1.15,28,18,0,PI),beamM(SHARED.accent,.3));jail.add(dome);dome.visible=false;
const slash=new Mesh(new THREE.RingGeometry(.95,1.7,30,1,-1.1,2.2),beamM(SHARED.accent,.7));jail.add(slash);slash.visible=false;
const orbit=grp(jail);for(let i=0;i<5;i++)put(orbit,starG,M.gold,[0,0,0],.12);

/* ---------- academy yard and sky ---------- */
{const sky=new Mesh(new THREE.SphereGeometry(180,24,16),new THREE.MeshBasicMaterial({side:1,fog:false,map:canvasTex(4,256,(c)=>{const q=c.createLinearGradient(0,0,0,256);q.addColorStop(0,'#3fa9e0');q.addColorStop(.38,'#8fd3f3');q.addColorStop(.5,'#dcf5ff');q.addColorStop(1,'#a9dcf5');c.fillStyle=q;c.fillRect(0,0,4,256)})}));yard.add(sky);
 const gr=put(yard,new THREE.CircleGeometry(300,48),mat('#7fc9b0',{roughness:1}),[0,0,-20],1,[-PI/2,0,0]);gr.castShadow=false;
 for(let i=0;i<9;i++)put(yard,G.s,mat(i%2?'#74bfae':'#8bd0bd'),[-60+i*15,-4,-52-(i%3)*8],[15,10+i%3*4,12]);
 const path=put(yard,G.c,mat('#cfeaf5'),[0,.01,0],[5.2,.03,3]);path.castShadow=false;for(let i=0;i<26;i++){const a=i/26*TAU;put(yard,G.b,i%2?M.stone:M.stone2,[Math.cos(a)*5.3,.08,Math.sin(a)*3.1],[.7,.2,.4],[0,-a+PI/2,0])}
 const cs=grp(yard,0,0,-24),wall=mat('#cfe9f5'),roof=mat('#2fb4dc'),gl2=mat('#fff0b0',{emissive:'#ffcf3f',emissiveIntensity:.5});
 put(cs,G.b,wall,[0,3,0],[16,6,5]);put(cs,G.b,mat('#8a5a34'),[0,1.6,2.55],[2.2,3.2,.2]);for(let i=0;i<11;i++)put(cs,G.b,wall,[-7.5+i*1.5,6.4,2.2],[.8,.9,.5]);
 for(const [x,z,r,h] of[[-8,1.5,1.8,9],[8,1.5,1.8,9],[-4,-1,1.7,12],[4,-1,1.7,11],[0,-1.5,2.3,15]]){put(cs,G.c,wall,[x,h/2,z],[r,h,r]);put(cs,G.k,roof,[x,h+r*1.3,z],[r*1.3,r*2.6,r*1.3]);put(cs,tor(1,.09),M.gold,[x,h,z],[r*1.02,r*1.02,1.5],[PI/2,0,0]);for(let k=2;k<h-1.5;k+=2.3)put(cs,cap(.24,.5),gl2,[x,k+1,z+r*.96],[1,1,.4]);put(cs,G.c,M.gold,[x,h+r*2.8,z],[.05,1.4,.05]);put(cs,G.b,mat(SHARED.accent),[x+.5,h+r*2.8+.4,z],[.9,.5,.05])}
 for(let i=0;i<16;i++){const x=(i%2?1:-1)*(8+i*1.3),z=-5-(i*7)%13;const q=grp(yard,x,0,z);q.scale.setScalar(.9+i%3*.3);put(q,G.c,M.wood2,[0,.5,0],[.18,1,.18]);for(let k=0;k<3;k++)put(q,G.k,mat(k%2?'#4fae97':'#3f9c88'),[0,1.3+k*.75,0],[1.1-k*.28,1.3,1.1-k*.28])}
}
const land=new Group();for(const c of[...yard.children].slice(1))land.add(c);yard.add(land);
const cops=[-1,0,1].map(k=>{const g=grp(sc),d=makeDragon(EVIL),c=makeGuard();g.add(d);d.scale.setScalar(1.45);d.position.y=-1.5;d.b.add(c);c.scale.setScalar(.92);c.position.set(0,.92,-.3);put(d.b,G.b,M.leather,[0,1.62,-.12],[.7,.12,.8]);
 const L=[['#ff2338',-.5],['#1f6bff',.5]].map(([col,x])=>{const m=new THREE.MeshBasicMaterial({color:col}),q=put(d.b,G.s,m,[x*1.1,1.62,.5],.12);const h=new Mesh(G.s,beamM(col,.5));h.scale.setScalar(2.1);q.add(h);return h});
 return{g,c,d,L,k}});const fireP=new V3();
const ringM=new THREE.MeshStandardMaterial({color:SHARED.accent,emissive:SHARED.accent,emissiveIntensity:.9});const hoops=Array.from({length:6},(_,i)=>{const m=put(yard,tor(1.9,.12),ringM);m.castShadow=false;return m});
/* maze: a new one every game */
const hedgeM=mat('#ffffff',{roughness:1}).clone();hedgeM.map=canvasTex(256,256,c=>{c.fillStyle='#22605c';c.fillRect(0,0,256,256);for(let i=0;i<520;i++){c.fillStyle=['#2f7f78','#3b978c','#1b4f4e','#4fb0a2'][i%4];c.beginPath();c.ellipse(Math.random()*256,Math.random()*256,9,4.5,Math.random()*6,0,TAU);c.fill()}});
const maze=grp(sc),MN=13,MS=2.7;let grid=[],mzMesh=null;const mx2=i=>(i-(MN-1)/2)*MS;
{const m=plane(maze,60,60,flag,24,24,[0,0,0],[-PI/2,0,0]);m.material.color.set('#8fb4c6')}
const mExit=grp(maze);{const R0=new Mesh(new THREE.RingGeometry(.8,1.05,40),new THREE.MeshBasicMaterial({color:SHARED.accent}));R0.rotation.x=-PI/2;R0.position.y=.04;mExit.add(R0);const b1=new Mesh(new THREE.CylinderGeometry(.8,.8,30,32,1,true),beamM(SHARED.accent,.32));b1.position.y=15;mExit.add(b1);const l=new THREE.PointLight(SHARED.accent,25,12);l.position.y=2;mExit.add(l)}
function buildMaze(){grid=Array.from({length:MN},()=>Array(MN).fill(1));const st=[[1,1]];grid[1][1]=0;while(st.length){const [x,y]=st[st.length-1],o=[[2,0],[-2,0],[0,2],[0,-2]].filter(([p,q])=>grid[y+q]?.[x+p]===1&&x+p>0&&y+q>0&&x+p<MN-1&&y+q<MN-1);if(!o.length){st.pop();continue}const [p,q]=o[Math.random()*o.length|0];grid[y+q/2][x+p/2]=0;grid[y+q][x+p]=0;st.push([x+p,y+q])}
 for(let i=0;i<4;i++){const x=1+2*(Math.random()*5|0)+1,y=1+2*(Math.random()*6|0);if(x<MN-1)grid[y][x]=0}
 if(mzMesh)maze.remove(mzMesh);const W=[];grid.forEach((row,y)=>row.forEach((v,x)=>v&&W.push([x,y])));mzMesh=new Group();const wm=mat('#ffffff',{roughness:.9}).clone();wm.map=brick.clone();wm.map.repeat.set(.6,.6);wm.map.needsUpdate=true;wm.color.set('#b9cfdb');
 const A=new THREE.InstancedMesh(G.b,wm,W.length),B=new THREE.InstancedMesh(G.b,hedgeM,W.length),q=new THREE.Object3D();W.forEach(([x,y],i)=>{q.rotation.set(0,0,0);q.position.set(mx2(x),1.1,mx2(y));q.scale.set(MS,2.2,MS);q.updateMatrix();A.setMatrixAt(i,q.matrix);q.position.y=2.28;q.scale.set(MS*1.03,.24,MS*1.03);q.updateMatrix();B.setMatrixAt(i,q.matrix)});for(const m of[A,B]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;mzMesh.add(m)}
 maze.add(mzMesh);mExit.position.set(mx2(MN-2),0,mx2(MN-2))}
const clouds=[];for(let i=0;i<22;i++){const q=grp(yard);for(let k=0;k<4;k++){const m=put(q,G.s,mat('#ffffff',{roughness:1,emissive:'#bfe6f7',emissiveIntensity:.35}),[(k-1.5)*1.3,k%2*.4,k%3*.3],[1.3,.9-k%2*-.25,1]);m.castShadow=m.receiveShadow=false}clouds.push(q)}

/* ---------- actors and particles ---------- */
const hero=makeHero(),guard=makeGuard(),dragon=makeDragon();sc.add(hero,guard,dragon);
const N=420,pm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial(),N);pm.frustumCulled=false;pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sc.add(pm);const parts=[],dum=new THREE.Object3D(),col=new Color();for(let i=0;i<N;i++){dum.scale.setScalar(0);dum.updateMatrix();pm.setMatrixAt(i,dum.matrix);pm.setColorAt(i,col)}
function spark(p,v,c,l=.7,s=.05,gr=0){if(parts.length<N)parts.push({p:p.clone?p.clone():new V3(...p),v:new V3(...v),c,l,s,g:gr,t:0})}
function burst(p,n,cs,v=3,s=.06,gr=5){if(calm)n=n/3|0;for(let i=0;i<n;i++){const a=rnd(0,TAU),y=rnd(-1,1),q=rnd(.3,1)*v,r=Math.sqrt(1-y*y);spark(p,[Math.cos(a)*r*q,y*q+v*.25,Math.sin(a)*r*q],cs[i%cs.length],rnd(.5,1.2),s*rnd(.5,1.4),gr)}}
function drawParts(dt){for(let i=0;i<N;i++){const p=parts[i];if(p){p.t+=dt;p.v.y-=p.g*dt;p.p.addScaledVector(p.v,dt);dum.position.copy(p.p);dum.rotation.set(p.t*5,p.t*4,0);dum.scale.setScalar(p.s*Math.max(0,1-(p.t/p.l)**2));pm.setColorAt(i,col.set(p.c))}else dum.scale.setScalar(0);dum.updateMatrix();pm.setMatrixAt(i,dum.matrix)}
 pm.instanceMatrix.needsUpdate=pm.instanceColor.needsUpdate=true;for(let i=parts.length;i--;)if(parts[i].t>parts[i].l)parts.splice(i,1)}
const FUN=[SHARED.accent,'#ffffff','#ffcf3f'];

/* ---------- state ---------- */
let T=0,scene='title',st=0,lives=SHARED.lives,stage='arrest',shake=0,flash=0,hold=false,talk=null,cardGo=null,mx=0,my=0;
const a={},camP=new V3(),camL=new V3(),toP=new V3(),toL=new V3();
const VIEW={yard:[[.9,2.75,6.6],[0,1.95,-1.5]],arrest:[[.9,2.75,6.8],[.2,1.85,-1.5]],law:[[.75,2.6,5.6],[.7,1.95,-1.5]],flee:[[.6,2.4,6.2],[-.5,2.6,-2.5]],peek:[[12.6,2.7,3],[17,1.35,.3]],jailIn:[[-6.5,2.8,.15],[.4,1.45,-.1]],steal:[[-6.4,3,.15],[1.6,1.15,-.05]],fight:[[-5.5,2.85,.15],[2.2,1.4,-.1]],ko:[[-4.4,2.8,4.3],[1.1,1.6,-3]],fly:[[.5,17.1,8.6],[0,14.4,-3]],police:[[.9,15.9,6.2],[.2,15.2,-4]]};
function view(n,cut){const [p,l]=VIEW[n],k=cam.aspect<.8?1.16:1;toL.set(...l);toP.set(...p).sub(toL).multiplyScalar(k).add(toL);if(cut){camP.copy(toP);camL.copy(toL)}}
function reset(){Object.assign(a,{hero:[0,2.2],heroMood:'happy',arm:.5,lit:0,guardX:9,guardWalk:0,guardArm:0,gmouth:0,flee:0,drFlap:1,gate:0,opening:0,eyes:'open',sit:0,fall:0,bucket:0,dizzy:0,key:1,bucketY:0,booksT:0,cuff:null,guardZ:0,gface:-PI/2,face:PI/2,walk:0,swing:9,inv:0,slam:0,fallen:0,up:0,sh:0,se:100,sb:0,y:0,vy:0,sl:0,scd:0,sd:[1,0],rage:0,hole:0,mc:0,cr:0,sm:0,mp:[3,1],target:0,drop:0});orbit.visible=false}
reset();
function go(s){$("pops").textContent="";scene=s;st=0}
function hud(){$('lives').innerHTML=Array.from({length:SHARED.lives},(_,i)=>i<lives?HEART:HEART.replace('<svg','<svg class="off"')).join('');$('lives').setAttribute('aria-label',lives+' lives');$('hp').hidden=stage!=='fight';$('hp').innerHTML='You '+Array.from({length:HITS},(_,i)=>`<i class=${i<hp?'on':'off'}></i>`).join('')}
const pv=new V3();function say(s,p,big){pv.set(...p).project(cam);const e=document.createElement('div');e.className='pop'+(big?' big':'');e.textContent=s;e.style.left=clamp(pv.x*50+50,12,88)+'%';e.style.top=clamp(50-pv.y*50,14,80)+'%';$('pops').append(e);setTimeout(()=>e.remove(),1600)}
const hit=(n,c='#fff')=>{shake=calm?0:n;flash=calm?.15:.6;$('flash').style.background=c};
function hint(s,c=''){const h=$('hint');h.hidden=!s;if(s&&h.textContent!==s)h.textContent=s;if(h.className!==c)h.className=c}
let sent=false;function card(art,h,p,b,f,cls='',res){sent=false;$('cont').hidden=!res;$('cont').textContent='Continue';$('cont').onclick=()=>{if(sent)return;sent=true;$('cont').textContent='On to the next part!';window.parent.postMessage({type:'academy:done',game:'dragon-jail-escape',...res},'*')};$('art').innerHTML=art;$('art').className=cls;$('ch').textContent=h;$('cp').textContent=p;$('go').textContent=b;$('card').hidden=false;cardGo=f;hint('');$('go').focus({preventScroll:true})}
$('go').onclick=()=>{if(!cardGo)return;const f=cardGo;cardGo=null;$('card').hidden=true;$('go').blur();audio();f()};
function foe(n){$('shield').hidden=n==null;if(n==null)$('hp').hidden=true;$('foe').hidden=n==null;if(n!=null)$('foebar').style.width=n/HP*100+'%'}
const HP=36;let hp=5;const HITS=6;

/* ---------- dialogue ---------- */
function dialogue(lines,end){talk={lines,end,i:-1,c:0};$('skip').hidden=false;step()}
function step(){const k=talk;if(!k)return;if(k.i>=0&&k.c<k.lines[k.i][1].length){k.c=999;$('line').textContent=k.lines[k.i][1];return}
 if(++k.i>=k.lines.length)return endTalk();
 const [who,,fn]=k.lines[k.i];k.c=0;$('talk').hidden=false;$('talk').className=who!=='You'?'guard':'';$('who').textContent=who;$('line').textContent='';a.gmouth=who!=='You'?1:0;fn?.()}
function endTalk(){const k=talk;talk=null;$('talk').hidden=true;$('skip').hidden=true;a.gmouth=0;k.end()}

/* ---------- story ---------- */
const D=SHARED.dragon;
let fl={};
function flyStart(){stage='sky';reset();lives=SHARED.lives;hud();fl={x:0,y:0,t:0,cop:0};hoops.forEach((h,i)=>{h.position.set([0,3,-3,2,-4,1][i],14.3+[0,1.5,-1,2,.5,-.5][i],-30-i*17);h.userData.got=0;h.visible=true});go('sky');view('fly');$('skip').hidden=false}
function flySky(dt){const [x,y]=dir();fl.x=clamp(fl.x+x*dt*6.5,-6,6);fl.y=clamp(fl.y+y*dt*4.5,-2.2,3.4);fl.vx=lerp(fl.vx||0,x,Math.min(1,dt*5));fl.vy=lerp(fl.vy||0,y,Math.min(1,dt*5));
 hint(st<13.5?touch?'Fly through the rings':'WASD or arrows to fly through the rings':'');for(const h of hoops){const z=h.position.z;h.position.z+=dt*11;if(z<0&&h.position.z>=0&&Math.hypot(h.position.x-fl.x,h.position.y-14.3-fl.y)<2.3){h.userData.got=1;sfx.star();burst(h.position,34,FUN,4,.1,1);say('Whoosh!',[fl.x,16.5+fl.y,0])}h.visible=z<5&&!h.userData.got}
 if(st>12.5&&!fl.siren){fl.siren=1;sfx.siren()}
 if(st>13.5){hint('');go('police');view('police');hoops.forEach(h=>h.visible=false);dialogue([
  ['Sky police','SKY POLICE! You on the dragon! Stop right there!',()=>{sfx.siren();sfx.roar();shake=calm?0:.08}],
  ['You',`Us? ${D} and I are only flying!`],
  ['Sky police','Only the POLICE may ride dragons up here! Land right now, or we bring you down!',()=>sfx.siren()]],()=>{go('land');sfx.roar()})}}
function arrest(){stage='arrest';reset();go('arrest');view('arrest',1);hit(.25);sfx.boom();dialogue([
 ['Guard','Off the dragon! Hands where I can see them!',()=>{a.target=1.8;sfx.whistle();a.heroMood='scared'}],
 ['You',`But ${D} is my friend! I tamed this dragon all by myself.`,()=>a.heroMood='ok'],
 ['Guard',"Then you just confessed. Taming dragons is ILLEGAL! Dragon Law, rule one: only the police may have dragons.",()=>{a.target=0;a.guardX=1.8;a.guardArm=1.5;a.heroMood='scared';view('law')}],
 ['Guard',"You're under arrest. Off to jail with you!",()=>{a.flee=.01;a.drFlap=4;sfx.roar();view('flee');say(D+' flies away!',[-1.5,3.2,-2])}]
 ],lockUp)}
function toJail(v){reset();a.hero=[-2.6,-.85];a.eyes='shut';a.sit=1;a.guardX=GX;a.guardZ=GZ;a.heroMood='ok';a.arm=.2;view(v||'steal',1)}
function lockUp(){stage='jail';toJail('jailIn');go('jail');hit(.25,'#0a2b40');sfx.clang();dialogue([
 ['Guard','In you go. Nobody has ever escaped from my jail!',()=>{a.eyes='open';a.sit=0;a.guardX=.1;a.guardZ=0;a.guardArm=.7;a.heroMood='scared'}],
 ['You',"He's fallen asleep, and the key is on his belt. These bars are broken at the bottom... I can slide under and sneak past his traps!",()=>{a.eyes='shut';a.sit=1;a.guardX=GX;a.guardZ=GZ;a.guardArm=0;a.heroMood='ok';sfx.snore();view('peek')}]],stealCard)}
let s={},f={};const startSteal=()=>{a.key=1;a.y=a.vy=a.sl=0;a.face=PI/2;s={p:0,lift:0,ph:"sleep",pt:0,len:4,sn:0,hum:0,lt:0,out:0,why:''}};
function stealCard(){stage='steal';toJail();camF[0]=1;camF[1]=0;a.hero=[-3.6,-.85];go('stealwait');foe();startSteal();
 card(KEYART,'Steal the key','Get past six traps to reach the guard. Jump with Space, slide with E, then hold Z beside him to take his key. If he wakes up, freeze!','Start',()=>go('steal'))}
const kp=new V3();const keyPos=()=>kp.set(lerp(GX-.45,a.hero[0]+.3,s.p),lerp(1.05,1.5,s.p)+Math.sin(s.p*PI)*.7,lerp(GZ+.45,a.hero[1]+.4,s.p));
/* ---------- walking: WASD or arrows, relative to the camera ---------- */
const keys={},joy=[0,0],camF=[1,0];let moving=false;
function dir(){let x=(keys.r?1:0)-(keys.l?1:0)+joy[0],y=(keys.u?1:0)-(keys.d?1:0)-joy[1];const L=Math.hypot(x,y);return L>1?[x/L,y/L]:[x,y]}
const FREE=()=>scene==='steal'&&s.ph!=='caught'||scene==='fight'&&f.ph!=='clash'&&f.ph!=='over'||scene==='leave';
function jump(){if(!FREE()||a.y>0||a.sl>0)return;a.vy=7;a.y=.01;sfx.jump()}
function slide(){if(!FREE()||a.y>.05||a.scd>0)return;const [x,y]=dir(),[fx,fz]=camF,L=Math.hypot(x,y);a.sd=L>.15?[(fx*y-fz*x)/L,(fz*y+fx*x)/L]:scene==='fight'?[-fz,fx]:[Math.sin(a.face),Math.cos(a.face)];a.sl=.5;a.scd=.95;sfx.slide()}
function physics(dt){if(a.y>0){a.vy-=dt*17;a.y+=a.vy*dt;if(a.y<=0){a.y=a.vy=0;sfx.land();burst([a.hero[0],.08,a.hero[1]],8,['#fff','#cfe9f5'],1.2,.06,2)}}a.scd-=dt;if(a.sl>0){a.sl-=dt;if(Math.random()<dt*50)spark([a.hero[0],.1,a.hero[1]],[rnd(-1,1)-a.sd[0]*2,rnd(.3,1.4),rnd(-1,1)-a.sd[1]*2],FUN[Math.random()*2|0],.4,.06,3)}}
function walk(dt,box,blocks,look){const [x,y]=dir(),[fx,fz]=camF,vx=fx*y-fz*x,vz=fz*y+fx*x,h=a.hero;moving=Math.hypot(x,y)>.15;
 if(a.sl>0){h[0]+=a.sd[0]*dt*8.5;h[1]+=a.sd[1]*dt*8.5;a.walk=0}else if(moving){const v=a.sh?1.8:4;h[0]+=vx*dt*v;h[1]+=vz*dt*v;const w=a.walk;a.walk=a.y>0?0:w+dt;const every=a.sh?.5:.3;if(a.walk&&Math.floor((w+every/2)/every)!==Math.floor((a.walk+every/2)/every))scene==='steal'?sfx.sneak():sfx.step()}else a.walk=0;
 for(const [bx,bz,br] of blocks){const dx=h[0]-bx,dz=h[1]-bz,L=Math.hypot(dx,dz)||.01;if(L<br){h[0]=bx+dx/L*br;h[1]=bz+dz/L*br}}
 h[0]=clamp(h[0],box[0],box[1]);h[1]=clamp(h[1],box[2],box[3]);
 const want=a.sl>0?Math.atan2(...a.sd):look?Math.atan2(look[0]-h[0],look[1]-h[1]):moving?Math.atan2(vx,vz):a.face;a.face+=Math.atan2(Math.sin(want-a.face),Math.cos(want-a.face))*Math.min(1,dt*12)}
function follow(dt,fx,fz){const h=a.hero,dx=fx-h[0],dz=fz-h[1],L=Math.hypot(dx,dz);if(L>1.3){const q=Math.min(1,dt*4);camF[0]=lerp(camF[0],dx/L,q);camF[1]=lerp(camF[1],dz/L,q);const n=Math.hypot(...camF)||1;camF[0]/=n;camF[1]/=n}
 const [x,z]=camF,k=cam.aspect<.8?1.16:1;toP.set(h[0]-x*3.9*k-z*.85,2.9*k,h[1]-z*3.9*k+x*.85);toL.set(h[0]+x*4-z*.6,1.45,h[1]+z*4+x*.6)}
const hidden=()=>{const [hx,hz]=a.hero;return a.y<.1&&CR.some(([x,z])=>{const dx=GX-hx,dz=GZ-hz,L=dx*dx+dz*dz,k=clamp(((x-hx)*dx+(z-hz)*dz)/L);return k>.02&&k<.9&&Math.hypot(hx+dx*k-x,hz+dz*k-z)<.5})};
const eyeZ=i=>1.9+Math.sin(s.lt*(i?.5:.44)+i*2.2)*4.3;
function steal(dt){
 s.pt+=dt;const h=a.hero,free=s.ph!=='caught';if(s.ph==='sleep')s.lt+=dt;
 if(free){const x0=h[0];walk(dt,[-4,18.2,-3.3,7.4],[...CR.map(([x,z])=>[x,z,.95]),[GX,GZ,1.05],[18.4,-2.8,1],[18.9,-1.2,.9]]);
  if(Math.abs(h[0]-BALLX)<.75&&(h[1]<DOOR[0]||h[1]>DOOR[1])){if(Math.abs(x0-BALLX)>=.75)h[0]=BALLX+Math.sign(x0-BALLX)*.75;else h[1]=clamp(h[1],...DOOR)}
  const under=a.sl>0&&Math.abs(h[1]-GAPZ)<1.05;if(!under){if(x0<=-1.2&&h[0]>-1.65)h[0]=-1.65;else if(x0>-1.2&&h[0]<-.7)h[0]=-.7}else{h[1]=lerp(h[1],GAPZ,Math.min(1,dt*10));if(h[0]>-1.7&&h[0]<-.6)a.sl=Math.max(a.sl,.07);if(x0<-1.2||!s.out)if(h[0]>-.6){a.sl=0;s.out=1;sfx.star();say('Out!',[h[0],2.4,h[1]])}}
  if((x0-WIREX)*(h[0]-WIREX)<=0&&x0!==h[0]&&a.y<.3)return caught('The bells woke him!');
  if(h[0]>PIT[0]+.08&&h[0]<PIT[1]-.08&&a.y<.3)return caught('The floor spikes got you!');
  if(Math.abs(h[0]-BALLX)<.8&&Math.abs(h[1]-ballZ(s.lt))<.8)return caught('The spiked ball hit you!');
  if((x0-LASX)*(h[0]-LASX)<=0&&x0!==h[0]&&!(a.sl>0))return caught('The lasers set off the alarm!');
  for(const q of eyesL)if(Math.hypot(h[0]-q.x,h[1]-eyeZ(q.i))<.86)return caught('The red light saw you!')}
 else moving=false;
 follow(dt,GX,GZ);const near=Math.hypot(h[0]-GX,h[1]-GZ)<1.75,hid=hidden(),G3=[GX,3.2,GZ];
 if(s.ph==='sleep'){a.eyes='shut';if(s.pt>.2&&(s.sn-=dt)<0){s.sn=1.7;sfx.snore();say('Zzz...',G3)}if(s.pt>s.len){s.ph='stir';s.pt=0;sfx.huh();a.eyes='half';say('?',G3,1)}}
 else if(s.ph==='stir'){if(s.pt>.95){s.ph='look';s.pt=0;s.len=rnd(1,1.5);a.eyes='open';say('!',G3,1)}}
 else if(s.ph==='look'){if((hold&&near||moving||a.y>0||a.sl>0)&&s.pt>.25&&!hid)return caught('He saw you move!');if(s.pt>s.len){s.ph='sleep';s.pt=0;s.sn=.5;s.len=rnd(3.6,5.6)}}
 else{a.eyes='open';a.heroMood='scared';if(s.pt>1.7){a.heroMood='ok';if(lives<1)return lose();startSteal();a.hero=[-3.6,-.85];camF[0]=1;camF[1]=0;flash=.4;return}}
 const act=hold&&free&&near;a.lit=act;if(act)a.face=Math.atan2(GX-h[0],GZ-h[1]);a.arm=lerp(a.arm,act?1.25:.2,Math.min(1,dt*10));s.lift=act||s.p>0?1:0;
 if(act){s.p=clamp(s.p+dt*.5);a.key=0;keyPos();if(Math.random()<dt*40)spark(kp,[rnd(-.3,.3),rnd(-.4,.4),rnd(-.3,.3)],FUN[Math.random()*3|0],.6,.04);if((s.hum-=dt)<0){s.hum=.16;tone(300+s.p*500,.18,'sine',.06)}}else if(s.p>0){s.p=Math.max(0,s.p-dt*.8);if(!s.p)a.key=1}
 const K=(k,t)=>touch?t:k;
 if(s.ph==='caught')hint(s.why+' You lose a life and start this level again.','stop');else if(s.ph==='look')hint(hid?'Hidden! He cannot see you.':'FREEZE!',hid?'':'stop');else if(s.ph==='stir')hint('He is waking up. Freeze, or hide behind a crate!','warn');
 else hint(h[0]<-1.2?Math.abs(h[1]-GAPZ)<.9&&h[0]>-2.7?K('E to slide under the bars!','Slide under the bars!'):'Walk to the gap in the bars':h[0]<WIREX?K('Space to jump over the bell wire!','Jump over the bell wire!'):near?hold?'Keep holding!':'Hold Z to take the key!':h[0]<5.8?'Sneak past the red lights':h[0]<PIT[1]-.1?K('Space to jump over the spikes!','Jump over the spikes!'):h[0]<BALLX+.8?'Wait for the spiked ball to swing away, then run!':h[0]<LASX?K('E to slide under the lasers!','Slide under the lasers!'):'Get closer to the guard');
 if(s.p>=1){hint('');a.lit=0;sfx.key();sfx.win();burst(keyPos(),50,FUN,3,.07);hit(.05,SHARED.accent);unlock()}}
function caught(why){s.why=why;s.ph='caught';s.pt=0;s.p=0;a.key=1;a.y=a.vy=a.sl=0;hold=false;lives--;hud();hit(.18,'#c62846');sfx.caught();if(why[4]==='b')sfx.bells();if(why[4]==='r'||why[4]==='l')sfx.alarm();if(why[4]==='f'||why[4]==='s')sfx.ouch();say('HEY!',[GX,3.2,GZ],1)}
function unlock(){go('unlock');a.walk=0;a.heroMood='happy';dialogue([['You','Got it! This key opens every lock in the jail...',()=>{a.opening=1;sfx.unlock()}],
 ['Guard','HEY! Is that MY key? You are going nowhere!',()=>{a.gate=1;a.eyes='open';a.sit=0;a.gface=Math.atan2(a.hero[0]-GX,a.hero[1]-GZ);a.guardArm=1.3;a.heroMood='scared';sfx.whistle();hit(.1)}]],fightCard)}
function startFight(h){stage='fight';toJail('fight');a.hero=h;hp=HITS;hud();camF[0]=1;camF[1]=0;a.face=PI/2;a.gate=1;a.eyes='open';a.sit=0;a.guardX=3;a.guardZ=0;a.key=0;f={hp:HP,ph:'chase',t:0,cz:0,cx:0,far:1.5,n:0,alt:0,clash:0};foe(HP)}
function fightCard(){startFight([-1.8,-.85]);go('fightwait');
 card(SWORDART,'Knock out the guard','Move with WASD or the arrow keys. Z swings your sword, Space jumps, E slides and holding C raises your shield. When a key flashes up, press it within 1.3 seconds. Five hits and you lose a life.','Start',()=>go('fight'))}
/* ---------- shield: hold C ---------- */
let shKey=0;
function shieldStep(dt){const ok=shKey&&!(a.sb>0)&&a.y<=0&&a.sl<=0&&!['down','over','clash'].includes(f.ph);if(ok&&!a.sh)sfx.shieldUp();if(!ok&&a.sh)sfx.shieldDown();a.sh=ok?1:0;a.sb-=dt;a.se=clamp(a.se+(a.sh?-14:a.sb>0?0:24)*dt,0,100);if(a.sh&&a.se<=0)shieldBreak();$('sbar').style.width=a.se+'%';$('shield').className=a.sb>0?'broken':''}
function shieldBreak(){a.sh=0;a.sb=2.2;a.se=0;sfx.shatter();say('Shield broken!',[a.hero[0],2.7,a.hero[1]]);burst([a.hero[0],1.3,a.hero[1]],30,FUN,3,.08)}
const gd=()=>Math.hypot(a.guardX-a.hero[0],a.guardZ-a.hero[1]);
function attack(k){if(scene!=='fight'||f.ph==='down'||a.sh)return;
 if(k==='z'&&f.cz<=0){f.cz=.42;a.swing=0;f.sw=1;sfx.swing()}
}
function hurt(n,word){if(f.ph==='clash')return;f.hp=Math.max(0,f.hp-n);n>1?sfx.crunch():sfx.blocked();hit(.09,'#dff9ff');const p=[a.guardX,1.9,a.guardZ];burst(p,n>1?26:16,FUN,3.2,.08);say(word,[a.guardX,3.4,a.guardZ]);
 const dx=a.guardX-a.hero[0],dz=a.guardZ-a.hero[1],L=Math.hypot(dx,dz)||1;a.guardX+=dx/L*.12;a.guardZ+=dz/L*.12;f.flinch=.2;
 const gate=[.78,.48,.18][f.clash];if(gate!=null&&f.hp<=HP*gate){f.hp=Math.max(f.hp,1);foe(f.hp);return clash()}foe(f.hp);
 if(f.hp<=0){f.ph='down';f.t=0;f.cs=a.cuff=null;a.slam=0;hint('')}}
function ouch(force){if(!force&&(a.inv>0||a.sl>0)||f.ph==='down'||f.ph==='over')return;if(!force&&a.sh){a.se-=32;f.blk=.5;sfx.block();hit(.1,SHARED.accent);burst([a.hero[0]+Math.sin(a.face)*.9,1.4,a.hero[1]+Math.cos(a.face)*.9],36,FUN,4,.08);say('Shield!',[a.hero[0],2.7,a.hero[1]]);if(a.se<=0)shieldBreak();return}hp--;a.inv=1.3;if(hp<1)lives--;hud();hit(.2,'#c62846');sfx.ouch();say('Ouch!',[a.hero[0],2.5,a.hero[1]]);burst([a.hero[0],1.4,a.hero[1]],20,['#c62846','#fff'],2.5);if(hp<1){f.ph='over';f.t=0;f.cs=null;a.slam=0;$('clash').hidden=true;hint('You lose a life! Start this level again.','stop')}}
/* ---------- clash: press the key shown, 1.3 seconds each ---------- */
const KEYTIME=1.3,ROWS=['1234567890-=','QWERTYUIOP[]',"ASDFGHJKL;'",'ZXCVBNM,./'],SYM={'-':'Minus','=':'Equal','[':'BracketLeft',']':'BracketRight',';':'Semicolon',"'":'Quote',',':'Comma','.':'Period','/':'Slash'};
const code=c=>c==='Space'||c==='Enter'?c:SYM[c]||(/\d/.test(c)?'Digit':'Key')+c;
$('kb').innerHTML=ROWS.map((w,i)=>`<div>${[...w].map(c=>`<i id="k${code(c)}">${c}</i>`).join('')}${i===2?'<i class="w" id="kEnter">Enter</i>':''}</div>`).join('')+'<div><i class="sp" id="kSpace">Space</i></div>';
function clash(){const n=f.clash++,abc=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],pool=n===0?abc:n===1?[...abc,...'1234567890']:[...abc,...'1234567890',...Object.keys(SYM),'Space','Enter'],list=[];while(list.length<(n>1?4:3)){const c=pool[Math.random()*pool.length|0];if(!list.includes(c))list.push(c)}
 for(const k in keys)keys[k]=0;hold=false;f.ph='clash';f.t=0;f.cs=a.cuff=null;a.slam=0;a.lit=1;a.dizzy=0;a.y=a.vy=a.sl=0;f.q={list,i:-1,t:0,gap:n?1.2:1.9,bad:0};$('clash').hidden=false;$('ck').textContent='Get ready';$('ck').className='wide';$('ct').style.width='100%';$('cs').innerHTML=list.map(()=>'<i></i>').join('');light();sfx.clang();sfx.roar();hit(.15,'#fff')}
function light(c){for(const e of $('kb').querySelectorAll('.on'))e.classList.remove('on');if(c)$('k'+code(c)).classList.add('on')}
function clashKey(e){const q=f.q;if(q.gap>0||q.i<0)return;if(/^(Shift|Control|Alt|Meta|Caps|Tab|Escape|F\d)/.test(e.key||''))return;const c=q.list[q.i];judge(e.code===code(c)||(e.key||'').toUpperCase()===c)}
function judge(ok){const q=f.q;q.gap=.4;$('cs').children[q.i].className=ok?'ok':'no';$('ck').className=(q.list[q.i].length>1?'wide ':'')+(ok?'ok':'no');light();if(ok){sfx.star();sfx.bonk();burst([(a.hero[0]+a.guardX)/2,1.8,(a.hero[1]+a.guardZ)/2],30,FUN,4,.08);shake=calm?0:.07}else{q.bad++;sfx.wrong();hit(.1,'#c62846')}}
function clashStep(dt){const q=f.q,h=a.hero;let dx=h[0]-a.guardX,dz=h[1]-a.guardZ;const L=Math.hypot(dx,dz)||1,m=(1.5-L)*Math.min(1,dt*8);h[0]=clamp(h[0]+dx/L*m,-4,9);h[1]=clamp(h[1]+dz/L*m,-3,7);a.face=Math.atan2(-dx,-dz);a.gface=Math.atan2(dx,dz);
 a.arm=1.5+Math.sin(T*30)*.07;a.guardArm=1.75+Math.sin(T*27)*.08;a.inv=0;a.swing=9;if(Math.random()<dt*30)spark([(h[0]+a.guardX)/2,1.7,(h[1]+a.guardZ)/2],[rnd(-2,2),rnd(0,2.5),rnd(-2,2)],FUN[Math.random()*3|0],.4,.05,5);
 if(q.gap>0){q.gap-=dt;hint(q.i<0?'Clash! Press each key you see!':'');if(q.gap>0)return;if(++q.i>=q.list.length){$('clash').hidden=true;const dmg=q.list.length-q.bad;f.ph='rest';f.t=-.6;f.far=2;a.guardX-=dx/L*.8;a.guardZ-=dz/L*.8;if(dmg>0){f.hp=Math.max(1,f.hp-dmg);foe(f.hp);sfx.bonk();hit(.2);say(q.bad?'Pushed back!':'PERFECT!',[a.guardX,3.5,a.guardZ],1);burst([a.guardX,2.2,a.guardZ],50,FUN,5,.1)}if(f.clash===2){f.ph='books';f.t=0}if(f.clash>=2)a.rage=1;return}
  const c=q.list[q.i];q.t=KEYTIME;$('ck').textContent=c;$('ck').className=c.length>1?'wide':'';light(c);sfx.blip()}
 else{q.t-=dt;$('ct').style.width=clamp(q.t/KEYTIME)*100+'%';hint(touch?'Tap the key!':'Press '+(SYM[q.list[q.i]]||q.list[q.i]).replace('BracketLeft','[').replace('BracketRight',']').toLowerCase().replace(/^./,c=>c.toUpperCase()));if(q.t<=0)judge(false)}}
function fight(dt){f.t+=dt;f.cz-=dt;a.inv-=dt;a.swing+=dt;f.flinch=(f.flinch||0)-dt;f.far-=dt;
 const h=a.hero,over=f.ph==='over',rg=a.rage;f.blk=(f.blk||0)-dt;shieldStep(dt);
 if(f.ph==='clash'){a.walk=a.guardWalk=0;a.heroMood='ok';follow(dt,a.guardX,a.guardZ);return clashStep(dt)}
 if(!over)walk(dt,[-4,9,-3,7],f.ph==='down'?[]:[[a.guardX,a.guardZ,1.15]],[a.guardX,a.guardZ]);follow(dt,a.guardX,a.guardZ);
 if(hold&&!over)attack('z');$('shield').hidden=false;
 a.heroMood=a.inv>.6?'scared':'ok';a.lit=a.swing<.35;a.arm=a.swing<.32?lerp(2.7,.2,ease(a.swing/.32)):lerp(a.arm,.75,Math.min(1,dt*10));
 if(f.sw&&a.swing>.12){f.sw=0;if(gd()<2.4&&f.ph!=='down'){const op=f.ph==='rest'||f.ph==='books';hurt(op?3:1,op?'CRUNCH!':'Blocked')}}
 const d=gd(),ang=Math.atan2(h[0]-a.guardX,h[1]-a.guardZ),turn=q=>{a.gface+=Math.atan2(Math.sin(ang-a.gface),Math.cos(ang-a.gface))*Math.min(1,dt*q)},gc=()=>{const x=a.guardX,z=a.guardZ;a.guardX=clamp(x,-1.5,8.6);a.guardZ=clamp(z,-2.5,6.4);return x!==a.guardX||z!==a.guardZ},fwd=v=>{a.guardX+=Math.sin(a.gface)*dt*v;a.guardZ+=Math.cos(a.gface)*dt*v},arm=(v,q)=>a.guardArm=lerp(a.guardArm,v,Math.min(1,dt*q));
 {const w=a.guardWalk;a.guardWalk=f.ph==='chase'||f.ph==='charge'?w+dt*(f.ph==='charge'?2:1.3):0;if(a.guardWalk&&(w/.5|0)!==(a.guardWalk/.5|0))sfx.stomp()}a.eyes=f.flinch>0?'half':'open';gc();
 if(f.ph==='chase'){turn(6);arm(.6,6);if(d>1.7)fwd(rg?2.2:1.8);
  if(d<2.1&&f.t>.25){if(Math.random()<.5&&!f.dbl){f.ph='back';f.t=0;sfx.whistle()}else{f.ph='wind';f.t=0;sfx.windup()}}else if(d>2.8&&f.far<0){f.alt^=1;f.ph=f.alt?'aim':'ready';f.t=0;if(f.alt)sfx.chains()}
  hint(d<2.4?'Z to swing!':'Get close and swing with Z!');gc()}
 else if(f.ph==='wind'){const w=rg?1:1.2;arm(3,10);a.slam=clamp(f.t/w);hint('Jump, or '+(touch?'hold Shield':'hold C')+' to block!','stop');if(f.t>w){a.slam=0;a.guardArm=.2;sfx.boom();hit(.16);burst([a.guardX+Math.sin(a.gface)*.9,.15,a.guardZ+Math.cos(a.gface)*.9],30,['#fff','#cfe9f5','#a9d3e6'],3.5,.1,4);if(d<2.3){if(a.y>.3||a.sl>0){say('Dodged!',[h[0],2.8,h[1]]);sfx.dodge()}else ouch()}if(f.ph==='over')return;f.t=0;if(0){f.dbl=1;f.ph='chase';f.t=.2}else{f.dbl=0;f.ph='rest'}}}
 else if(f.ph==='back'){turn(9);fwd(-7);gc();hint('He is backing up. Watch out!','warn');if(f.t>.4){f.alt^=1;f.ph=f.alt?'aim':'ready';f.t=0;if(f.alt)sfx.chains()}}
 else if(f.ph==='rest'){hint('Now! Hit him!');if(f.t>(rg?1.6:1.9)){f.ph='chase';f.t=0}}
 else if(f.ph==='aim'){turn(7);arm(2.8,10);hint('Handcuffs! Slide under, or '+(touch?'hold Shield':'hold C')+' to block!','warn');if(f.t>.85){f.ph='throw';f.t=0;sfx.toss();f.far=2.6;f.cs=[-.13,.13].map(o=>({p:[a.guardX,1.6,a.guardZ],v:[Math.sin(ang+o)*8,Math.cos(ang+o)*8]}))}}
 else if(f.ph==='throw'){arm(1,14);if(f.t>1.1){f.ph='chase';f.t=0;f.cs=null}}
 else if(f.ph==='ready'){turn(8);arm(1.5,10);hint('He is charging! Slide away, or '+(touch?'hold Shield':'hold C')+' to block!','stop');if(f.t<dt*2)sfx.roar();if(f.t>.95){f.ph='charge';f.t=0;sfx.rush();f.far=3}}
 else if(f.ph==='charge'){fwd(rg?8:7);const w=gc();if(Math.random()<dt*40)spark([a.guardX,.2,a.guardZ],[rnd(-1,1),rnd(.5,2),rnd(-1,1)],'#fff',.5,.1,3);if(d<1.35)ouch();if(f.ph==='over')return;if(w||f.t>.8||d<1.35){f.ph='rest';f.t=w||f.blk>0?-.5:0;if(w){hit(.2);sfx.boom();say('Crash!',[a.guardX,3.4,a.guardZ])}}}
 else if(f.ph==='books'){a.booksT=clamp(f.t/.35);if(f.t>.35&&!f.bk){f.bk=1;a.dizzy=1;hit(.2);sfx.bonk();burst([a.guardX,2.9,a.guardZ],44,FUN,4,.09);say('Bonk!',[a.guardX,3.7,a.guardZ],1)}hint('He is dizzy! Attack!');if(f.t>2){a.dizzy=0;f.ph='chase';f.t=0;sfx.roar();say('GRRRR!',[a.guardX,3.6,a.guardZ],1)}}
 else if(f.ph==='down'){a.rage=0;a.guardArm=.2;a.dizzy=1;a.bucketY=clamp(f.t/.35);if(f.t>.35&&!f.bo){f.bo=1;a.bucket=1;hit(.22);sfx.clang();say('BONK!',[a.guardX,3.7,a.guardZ],1);burst([a.guardX,2.9,a.guardZ],50,FUN,4,.1)}
  const k=clamp((f.t-1)/.6);a.fall=ease(k);const q=Math.min(1,dt*4);if(k>0){a.guardZ=lerp(a.guardZ,Math.max(a.guardZ,1.3),q);a.guardX=lerp(a.guardX,Math.min(a.guardX,4),q);a.gface+=Math.atan2(Math.sin(-PI/2-a.gface),Math.cos(-PI/2-a.gface))*q}
  if(k>=.95&&!f.th){f.th=1;a.cr=1;hit(.4);sfx.boom();burst([a.guardX+1.4,.2,a.guardZ],36,['#fff','#cfe9f5','#a9d3e6'],3,.12,2);burst([.9,1.9,-3.5],24,['#a9d3e6','#86b9d2','#cfe9f5'],3,.12,5)}if(f.t>2.8)return ko()}
 else if(over){a.fallen=1;a.heroMood='scared';if(f.t>1.6){if(lives<1)return lose();startFight([-1.8,-.85]);flash=.4;return}}
 if(f.cs)for(const c of f.cs){if(!c.p)continue;c.p[0]+=c.v[0]*dt;c.p[2]+=c.v[1]*dt;if(Math.hypot(c.p[0]-h[0],c.p[2]-h[1])<.5&&!(a.sl>0||a.y>.95)){f.cs=null;ouch();break}}a.cuff=f.cs}
const WX=.9,WZ=-2.65;
function leave(dt){const h=a.hero;walk(dt,[-4,9,-3.1,7],a.mc?[]:[[a.guardX+.8,a.guardZ,.9]]);a.swing+=dt;const dw=Math.hypot(h[0]-WX,h[1]-WZ),near=dw<1.35;
 a.arm=a.swing<.4?lerp(2.9,.5,ease(a.swing/.4)):lerp(a.arm,a.mc===1?1.15:.3,Math.min(1,dt*10));
 if(!a.mc){follow(dt,...a.mp);hint("Pick up the guard's mace");if(Math.hypot(h[0]-a.mp[0],h[1]-a.mp[1])<.95){a.mc=1;sfx.clang();sfx.star();hit(.06,SHARED.accent);burst([h[0],1.4,h[1]],36,FUN,4,.08);say('Got the mace!',[h[0],2.8,h[1]],1)}return}
 follow(dt,WX,-5);if(a.mc===1){hint(near?touch?'Tap Z to smash the wall!':'Press Z to smash the wall!':'Carry the mace to the cracked wall');
  if(a.swing<.4)a.face=Math.atan2(WX-h[0],-4-h[1]);
  if(a.sm&&a.swing>.2){a.sm=0;if(near){a.cr++;const last=a.cr>3,dust=['#a9d3e6','#86b9d2','#cfe9f5'];sfx.boom();sfx.crunch();hit(last?.45:.2);burst([WX,1.8,-3.5],last?110:34,dust,last?7:4,last?.2:.13,last?9:6);say(last?'SMASH!':'CRACK!',[WX,3.4,-3.6],last);if(last){a.hole=1;a.mc=2;a.mp=[WX+1.9,-2.5];sfx.star()}}}return}
 hint('Walk into the hole in the wall');if(Math.hypot(h[0]-WX,h[1]+2.75)<.8)mazeScene()}
function smash(){if(a.mc===1&&a.swing>.5){a.swing=0;a.sm=1;sfx.swing()}}
/* ---------- the maze: an ending scene to watch ---------- */
const mzV=new V3(),mzL=new V3();
function mazeScene(){stage='maze';foe();reset();a.arm=.3;buildMaze();const c=mx2(1);a.hero=[c,c];const r0=!grid[1][2];camF[0]=r0?1:0;camF[1]=r0?0:1;a.face=r0?PI/2:0;hud();hint('');go('mazein');mazeCam(0);camP.copy(toP);camL.copy(toL);hit(.05,'#071a26');sfx.huh();a.heroMood='scared';
 dialogue([['You','I made it out of the jail! Wait... where am I?'],['You','Walls everywhere... I am lost in a giant MAZE!',()=>{a.up=.01;sfx.rise()}]],()=>{go('mazeend');a.up=a.up||.01})}
/* a.up: 0 is behind the player, 1 is high above the whole maze */
function mazeCam(k){const h=a.hero,[x,z]=camF,q=cam.aspect<.8?1.15:1;toP.set(h[0]-x*3*q,4.9,h[1]-z*3*q);toL.set(h[0]+x*1.3,.7,h[1]+z*1.3);mzV.set(-19*q,19*q,-19*q);mzL.set(1,0,1);toP.lerp(mzV,k);toL.lerp(mzL,k)}
function mazeWatch(dt){if(a.up)a.up=Math.min(1,a.up+dt/5);mazeCam(ease(a.up||0));a.face+=a.up?0:Math.sin(T*1.6)*dt*.9;if(scene==='mazeend'&&a.up>=1&&st>1.2)win()}
const score=()=>40+20*lives;
function lose(){a.lit=0;a.cuff=null;a.slam=0;foe();go('lost');card(LOCKART,'Locked up again','You used all three lives, so it is back to the start of the level. Try again with three new lives!','Try again',()=>{lives=SHARED.lives;hud();stealCard()},'',{score:0,coins:0,completed:false})}
function ko(){stage='fight';go('ko');foe();a.eyes='shut';a.heroMood='happy';a.walk=0;a.arm=.3;a.lit=0;a.mp=[clamp(a.guardX-1.3,-3,7),clamp(a.guardZ-1.2,-1.5,5)];dialogue([['You','Sweet dreams, officer.'],
 ['You','His fall cracked the wall! If I take his mace, I can smash my way out.',()=>sfx.huh()]],()=>go('leave'))}
function win(){go('won');hud();sfx.win();
 card(HEART.repeat(lives),'You escaped the jail!',`...but now you are lost in a maze. To be continued! Score: ${score()} out of 100, with ${lives} of ${SHARED.lives} lives left.`,'Play again',flyStart,'prize',{score:score(),coins:0,completed:true})}

/* ---------- frame ---------- */
function copDraw(P){const air=scene!=='arrest';cops.forEach((c,i)=>{const p=P[i];if(!p)return;c.g.position.set(p[0],p[1]+(air?Math.sin(T*2.4+i*2)*.15:0),p[2]);c.g.rotation.set(0,p[3],air?Math.sin(T*1.7+i)*.06:0);c.d.update({t:T*1.05+i*1.7,flap:air?2:1,fly:air?1:0});c.c.update({t:T+i,sit:1,arm:i===1?1.5:.5,mouth:i===1&&a.gmouth});c.L.forEach((q,j)=>q.visible=Math.sin(T*14+j*PI)>0);
 if(Math.sin(T*1.3+i*2.1)>.2&&Math.random()<.5){c.d.mouth.getWorldPosition(fireP);const f=p[3];spark([fireP.x,fireP.y,fireP.z],[Math.sin(f)*3+rnd(-.5,.5),rnd(-.9,.2),Math.cos(f)*3+rnd(-.5,.5)],['#ff5a10','#ffb020','#ff2408'][Math.random()*3|0],.5,.11,1)}})}
const v1=new V3(),v2=new V3(),UP=new V3(0,1,0);
function stretch(m,p,q,r){v2.copy(q).sub(p);const L=v2.length();m.position.copy(p).addScaledVector(v2,.5);m.scale.set(r,L,r);m.quaternion.setFromUnitVectors(UP,v2.normalize())}
let lean=0;
function tick(dt,draw=true){T+=dt;st+=dt;
 if((scene==='sky'||scene==='police'||scene==='land')&&(fl.wf=(fl.wf||0)-dt)<0){fl.wf=.7;sfx.flap()}
 if(ac&&!muted&&(mt-=dt)<0){mt=.27;tone(tune[mi++%tune.length]*(scene==='fight'?1.5:1),.5,'triangle',.035)}
 if(talk&&talk.c<talk.lines[talk.i][1].length){const o=talk.c|0;talk.c+=dt*48;$('line').textContent=talk.lines[talk.i][1].slice(0,talk.c);if((talk.c|0)>o&&(talk.c|0)%3===0)sfx.blip()}
 if(scene==='steal')steal(dt);else if(scene==='fight')fight(dt);else if(scene==='leave')leave(dt);else if(scene==='mazein'||scene==='mazeend')mazeWatch(dt);else if(scene==='sky')flySky(dt);else if(scene==='ko'){follow(dt,.9,-3.4);const h=a.hero;if(Math.hypot(h[0]-.9,h[1]+2.75)<2.6)h[1]=Math.min(3,h[1]+dt*3.4);a.face+=Math.atan2(Math.sin(Math.atan2(.9-h[0],-3.4-h[1])-a.face),Math.cos(Math.atan2(.9-h[0],-3.4-h[1])-a.face))*Math.min(1,dt*6)}
 $('bc').hidden=scene!=='fight';$('bj').hidden=$('bs').hidden=scene==='sky';$('bz').hidden=!(scene==='steal'||scene==='fight'||scene==='leave'&&a.mc===1);$('pad').hidden=!(touch&&f.ph!=='clash'&&(scene==='steal'||scene==='fight'||scene==='leave'||scene==='sky'));
 physics(dt);lean=lerp(lean,a.sl>.06?1:0,Math.min(1,dt*18));
 const isYard=scene==='arrest',fly=scene==='title'||scene==='sky'||scene==='police'||scene==='land',mz=stage==='maze'&&(scene==='mazein'||scene==='mazeend'||scene==='won'),inJail=!isYard&&!fly&&!mz;maze.visible=mz;sc.fog.near=mz?24:26;sc.fog.far=mz?95:95;guard.visible=!fly&&!mz;cops.forEach(c=>c.g.visible=(scene==='police'||scene==='land'||isYard&&!!c.k));
 yard.visible=!inJail&&!mz;jail.visible=inJail;hemi.intensity=inJail?1.35:mz?1.3:2.1;const jx=inJail&&(stage==='steal'||stage==='jail'||stage==='fight')?clamp(Math.round(a.hero[0]*2)/2,0,13):0;sun.position.set(...(inJail?[jx-3,9,8]:mz?[a.hero[0]+5,13,a.hero[1]+3]:fly?[6,26,9]:[5,11,8]));sun.target.position.set(mz?a.hero[0]:jx,fly?14:1,mz?a.hero[1]:0);sun.intensity=inJail?1.9:2.6;
 if(hero.parent!==sc&&!fly){sc.add(hero);hero.scale.setScalar(1)}
 ray.visible=false;
 if(isYard){
  if(a.target){const d=a.target-a.guardX;if(Math.abs(d)>.06){a.guardX+=Math.sign(d)*Math.min(Math.abs(d),dt*5);a.guardWalk+=dt}else{a.guardX=a.target;a.guardWalk=0}}
  if(a.flee)a.flee+=dt;const k=a.flee;dragon.position.set(-1.7-k*k*.6,k*k*1.5,-1.5-k*2.5);dragon.rotation.set(k?-.25:0,k?-2.5:.4,0);dragon.visible=true;dragon.scale.setScalar(1);
  dragon.update({t:T,flap:a.drFlap,mood:k?'ok':'happy',fly:!!k});
  land.position.z=0;hero.visible=true;hoops.forEach(q=>q.visible=false);copDraw([[-6.4,1.5,-6.2,.5],0,[6.3,1.5,-6,-.5]]);
  hero.position.set(a.hero[0],0,a.hero[1]);hero.rotation.set(0,lerp(hero.rotation.y,a.guardX<6&&!a.flee?PI-.45:PI+.4,.1),0);hero.update({t:T,mood:a.heroMood,arm:a.arm});
  guard.position.set(a.guardX,0,-.9);guard.rotation.y=a.guardWalk?-1.2:-.5;guard.update({t:T,walk:a.guardWalk,arm:a.guardArm,mouth:a.gmouth});
  clouds.forEach((c,i)=>{c.position.set(((i*13+T*.5)%90)-45,13+i%5*2.5,-34-i%4*7);c.scale.setScalar(1.3+i%3*.5)});
 }else if(fly){
  const title=scene==='title',ld=scene==='land',k=ld?ease(clamp(st/1.7)):0,tt=title?0:scene==='sky'?st:13.5;if(title){fl.x=Math.sin(T*.5)*1.2;fl.y=Math.sin(T*.7)*.4;fl.vx=Math.cos(T*.5)*.4;fl.vy=0}else if(!(scene==='sky')){fl.x=lerp(fl.x,0,dt*2);fl.y=lerp(fl.y,0,dt*2);fl.vx=lerp(fl.vx||0,0,dt*3);fl.vy=0}
  land.position.z=lerp(-88,-12,tt/13.5);dragon.visible=true;hero.visible=true;dragon.position.set(fl.x,13.3+fl.y+Math.sin(T*1.6)*.2-k*7,-k*3);dragon.rotation.set(Math.sin(T*1.6+1)*.05-(fl.vy||0)*.3+k*.5,PI-(fl.vx||0)*.35,-(fl.vx||0)*.5,'YXZ');dragon.update({t:T,flap:2,fly:1});
  if(hero.parent!==dragon.b)dragon.b.add(hero);hero.position.set(0,.86,-.02);hero.rotation.set(0,0,0);hero.scale.setScalar(.85);hero.update({t:T,arm:title?2.2:.6,lit:title,ride:1});
  if(title){hoops.forEach(q=>q.visible=false)}else if(scene==='sky'){view('fly');toP.x+=fl.x*.75;toL.x+=fl.x*.75;toP.y+=fl.y*.7;toL.y+=fl.y*.7}
  if(title){view('fly');toL.y+=1.9}if(ld){view('police');toP.y-=k*6;toL.y-=k*6}
  if(!title&&scene!=='sky'){const q=ease(clamp(st/1.4+(ld?1:0)));copDraw([-1,0,1].map(i=>[i*6*(1+(1-q)*2),15.2+(i?0:2.5)+(1-q)*7-k*6.5,-11+(i?1.5:0)-(1-q)*6,-i*.3]))}
  clouds.forEach((c,i)=>{const z=((i*7.3+T*11)%70+70)%70-64;c.position.set((i%2?1:-1)*(9+(i*17)%26),8+i%6*1.7,z);c.scale.setScalar(.8+i%3*.5)});
  if(ld&&st>1.8)arrest();
 }else if(mz){
  dragon.visible=false;hero.visible=true;hero.position.set(a.hero[0],a.y+lean*.12,a.hero[1]);hero.rotation.set(-lean*1.12,a.face,0,'YXZ');hero.update({t:T,mood:a.heroMood,arm:a.arm,lit:a.lit,walk:a.walk,air:a.y>.05,sl:a.sl>0,shield:a.sh});mExit.rotation.y=T;if(Math.random()<dt*14)spark([mExit.position.x+rnd(-.8,.8),.1,mExit.position.z+rnd(-.8,.8)],[0,3,0],FUN[Math.random()*2|0],1.4,.08);
 }else{
  if(a.opening&&a.gate<1)a.gate=clamp(a.gate+dt*.9);gate.position.y=ease(a.gate)*4.7;gate.visible=true;
  torch.forEach((q,i)=>{q.c.rotation.y=T*1.5+i;q.l.intensity=3.5+Math.sin(T*5+i*2)});
  hole.visible=!!a.hole;cracks.forEach((q,i)=>q.visible=!a.hole&&a.cr>i);{const on=scene==='ko'||scene==='leave';guard.club.visible=!on;maceG.visible=on&&a.mc!==1;maceG.position.set(a.mp[0]-.5,.24,a.mp[1]);maceG.rotation.set(0,.5,-PI/2+.04)}dragon.visible=false;
  hero.position.set(a.hero[0],a.y+lean*.12,a.hero[1]);hero.visible=!(a.inv>0&&scene==='fight'&&Math.sin(T*32)>.3);hero.rotation.set(a.fallen?-1.2*Math.min(1,f.t*3):-lean*1.12,a.face,0,'YXZ');hero.update({t:T,mood:a.heroMood,arm:a.arm,lit:a.lit,walk:a.walk,air:a.y>.05,sl:a.sl>0,shield:a.sh,mace:scene==='leave'&&a.mc===1});
  guard.position.set(a.guardX,0,a.guardZ);guard.rotation.y=a.gface;guard.update({t:T,walk:a.guardWalk,eyes:a.eyes,sit:a.sit,stool:a.sit,arm:a.guardArm,mouth:a.gmouth,bucket:a.bucket,dizzy:a.dizzy,key:a.key,fall:a.fall,rage:a.rage});
  bucketP.visible=a.bucketY<2&&!a.bucket;{const k=a.bucketY;bucketP.position.set(lerp(2.4,a.guardX,k),lerp(4.4,3.15,k*k),lerp(0,a.guardZ,k));bucketP.rotation.z=k*PI;rope.visible=k===0}
  books.forEach((b,i)=>{const k=a.booksT;if(k>=1){b.userData.d=Math.min(1,(b.userData.d||0)+dt*2.5);const d=b.userData.d;const u=b.userData;u.x??=a.guardX;u.z??=a.guardZ;b.position.set(clamp(u.x+[-.9,.2,1][i]*d,-3.9,9),lerp(2.7,.12,d*d),u.z+lerp(.3,[1.1,1.5,.9][i],d));b.rotation.set(d*TAU,i+d*2,0)}else{b.userData={d:0};b.position.set(lerp(4.6,a.guardX,k),lerp(4.060+i*.21,2.8+i*.21,k*k)+Math.sin(k*PI)*.5,lerp(-3.55,a.guardZ,k));b.rotation.set(0,i*.15-.1+k*2,k*(i+1))}});
  key.visible=!a.key&&(scene==='steal'||scene==='unlock');if(key.visible){key.position.copy(keyPos());key.rotation.set(0,T*2*s.lift,(1-s.lift)*.1);halo.visible=s.lift>.1;if(a.lit){stretch(ray,hero.tip.getWorldPosition(v1),key.position,.025+Math.sin(T*30)*.008);ray.visible=true}}
  spotC.visible=scene==='steal'&&(s.ph==='look'||s.ph==='caught');if(spotC.visible){v1.set(GX-.2,2.6,GZ);v2.set(a.hero[0],1,a.hero[1]).sub(v1);const L=v2.length();spotC.position.copy(v1);spotC.quaternion.setFromUnitVectors(UP,v2.normalize().negate());spotC.scale.set(1.1,L,1.1);spotC.material.color.set(s.ph==='caught'?'#ff5a3a':'#ffd84a')}
  slam.visible=a.slam>0;if(slam.visible){slam.position.x=a.guardX;slam.position.z=a.guardZ;slam.scale.setScalar(1.18);slamM.opacity=.15+a.slam*.45}
  const st1=stage==='steal'||stage==='jail';heist.visible=st1;if(st1){eyesL.forEach(q=>q.m.position.z=s.lt==null?q.i*3-1:eyeZ(q.i));swing.rotation.x=-swingA(s.lt||0);lasG.opacity=.26+Math.sin(T*9)*.08;bells.forEach((q,i)=>q.rotation.x=s.ph==='caught'&&s.why?.[4]==='b'?Math.sin(T*30+i)*.8:Math.sin(T*2+i)*.06)}
  gate.visible=!(scene==='steal'&&a.hero[0]>-1&&camP.x<-1);const inS=scene==='steal'&&s.ph!=='caught';
  goal.visible=scene==='leave'||inS&&(a.hero[0]<-1.2);{const m=scene==='leave'&&!a.mc;goal.position.x=inS?-2.1:m?a.mp[0]:.9;goal.position.z=inS?GAPZ:m?a.mp[1]:-2.75}goalB.scale.y=1+Math.sin(T*4)*.2;
  dome.visible=scene==='fight'&&!!a.sh;if(dome.visible){dome.position.set(a.hero[0],1.1,a.hero[1]);dome.rotation.y=a.face;dome.material.opacity=.16+.2*a.se/100+Math.sin(T*9)*.03}
  slash.visible=scene==='fight'&&a.swing<.28;if(slash.visible){slash.position.set(a.hero[0],1.15,a.hero[1]);slash.rotation.set(-PI/2,0,a.face-PI/2);slash.material.opacity=.8*(1-a.swing/.28);slash.scale.setScalar(.7+a.swing*1.4)}
  cuffs.forEach((c,i)=>{const q=a.cuff?.[i];c.visible=!!q;if(q){c.position.set(...q.p);c.rotation.set(T*4,T*3,T*12)}})
  orbit.visible=!!a.dizzy&&!a.bucket;if(orbit.visible){guard.h.getWorldPosition(orbit.position);orbit.position.y+=a.fall>.5?.65:.75;orbit.children.forEach((q,i)=>{const r=T*4+i*TAU/5;q.position.set(Math.cos(r)*.65,Math.sin(r*2)*.06,Math.sin(r)*.65);q.rotation.y=r})}
 }
 drawParts(dt);
 const q=1-Math.exp(-dt*3.2);camP.lerp(toP,q);camL.lerp(toL,q);cam.position.copy(camP);const sw=calm?0:1;cam.position.x+=(Math.sin(T*.4)*.12+mx*.35)*sw;cam.position.y+=(Math.sin(T*.55)*.06-my*.2)*sw;
 if(shake>.005){cam.position.x+=rnd(-shake,shake);cam.position.y+=rnd(-shake,shake);shake*=Math.exp(-dt*7)}cam.lookAt(camL);
 if(flash>.01||$('flash').style.opacity>0){flash*=Math.exp(-dt*6);$('flash').style.opacity=flash<.01?0:flash}
 if(W&&draw)gl.render(sc,cam)}
let last=0,auto=true;function frame(now){const dt=Math.min(.05,(now-(last||now))/1000);last=now;if(auto)tick(dt);requestAnimationFrame(frame)}

/* ---------- input: one button for everything ---------- */
let touch=matchMedia('(pointer:coarse)').matches;
function press(){audio();if(talk)return step();hold=true}
const release=()=>{hold=false;shKey=0;for(const k in keys)keys[k]=0;joy[0]=joy[1]=0;$('knob').style.transform=''};
$('stage').addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch=true;if(e.target.closest('button,#card,#title,#pad')||e.button)return;press()});
addEventListener('pointerup',e=>{if(!e.target.closest?.('#pad'))hold=false});addEventListener('pointercancel',release);
{const j=$('joy'),mv=e=>{const q=j.getBoundingClientRect(),R=q.width/2;let x=(e.clientX-q.left-R)/R,y=(e.clientY-q.top-R)/R;const L=Math.hypot(x,y);if(L>1){x/=L;y/=L}joy[0]=x;joy[1]=y;$('knob').style.transform=`translate(${x*36}px,${y*36}px)`},end=()=>{joy[0]=joy[1]=0;$('knob').style.transform=''};
 j.addEventListener('pointerdown',e=>{j.setPointerCapture(e.pointerId);mv(e)});j.addEventListener('pointermove',e=>{if(j.hasPointerCapture(e.pointerId))mv(e)});for(const n of['pointerup','pointercancel'])j.addEventListener(n,end);
 for(const k of['z']){const b=$('b'+k);b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);act(k)});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>hold=false)}}
{const b=$('bc');b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);audio();shKey=1});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>shKey=0)}
for(const [i,fn] of[['bj',jump],['bs',slide]])$(i).addEventListener('pointerdown',()=>{audio();fn()});
function act(k){audio();if(scene==='leave')return smash();if(scene==='steal')hold=true;else if(scene==='fight'){if(k==='z')hold=true;attack(k)}}
$('stage').addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}});
addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{release();if(document.hidden)ac?.suspend?.();else ac?.resume?.()});
addEventListener('contextmenu',e=>e.preventDefault());
const MOVE={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(scene==='fight'&&f.ph==='clash'){if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key!=='Escape'&&e.key!=='Tab'&&!/^F\d/.test(e.key||''))e.preventDefault();if(!e.repeat)clashKey(e);return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='KeyE'&&FREE()){e.preventDefault();if(!e.repeat)slide();return}
 if(e.code==='KeyC'&&scene==='fight'&&f.ph!=='clash'&&$('card').hidden){shKey=1;e.preventDefault();return}
 const m=MOVE[e.code];if(m){keys[m]=1;e.preventDefault();return}
 const at=e.code==='KeyZ'?'z':'',ok=e.code==='Space'||e.code==='Enter';if(!at&&!ok)return;if(ok&&e.target.closest?.('button'))return;e.preventDefault();if(e.repeat)return;
 if(!$('title').hidden){if(ok)$('start').click();return}if(!$('card').hidden){if(ok)$('go').click();return}
 if(talk)return press();if(e.code==='Space')jump();else if(at)act(at)});
addEventListener('keyup',e=>{const m=MOVE[e.code];if(m)keys[m]=0;if(e.code==='KeyC')shKey=0;if(e.code==='KeyZ')hold=false});
const full=on=>{const d=document,e=d.documentElement;try{const q=on?(e.requestFullscreen||e.webkitRequestFullscreen)?.call(e):(d.exitFullscreen||d.webkitExitFullscreen)?.call(d);q?.catch?.(()=>{})}catch{}};
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
if(!(document.fullscreenEnabled||document.webkitFullscreenEnabled))$('full').hidden=true;
$('full').onclick=()=>{full(!isFull());$('full').blur()};
for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>{$('full').textContent=isFull()?'Exit full screen':'Full screen';size()});
$('ck').addEventListener('pointerdown',e=>{e.stopPropagation();if(e.pointerType==='touch'&&f.q&&f.ph==='clash'&&f.q.i>=0&&!(f.q.gap>0))judge(true)});
$('start').onclick=()=>{audio();full(true);$('title').hidden=true;$('start').blur();flyStart()};
$('skip').onclick=()=>{audio();$('skip').blur();if(scene==='sky'||scene==='police'||scene==='land'||scene==='arrest'){talk=null;$('talk').hidden=$('skip').hidden=true;hint('');hit(.2,'#0a2b40');sfx.clang();stealCard()}else if(talk)endTalk()};
$('mute').onclick=()=>{muted=!muted;audio();if(master)master.gain.value=muted?0:.7;$('mute').textContent=muted?'Sound off':'Sound on';$('mute').blur()};

/* ---------- start, or carry on after the page updates ---------- */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({stage:$('title').hidden?stage:'',lives}));
function boot(d){hud();view('fly',1);if(['steal','fight','maze'].includes(d?.stage)){$('title').hidden=true;lives=d.lives||SHARED.lives;hud();({fight:fightCard,maze:mazeScene}[d.stage]||stealCard)()}requestAnimationFrame(frame)}
window.DragonJail={sfx,ballIn:t=>ballZ((s.lt||0)+t),eyeIn:(i,t)=>{const l=s.lt;s.lt+=t;const z=eyeZ(i);s.lt=l;return z},get sky(){return{x:fl.x,y:fl.y,t:st}},get state(){return{scene,stage,lives,phase:s.ph,pt:s.pt,len:s.len,eyes:stage==='steal'?eyesL.map(q=>[q.x,eyeZ(q.i)]):0,why:s.why,progress:s.p,hero:[...a.hero],guard:[a.guardX,a.guardZ],slam:a.slam,q:f.q&&{...f.q},sh:a.sh,se:a.se,up:a.up,mc:a.mc,cr:a.cr,hole:a.hole,mp:[...a.mp],camF:[...camF],mz:MS,y:a.y,sl:a.sl,cuff:a.cuff,fight:{...f},hold,hp,talking:!!talk}},pause(){auto=false},step(t,d=1/30,draw=true){for(let i=0;i<t/d;i++)tick(d,false);if(draw)tick(1e-6)}};
size();if(hot?.ready)hot.ready(boot);else boot(hot?.data);
}
