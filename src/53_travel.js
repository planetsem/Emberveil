
/* ============================================================
   STAR TRAVEL: launch stars, the three wandering worlds you can walk all the
   way around, Sela the Star-Keeper, and the cutscenes that tie them together.
   ============================================================ */
const UP_Y = new V3(0, 1, 0), _tA = new V3(), _tB = new V3(), _tC = new V3(), _tD = new V3(), _tM = new THREE.Matrix4(), _tQ = new THREE.Quaternion();
const easeIO = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
function bez(out, a, c, b, t) { const u = 1 - t; return out.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z); }
function bezTan(out, a, c, b, t) { return out.set(2 * (1 - t) * (c.x - a.x) + 2 * t * (b.x - c.x), 2 * (1 - t) * (c.y - a.y) + 2 * t * (b.y - c.y), 2 * (1 - t) * (c.z - a.z) + 2 * t * (b.z - c.z)).normalize(); }
function qFlash(ms = 110) { const fd = $('#fade'); fd.classList.add('white', 'quick', 'on'); setTimeout(() => fd.classList.remove('on'), ms); setTimeout(() => { if (!fd.classList.contains('on')) fd.classList.remove('white', 'quick'); }, ms + 450); }
function setFov(f) { if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } }
if (G.stars === undefined) G.stars = {};
const _wc = new THREE.Color(); let keeperUp = false;

