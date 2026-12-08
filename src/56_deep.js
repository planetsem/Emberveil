/* ============================================================
   THE DEEP: diving and breath, the underwater look (fog, tint, caustics,
   light shafts, drifting motes, muffled sound), and Coralhollow: a coral reef
   off the east coast with kelp, fish schools, mantas, giant clams holding
   pearls, and a sunken temple on the edge of the drop-off.
   ============================================================ */
if (G.pearls === undefined) G.pearls = {};
const REEF = { x: 552, z: -62, rx: 82, rz: 100 }, DTEMPLE = { x: 626, z: -50 };
const DEEP = { under: false, near: false, t: 0, lp: null, bubT: 0 };
const drand = mulberry(9091), dr = (a, b) => a + (b - a) * drand();
const PEARL_N = 10;
REGIONS.push({ id: 'reef', name: 'Coralhollow', sub: 'Take a deep breath, then hold F to dive', x: REEF.x, z: REEF.z, w: 1.5 });

/* ---------- shared underwater shading: caustics on anything below the surface, optional sway ---------- */
function deepify(mat, o = {}) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = waterU.uTime;
    const sway = o.sway ? `float sk=pow(max(position.y,0.),1.5)*${o.sway.toFixed(2)};transformed.x+=sin(uT*1.1+io.x*.35+io.z*.2+position.y*.8)*sk;transformed.z+=cos(uT*.9+io.z*.3+position.y*.6)*sk*.7;` : '';
    const fish = o.fish ? 'transformed.x+=sin(uT*13.+io.x*2.1+io.z*1.3+position.z*7.)*.07*(1.-smoothstep(-.5,.3,position.z));' : '';
    const glow = o.glow ? `totalEmissiveRadiance+=diffuseColor.rgb*${o.glow.toFixed(2)};` : '';
    const flap = o.flap ? 'transformed.y+=sin(uT*1.9+io.x*.1-abs(position.x)*.9)*pow(abs(position.x),1.35)*.3;' : '';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vCW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 io=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      #else
      vec3 io=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
      #endif
      ${sway}${fish}${flap}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
      vCW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
      vCW=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vCW;\n' + GLNOISE)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float uwd=clamp((-.5-vCW.y)/2.5,0.,1.);vec2 cp=vCW.xz*.42;float c1=vn(cp+vec2(uT*.45,uT*.3)),c2=vn(cp*1.37-vec2(uT*.32,-uT*.27)+c1*.8);
       totalEmissiveRadiance+=vec3(.5,.85,.8)*pow(1.-abs(c1-c2),12.)*uwd*.3*(1.-smoothstep(3.,28.,-vCW.y)*.6);}${glow}`);
  };
  mat.customProgramCacheKey = () => 'deep' + (o.sway || 0) + (o.fish ? 'f' : '') + (o.flap ? 'm' : '') + (o.glow || 0);
  return mat;
}
const DMAT = {
  coral: deepify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .78, side: THREE.DoubleSide }), { glow: .2 }),
  fan: deepify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide }), { sway: .12, glow: .2 }),
  kelp: deepify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, side: THREE.DoubleSide }), { sway: 1.1 }),
  grass: deepify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide }), { sway: .35 }),
  rock: deepify(new THREE.MeshStandardMaterial({ color: 0x75847c, roughness: .95, flatShading: true })),
  stone: deepify(new THREE.MeshStandardMaterial({ color: 0x8fa69b, roughness: .9 })),
  stone2: deepify(new THREE.MeshStandardMaterial({ color: 0x6c8279, roughness: .92 })),
  moss: deepify(new THREE.MeshStandardMaterial({ color: 0x5f8a4a, roughness: .95 })),
  fish: deepify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, metalness: .25 }), { fish: true }),
  manta: deepify(new THREE.MeshStandardMaterial({ color: 0x34495a, roughness: .6, side: THREE.DoubleSide }), { flap: true }),
  shell: deepify(new THREE.MeshStandardMaterial({ color: 0xe2d6c4, roughness: .6, side: THREE.DoubleSide })),
  mantle: new THREE.MeshStandardMaterial({ color: 0x4d52d8, roughness: .4, emissive: 0x2a2f9a, emissiveIntensity: .45, side: THREE.DoubleSide }),
  pearl: new THREE.MeshStandardMaterial({ color: 0xfdf6ff, roughness: .12, metalness: .15, emissive: 0xbfd2ff, emissiveIntensity: .7 }),
  rune: new THREE.MeshBasicMaterial({ color: 0x7ff3ff, toneMapped: false }),
  glow: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
};
const dgeo = (g, f) => { const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v, i); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
const ni = g => g.index ? g.toNonIndexed() : g;
const mergeNI = gs => { const m = THREE.BufferGeometryUtils.mergeBufferGeometries(gs.map(g => { g = ni(g); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }), false); m.computeVertexNormals(); return m; };

/* ---------- geometry for the reef ---------- */
const DGEO = {
  branch: (() => { const gs = [new THREE.CylinderGeometry(.06, .1, .5, 6).translate(0, .25, 0)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, t = .35 + (i % 3) * .2; const b = new THREE.CylinderGeometry(.025, .06, .7, 5).translate(0, .35, 0); b.rotateZ(.55 + (i % 2) * .25); b.rotateY(a); b.translate(0, t * .6, 0); gs.push(b);
      const c = new THREE.CylinderGeometry(.018, .04, .4, 5).translate(0, .2, 0); c.rotateZ(.2); c.rotateY(a + .5); c.translate(Math.cos(-a) * .35, t * .6 + .5, Math.sin(-a) * .35); gs.push(c); }
    return mergeNI(gs); })(),
  brain: dgeo(new THREE.SphereGeometry(1, 22, 14), v => { const d = v.clone().normalize(), th = Math.atan2(d.z, d.x), ph = Math.acos(clamp(d.y, -1, 1)); const r = 1 + .07 * Math.sin(th * 13 + Math.sin(ph * 9) * 2.4); v.set(d.x * r, Math.max(-.25, d.y * r * .62), d.z * r); }),
  table: (() => { const top = dgeo(new THREE.CylinderGeometry(1, .85, .12, 18), v => { const a = Math.atan2(v.z, v.x), k = 1 + .12 * Math.sin(a * 5) + .06 * Math.sin(a * 11); if (Math.hypot(v.x, v.z) > .5) { v.x *= k; v.z *= k; } v.y += .55; });
    return mergeNI([top, new THREE.CylinderGeometry(.1, .18, .55, 7).translate(0, .27, 0)]); })(),
  tubes: (() => { const gs = []; for (let i = 0; i < 5; i++) { const h = .5 + i * .17, a = i * 2.3; gs.push(new THREE.CylinderGeometry(.13, .1, h, 12, 1, true).translate(Math.cos(a) * .2 * (i > 0), h / 2, Math.sin(a) * .2 * (i > 0))); } return mergeNI(gs); })(),
  fan: (() => { const f = dgeo(new THREE.CircleGeometry(1, 18, 0, Math.PI), v => { v.x *= .85; v.z = Math.sin(v.x * 3) * .06; }); return mergeNI([f.translate(0, .15, 0), new THREE.CylinderGeometry(.03, .05, .3, 5).translate(0, .15, 0)]); })(),
  kelp: (() => { const gs = []; for (let k = 0; k < 2; k++) { const g = new THREE.PlaneGeometry(.55, 1, 1, 14).translate(0, .5, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1.2 - y * .7) * (.75 + .45 * Math.abs(Math.sin(y * 17))) + Math.sin(y * 6.5) * .14); } g.rotateY(k * Math.PI / 2); gs.push(g); } return mergeNI(gs); })(),
  grass: (() => { const gs = []; for (let i = 0; i < 6; i++) { const g = new THREE.PlaneGeometry(.07, 1, 1, 4).translate(0, .5, 0); const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setX(j, p.getX(j) * (1 - y) + Math.sin(y * 3 + i) * .06); } g.rotateY(i * 1.05); g.translate(Math.cos(i * 2.4) * .12, 0, Math.sin(i * 2.4) * .12); g.scale(1, .7 + (i % 3) * .2, 1); gs.push(g); } return mergeNI(gs); })(),
  rock: dgeo(new THREE.IcosahedronGeometry(1, 1), v => { const n = Math.sin(v.x * 3.1 + v.z * 1.7) * .14 + Math.sin(v.y * 4.3 - v.x * 2.2) * .1; v.multiplyScalar(1 + n); v.y *= .65; }),
  fish: mergeNI([new THREE.SphereGeometry(1, 10, 6).scale(.07, .15, .32), new THREE.ConeGeometry(.13, .22, 4).rotateX(Math.PI / 2).scale(.25, 1, 1).translate(0, 0, -.38)]),
};

/* ---------- scatter helpers ---------- */
const _dd = new THREE.Object3D(), _dc = new THREE.Color();
function reefSpot(minD, maxD, tries = 30, cx = REEF.x, cz = REEF.z, rx = REEF.rx, rz = REEF.rz) {
  for (let t = 0; t < tries; t++) { const a = dr(0, TAU), r = Math.sqrt(drand()); const x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz, h = groundH(x, z);
    if (h < -minD && h > -maxD && Math.hypot(x, z) < 662 && Math.hypot(x - DTEMPLE.x, z - DTEMPLE.z) > 11) return { x, z, h }; }
  return null;
}
function instanced(geo, mat, list, colorOf) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
  list.forEach((s, i) => { _dd.position.set(s.x, s.y, s.z); _dd.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0); _dd.scale.set(s.sx, s.sy, s.sz ?? s.sx); _dd.updateMatrix(); m.setMatrixAt(i, _dd.matrix); if (colorOf) m.setColorAt(i, _dc.setHex(colorOf(s, i))); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m;
}
const CORAL_COLS = [0xff6f91, 0xff9a5c, 0xffd166, 0xb388ff, 0x5ce1e6, 0xff5e7a, 0xf7a8d8, 0x8be08f, 0xffb3a1];
const DEEPM = [];
(function buildReef() {
  const types = { branch: [], brain: [], table: [], tubes: [], fan: [] }, rocks = [], kelp = [], grass = [];
  // coral grows in clusters on the shallow shelf, thinning out down the slope
  for (let c = 0; c < 80; c++) { const s = reefSpot(2.8, 21); if (!s) continue; const n = 9 + Math.floor(drand() * 10) - Math.floor(-s.h / 5);
    for (let i = 0; i < n; i++) { const x = s.x + dr(-6, 6), z = s.z + dr(-6, 6), h = groundH(x, z); if (h > -2.6 || Math.hypot(x, z) > 662) continue;
      const k = ['branch', 'branch', 'brain', 'table', 'tubes', 'fan', 'fan'][Math.floor(drand() * 7)], sc = k === 'brain' ? dr(.5, 1.3) : k === 'table' ? dr(.8, 1.9) : dr(.9, 2.1);
      types[k].push({ x, y: h - .08, z, ry: dr(0, TAU), rx: dr(-.12, .12), sx: sc, sy: sc * (k === 'tubes' ? dr(.8, 1.6) : 1), c: CORAL_COLS[Math.floor(drand() * CORAL_COLS.length)] }); } }
  for (let i = 0; i < 70; i++) { const s = reefSpot(1.5, 24); if (!s) continue; const sc = dr(.6, 2.8); rocks.push({ x: s.x, y: s.h - sc * .2, z: s.z, ry: dr(0, TAU), sx: sc * dr(.8, 1.4), sy: sc, sz: sc * dr(.8, 1.3) }); }
  // a kelp forest on the slope, and the temple wrapped in it
  for (let i = 0; i < 240; i++) { const near = i < 70; const s = near ? reefSpot(9, 26, 30, DTEMPLE.x - 4, DTEMPLE.z, 26, 34) : reefSpot(9, 26, 30, REEF.x + 40, REEF.z, 50, 110); if (!s) continue;
    const h = Math.min(-s.h - 2.5, dr(5, 15)); kelp.push({ x: s.x, y: s.h - .1, z: s.z, ry: dr(0, TAU), sx: dr(.8, 1.4), sy: h, sz: dr(.8, 1.4) }); }
  for (let i = 0; i < 1100; i++) { const s = reefSpot(1.2, 12); if (!s) continue; const sc = dr(.5, 1.3); grass.push({ x: s.x, y: s.h - .05, z: s.z, ry: dr(0, TAU), sx: sc, sy: sc * dr(.7, 1.4) }); }
  const col = s => s.c, brainCols = [0xd9a066, 0xc9d36a, 0xa98ad6, 0xe39b8f];
  DEEPM.push(instanced(DGEO.branch, DMAT.coral, types.branch, col), instanced(DGEO.brain, DMAT.coral, types.brain, (s, i) => brainCols[i % 4]), instanced(DGEO.table, DMAT.coral, types.table, col),
    instanced(DGEO.tubes, DMAT.coral, types.tubes, col), instanced(DGEO.fan, DMAT.fan, types.fan, (s, i) => [0xb388ff, 0xff6f91, 0xffd166, 0xff9a5c][i % 4]),
    instanced(DGEO.rock, DMAT.rock, rocks, (s, i) => [0x7d8f86, 0x6a7c74, 0x8c9a8a][i % 3]), instanced(DGEO.kelp, DMAT.kelp, kelp, (s, i) => [0x5d8a2c, 0x4f7a26, 0x7a9a34, 0x6b8f2a][i % 4]),
    instanced(DGEO.grass, DMAT.grass, grass, (s, i) => [0x5fae4a, 0x7cc25a, 0x4e9a48][i % 3]));
})();

/* ---------- glowing anemones on the deep floor ---------- */
const ANEM = (() => { const list = []; for (let i = 0; i < 90; i++) { const s = reefSpot(12, 26, 30, DTEMPLE.x - 8, DTEMPLE.z, 34, 46); if (s) list.push({ x: s.x, y: s.h + .05, z: s.z, sx: dr(.12, .28), sy: dr(.12, .28) }); }
  const m = instanced(new THREE.SphereGeometry(1, 10, 8), DMAT.glow, list, (s, i) => [0x7ff3ff, 0xc89bff, 0x7fffc4, 0xff9be0][i % 4]); return m; })();

/* ---------- the sunken temple ---------- */
const DB = {};
function db(key, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const g = ni(geo.clone()); _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m4); (DB[key] = DB[key] || []).push(g); }
const TEMPLE = (() => {
  const T = DTEMPLE, box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
  let top = -1e9, low = 1e9; for (let a = -9; a <= 9; a += 3) for (let b = -9; b <= 9; b += 3) { const h = groundH(T.x + a, T.z + b); top = Math.max(top, h); low = Math.min(low, h); }
  top += .5; const base = low - 2;
  db('stone', box, T.x, (top + base) / 2, T.z, 0, 0, 0, 18, top - base, 18);
  db('stone2', box, T.x, top + .06, T.z, 0, 0, 0, 15.4, .14, 15.4);
  // steps down the west side, towards the reef
  for (let i = 1; i <= 3; i++) { const y = top - i * .55; db('stone', box, T.x - 9 - i * 1.1 + .55, (y + base) / 2, T.z, 0, 0, 0, 2.2, y - base, 8); PLATS.push({ type: 'b', x0: T.x - 9 - i * 1.1 - .55, x1: T.x - 9 - (i - 1) * 1.1 + .55, z0: T.z - 4, z1: T.z + 4, y }); }
  PLATS.push({ type: 'b', x0: T.x - 9, x1: T.x + 9, z0: T.z - 9, z1: T.z + 9, y: top }); addBox(T.x - 9, T.x + 9, T.z - 9, T.z + 9, top);
  // a ring of columns, some broken
  const H = 6.5;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .31, x = T.x + Math.cos(a) * 6.6, z = T.z + Math.sin(a) * 6.6, broken = [2, 5, 7].includes(i), h = broken ? dr(1.6, 3.6) : H;
    if (Math.abs(Math.cos(a)) > .93 && Math.cos(a) < 0) continue; // the west gap is the doorway
    db('stone2', box, x, top + .25, z, 0, a, 0, 1.5, .5, 1.5); db('stone', cyl, x, top + .5 + h / 2, z, 0, 0, 0, .55, h, .55);
    for (let f = 0; f < 8; f++) db('stone2', box, x + Math.cos(f / 8 * TAU) * .55, top + .5 + h / 2, z + Math.sin(f / 8 * TAU) * .55, 0, -f / 8 * TAU, 0, .1, h * .96, .14);
    if (!broken) db('stone2', box, x, top + .5 + h + .2, z, 0, a, 0, 1.5, .4, 1.5); else db('moss', new THREE.SphereGeometry(1, 8, 6), x, top + .5 + h, z, 0, 0, 0, .6, .25, .6);
    db('rune', box, x - Math.cos(a) * .56, top + 1.4, z - Math.sin(a) * .56, 0, -a, 0, .05, .5, .16);
    addCol(x, z, .7, top + .5 + h); }
  // lintel ring on the standing columns
  for (let i = 0; i < 10; i++) { if ([1, 2, 4, 5, 6, 7].includes(i)) continue; const a0 = i / 10 * TAU + .31, a1 = (i + 1) / 10 * TAU + .31, am = (a0 + a1) / 2;
    db('stone', box, T.x + Math.cos(am) * 6.4, top + .5 + H + .6, T.z + Math.sin(am) * 6.4, 0, -am + Math.PI / 2, 0, 4.4, .55, 1.1); }
  // the doorway arch
  for (const s of [-1, 1]) { db('stone', box, T.x - 8.2, top + 2.6, T.z + s * 2.2, 0, 0, 0, 1.2, 5.2, 1.2); addCol(T.x - 8.2, T.z + s * 2.2, .9, top + 5.2); }
  db('stone2', box, T.x - 8.2, top + 5.5, T.z, 0, 0, 0, 1.6, .7, 5.8); db('rune', box, T.x - 8.85, top + 5.5, T.z, 0, 0, 0, .05, .2, 3.6);
  // fallen pieces around the plinth
  for (let i = 0; i < 4; i++) { const a = dr(0, TAU), x = T.x + Math.cos(a) * dr(11, 16), z = T.z + Math.sin(a) * dr(11, 16), h = groundH(x, z); db('stone', cyl, x, h + .45, z, Math.PI / 2, dr(0, TAU), 0, .55, dr(2.5, 4), .55); }
  // altar with a ring that holds the light of the deep
  db('stone2', box, T.x + 2.5, top + .6, T.z, 0, 0, 0, 2.2, 1.1, 3); db('rune', box, T.x + 1.38, top + .6, T.z, 0, 0, 0, .04, .16, 2.4);
  PLATS.push({ type: 'b', x0: T.x + 1.4, x1: T.x + 3.6, z0: T.z - 1.5, z1: T.z + 1.5, y: top + 1.15 });
  const ringGeo = new THREE.TorusGeometry(1.7, .2, 10, 40); db('stone', ringGeo, T.x + 2.5, top + 3.1, T.z, 0, Math.PI / 2, 0);
  for (const key in DB) { const g = mergeNI(DB[key]); const m = new THREE.Mesh(g, DMAT[key]); m.castShadow = key !== 'rune'; m.receiveShadow = true; scene.add(m); DEEPM.push(m); }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 16), new THREE.MeshStandardMaterial({ color: 0x9ff0ff, emissive: 0x58d8ff, emissiveIntensity: 1.4, roughness: .1, transparent: true, opacity: .85 }));
  orb.position.set(T.x + 2.5, top + 3.1, T.z); scene.add(orb);
  const lamp = new THREE.PointLight(0x7fe6ff, 2.2, 26, 1.6); lamp.position.copy(orb.position); scene.add(lamp);
  addChest('deep_temple', T.x + 4.6, T.z + 3.2, top, { kind: 'gems', val: 300 }, { yaw: -Math.PI / 2 });
  return { top, orb, lamp };
})();

/* ---------- giant clams and their pearls ---------- */
const CLAMS = [];
(function clams() {
  const spots = [{ x: DTEMPLE.x - 2.5, z: DTEMPLE.z - 3.5, h: TEMPLE.top, yaw: 1.2 }];
  for (let tries = 0; spots.length < PEARL_N && tries < 600; tries++) { const s = reefSpot(3.5, 22, 1); if (s && spots.every(o => Math.hypot(o.x - s.x, o.z - s.z) > 17)) spots.push({ x: s.x, z: s.z, h: s.h, yaw: dr(0, TAU) }); }
  const lower = dgeo(new THREE.SphereGeometry(1, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), v => { const a = Math.atan2(v.z, v.x), r = 1 + .06 * Math.abs(Math.sin(a * 7)); v.x *= r; v.z *= r * .82; v.y *= .45; });
  const upper = dgeo(new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2), v => { const a = Math.atan2(v.z, v.x), r = 1 + .06 * Math.abs(Math.sin(a * 7)); v.x *= r; v.z *= r * .82; v.y *= .4; }).translate(0, 0, .82);
  const mantle = new THREE.CircleGeometry(.9, 24).rotateX(-Math.PI / 2).scale(1, 1, .78);
  spots.forEach((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, s.h + .05, s.z); g.rotation.y = s.yaw; g.scale.setScalar(1.15); scene.add(g);
    M(lower, DMAT.shell, 0, 0, 0, g); M(mantle, DMAT.mantle, 0, .02, 0, g);
    const lid = new THREE.Group(); lid.position.set(0, 0, -.82); g.add(lid); M(upper, DMAT.shell, 0, 0, 0, lid);
    const pearl = M(new THREE.SphereGeometry(.2, 18, 12), DMAT.pearl, 0, .17, .05, g);
    const id = 'p' + i, c = { id, g, lid, pearl, x: s.x, z: s.z, y: s.h, open: 0, got: !!G.pearls[id] }; pearl.visible = !c.got; CLAMS.push(c);
  });
})();
function pearlCount() { return Object.keys(G.pearls).filter(k => k[0] === 'p').length; }
async function takePearl(c) {
  c.got = true; G.pearls[c.id] = 1; c.pearl.visible = false; const n = pearlCount();
  SFX.gem(); spawnBurst(c.x, c.y + .6, c.z, 0xe8f0ff, 16, 3, .08, { grav: -1 }); G.gems += 25; bumpGems();
  toast(`Pearl ${n}/${PEARL_N} · +25 gems`);
  if (n >= PEARL_N && !G.pearls.charm) { G.pearls.charm = 1; saveGame(); await showGet('stamina', 'Tidecaller Charm', 'All ten pearls of Coralhollow. You can hold your breath twice as long and swim faster.'); }
}

/* ---------- fish schools ---------- */
const SCHOOLS = [], FISH_PER = 26;
const FISH = (() => {
  const defs = [[0xffd24a, 1], [0x6fb8ff, .9], [0xff8a3a, 1.1], [0xc8d6e0, .8], [0xb38bff, 1], [0x5ce1c6, .9], [0xff6f91, 1.2]];
  const m = new THREE.InstancedMesh(DGEO.fish, DMAT.fish, defs.length * FISH_PER); m.frustumCulled = false; scene.add(m);
  defs.forEach(([col, sc], k) => { const s = reefSpot(5, 20) || { x: REEF.x, z: REEF.z, h: -8 };
    const S = { cx: s.x, cz: s.z, rx: dr(10, 26), rz: dr(10, 26), sp: dr(.04, .09), t: dr(0, 100), R: dr(1.8, 3.4), sc, base: k * FISH_PER, y: s.h + 3, fish: [] };
    for (let i = 0; i < FISH_PER; i++) { S.fish.push({ ph: dr(0, TAU), a: dr(.4, 1.2), b: dr(.3, 1), c: dr(.4, 1.2), sp: dr(.6, 1.1), p: new V3(s.x, s.h + 3, s.z) }); m.setColorAt(S.base + i, _dc.setHex(col).offsetHSL(dr(-.02, .02), 0, dr(-.08, .08))); }
    SCHOOLS.push(S); });
  m.instanceColor.needsUpdate = true; return m;
})();
const _fv = new V3(), _fw2 = new V3();
function updateFish(dt) {
  for (const S of SCHOOLS) {
    S.t += dt * S.sp; let cx = S.cx + Math.sin(S.t * 1.3) * S.rx, cz = S.cz + Math.cos(S.t) * S.rz;
    const gh = groundH(cx, cz); if (gh > -3) { cx = lerp(cx, REEF.x, .5); cz = lerp(cz, REEF.z, .5); }
    S.y = lerp(S.y, clamp(groundH(cx, cz) + 2.6 + Math.sin(S.t * 2.1) * 1.2, -24, SEA - 1.6), 1 - Math.exp(-dt));
    for (let i = 0; i < FISH_PER; i++) { const f = S.fish[i], w = S.t * 9 * f.sp + f.ph;
      _fv.set(cx + Math.cos(w) * S.R * f.a, S.y + Math.sin(w * 1.7) * .7 * f.b, cz + Math.sin(w) * S.R * f.c);
      if (P.swim) { const dx = _fv.x - P.pos.x, dy = _fv.y - P.pos.y - .8, dz = _fv.z - P.pos.z, d = Math.hypot(dx, dy, dz); if (d < 4.5) { const k = (4.5 - d) / d * 1.4; _fv.x += dx * k; _fv.y += dy * k * .5; _fv.z += dz * k; } }
      _fv.y = Math.min(_fv.y, SEA - .9);
      _fw2.copy(f.p).lerp(_fv, 1 - Math.exp(-6 * dt));
      _dd.position.copy(_fw2); if (_fw2.distanceToSquared(f.p) > 1e-6) _dd.lookAt(_fw2.x * 2 - f.p.x, _fw2.y * 2 - f.p.y, _fw2.z * 2 - f.p.z);
      _dd.scale.setScalar(S.sc); _dd.updateMatrix(); FISH.setMatrixAt(S.base + i, _dd.matrix); f.p.copy(_fw2); }
  }
  FISH.instanceMatrix.needsUpdate = true;
}

/* ---------- mantas ---------- */
const MANTAS = (() => {
  const g = dgeo(new THREE.PlaneGeometry(4.2, 3, 20, 10).rotateX(-Math.PI / 2), v => { const z = v.z, prof = Math.pow(Math.max(.06, 1 - Math.abs(z + .25) / 1.35), .85); v.x *= prof; v.y = .22 * Math.exp(-v.x * v.x * 5) * (1 - Math.abs(z) / 1.6) - Math.abs(v.x) * .04; v.z = -z; });
  const tail = new THREE.CylinderGeometry(.015, .05, 2.4, 5).rotateX(Math.PI / 2).translate(0, 0, -2.4);
  const geo = mergeNI([g, tail]); const out = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, DMAT.manta); m.castShadow = true; scene.add(m); out.push({ m, r: dr(30, 52), sp: dr(.05, .08) * (i % 2 ? 1 : -1), t: dr(0, TAU), y: -6, prev: new V3() }); }
  return out;
})();
function updateMantas(dt) {
  for (const A of MANTAS) { A.t += dt * A.sp; const x = REEF.x + 6 + Math.cos(A.t) * A.r, z = REEF.z + Math.sin(A.t) * A.r * 1.2;
    A.y = lerp(A.y, clamp(groundH(x, z) + 3.5 + Math.sin(A.t * 3) * 1.5, -20, SEA - 2.2), 1 - Math.exp(-dt * .8));
    A.prev.copy(A.m.position); A.m.position.set(x, A.y, z); _fw2.copy(A.m.position).multiplyScalar(2).sub(A.prev); if (A.prev.lengthSq() > 0) A.m.lookAt(_fw2); }
}

/* ---------- bubbles: vents around the temple and the hero's breath ---------- */
const BUB = (() => {
  const N = 260, pos = new Float32Array(N * 3), sz = new Float32Array(N), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 300 } },
    vertexShader: 'attribute float sz;uniform float uS;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*uS/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float rim=smoothstep(.32,.48,d)*(1.-smoothstep(.48,.5,d));float hi=smoothstep(.16,.0,length(q-vec2(-.15,-.15)));gl_FragColor=vec4(vec3(.85,.97,1.),rim*.75+hi*.8+.06);}' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const vents = []; for (let i = 0; i < 6; i++) { const s = reefSpot(8, 24, 30, DTEMPLE.x, DTEMPLE.z, 22, 26); if (s) vents.push(s); }
  return { N, pos, sz, life, geo, pts, vents, i: 0 };
})();
function bubble(x, y, z, s = .12) { const B = BUB, i = B.i = (B.i + 1) % B.N; B.pos[i * 3] = x; B.pos[i * 3 + 1] = y; B.pos[i * 3 + 2] = z; B.sz[i] = s; B.life[i] = 1; }
function updateBubbles(dt) {
  const B = BUB;
  if (DEEP.near && drand() < dt * 9) { const v = B.vents[Math.floor(drand() * B.vents.length)]; if (v) bubble(v.x + dr(-.3, .3), v.h + .2, v.z + dr(-.3, .3), dr(.06, .2)); }
  for (let i = 0; i < B.N; i++) { if (B.life[i] <= 0) continue; const k = i * 3; B.pos[k + 1] += dt * (1.6 + B.sz[i] * 6); B.pos[k] += Math.sin(G.time0 * 6 + i) * dt * .25; B.pos[k + 2] += Math.cos(G.time0 * 5 + i) * dt * .25;
    if (B.pos[k + 1] > SEA - .05) { B.life[i] = 0; B.sz[i] = 0; } }
  B.geo.attributes.position.needsUpdate = true; B.geo.attributes.sz.needsUpdate = true; B.pts.material.uniforms.uS.value = innerHeight * .9;
}

/* ---------- motes drifting in the water around the camera ---------- */
const SNOW = (() => {
  const N = 700, pos = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) pos[i] = dr(-18, 18);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uO: { value: new V3() }, uT: { value: 0 }, uS: { value: 300 } },
    vertexShader: `uniform vec3 uO;uniform float uT,uS;varying float vA;void main(){vec3 p=position+vec3(sin(uT*.2+position.y)*.6,-uT*.25,cos(uT*.17+position.x)*.6);p=mod(p-uO+18.,36.)-18.+uO;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=uS*.05/-mv.z;vA=smoothstep(18.,4.,length(p-uO))*smoothstep(.0,1.5,${SEA.toFixed(1)}-p.y);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.8,.95,.9,smoothstep(.5,.1,d)*.55*vA);}' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts); return pts;
})();

