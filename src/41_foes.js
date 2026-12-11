
/* ---------- v1.10 foes: ground warnings, damage numbers, elites ---------- */
// Ground warnings: a circle (or a lane) that fills up while a heavy attack winds up, so every big hit can be read and dodged.
const TELE = [];
const teleRingGeo = new THREE.RingGeometry(.9, 1, 56).rotateX(-Math.PI / 2), teleDiscGeo = new THREE.CircleGeometry(1, 44).rotateX(-Math.PI / 2);
const teleLaneGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);
function teleMat(col, op) { return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, depthTest: false, toneMapped: false, fog: false }); } // drawn over grass so a warning is never hidden
function teleY(x, z, y) { return (y !== undefined ? y : getFloor(x, z)) + .07; }
// circle warning of radius r that fills in t seconds, then calls o.done(); o.col, o.y
function tele(x, z, r, t, o = {}) {
  const col = o.col || 0xff6a2a, g = new THREE.Group(); g.position.set(x, teleY(x, z, o.y), z);
  const base = new THREE.Mesh(teleDiscGeo, teleMat(col, .14)), fill = new THREE.Mesh(teleDiscGeo, teleMat(col, .3)), ring = new THREE.Mesh(teleRingGeo, teleMat(col, .95));
  base.scale.setScalar(r); ring.scale.setScalar(r); fill.scale.setScalar(.01); for (const m of [base, fill, ring]) { m.renderOrder = 3; g.add(m); }
  scene.add(g); const T = { g, base, fill, ring, r, t, k: 0, done: o.done }; TELE.push(T); return T;
}
// lane warning from (x,z) along yaw, len long and w wide
function teleLane(x, z, yaw, len, w, t, o = {}) {
  const col = o.col || 0xff6a2a, g = new THREE.Group(); g.position.set(x, teleY(x, z, o.y), z); g.rotation.y = yaw;
  const base = new THREE.Mesh(teleLaneGeo, teleMat(col, .12)), fill = new THREE.Mesh(teleLaneGeo, teleMat(col, .3));
  base.scale.set(w, 1, len); fill.scale.set(w, 1, .01); base.renderOrder = fill.renderOrder = 3; g.add(base, fill);
  scene.add(g); const T = { g, base, fill, lane: len, w, t, k: 0, done: o.done }; TELE.push(T); return T;
}
function dropTele(T) { const i = TELE.indexOf(T); if (i < 0) return; TELE.splice(i, 1); scene.remove(T.g); T.g.children.forEach(m => m.material.dispose()); }
function clearTele() { while (TELE.length) dropTele(TELE[0]); }
function updateTele(dt) {
  for (let i = TELE.length - 1; i >= 0; i--) {
    const T = TELE[i]; T.k += dt / T.t; const k = Math.min(1, T.k);
    if (T.lane) T.fill.scale.z = Math.max(.01, T.lane * k); else T.fill.scale.setScalar(Math.max(.01, T.r * k));
    if (T.ring) T.ring.material.opacity = .55 + .45 * Math.abs(Math.sin(G.time0 * (8 + k * 14)));
    T.fill.material.opacity = .22 + k * .3;
    if (T.k >= 1) { dropTele(T); if (T.done) T.done(); }
  }
}

// Damage numbers: small floating sprites, textures cached per text and colour
const DMGN = [], _dnTex = new Map(), _dnv = new V3();
function dnTex(txt, col) {
  const key = txt + col; if (_dnTex.has(key)) return _dnTex.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.font = `700 ${txt.length > 4 ? 46 : 60}px 'Alegreya SC', Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 10; x.strokeStyle = 'rgba(20,12,8,.92)'; x.lineJoin = 'round'; x.strokeText(txt, 128, 50); x.fillStyle = col; x.fillText(txt, 128, 50);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; _dnTex.set(key, t); return t;
}
function dmgNum(x, y, z, n, o = {}) {
  if (cfg.dmgNums === false) return;
  const txt = o.txt || (Math.round(n * 10) / 10).toString(), col = o.col || (o.crit ? '#ffd24a' : o.hero ? '#ff6a5a' : '#ffffff');
  if (DMGN.length > 28) { const old = DMGN.shift(); scene.remove(old.s); old.s.material.dispose(); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dnTex(txt, col), transparent: true, depthTest: false, toneMapped: false, fog: false }));
  const near = DMGN.filter(D => D.t < .5 && D.s.position.distanceToSquared(_dnv.set(x, y, z)) < 4).length;
  s.renderOrder = 999; s.position.set(x + rand(-.7, .7), y + near * .45, z + rand(-.7, .7)); scene.add(s);
  DMGN.push({ s, t: 0, vy: 2.6, sz: (o.crit ? 1.35 : 1) * (o.small ? .75 : 1) * (txt.length > 4 ? 1.25 : 1) });
}
function updateDmgNums(dt) {
  for (let i = DMGN.length - 1; i >= 0; i--) {
    const D = DMGN[i]; D.t += dt; D.s.position.y += D.vy * dt; D.vy *= Math.exp(-3 * dt);
    const pop = D.t < .12 ? 1 + (1 - D.t / .12) * .6 : 1, sc = D.sz * pop * (.7 + Math.min(1, camera.position.distanceTo(D.s.position) / 12) * .5);
    D.s.scale.set(1.5 * sc, .56 * sc, 1); D.s.material.opacity = 1 - smooth(.55, .95, D.t);
    if (D.t > .95) { scene.remove(D.s); D.s.material.dispose(); DMGN.splice(i, 1); }
  }
}

// Elites: rarer, tougher versions of the Hollow with a golden glow and better loot
const eliteRingMat = new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: .5, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false });
const hpEliteMat = new THREE.SpriteMaterial({ color: 0xffb52e, depthTest: false });
function makeElite(e) {
  e.elite = true; e.maxHp = e.hp = Math.ceil(e.T.hp * 1.8); e.bs *= 1.12; e.g.scale.setScalar(e.bs);
  const ring = new THREE.Mesh(teleRingGeo, eliteRingMat); ring.scale.setScalar(e.r * 1.15 / e.bs); ring.position.y = .06; ring.renderOrder = 2; e.g.add(ring); e.eliteRing = ring;
  e.hpFg.material = hpEliteMat;
}
function eliteFx(e, dt) {
  if (!e.elite) return;
  e.eliteRing.rotation.y += dt * 1.5; e.eliteRing.material.opacity = .35 + Math.sin(G.time0 * 3) * .12;
  if (Math.random() < dt * 14) PART.spawn({ x: e.x + rand(-.5, .5) * e.r, y: e.y + rand(.3, e.h), z: e.z + rand(-.5, .5) * e.r, vx: rand(-.2, .2), vy: rand(.8, 1.6), vz: rand(-.2, .2), life: rand(.6, 1), size: .09, col: Math.random() < .5 ? 0xffc040 : 0xff8a20, grav: 0 });
}
const ELITE_LOOT = ['bone_axe', 'axe_wood', 'rusty_blade', 'claymore', 'axe_great'];
function eliteLoot(e) {
  dropPickup(e.x, e.y + 1, e.z, 'gem', 20); dropPickup(e.x, e.y + 1, e.z, 'arrow', randi(5, 9));
  if (Math.random() < .45 && typeof dropItem === 'function') { const id = ELITE_LOOT[Math.min(ELITE_LOOT.length - 1, Math.floor(Math.random() * (e.type === 'brute' ? 5 : 3.4)))]; if (ITEMS[id]) dropItem(id, e.x + rand(-1, 1), e.z + rand(-1, 1)); }
}
function eDmg(e) { return e.T.dmg + (e.elite ? 2 : 0); }