/* a shockwave ring for launches and landings */
const ringTex = (() => { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, S * .3, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(.7, 'rgba(255,236,190,.9)'); g.addColorStop(.85, 'rgba(255,200,120,.5)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); return new THREE.CanvasTexture(c); })();
const SHOCK = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); SHOCK.visible = false; scene.add(SHOCK);
let shockT = 0;
function shock(p, size = 30) { SHOCK.position.copy(p); SHOCK.visible = true; shockT = 0; SHOCK.userData.size = size; }
function updateShock(dt) { if (!SHOCK.visible) return; shockT += dt; const k = shockT / .7; if (k >= 1) { SHOCK.visible = false; return; } SHOCK.scale.setScalar(1 + k * SHOCK.userData.size); SHOCK.material.opacity = (1 - k) * .9; }

/* ---------- the launch: pulled in, charged up, fired across the sky, set down ---------- */
async function starLaunch(o) {
  if (SPACE.ride || !G.started) return; SPACE.ride = true;
  if (P.aim) aimEnd(false); leavePlanet();
  const from = P.pos.clone(), S = o.S.clone(), T = o.T.clone(), Cp = o.ctrl.clone(), cam = camera.position.clone(), look = S.clone();
  const pull = .95, charge = .85, fly = o.fly || 3.6, star = o.star, t0 = G.time0, fov0 = cfg.fov || 60;
  P.riding = true; P.onGround = false; P.vel.set(0, 0, 0); P.gliding = false; P.atk = 0; P.charge = 0; G.cine = true; document.body.classList.add('cine');
  const side = _tA.copy(T).sub(S); side.y = 0; if (side.lengthSq() < 1) side.set(1, 0, 0); side.normalize(); const sd = new V3(-side.z, 0, side.x), a0 = Math.atan2(sd.z, sd.x);
  let flashed = false, boomed = false; const pal = [0xffe07a, 0x9fe0ff, 0xffa0d8, 0xb8ff9a, 0xfff6d8];
  SFX.reveal();
  G.cineCam = dt => {
    const e = G.time0 - t0; let want;
    if (e < pull + charge) {
      const k = Math.min(1, e / pull), kc = clamp((e - pull) / charge, 0, 1);
      P.pos.lerpVectors(from, S, easeIO(k)); P.pos.y -= .9 * easeIO(k);
      if (star) { star.userData.boost = 1 + k * 5 + kc * 10; star.scale.setScalar(1 + kc * .45 + Math.sin(e * 40) * kc * .05); }
      // light gathers into the star
      for (let i = 0; i < 2; i++) { const a = rand(0, TAU), b = rand(-1, 1), r = rand(4, 7); const px = S.x + Math.cos(a) * r * Math.sqrt(1 - b * b), py = S.y + b * r, pz = S.z + Math.sin(a) * r * Math.sqrt(1 - b * b);
        PART.spawn({ x: px, y: py, z: pz, vx: (S.x - px) * 2.2, vy: (S.y - py) * 2.2, vz: (S.z - pz) * 2.2, life: .45, size: .09, col: pal[i % 5], grav: 0, drag: 0 }); }
      CAM.shake = Math.max(CAM.shake, kc * .25);
      const ang = a0 + k * .5 + kc * .35, rr = 9 - kc * 3;
      want = _tB.set(S.x + Math.cos(ang) * rr, S.y + 1.6 - kc * .8, S.z + Math.sin(ang) * rr); look.copy(S);
      setFov(fov0 - kc * 6);
      if (kc > .92 && !boomed) { boomed = true; SFX.boom(); qFlash(80); shock(S, 26); CAM.shake = 1; spawnBurst(S.x, S.y, S.z, 0xffe7a0, 40, 12, .14); if (star) star.scale.setScalar(1); }
    } else {
      const k = Math.min(1, (e - pull - charge) / fly), q = .4 * (1 - (1 - k) ** 3) + .6 * (k * k * (3 - 2 * k));
      if (star) star.userData.boost = 1;
      bez(P.pos, S, Cp, T, q); const tan = bezTan(_tC, S, Cp, T, Math.min(.999, q));
      for (let i = 0; i < 3; i++) PART.spawn({ x: P.pos.x + rand(-.5, .5), y: P.pos.y + .9 + rand(-.5, .5), z: P.pos.z + rand(-.5, .5), vx: rand(-1.5, 1.5), vy: rand(-1.5, 1.5), vz: rand(-1.5, 1.5), life: rand(.4, 1), size: rand(.08, .16), col: pal[(Math.random() * 5) | 0], grav: 0 });
      if (o.flash && !flashed && k >= o.flash.at) { flashed = true; qFlash(170); setOrb(o.flash.orb); }
      $('#speed').classList.toggle('on', k > .04 && k < .8);
      setFov(fov0 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 20);
      if (k < .8) { want = _tB.copy(P.pos).addScaledVector(tan, -11).addScaledVector(sd, 2.5); want.y += 3; look.copy(P.pos).addScaledVector(tan, 8); }
      else { const v = o.view || _tD.set(sd.x * 14 - side.x * 10, 6, sd.z * 14 - side.z * 10); want = _tB.copy(T).add(v); look.lerp(T, 1 - Math.exp(-5 * dt)); }
    }
    cam.lerp(want, 1 - Math.exp(-(e < pull ? 3 : 7) * dt)); camera.position.copy(cam);
    if (CAM.shake > 0) { CAM.shake = Math.max(0, CAM.shake - dt * 1.6); const s = CAM.shake * CAM.shake * .5; camera.position.x += rand(-s, s); camera.position.y += rand(-s, s); }
    camera.lookAt(look);
  };
  await untilGame(pull + charge + fly);
  $('#speed').classList.remove('on'); setFov(fov0);
  P.riding = false; P.pos.copy(T); P.vel.set(0, 0, 0);
  if (o.planet) enterPlanet(o.planet, T, o.face);
  else { P.lastSafe.copy(P.pos); P.fallStart = P.pos.y; P.onGround = true; if (o.yaw !== undefined) P.yaw = o.yaw; hero.rotation.set(0, P.yaw, 0); CAM.tgt.set(P.pos.x, P.pos.y + 1.5, P.pos.z); CAM.yaw = P.yaw + Math.PI; CAM.pitch = .22; }
  shock(_tA.copy(T).addScaledVector(o.planet ? planetUp(o.planet, T) : UP_Y, .4), 10); spawnBurst(T.x, T.y + .4, T.z, 0xfff0c0, 26, 6, .12); SFX.land && SFX.land(); heroOneShot('Jump_Land', .5);
  await untilGame(.45);
  G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); grassC.x = 1e9; SPACE.ride = false;
  if (o.title) banner(o.title, o.sub || '', 3.4); SFX.crystal(); tryLock(true);
  if (o.after) await o.after();
}
function rideStar(up) {
  const home = ORR_PODS[0], Y = ORRERY.y;
  if (up) return starLaunch({ star: GREAT_STAR, S: GREAT_STAR.position.clone().add(_tA.set(0, U0(GREAT_STAR), 0)), T: new V3(ORRERY.x + Math.cos(home.a) * 12, Y + .05, ORRERY.z + Math.sin(home.a) * 12),
    ctrl: new V3(ISLE.x + 170, Y + 140, ISLE.z - 110), fly: 4.6, flash: { at: .5, orb: true }, yaw: Math.atan2(ORRERY.x - (ORRERY.x + Math.cos(home.a) * 12), ORRERY.z - (ORRERY.z + Math.sin(home.a) * 12)),
    title: 'The Starwell Orrery', sub: 'Where the star-keepers counted every ember', view: new V3(Math.cos(home.a) * 16, 7, Math.sin(home.a) * 16 + 6),
    after: async () => { G.orrery = (G.orrery || 0) + 1; if (!G.rewards.orrIntro) { G.rewards.orrIntro = 1; await orreryIntro(); } } });
  const s = SPACE.stars[0], ty = groundH(ISLE.x - 8, ISLE.z + 6);
  return starLaunch({ star: s, S: s.position.clone(), T: new V3(ISLE.x - 8, ty + .05, ISLE.z + 6), ctrl: new V3(ORRERY.x + 140, Y + 70, ORRERY.z + 90), fly: 4.2, flash: { at: .1, orb: false }, yaw: 0,
    title: 'Starfall Isle', sub: 'Where a fallen star still burns', view: new V3(14, 6, 12) });
}
const U0 = s => s.userData.star ? s.userData.star.position.y : 0;

/* ---------- the three wandering worlds ---------- */
const WORLDS = [
  { id: 'moss', name: 'Mossmere', sub: 'A world small enough to walk around', a: 0, d: 250, y: 150, r: 24, amp: 1.5, s: 1.3, star: 0x9cf07a, kind: 'moss' },
  { id: 'glim', name: 'Glimmerglass', sub: 'Where crystals hum in the starlight', a: Math.PI / 2, d: 300, y: 115, r: 19, amp: 1.1, s: 2.7, star: 0xd59cff, kind: 'crystal' },
  { id: 'cind', name: 'Cinderkeep', sub: 'An ember moon that never cooled', a: Math.PI, d: 270, y: 205, r: 22, amp: 1.9, s: 4.1, star: 0xffa04a, kind: 'ember' },
];
function surfR(w, d) { const s = w.s; return w.r + w.amp * (Math.sin(d.x * 3.1 + s) * Math.sin(d.y * 2.7 + s * 2) * Math.sin(d.z * 3.7 + s * .5) + .45 * Math.sin(d.x * 6.3 + d.z * 5.1 + s) * Math.sin(d.y * 5.7 - s)); }
function planetUp(w, p) { return _tD.copy(p).sub(w.c).normalize(); }
const W_MAT = { leaf: TOON(0x4f9a3c), leaf2: TOON(0x7cbf4a), bark: TOON(0x6b4a30), cap: TOON(0xd8473a), stem: TOON(0xf0e6d0), rock: TOON(0x8a8a90), basalt: TOON(0x3a3236),
  cry: new THREE.MeshStandardMaterial({ color: 0xc29cff, emissive: 0x6a3ad0, emissiveIntensity: .8, roughness: .12, metalness: .1, flatShading: true }),
  cry2: new THREE.MeshStandardMaterial({ color: 0x8ef0ff, emissive: 0x2aa0c0, emissiveIntensity: .8, roughness: .12, metalness: .1, flatShading: true }),
  lava: new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }), dot: new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }) };