/* ---------- breath (called from updateHero) ---------- */
const breathEl = (() => { const d = document.createElement('div'); d.id = 'breath';
  d.style.cssText = 'position:absolute;width:40px;height:40px;transform:translate(-50%,-50%);transition:opacity .3s;opacity:0;pointer-events:none;z-index:4;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))';
  d.innerHTML = '<svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="15" fill="rgba(8,30,44,.45)" stroke="rgba(0,0,0,.35)" stroke-width="5"/><circle id="breathC" cx="20" cy="20" r="15" fill="none" stroke="#8fe6ff" stroke-width="5" stroke-linecap="round" transform="rotate(-90 20 20)"/><circle cx="16" cy="22" r="3.2" fill="none" stroke="#dff8ff" stroke-width="1.4"/><circle cx="23" cy="15.5" r="2.2" fill="none" stroke="#dff8ff" stroke-width="1.3"/><circle cx="24" cy="23" r="1.4" fill="#dff8ff"/></svg>';
  const hud = $('#stam') && $('#stam').parentNode; (hud || document.body).appendChild(d); return d; })();
function breathMax() { return G.pearls && G.pearls.charm ? 60 : 30; }
function updateBreath(dt) {
  if (P.breath === undefined) P.breath = 1;
  if (P.under && !P.dead) {
    P.breath = Math.max(0, P.breath - dt / breathMax());
    DEEP.bubT -= dt; if (DEEP.bubT < 0) { DEEP.bubT = dr(.6, 1.8); for (let i = 0; i < 3; i++) bubble(P.pos.x + Math.sin(P.yaw) * .3 + dr(-.1, .1), P.pos.y + 1.55 + i * .15, P.pos.z + Math.cos(P.yaw) * .3, dr(.05, .1)); if (ac && G.started) tone(dr(380, 620), .08, 'sine', .025, 0, 2.2); }
    if (P.breath <= 0) { P.drownT = (P.drownT || 0) - dt; if (P.drownT <= 0) { P.drownT = 1.6; hurtHero(2, P.pos.x, P.pos.z + .01, { unblockable: true, kb: .1 }); toast('Out of breath! Swim up (Space)'); } }
  } else { P.breath = Math.min(1, P.breath + dt * (P.swim ? .45 : .8)); P.drownT = .4; }
  const show = P.breath < .999 && !P.dead && G.started; breathEl.style.opacity = show ? 1 : 0;
  if (show) { const v = _fv.set(P.pos.x, P.pos.y + 1.7, P.pos.z).project(camera); breathEl.style.left = ((v.x + 1) / 2 * innerWidth - 44) + 'px'; breathEl.style.top = ((1 - v.y) / 2 * innerHeight - 10) + 'px';
    const c = document.getElementById('breathC'), circ = 2 * Math.PI * 15; c.setAttribute('stroke-dasharray', circ); c.setAttribute('stroke-dashoffset', circ * (1 - P.breath));
    c.setAttribute('stroke', P.breath < .25 ? (Math.sin(G.time0 * 12) > 0 ? '#ff6a5a' : '#ffd0c8') : '#8fe6ff'); }
}

