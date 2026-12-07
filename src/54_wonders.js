
/* ============================================================
   WONDERS: floating sky islands with waterfalls and updrafts, a shipwreck on
   the Saltmarsh shore, a fallen stone colossus in the Amber Fields, and the
   wildlife that makes the valley feel alive (birds, leaping fish, deer).
   ============================================================ */
const WB = {}, WMAT = {
  rock: TOON(0x8a8378), rock2: TOON(0x6c665e), grass: TOON(0x6fae4a), moss: TOON(0x7c9a52), bark: TOON(0x6b4a30), pine: TOON(0x2f6a3a), pine2: TOON(0x3d7d45),
  stone: TOON(0xb8b0a0), stone2: TOON(0x9c9484), plank: TOON(0x7a5634), plank2: TOON(0x5e4128), sail: TOON(0xe6dcc0, { side: THREE.DoubleSide }), rope: TOON(0xb89a6a),
  water: new THREE.MeshStandardMaterial({ color: 0x4aa8d8, roughness: .1, metalness: .1, transparent: true, opacity: .8 }), glow: new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false }),
};
function wb(key, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m4);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); (WB[key] = WB[key] || []).push(g);
}
const WG = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 20), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 8), cone5: new THREE.ConeGeometry(1, 1, 5), sph: new THREE.SphereGeometry(1, 16, 12), ico: new THREE.IcosahedronGeometry(1, 1) };
const wrand = mulberry(4242);
const wr = (a, b) => a + (b - a) * wrand();