(function buildWorlds() {
  const dock = (a) => { const X = ORRERY.x, Z = ORRERY.z, D2 = 37, PR = 5, px = X + Math.cos(a) * D2, pz = Z + Math.sin(a) * D2;
    oBridge(X + Math.cos(a) * 19.6, Z + Math.sin(a) * 19.6, X + Math.cos(a) * (D2 - PR + .4), Z + Math.sin(a) * (D2 - PR + .4)); oDisk(px, pz, PR); oRail(px, pz, PR, [a + Math.PI]);
    ob('gold', G_O.cyl, px, ORRERY.y + .3, pz, 0, 0, 0, 1.7, .6, 1.7); ob('blue', G_O.tor, px, ORRERY.y + .62, pz, Math.PI / 2, 0, 0, 1.5, 1.5, 1.5);
    for (let i = 0; i < 3; i++) { const b = a + Math.PI + (i - 1) * .7; ob('marble', G_O.cyl8, px + Math.cos(b) * 3.6, ORRERY.y + 1.1, pz + Math.sin(b) * 3.6, 0, 0, 0, .18, 2.2, .18); ob('warm', G_O.sph, px + Math.cos(b) * 3.6, ORRERY.y + 2.35, pz + Math.sin(b) * 3.6, 0, 0, 0, .22, .22, .22); }
    return { x: px, z: pz }; };
  for (const w of WORLDS) {
    w.c = new V3(ORRERY.x + Math.cos(w.a) * w.d, ORRERY.y + w.y, ORRERY.z + Math.sin(w.a) * w.d);
    // the dock on the Orrery with its launch star
    const dk = dock(w.a); w.dock = dk; const ds = starMesh(1.15, w.star); ds.position.set(dk.x, ORRERY.y + 2.4, dk.z); scene.add(ds); SPACE.stars.push(ds); w.dockStar = ds;
    addInter({ x: dk.x, z: dk.z, y: ORRERY.y + 1, r: 3.2, label: () => 'Launch to ' + w.name, act: () => launchTo(w) });
    // the planet: a displaced sphere with painted vertex colours
    const g = new THREE.SphereGeometry(1, 120, 80), pos = g.attributes.position, col = new Float32Array(pos.count * 3), d = new V3(), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { d.fromBufferAttribute(pos, i).normalize(); const r = surfR(w, d), h = (r - w.r) / w.amp, n = fbm(d.x * 4 + w.s, d.z * 4 + d.y * 3, 3);
      if (w.kind === 'moss') c.setRGB(.3 + n * .2, .55 + h * .08 + n * .15, .2 + n * .1).lerp(_wc.setRGB(.55, .5, .3), smooth(.55, .9, -h) * .7);
      else if (w.kind === 'crystal') c.setRGB(.42 + n * .2, .38 + n * .15, .62 + h * .1).lerp(_wc.setRGB(.85, .8, .95), smooth(.4, .9, h) * .6);
      else { c.setRGB(.17 + n * .1, .13 + n * .06, .13 + n * .05); const crack = Math.pow(1 - Math.abs(Math.sin(d.x * 9 + Math.sin(d.y * 7 + w.s) * 2) * Math.sin(d.z * 8 + d.y * 3)), 14); c.lerp(_wc.setRGB(1.4, .5, .1), crack * .9); }
      pos.setXYZ(i, d.x * r, d.y * r, d.z * r); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const body = new THREE.Mesh(g, TOON(0xffffff, { vertexColors: true })); body.position.copy(w.c); body.castShadow = body.receiveShadow = true; scene.add(body); w.body = body;
    const air = new THREE.Mesh(new THREE.SphereGeometry(w.r * 1.18, 48, 32), atmoMat(w.star)); air.position.copy(w.c); scene.add(air);
    // where you land: the side facing the Orrery; the return star stands there and the Star Shard waits on the far side
    const toO = new V3(ORRERY.x, ORRERY.y, ORRERY.z).sub(w.c).normalize(); w.n0 = toO;
    const base = toO.clone().multiplyScalar(.7).add(UP_Y).normalize(), ax = new V3().crossVectors(toO, UP_Y).normalize(); if (ax.lengthSq() < .1) ax.set(1, 0, 0);
    w.land = base.clone().applyAxisAngle(ax, -.2).normalize(); w.landP = w.c.clone().addScaledVector(w.land, surfR(w, w.land));
    const rs = starMesh(1.1, w.star); const sp = w.c.clone().addScaledVector(base, surfR(w, base) + 2.4); rs.position.copy(sp); rs.quaternion.setFromUnitVectors(UP_Y, base); w.base = base; scene.add(rs); SPACE.stars.push(rs); w.homeStar = rs;
    addInter({ x: sp.x, z: sp.z, y: sp.y, p3: sp, r: 3.4, label: () => 'Ride the star to the Orrery', act: () => launchHome(w) });
    // decorations, each pushed out of the way of the player
    w.obs = []; const B = {}; const put = (key, geo, dir, lift, sx, sy, sz, spin) => { const r = surfR(w, dir) + lift, q = _tQ.setFromUnitVectors(UP_Y, dir); q.multiply(new THREE.Quaternion().setFromAxisAngle(UP_Y, spin));
      const gg = geo.index ? geo.toNonIndexed() : geo.clone(); _tM.compose(_tA.copy(w.c).addScaledVector(dir, r), q, _tB.set(sx, sy, sz)); gg.applyMatrix4(_tM); (B[key] = B[key] || []).push(gg); };
    const rnd = mulberry(w.id.length * 97 + 13), rdir = () => { let v; do { v = new V3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < .05); return v.normalize(); };
    const clear = v => v.angleTo(w.land) > .32 && v.angleTo(base) > .25 && v.angleTo(w.land.clone().negate()) > .25;
    const n = w.kind === 'moss' ? 42 : w.kind === 'crystal' ? 34 : 30;
    for (let i = 0; i < n; i++) { const v = rdir(); if (!clear(v)) continue; const s = .7 + rnd() * .7, sp2 = rnd() * TAU;
      if (w.kind === 'moss') { if (i % 3) { put('bark', G_O.cyl8, v, 1.2 * s, .18 * s, 2.6 * s, .18 * s, sp2); put('leaf', G_O.cone, v, 3.4 * s, 1.5 * s, 3 * s, 1.5 * s, sp2); put('leaf2', G_O.cone, v, 4.6 * s, 1.05 * s, 2.2 * s, 1.05 * s, sp2); w.obs.push({ v, r: .6 * s }); }
        else { put('stem', G_O.cyl8, v, .5 * s, .16 * s, 1 * s, .16 * s, sp2); put('cap', G_O.sph, v, 1.05 * s, .65 * s, .38 * s, .65 * s, sp2); w.obs.push({ v, r: .5 * s }); } }
      else if (w.kind === 'crystal') { for (let k = 0; k < 3; k++) { const tilt = new V3(rnd() - .5, 0, rnd() - .5).multiplyScalar(.35).add(v).normalize(); put(k % 2 ? 'cry2' : 'cry', new THREE.OctahedronGeometry(1, 0), tilt, (1.2 + k * .3) * s, .45 * s, (1.6 + rnd()) * s, .45 * s, sp2 + k); } w.obs.push({ v, r: .9 * s }); }
      else { if (i % 2) { put('basalt', new THREE.CylinderGeometry(1, 1.15, 1, 6), v, 1.1 * s, .8 * s, 2.6 * s, .8 * s, sp2); w.obs.push({ v, r: .95 * s }); } else put('lava', G_O.sph, v, -.15, 1.5 * s, .25, 1.5 * s, sp2); } }
    for (let i = 0; i < 40; i++) { const v = rdir(); if (!clear(v)) continue; put(w.kind === 'ember' ? 'rock' : 'dot', G_O.sph, v, .1, .12, .12, .12, 0); }
    for (const k in B) { const gm = merge(B[k]); gm.computeBoundingSphere(); const m = new THREE.Mesh(gm, W_MAT[k]); m.castShadow = k !== 'dot' && k !== 'lava'; m.receiveShadow = true; scene.add(m); }
    // the Star Shard on the far side
    const far = w.land.clone().negate(); w.shardP = w.c.clone().addScaledVector(far, surfR(w, far) + 1.5);
    const sh = starMesh(.6, w.star); sh.position.copy(w.shardP); sh.quaternion.setFromUnitVectors(UP_Y, far); scene.add(sh); w.shard = sh;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .6, 30, 12, 1, true).translate(0, 15, 0), new THREE.MeshBasicMaterial({ color: w.star, transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    beam.position.copy(w.shardP); beam.quaternion.setFromUnitVectors(UP_Y, far); scene.add(beam); w.beam = beam;
    // star bits to gather
    w.bits = []; for (let i = 0; i < 16; i++) { const v = rdir(); if (!clear(v)) continue; const m = new THREE.Mesh(new THREE.OctahedronGeometry(.26, 0), new THREE.MeshBasicMaterial({ color: [0xffe07a, 0x9fe0ff, 0xffa0d8, 0xb8ff9a][i % 4], toneMapped: false }));
      m.position.copy(w.c).addScaledVector(v, surfR(w, v) + 1); scene.add(m); w.bits.push({ m, v, got: false }); }
  }
  flushOB();
})();
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function launchTo(w) {
  const S = w.dockStar.position.clone(), T = w.landP.clone(), mid = _tA.copy(S).add(T).multiplyScalar(.5);
  return starLaunch({ star: w.dockStar, S, T, ctrl: new V3(mid.x, Math.max(S.y, T.y) + 70, mid.z), fly: 3.4, planet: w, face: w.n0.clone().negate(),
    view: w.land.clone().multiplyScalar(14).add(_tB.copy(w.land).cross(UP_Y).normalize().multiplyScalar(8)),
    title: w.name, sub: w.sub, after: async () => { if (!G.rewards['pl_' + w.id]) { G.rewards['pl_' + w.id] = 1; await planetIntro(w); } } });
}
function launchHome(w) {
  const S = w.homeStar.position.clone(), a = w.a, T = new V3(w.dock.x - Math.cos(a) * 3, ORRERY.y + .05, w.dock.z - Math.sin(a) * 3), mid = _tA.copy(S).add(T).multiplyScalar(.5);
  return starLaunch({ star: w.homeStar, S, T, ctrl: new V3(mid.x, Math.max(S.y, T.y) + 60, mid.z), fly: 3.2, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), view: new V3(-Math.cos(a) * 12, 5, -Math.sin(a) * 12 + 4),
    title: 'The Starwell Orrery', sub: G.stars[w.id] ? 'Bring the shard to the Heartlight' : '', after: async () => { if (G.stars[w.id] && !G.rewards['lit_' + w.id]) await lightHeart(w); } });
}

/* ---------- walking all the way around a small world ---------- */
const PCAM = { fwd: new V3(0, 0, 1), up: new V3(0, 1, 0), lastYaw: 0, pos: null, tv: new V3(), face: new V3(0, 0, 1) };
function enterPlanet(w, p, face) {
  P.planet = w; const up = planetUp(w, p).clone(); P.pos.copy(w.c).addScaledVector(up, surfR(w, up)); P.vel.set(0, 0, 0); P.onGround = true; P.gliding = false;
  const f = (face || new V3(1, 0, 0)).clone(); f.addScaledVector(up, -f.dot(up)); if (f.lengthSq() < .01) f.set(1, 0, 0).addScaledVector(up, -up.x); f.normalize();
  PCAM.fwd.copy(f); PCAM.face.copy(f); PCAM.up.copy(up); PCAM.lastYaw = CAM.yaw; PCAM.pos = null; PCAM.tv.set(0, 0, 0); CAM.pitch = .3;
}
function leavePlanet() {
  if (!P.planet) return; P.planet = null; camera.up.set(0, 1, 0); hero.quaternion.identity(); hero.rotation.set(0, P.yaw, 0); P.fallStart = P.pos.y;
}
function planetHero(dt) {
  const w = P.planet, up = planetUp(w, P.pos).clone();
  P.atk = 0; P.charge = 0; P.roll = 0; P.spin = 0; P.gliding = false; P.shield = false; P.swim = false; P.climb = false; if (P.aim) aimEnd(false);
  PCAM.fwd.addScaledVector(up, -PCAM.fwd.dot(up)); if (PCAM.fwd.lengthSq() < 1e-4) PCAM.fwd.copy(PCAM.face); PCAM.fwd.normalize();
  PCAM.face.addScaledVector(up, -PCAM.face.dot(up)).normalize();
  let f = 0, s = 0; if (canAct()) { if (keys.KeyW) f += 1; if (keys.KeyS) f -= 1; if (keys.KeyD) s += 1; if (keys.KeyA) s -= 1; if (isTouch) { f = -inp.joyY; s = inp.joyX; } }
  const right = _tA.crossVectors(PCAM.fwd, up), mv = _tB.copy(PCAM.fwd).multiplyScalar(f).addScaledVector(right, s); const ml = Math.min(1, mv.length()); if (ml > .01) mv.normalize().multiplyScalar(ml);
  const sprint = (keys.ShiftLeft || keys.ShiftRight || inp.sprint) && ml > .2, speed = sprint ? 9 : 6;
  PCAM.tv.addScaledVector(up, -PCAM.tv.dot(up)); PCAM.tv.lerp(_tC.copy(mv).multiplyScalar(speed), 1 - Math.exp(-(P.onGround ? 10 : 3) * dt));
  let rv = P.vel.y; rv -= 24 * dt;
  P.pos.addScaledVector(PCAM.tv, dt).addScaledVector(up, rv * dt);
  // obstacles
  for (const o of w.obs) { const op = _tC.copy(w.c).addScaledVector(o.v, surfR(w, o.v)), dv = _tD.copy(P.pos).sub(op); dv.addScaledVector(up, -dv.dot(up)); const l = dv.length(), need = o.r + .45; if (l < need && l > 1e-4) P.pos.addScaledVector(dv, (need - l) / l); }
  const dir = planetUp(w, P.pos).clone(), gr = surfR(w, dir), dist = P.pos.distanceTo(w.c);
  if (dist <= gr + (P.onGround && rv <= 0 ? .35 : 0)) { if (!P.onGround && rv < -6) { SFX.land && SFX.land(); heroOneShot('Jump_Land', .35); } P.pos.copy(w.c).addScaledVector(dir, gr); rv = 0; P.onGround = true; P.coyote = .12; }
  else { P.onGround = false; P.coyote -= dt; }
  if (ml > .1) PCAM.face.lerp(mv, 1 - Math.exp(-12 * dt)).normalize();
  P.vel.set(PCAM.tv.length(), rv, 0);
  // orientation: feet on the ground, facing where we walk
  const z = _tC.copy(PCAM.face).addScaledVector(dir, -PCAM.face.dot(dir)).normalize(), x = _tD.crossVectors(dir, z);
  _tM.makeBasis(x, dir, z); hero.quaternion.setFromRotationMatrix(_tM); hero.position.copy(P.pos);
  animateHero(dt, ml, sprint);
  // star bits and the shard
  for (const b of w.bits) if (!b.got && b.m.position.distanceTo(P.pos) < 1.7) { b.got = true; b.m.visible = false; G.gems++; SFX.gem(); spawnBurst(b.m.position.x, b.m.position.y, b.m.position.z, b.m.material.color.getHex(), 10, 4, .08); }
  if (!G.stars[w.id] && !G.cine && w.shardP.distanceTo(P.pos) < 2.2) shardGet(w);
}
function planetCam(dt) {
  const w = P.planet, up = planetUp(w, P.pos);
  const dy = CAM.yaw - PCAM.lastYaw; PCAM.lastYaw = CAM.yaw; if (dy) PCAM.fwd.applyAxisAngle(up, dy);
  PCAM.up.lerp(up, 1 - Math.exp(-6 * dt)).normalize();
  const pit = clamp(CAM.pitch, -.2, 1.2), dist = CAM.d + 1, tgt = _tA.copy(P.pos).addScaledVector(up, 1.5);
  const want = _tB.copy(tgt).addScaledVector(PCAM.fwd, -Math.cos(pit) * dist).addScaledVector(up, Math.sin(pit) * dist);
  const wd = want.distanceTo(w.c), wr = surfR(w, _tC.copy(want).sub(w.c).normalize()) + .6; if (wd < wr) want.copy(w.c).addScaledVector(_tC, wr);
  if (!PCAM.pos) PCAM.pos = want.clone(); PCAM.pos.lerp(want, 1 - Math.exp(-10 * dt));
  camera.position.copy(PCAM.pos); camera.up.copy(PCAM.up); camera.lookAt(tgt); setFov(lerp(camera.fov, cfg.fov || 60, 1 - Math.exp(-6 * dt)));
}

/* ---------- cutscenes ---------- */
async function cineShots(shots) {
  G.cine = true; document.body.classList.add('cine'); const t0 = G.time0; let i = 0, ts = 0;
  G.cineCam = dt => { const e = G.time0 - t0; while (i < shots.length - 1 && e > ts + shots[i].d) { ts += shots[i].d; i++; } const sh = shots[i], k = clamp((e - ts) / sh.d, 0, 1); sh.f(k, dt); };
  for (const sh of shots) await untilGame(sh.d);
}
function endCine() { G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); if (!P.planet) camera.up.set(0, 1, 0); tryLock(true); }
async function orreryIntro() {
  const X = ORRERY.x, Y = ORRERY.y, Z = ORRERY.z, H = SPACE.heart.position, m0 = WORLDS[0];
  await cineShots([
    { d: 3.6, f: k => { const a = -.6 + k * .9; camera.position.set(X + Math.cos(a) * (110 - k * 25), Y + 46 - k * 18, Z + Math.sin(a) * (110 - k * 25)); camera.lookAt(X, Y - 6, Z); } },
    { d: 2.8, f: k => { const a = 1 + k * .8; camera.position.set(H.x + Math.cos(a) * 9, H.y - 1 + k * 2, H.z + Math.sin(a) * 9); camera.lookAt(H.x, H.y, H.z); } },
    { d: 3.2, f: k => { const p = _tA.set(X + 22, Y + 4, Z - 6); camera.position.copy(p).lerp(_tB.set(X + 30, Y + 3, Z - 2), k); camera.lookAt(_tC.copy(m0.c).lerp(_tD.set(m0.dock.x, Y + 2, m0.dock.z), .6 - k * .3)); } },
  ]);
  const kp = KEEPER.g.position; G.cineCam = () => { camera.position.set(kp.x + 3.4, Y + 2.2, kp.z + 3.4); camera.lookAt(kp.x, Y + 1.5, kp.z); };
  await say('Sela, the Star-Keeper', ['Well now. Nobody has ridden the Starwell in a hundred years.', 'This is the Orrery. We star-keepers once tended every ember that drifted over your world from up here.',
    'Three small worlds wander close to us. Each one hides a Star Shard, fallen from the Heartlight when the Veil grew thin.', 'Take the launch stars on the docks. You can walk all the way around those little worlds, so mind which way is down.',
    'Bring the three shards back and the Heartlight will burn whole again.']);
  endCine();
}
async function planetIntro(w) {
  const up = w.land.clone(), side = _tA.crossVectors(up, UP_Y).normalize().clone();
  await cineShots([{ d: 3.4, f: k => { const a = k * 1.2, dir = side.clone().applyAxisAngle(up, a).multiplyScalar(Math.cos(.6)).addScaledVector(up, Math.sin(.6));
    camera.up.copy(up); camera.position.copy(w.c).addScaledVector(dir.normalize(), w.r * (3.2 - k * .9)); camera.lookAt(w.c); } }]);
  toast('A Star Shard glows somewhere on the far side'); endCine();
}
async function shardGet(w) {
  G.stars[w.id] = 1; const up = planetUp(w, P.pos).clone(), sh = w.shard, from = sh.position.clone(), t0 = G.time0, side = _tA.copy(PCAM.face).cross(up).normalize().clone();
  G.cine = true; document.body.classList.add('cine'); SFX.get && SFX.get(); heroOneShot('Cheer', 2.2);
  G.cineCam = dt => { const e = G.time0 - t0, k = Math.min(1, e / 1.8); sh.position.lerpVectors(from, _tB.copy(P.pos).addScaledVector(up, 2.4), easeIO(Math.min(1, e / .9))); sh.userData.boost = 6;
    camera.up.copy(up); camera.position.copy(P.pos).addScaledVector(up, 2.2 + k).addScaledVector(side, 5 - k * 1.5).addScaledVector(PCAM.face, 4); camera.lookAt(_tC.copy(P.pos).addScaledVector(up, 1.6));
    if (Math.random() < .6) PART.spawn({ x: sh.position.x, y: sh.position.y, z: sh.position.z, vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(-2, 2), life: .6, size: .1, col: w.star, grav: 0 }); };
  await untilGame(2); sh.visible = false; w.beam.visible = false; shock(_tB.copy(P.pos).addScaledVector(up, 1.5), 12);
  const n = WORLDS.filter(x => G.stars[x.id]).length;
  await showGet('shard', 'Star Shard', `${n}/3 found. Bring it home to the Orrery's Heartlight.`);
  endCine(); saveGame();
}
async function lightHeart(w) {
  G.rewards['lit_' + w.id] = 1; const H = SPACE.heart.position, t0 = G.time0;
  await cineShots([{ d: 2.6, f: k => { const a = k * .9 + w.a; camera.position.set(H.x + Math.cos(a) * 12, H.y + 1 - k * 2, H.z + Math.sin(a) * 12); camera.lookAt(H); if (k > .5 && !SPACE.lit) { SPACE.lit = 1; shock(H, 18); SFX.crystal(); } } }]);
  SPACE.lit = 0; const n = WORLDS.filter(x => G.rewards['lit_' + x.id]).length; banner('The Heartlight grows', n + ' of 3 shards returned', 2.6); endCine();
}
async function keeperTalk() {
  const n = WORLDS.filter(x => G.stars[x.id]).length;
  if (n >= 3 && !G.rewards.stars3) { G.rewards.stars3 = 1; await say('Sela, the Star-Keeper', ['All three shards. Look at it burn!', 'The Heartlight remembers you now. Take a little of its warmth with you.']); P.maxHp += 4; P.hp = P.maxHp; await showGet('heart', 'Heart Container', 'The Heartlight\'s gift. You gain one more heart.'); saveGame(); return; }
  if (n >= 3) { await say('Sela, the Star-Keeper', ['The Orrery has not been this bright since I was an apprentice. Come up and visit whenever you like.']); return; }
  const left = WORLDS.filter(x => !G.stars[x.id]).map(x => x.name).join(' and ');
  await say('Sela, the Star-Keeper', [n ? `${n} of 3 shards. ${left} still keep${n === 2 ? 's' : ''} theirs.` : 'The launch stars on the docks will carry you to the wandering worlds.', 'Each shard sits on the far side of its world. Walk all the way round; you cannot fall off.']);
}