/* ---------- per-frame: reef life, and the underwater view (called after updateSky) ---------- */
const UW_SAVE = { sky: true, clouds: true, stars: true };
function updateDeepView(dt, dayK) {
  if (!G.started) return;
  const dReef = Math.hypot(camera.position.x - REEF.x - 30, camera.position.z - REEF.z);
  DEEP.near = dReef < 190;
  for (const m of DEEPM) m.visible = DEEP.near; FISH.visible = ANEM.visible = BUB.pts.visible = DEEP.near; for (const A of MANTAS) A.m.visible = DEEP.near; TEMPLE.lamp.visible = DEEP.near && dReef < 140;
  for (const c of CLAMS) c.g.visible = DEEP.near;
  if (DEEP.near && !G.paused) {
    updateFish(dt); updateMantas(dt); updateBubbles(dt);
    TEMPLE.orb.material.emissiveIntensity = 1.2 + Math.sin(G.time0 * 1.4) * .35; TEMPLE.lamp.intensity = 2 + Math.sin(G.time0 * 1.4) * .5; TEMPLE.orb.rotation.y += dt * .3;
    DMAT.pearl.emissiveIntensity = .55 + Math.sin(G.time0 * 2.2) * .25;
    for (const c of CLAMS) { const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z), want = d < 7 && P.swim ? 1 : 0;
      c.open = lerp(c.open, want, 1 - Math.exp(-(want ? 2.2 : 1.2) * dt)); c.lid.rotation.x = -c.open * .95;
      if (!c.got && c.open > .6 && P.swim && Math.hypot(d, P.pos.y + .8 - c.y) < 2.2 && !G.script) takePearl(c); }
  }
  if (hero.rotation.order !== 'YXZ') hero.rotation.order = 'YXZ';
  hero.rotation.x = lerp(hero.rotation.x, P.under && !P.dead ? clamp(-(P.dvy || 0) * .16, -.45, .55) : 0, 1 - Math.exp(-6 * dt));
  const under = camera.position.y < SEA - .02 && !P.planet && !ORB.on && SPACE.k <= 0 && Math.hypot(camera.position.x, camera.position.z) < 1700;
  if (under !== DEEP.under) {
    DEEP.under = under;
    if (under) { UW_SAVE.sky = sky.visible; UW_SAVE.clouds = clouds.visible; UW_SAVE.stars = stars.visible; sky.visible = clouds.visible = stars.visible = false; }
    else { sky.visible = UW_SAVE.sky; clouds.visible = UW_SAVE.clouds; stars.visible = UW_SAVE.stars; }
    if (ac && musicBus) { if (!DEEP.lp) { DEEP.lp = ac.createBiquadFilter(); DEEP.lp.type = 'lowpass'; DEEP.lp.frequency.value = 20000; musicBus.disconnect(); musicBus.connect(DEEP.lp); DEEP.lp.connect(ac.destination); }
      DEEP.lp.frequency.setTargetAtTime(under ? 650 : 20000, ac.currentTime, .12); }
    if (under) SFX.splash();
  }
  SNOW.visible = under;
  if (gradePass) { gradePass.uniforms.uw.value = under ? 1 : 0; gradePass.uniforms.ut.value = G.time0; }
  if (!under) return;
  const dep = SEA - camera.position.y, light = (.3 + .7 * dayK) * (1 - Math.min(.55, dep / 45));
  if (gradePass) gradePass.uniforms.ul.value = light;
  _dc.setRGB(.035, .21, .27).multiplyScalar(.35 + light * .9); scene.fog.color.copy(_dc); renderer.setClearColor(_dc);
  scene.fog.near = .5; scene.fog.far = lerp(75, 38, Math.min(1, dep / 24)) * (.7 + .3 * dayK);
  if (shaftPass) shaftPass.uniforms.str.value = 0;
  SNOW.material.uniforms.uO.value.copy(camera.position); SNOW.material.uniforms.uT.value = G.time0; SNOW.material.uniforms.uS.value = innerHeight;
}