/* ---------- sky islands ---------- */
const fallMat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float uT;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float s=n(vec2(vU.x*7.,vU.y*16.+uT*2.6))*.6+n(vec2(vU.x*19.,vU.y*34.+uT*4.4))*.4;
      float a=(.4+s*.6)*smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x)*smoothstep(0.,.55,vU.y);
      gl_FragColor=vec4(mix(vec3(.62,.82,.96),vec3(1.),s*s),a*.9);}` });
const SKY_ISLES = [], DRAFTS = [];
(function skyIslands() {
  const spots = [{ x: -210, z: -300, r: 17, lift: 95 }, { x: -95, z: -360, r: 13, lift: 118 }, { x: 95, z: -270, r: 15, lift: 88 }, { x: -20, z: -470, r: 11, lift: 135 }];
  spots.forEach((s, i) => {
    const top = Math.max(groundH(s.x, s.z), 20) + s.lift, R = s.r; s.top = top;
    // grassy cap and a jagged rocky underside
    wb('grass', WG.cyl, s.x, top - .5, s.z, 0, 0, 0, R, 1, R); wb('rock', WG.cyl, s.x, top - 2, s.z, 0, 0, 0, R * 1.02, 2.2, R * 1.02);
    wb('rock', WG.cone, s.x, top - 3.1 - R * .75, s.z, Math.PI, wrand(), 0, R * .95, R * 1.5, R * .95);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + wrand(), d = R * wr(.3, .75); wb(k % 2 ? 'rock2' : 'rock', WG.cone5, s.x + Math.cos(a) * d, top - 4 - R * wr(.4, .8), s.z + Math.sin(a) * d, Math.PI + wr(-.3, .3), wrand() * 3, wr(-.3, .3), R * wr(.18, .3), R * wr(.8, 1.4), R * wr(.18, .3)); }
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, d = R * wr(.92, 1.02); wb('rock2', WG.ico, s.x + Math.cos(a) * d, top - 1.2, s.z + Math.sin(a) * d, wrand(), wrand(), 0, wr(.9, 1.8), wr(.8, 1.4), wr(.9, 1.8)); }
    PLATS.push({ type: 'c', x: s.x, z: s.z, r: R, y: top });
    // pines, ruined pillars and a pond feeding the waterfall
    for (let k = 0; k < 5 + (R | 0) / 3; k++) { const a = wrand() * TAU, d = R * wr(.35, .8), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, h = wr(4, 7.5);
      wb('bark', WG.cyl6, x, top + h * .2, z, 0, 0, 0, .25, h * .4, .25); wb('pine', WG.cone, x, top + h * .55, z, 0, wrand(), 0, h * .3, h * .6, h * .3); wb('pine2', WG.cone, x, top + h * .85, z, 0, wrand(), 0, h * .2, h * .4, h * .2); addCol(x, z, .5, top + h); }
    for (let k = 0; k < 3; k++) { const a = 1 + k * 1.1 + i, x = s.x + Math.cos(a) * R * .3, z = s.z + Math.sin(a) * R * .3, h = wr(1.5, 4); wb('stone', WG.cyl6, x, top + h / 2, z, 0, 0, wr(-.1, .1), .55, h, .55); wb('stone2', WG.box, x, top + .2, z, 0, wrand(), 0, 1.6, .4, 1.6); addCol(x, z, .6, top + h); }
    const fa = i * 1.7 + .4, fx = s.x + Math.cos(fa) * (R - .3), fz = s.z + Math.sin(fa) * (R - .3);
    wb('water', WG.cyl, s.x + Math.cos(fa) * R * .45, top + .02, s.z + Math.sin(fa) * R * .45, 0, 0, 0, R * .28, .06, R * .28);
    wb('water', WG.box, (s.x + Math.cos(fa) * R * .45 + fx) / 2, top + .03, (s.z + Math.sin(fa) * R * .45 + fz) / 2, 0, -fa + Math.PI / 2, 0, R * .55, .05, 1.4);
    const H = Math.min(80, top - Math.max(0, groundH(fx, fz)) - 5), fall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, H, 1, 1), fallMat); fall.position.set(fx + Math.cos(fa) * .3, top - H / 2, fz + Math.sin(fa) * .3); fall.rotation.y = -fa + Math.PI / 2; fall.renderOrder = 3; scene.add(fall);
    s.fall = { x: fx, z: fz, top, H };
    // a chest for whoever makes it up
    const ca = fa + Math.PI, cx = s.x + Math.cos(ca) * R * .45, cz = s.z + Math.sin(ca) * R * .45;
    addChest('skyisle' + i, cx, cz, top, [{ kind: 'stamina' }, { kind: 'gems', val: 60 }, { kind: 'arrows', val: 15 }, { kind: 'gems', val: 100 }][i], { yaw: ca + Math.PI / 2 });
    // an updraft beneath: open the Windsail inside it and the wind carries you up
    const dx = s.x + Math.cos(fa + 2.4) * (R + 9), dz = s.z + Math.sin(fa + 2.4) * (R + 9); DRAFTS.push({ x: dx, z: dz, r: 5, y0: groundH(dx, dz), y1: top + 14 });
    SKY_ISLES.push(s);
  });
  // the updraft columns: swirling leaves and faint wind streaks
  for (const d of DRAFTS) { const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, .12, 6, 40), new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: .35, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.set(d.x, d.y0 + .3, d.z); scene.add(ring); d.ring = ring;
    const n = 60, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); d.pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8fff0, size: .35, map: sparkTex, transparent: true, depthWrite: false, opacity: .7 })); d.pts.frustumCulled = false; scene.add(d.pts); d.ph = Array.from({ length: n }, () => [wrand() * TAU, wrand(), wr(.4, 1)]); }
})();

/* ---------- the shipwreck on the Saltmarsh shore ---------- */
const WRECK = (() => {
  // find a beach: walk out from the Saltmarsh until the land meets the sea
  let spot = null;
  for (let a = 0; a < TAU && !spot; a += .12) { for (let d = 30; d < 260; d += 3) { const x = -250 + Math.cos(a) * d, z = 380 + Math.sin(a) * d, h = groundH(x, z);
    if (h > .2 && h < 1.2 && groundH(x + Math.cos(a) * 10, z + Math.sin(a) * 10) < -1 && Math.hypot(x, z) < HALF - 50) { spot = { x, z, a }; break; } } }
  if (!spot) return null;
  const { x, z, a } = spot, y = groundH(x, z) - .4, yaw = a + Math.PI / 2 + .3, ca = Math.cos(yaw), sa = Math.sin(yaw), L = 16;
  const P2 = (u, v, h) => [x + sa * u + ca * v, y + h, z + ca * u - sa * v]; // u along the keel, v across
  // keel, ribs and the planks of one side; the other side is broken open
  { const [kx, ky, kz] = P2(0, 0, .3); wb('plank2', WG.box, kx, ky, kz, 0, yaw, .12, .5, .5, L); }
  for (let k = 0; k < 9; k++) { const u = -L / 2 + 1 + k * (L - 2) / 8, w = 3.2 * Math.sin(Math.PI * (k + .7) / 9.4); const [rx, ry, rz] = P2(u, 0, 1.8);
    const rib = new THREE.TorusGeometry(Math.max(1.2, w), .14, 5, 16, k > 5 ? Math.PI * .6 : Math.PI); wb('plank2', rib, rx, ry, rz, Math.PI, yaw + Math.PI / 2, .12, 1, 1.05, 1); }
  for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) { if (r > 3 && k > 1) continue; const u = -L / 2 + 2 + k * 3.4, h = .7 + r * .55, w = 3 * Math.sin(Math.PI * (u / L + .5)) * Math.cos(r * .22); const [px, py, pz] = P2(u, w, h);
    wb(r % 2 ? 'plank' : 'plank2', WG.box, px, py, pz, .15 + r * .08, yaw, .12, .12, .5, 3.4); addCol(px, pz, .9, y + 4); }
  // broken mast, a torn sail and the cargo spilled on the sand
  { const [mx, my, mz] = P2(-1, 0, 4.2); wb('plank2', WG.cyl6, mx, my, mz, .5, yaw, .3, .3, 8, .3); const [sx, sy, sz] = P2(2.5, -2.4, 4.2); wb('sail', new THREE.PlaneGeometry(4.2, 3.4, 4, 3), sx, sy, sz, .7, yaw + 1.2, .4); }
  { const [mx, my, mz] = P2(6, -3.5, .15); wb('plank2', WG.cyl6, mx, my, mz, Math.PI / 2, yaw + .4, 0, .3, 7, .3); }
  for (let k = 0; k < 7; k++) { const [cx, cy, cz] = P2(wr(-8, 9), wr(-7, -3.5), 0); const gy = groundH(cx, cz); if (k % 2) wb('plank', WG.box, cx, gy + .35, cz, 0, wrand() * 3, wr(-.2, .2), .8, .8, .8); else wb('plank2', WG.cyl, cx, gy + .45, cz, Math.PI / 2 * (k % 4 ? 1 : 0), wrand() * 3, 0, .4, .9, .4); addCol(cx, cz, .6, gy + 1); }
  { const [rx, ry, rz] = P2(-5, 3.2, .2); wb('rope', new THREE.TorusGeometry(.5, .1, 6, 14), rx, groundH(rx, rz) + .1, rz, Math.PI / 2, 0, 0); }
  const [chx, , chz] = P2(1.5, .2, 0); addChest('wreck', chx, chz, getFloor(chx, chz) + .02, { kind: 'gems', val: 80 }, { yaw: yaw });
  return { x, z, yaw };
})();

/* ---------- the fallen colossus in the Amber Fields ---------- */
const COLOSSUS = (() => {
  const x = 175, z = 150, y = groundH(x, z) - .6, Y = (dx, dz) => groundH(x + dx, z + dz);
  // torso lying on its back (axis aligned so it can be walked on), head turned to the sky, a raised arm with an open hand
  const T = { x0: x - 9, x1: x + 9, z0: z - 4.5, z1: z + 4.5, top: y + 6 };
  wb('stone', WG.box, x, y + 3, z, 0, 0, 0, 18, 6, 9); wb('stone2', WG.box, x - 2, y + 6.1, z, 0, 0, 0, 9, .4, 7); // chest plate
  for (let k = 0; k < 4; k++) wb('stone2', WG.box, x + 4 + k * 1.3, y + 6.05, z, 0, 0, 0, .5, .3, 6); // ribbed belt
  addBox(T.x0, T.x1, T.z0, T.z1, T.top); PLATS.push({ type: 'b', x0: T.x0, x1: T.x1, z0: T.z0, z1: T.z1, y: T.top });
  // the head beyond the shoulders
  const hx = x - 14, hy = y + 4.2; wb('stone', WG.sph, hx, hy, z, 0, 0, 0, 4.6, 4.3, 4.2); wb('stone2', WG.box, hx - .6, hy + 4.1, z, 0, 0, 0, 5, .8, 6.2); // flat crown
  wb('stone2', WG.box, hx + .2, hy + 2.3, z - 4.2, 0, 0, 0, 3.6, 1, .6); wb('stone2', WG.cone5, hx + .5, hy + 1.2, z - 4.4, -Math.PI / 2, 0, 0, .7, 1.4, .7); // brow and nose (face to the south)
  for (const s of [-1, 1]) wb('rock2', WG.sph, hx + s * 1.5, hy + 1.8, z - 3.9, 0, 0, 0, .55, .35, .3); // eyes
  addCol(hx, z, 4.6, hy + 4.4); PLATS.push({ type: 'c', x: hx, z, r: 3.4, y: hy + 4.5 });
  // legs stretching east, broken off at the knees
  for (const s of [-2.3, 2.3]) { wb('stone', WG.box, x + 14, y + 2.2, z + s, 0, 0, .04, 10, 4.4, 4); wb('rock2', WG.ico, x + 19.5, y + 1.8, z + s, wrand(), wrand(), 0, 2, 2, 2); addBox(x + 9, x + 19, z + s - 2, z + s + 2, y + 4.4); }
  PLATS.push({ type: 'b', x0: x + 9, x1: x + 19, z0: z - 4.3, z1: z + 4.3, y: y + 4.4 });
  // the arm, raised from the ground with an open palm
  const ax = x - 3, az = z + 8; wb('stone', WG.cyl6, ax, y + 3.5, az, .35, 0, 0, 1.4, 8, 1.4); wb('stone', WG.box, ax, y + 7.4, az + 1.4, .35, 0, 0, 3.4, 1, 3.2);
  for (let f = 0; f < 4; f++) wb('stone2', WG.cyl6, ax - 1.2 + f * .8, y + 8.6, az + 2.2, .9, 0, 0, .3, 2.2, .3); wb('stone2', WG.cyl6, ax + 1.9, y + 7.6, az + .6, 0, 0, -.7, .32, 1.8, .32);
  addCol(ax, az, 1.6, y + 7.4); addCol(ax, az + 1.4, 1.8, y + 7.9); PLATS.push({ type: 'c', x: ax, z: az + 1.4, r: 1.9, y: y + 7.9 });
  // rubble steps from the grass up onto the colossus
  const steps = [[x + 4, z - 7.6, 1.2], [x + 2, z - 6.8, 2.4], [x - .4, z - 6.2, 3.6], [x - 3, z - 5.6, 4.8]];
  for (const [sx, sz, h] of steps) { const gy = Y(sx - x, sz - z); wb('rock2', WG.box, sx, (gy + y + h) / 2, sz, 0, wrand(), 0, 2.4, y + h - gy, 2.2); PLATS.push({ type: 'c', x: sx, z: sz, r: 1.25, y: y + h }); addCol(sx, sz, 1.2, y + h); }
  // its great broken sword, standing in the field
  wb('stone2', WG.box, x + 6, y + 5, z + 13, .12, .5, .1, 1.6, 10, .4); wb('stone', WG.box, x + 6, y + 10.5, z + 13, .12, .5, .1, 4, .8, 1);
  addCol(x + 6, z + 13, 1.2, y + 11);
  // moss and wildflowers creeping over the stone
  for (let k = 0; k < 30; k++) wb('moss', WG.sph, x + wr(-9, 9), y + 6.05, z + wr(-4.2, 4.2), 0, 0, 0, wr(.4, 1.2), .12, wr(.4, 1.2));
  addChest('colossus', x - 4, z + 1.5, T.top, { kind: 'stamina' }, { yaw: 0 });
  return { x, z };
})();
REGIONS.push({ id: 'colossus', name: 'The Fallen Warden', sub: 'It guarded the valley once, long before the village', x: COLOSSUS.x, z: COLOSSUS.z, w: 2.6 });
if (WRECK) REGIONS.push({ id: 'wreck', name: 'Gull\'s Rest', sub: 'A ship that never made it home', x: WRECK.x, z: WRECK.z, w: 3 });
REGIONS.push({ id: 'skyisles', name: 'The Drifting Isles', sub: 'Ride the wind to reach them', x: -80, z: -330, w: 1.4 });

for (const k in WB) { const g = merge(WB[k]); g.computeBoundingSphere(); const m = new THREE.Mesh(g, WMAT[k]); m.castShadow = k !== 'water'; m.receiveShadow = true; if (k === 'water') m.renderOrder = 2; scene.add(m); delete WB[k]; }

/* ---------- wildlife ---------- */
const BIRD_GEO = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .35, 0, 0, -.3, -1, .05, -.1]), 3)); g.computeVertexNormals(); return g; })();
const birdMat = new THREE.MeshLambertMaterial({ color: 0x2a2a30, side: THREE.DoubleSide });
const FLOCKS = [];
for (const [cx, cz] of [[-60, 120], [300, 60], [-300, -150], [140, 300], [-200, 330]]) { const fl = { cx, cz, a: wrand() * TAU, r: wr(40, 80), h: Math.max(groundH(cx, cz), 0) + wr(35, 60), sp: wr(.08, .14), birds: [] };
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(), L = new THREE.Mesh(BIRD_GEO, birdMat), R = new THREE.Mesh(BIRD_GEO, birdMat); R.scale.x = -1; g.add(L, R); g.scale.setScalar(.9); scene.add(g); fl.birds.push({ g, L, R, o: new V3(wr(-6, 6), wr(-2, 2), wr(-6, 6)), ph: wrand() * TAU }); }
  FLOCKS.push(fl); }
const fishGeo = new THREE.SphereGeometry(.22, 8, 6).scale(1, .8, 2.6), fishMat = TOON(0x9ab8c8);
const LEAPS = [];
for (let i = 0; i < 3; i++) { const m = new THREE.Group(), body = new THREE.Mesh(fishGeo, fishMat), tail = new THREE.Mesh(new THREE.ConeGeometry(.2, .35, 4).rotateX(-Math.PI / 2), fishMat); tail.position.z = -.6; m.add(body, tail); m.visible = false; scene.add(m); LEAPS.push({ m, t: 1, p: new V3(), d: new V3() }); }
let leapT = 2;
// deer: simple low-poly bodies that graze, look up and bolt when you come close
const deerMat = TOON(0xa06a3e), deerMat2 = TOON(0xe8d8c0), DEER = [];
function makeDeer(stag) {
  const g = new THREE.Group(), legs = [];
  M(new THREE.SphereGeometry(.5, 10, 8).scale(1, .85, 1.9), deerMat, 0, 1.05, 0, g); M(new THREE.SphereGeometry(.28, 8, 6).scale(1, .9, 1.2), deerMat2, 0, .98, -.85, g);
  const neck = new THREE.Group(); neck.position.set(0, 1.25, .7); g.add(neck); M(new THREE.CylinderGeometry(.13, .2, .8, 8), deerMat, 0, .3, .05, neck).rotation.x = .5;
  const head = new THREE.Group(); head.position.set(0, .7, .25); neck.add(head); M(new THREE.SphereGeometry(.17, 8, 6).scale(1, .9, 1.7), deerMat, 0, 0, .12, head);
  for (const s of [-1, 1]) { M(new THREE.ConeGeometry(.07, .22, 5), deerMat, s * .14, .14, -.02, head).rotation.z = -s * .9; if (stag) { const an = M(new THREE.CylinderGeometry(.025, .035, .55, 5), deerMat2, s * .1, .38, 0, head); an.rotation.z = -s * .45; M(new THREE.CylinderGeometry(.02, .025, .25, 5), deerMat2, s * .22, .52, .08, head).rotation.x = .8; } }
  for (const [lx, lz] of [[-.22, .55], [.22, .55], [-.22, -.6], [.22, -.6]]) { const leg = new THREE.Group(); leg.position.set(lx, .9, lz); g.add(leg); M(new THREE.CylinderGeometry(.06, .045, .9, 6), deerMat, 0, -.45, 0, leg); legs.push(leg); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(g); return { g, neck, head, legs };
}
function dryNear(x, z, need) { for (let r = 0; r < 200; r += 4) for (let a = 0; a < TAU; a += .3) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (groundH(px, pz) > need) return [px, pz]; } return [x, z]; }
for (let [hx, hz, n] of [[-40, 60, 4], [220, 180, 3], [-320, 40, 3]]) { [hx, hz] = dryNear(hx, hz, 2.5); for (let i = 0; i < n; i++) { const d = makeDeer(i === 0); let x = hx + wr(-8, 8), z = hz + wr(-8, 8); if (groundH(x, z) < 1) [x, z] = dryNear(x, z, 1); d.x = x; d.z = z; d.home = { x: hx, z: hz }; d.yaw = wrand() * TAU; d.st = 'graze'; d.t = wr(1, 5); d.ph = wrand() * 10; d.sp = 0; DEER.push(d); } }

/* ---------- per frame ---------- */
let wonderMsgT = 0;
function updateWonders(dt) {
  if (!G.started) return; updatePin(); const t = G.time0;
  fallMat.uniforms.uT.value = t;
  // updrafts
  for (const d of DRAFTS) { const pa = d.pts.geometry.attributes.position, H = d.y1 - d.y0;
    for (let i = 0; i < pa.count; i++) { const q = d.ph[i], h = ((q[1] + t * .25 * q[2]) % 1), a = q[0] + t * 2 * q[2]; pa.setXYZ(i, d.x + Math.cos(a) * d.r * (.4 + h * .6), d.y0 + h * H, d.z + Math.sin(a) * d.r * (.4 + h * .6)); }
    pa.needsUpdate = true; d.ring.material.opacity = .25 + Math.sin(t * 3) * .1;
    const dist = Math.hypot(P.pos.x - d.x, P.pos.z - d.z);
    if (dist < d.r + 1.5 && P.pos.y < d.y1 && P.pos.y > d.y0 - 2 && !P.planet) {
      if (P.gliding) { P.vel.y = Math.max(P.vel.y, 11); P.fallStart = P.pos.y; if (Math.random() < .3) PART.spawn({ x: P.pos.x + rand(-1, 1), y: P.pos.y, z: P.pos.z + rand(-1, 1), vx: 0, vy: 8, vz: 0, life: .5, size: .06, col: 0xffffff, grav: 0 }); }
      else if (HAS.glider && !P.onGround) { if (wonderMsgT < t) { wonderMsgT = t + 6; toast('Open your Windsail to ride the updraft'); } }
      else if (P.onGround && wonderMsgT < t) { wonderMsgT = t + 8; toast(HAS.glider ? 'An updraft: jump and open your Windsail' : 'A strong updraft. If only you could glide...'); }
    } }
  // birds wheel in loose flocks
  for (const fl of FLOCKS) { fl.a += fl.sp * dt; const c = _wv.set(fl.cx + Math.cos(fl.a) * fl.r, fl.h + Math.sin(fl.a * 2) * 4, fl.cz + Math.sin(fl.a) * fl.r), yaw = -fl.a + Math.PI;
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 420) { for (const b of fl.birds) b.g.visible = false; continue; }
    for (const b of fl.birds) { b.g.visible = true; b.g.position.set(c.x + b.o.x + Math.sin(t * .7 + b.ph) * 1.5, c.y + b.o.y + Math.sin(t + b.ph) * .8, c.z + b.o.z + Math.cos(t * .6 + b.ph) * 1.5); b.g.rotation.set(0, yaw, Math.sin(t * .5 + b.ph) * .2);
      const f = Math.sin(t * 9 + b.ph) * .7 * (Math.sin(t * .4 + b.ph) > -.3 ? 1 : .1); b.L.rotation.z = f; b.R.rotation.z = -f; } }
  // fish leap out of nearby water now and then
  leapT -= dt; if (leapT < 0) { leapT = rand(2, 5); const L = LEAPS.find(l => l.t >= 1); if (L) for (let k = 0; k < 8; k++) { const a = rand(0, TAU), r = rand(8, 40), x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
    if (groundH(x, z) < -1.6 && !P.planet && P.pos.y < 60) { L.p.set(x, SEA, z); L.d.set(Math.cos(a + 1.6), 0, Math.sin(a + 1.6)); L.t = 0; L.m.visible = true; spawnBurst(x, SEA + .1, z, 0xdff4ff, 8, 3, .08); break; } } }
  for (const L of LEAPS) { if (L.t >= 1) continue; L.t = Math.min(1, L.t + dt / .9); const k = L.t; L.m.position.copy(L.p).addScaledVector(L.d, k * 2.4); L.m.position.y = SEA + Math.sin(k * Math.PI) * 1.4 - .1;
    L.m.rotation.set(-Math.cos(k * Math.PI) * 1.1, Math.atan2(L.d.x, L.d.z), 0); if (L.t >= 1) { L.m.visible = false; spawnBurst(L.m.position.x, SEA + .1, L.m.position.z, 0xdff4ff, 10, 3.5, .08); SFX.splash && Math.hypot(L.m.position.x - P.pos.x, L.m.position.z - P.pos.z) < 25 && SFX.splash(); } }
  // deer
  for (const d of DEER) { const dx = P.pos.x - d.x, dz = P.pos.z - d.z, pd = Math.hypot(dx, dz); d.g.visible = pd < 260; if (!d.g.visible) continue; d.t -= dt;
    if (pd < 15 && d.st !== 'flee' && !P.planet) { d.st = 'flee'; d.t = rand(3, 5); }
    let want = 0;
    if (d.st === 'flee') { want = 9; d.yaw += angDiff(d.yaw, Math.atan2(-dx, -dz)) * (1 - Math.exp(-5 * dt)); if (d.t < 0 && pd > 30) { d.st = 'graze'; d.t = rand(2, 6); } }
    else if (d.st === 'walk') { want = 1.3; const hd = Math.hypot(d.home.x - d.x, d.home.z - d.z); if (hd > 25) d.yaw += angDiff(d.yaw, Math.atan2(d.home.x - d.x, d.home.z - d.z)) * (1 - Math.exp(-2 * dt)); if (d.t < 0) { d.st = 'graze'; d.t = rand(3, 8); } }
    else { if (d.t < 0) { d.st = 'walk'; d.t = rand(2, 5); d.yaw += rand(-1.2, 1.2); } }
    d.sp = lerp(d.sp, want, 1 - Math.exp(-4 * dt)); const nx = d.x + Math.sin(d.yaw) * d.sp * dt, nz = d.z + Math.cos(d.yaw) * d.sp * dt;
    if (groundH(nx, nz) > .4 && Math.hypot(nx, nz) < HALF - 40) { d.x = nx; d.z = nz; } else d.yaw += Math.PI * dt * 2;
    d.ph += dt * (d.sp > 4 ? 11 : 6) * Math.min(1, d.sp / 1.2); const sw = Math.min(1, d.sp / 1.2) * (d.sp > 4 ? .9 : .45);
    d.legs.forEach((l, i) => l.rotation.x = Math.sin(d.ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * sw);
    const graze = d.st === 'graze' ? .5 + Math.sin(t * .6 + d.ph) * .5 : 0; d.neck.rotation.x = lerp(d.neck.rotation.x, graze * 1.5 + (d.st === 'flee' ? -.2 : 0), 1 - Math.exp(-3 * dt));
    const bob = d.sp > 4 ? Math.abs(Math.sin(d.ph)) * .25 : 0; d.g.position.set(d.x, groundH(d.x, d.z) + bob, d.z); d.g.rotation.y = d.yaw; }
}
const _wv = new V3();

/* ---------- quality of life: your own map marker, shown as a beam of light ---------- */
const PIN_BEAM = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 160, 12, 1, true).translate(0, 80, 0), new THREE.MeshBasicMaterial({ color: 0xff7a4a, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
PIN_BEAM.visible = false; scene.add(PIN_BEAM);
function togglePin(x, z) { if (G.pin && Math.hypot(G.pin.x - x, G.pin.z - z) < 25) G.pin = null; else G.pin = { x, z }; SFX.ui(); drawBigMap(); }
function drawPin(c, x, y, s) { c.save(); c.translate(x, y); c.fillStyle = '#ff6a3a'; c.strokeStyle = '#14110d'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-s * .7, -s * .7, -s * .55, -s * 1.5, 0, -s * 1.5); c.bezierCurveTo(s * .55, -s * 1.5, s * .7, -s * .7, 0, 0); c.fill(); c.stroke(); c.fillStyle = '#fff3e0'; c.beginPath(); c.arc(0, -s * 1.05, s * .22, 0, TAU); c.fill(); c.restore(); }
function updatePin() {
  document.body.classList.toggle('ff', !!G.ff);
  PIN_BEAM.visible = !!G.pin && !ORB.on; if (!G.pin) return;
  PIN_BEAM.position.set(G.pin.x, groundH(G.pin.x, G.pin.z), G.pin.z); PIN_BEAM.material.opacity = .22 + Math.sin(G.time0 * 3) * .08;
  if (Math.hypot(P.pos.x - G.pin.x, P.pos.z - G.pin.z) < 8) { G.pin = null; toast('You reached your marker'); SFX.crystal(); }
}
addEventListener('touchstart', () => { if (G.cine) G.ffTouch = true; }, { passive: true });
addEventListener('touchend', () => { G.ffTouch = false; }, { passive: true });