/* ---------- Sela, and the Emberlings that drift around the deck ---------- */
HUMAN.keeper = { outfit: 'h_peasant_f', parts: ['h_head_f', 'hair_long'], tint: 0x8a96d8 };
const KEEPER = makeNPC({ robe: 0x34407a, hair: 0xe6e6f2, staff: 1, skin: 0xd9b08c });
{ const a = Math.PI / 4 - .55; KEEPER.g.position.set(ORRERY.x + Math.cos(a) * 8.5, ORRERY.y, ORRERY.z + Math.sin(a) * 8.5); KEEPER.g.rotation.y = Math.atan2(Math.cos(Math.PI / 4) - Math.cos(a), Math.sin(Math.PI / 4) - Math.sin(a)); KEEPER.baseYaw = KEEPER.g.rotation.y;
  scene.add(KEEPER.g); addCol(KEEPER.g.position.x, KEEPER.g.position.z, .5, ORRERY.y + 2); NPCS.keeper = KEEPER;
  addInter({ x: KEEPER.g.position.x, z: KEEPER.g.position.z, y: ORRERY.y + 1, r: 2.6, label: () => 'Talk to Sela', act: keeperTalk }); }
const EMBERLINGS = [];
for (let i = 0; i < 7; i++) { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: [0xff9a40, 0x9fe0ff, 0xffa0d8][i % 3], transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.scale.setScalar(1.6);
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0x2a1a10 })); eye.position.set(s * .08, .04, .19); core.add(eye); }
  g.add(core, glow); scene.add(g); EMBERLINGS.push({ g, a: i / 7 * TAU, r: 6 + (i % 3) * 4.5, h: 2 + (i % 4) * .8, sp: .25 + (i % 3) * .1, ph: i * 1.3 }); }

/* ---------- per frame ---------- */
function updateTravel(dt) {
  const t = G.time0; updateShock(dt);
  for (const s of SPACE.stars) if (s.userData.boost > 1) s.userData.boost = Math.max(1, s.userData.boost - dt * 2);
  if (ORB.on) {
    for (const e of EMBERLINGS) { const a = e.a + t * e.sp, p = e.g.position; p.set(ORRERY.x + Math.cos(a) * e.r, ORRERY.y + e.h + Math.sin(t * 1.7 + e.ph) * .5, ORRERY.z + Math.sin(a) * e.r); e.g.rotation.y = -a; e.g.children[1].material.opacity = .6 + Math.sin(t * 6 + e.ph) * .2;
      if (Math.random() < dt * 3) PART.spawn({ x: p.x, y: p.y, z: p.z, vx: 0, vy: rand(.3, .9), vz: 0, life: .7, size: .05, col: 0xffb060, grav: 0 }); }
    for (const w of WORLDS) { w.body.rotation.y = 0; for (const b of w.bits) if (!b.got) { b.m.rotation.y += dt * 2; b.m.rotation.x += dt; }
      const got = !!G.stars[w.id]; w.shard.visible = !got || G.cine && w.shard.visible; w.beam.visible = !got; if (!got) animStar(w.shard, t); }
    // the Heartlight grows with every shard brought home
    const lit = WORLDS.filter(x => G.rewards['lit_' + x.id]).length; SPACE.heart.material.color.setHSL(.08 - lit * .012, 1, .6 + lit * .05); SPACE.heart.children[0].scale.setScalar(11 + lit * 5 + Math.sin(t * 2) * .6);
  }
  if (!keeperUp && ASSET.ready && ASSET.human) { keeperUp = true; const m = buildHuman(HUMAN.keeper); if (m) { KEEPER.g.children.forEach(c => c.visible = false); m.scale.setScalar(.92); KEEPER.g.add(m); KEEPER.anim = new Animator(m, humanLib()); KEEPER.anim.play('Idle'); KEEPER.headBone = m.userData.bones.Head; KEEPER.model = m; m.traverse(c => c.layers.set(1)); } }
  // a save made on one of the little worlds: stand on it again
  if (!P.planet && !SPACE.ride && !G.cine && G.started) for (const w of WORLDS) if (P.pos.distanceTo(w.c) < w.r + 30) { setOrb(true); enterPlanet(w, P.pos, null); break; }
  if (!G.known.isle && Math.hypot(P.pos.x - ISLE.x, P.pos.z - ISLE.z) < ISLE.r) { G.known.isle = true; toast('Starfall Isle added to the map'); }
}

/* ---------- Starfall Isle on the map ---------- */
const ISLE_MAP = { x0: ISLE.x - 330, z0: ISLE.z - 330, S: 660, cv: null };
function isleMap() {
  if (ISLE_MAP.cv) return ISLE_MAP.cv; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, s = ISLE_MAP.S / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const wx = ISLE_MAP.x0 + (i + .5) * s, wz = ISLE_MAP.z0 + (j + .5) * s, h = groundH(wx, wz), o = (j * N + i) * 4;
    if (h < 0) { const k = clamp(-h / 14, 0, 1); d[o] = lerp(132, 52, k); d[o + 1] = lerp(186, 104, k); d[o + 2] = lerp(190, 138, k); d[o + 3] = k < .12 ? 255 : 0; if (h > -1.2) { d[o] = 232; d[o + 1] = 240; d[o + 2] = 232; } continue; }
    groundColor(wx, wz, h, groundN(wx, wz).y, _wc); const sh = clamp(.85 + (groundH(wx - s, wz - s) - groundH(wx + s, wz + s)) * .05, .6, 1.2);
    d[o] = clamp(_wc.r * 255 * sh * .9 + 20, 0, 255); d[o + 1] = clamp(_wc.g * 255 * sh * .9 + 18, 0, 255); d[o + 2] = clamp(_wc.b * 255 * sh * .9 + 14, 0, 255); d[o + 3] = 255; }
  x.putImageData(img, 0, 0); const b = ISLE.bridge;
  if (b) { x.strokeStyle = 'rgba(236,222,186,.95)'; x.lineWidth = 3; x.beginPath(); x.moveTo((b.x0 - ISLE_MAP.x0) / s, (b.z0 - ISLE_MAP.z0) / s); x.lineTo((b.x1 - ISLE_MAP.x0) / s, (b.z1 - ISLE_MAP.z0) / s); x.stroke(); }
  return ISLE_MAP.cv = c;
}
function drawIsleMini(ctx, W, sc) {
  if (Math.hypot(P.pos.x - ISLE.x, P.pos.z - ISLE.z) > ISLE.r + 260) return;
  ctx.drawImage(isleMap(), W / 2 + (ISLE_MAP.x0 - P.pos.x) * sc, W / 2 + (ISLE_MAP.z0 - P.pos.z) * sc, ISLE_MAP.S * sc, ISLE_MAP.S * sc);
  const x = W / 2 + (ISLE.x - P.pos.x) * sc, y = W / 2 + (ISLE.z - P.pos.z) * sc; if (Math.hypot(x - W / 2, y - W / 2) < W / 2 - 4) drawStarIcon(ctx, x, y, 8);
}
function drawStarIcon(c, x, y, s) { c.save(); c.translate(x, y); c.fillStyle = '#ffd23a'; c.strokeStyle = '#14110d'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? s * .45 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
const ISLE_INSET = { x: 0, y: 0, s: 0 };
function drawIsleInset(ctx, W) {
  const s = Math.round(W * .27), x = W - s - 22, y = Math.round(W * .36); Object.assign(ISLE_INSET, { x, y, s });
  ctx.save(); ctx.fillStyle = '#6f98a6'; ctx.fillRect(x, y, s, s); ctx.drawImage(isleMap(), x, y, s, s);
  if (!G.known.isle) { ctx.fillStyle = 'rgba(40,34,26,.55)'; ctx.fillRect(x, y, s, s); }
  ctx.strokeStyle = 'rgba(60,40,20,.9)'; ctx.lineWidth = 4; ctx.strokeRect(x, y, s, s); ctx.strokeStyle = 'rgba(233,196,106,.85)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 5, y + 5, s - 10, s - 10);
  ctx.font = '800 17px "Alegreya SC",serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(246,238,216,.9)'; ctx.lineWidth = 5; ctx.strokeText('STARFALL ISLE', x + s / 2, y + 26); ctx.fillStyle = 'rgba(52,36,22,.95)'; ctx.fillText('STARFALL ISLE', x + s / 2, y + 26);
  ctx.font = '600 13px "Alegreya Sans",sans-serif'; const sub = G.known.isle ? 'Click to travel here' : 'Far to the east · unexplored'; ctx.strokeText(sub, x + s / 2, y + s - 12); ctx.fillText(sub, x + s / 2, y + s - 12);
  const k = s / ISLE_MAP.S, toI = (wx, wz) => [x + (wx - ISLE_MAP.x0) * k, y + (wz - ISLE_MAP.z0) * k];
  if (G.known.isle) { const [sx, sy] = toI(ISLE.x, ISLE.z); drawStarIcon(ctx, sx, sy, 12); }
  if (Math.hypot(P.pos.x - ISLE.x, P.pos.z - ISLE.z) < ISLE_MAP.S / 2 && !ORB.on) { const [px, py] = toI(P.pos.x, P.pos.z); ctx.translate(px, py); ctx.rotate(-P.yaw + Math.PI); ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#14110d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  // a dotted sea route from the coast to the inset
  ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(60,40,20,.55)'; ctx.lineWidth = 2; ctx.beginPath(); const [bx, by] = w2m(HALF - 20, ISLE.z * .6, W); ctx.moveTo(bx - 40, by); ctx.lineTo(x, y + s / 2); ctx.stroke(); ctx.restore();
}
function isleInsetHit(cx, cy) { const I = ISLE_INSET; return cx > I.x && cx < I.x + I.s && cy > I.y && cy < I.y + I.s; }

/* everything built in this file and the Orrery belongs to space: only the space camera (layer 1) sees it */
(function starLayers() {
  for (const o of scene.children) { if (PRE_ORB.has(o) || o === GREAT_STAR || o === greatBeam) continue; o.userData.sp = true; o.traverse(c => c.layers.set(1)); }
  SHOCK.traverse(c => c.layers.enable(0));
})();
