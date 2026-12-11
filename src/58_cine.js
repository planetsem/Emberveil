
/* =====================================================================
   Cutscenes (v1.10): one small player for camera shots, and every
   story moment as its own function so the admin menu can replay them.
   A shot is { d: seconds, cam(k, t), text?, start?(), end?(), tick?(dt) }.
   Esc or Enter (or the Skip button) skips; holding Space speeds up.
   ===================================================================== */
const CINE = { on: false, skip: false, test: false };
const cEase = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
function camAt(px, py, pz, tx, ty, tz) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); }
addEventListener('keydown', e => { if (CINE.on && (e.code === 'Escape' || e.code === 'Enter')) { CINE.skip = true; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
async function cinePlay(shots, o = {}) {
  if (CINE.on) return false; CINE.on = true; CINE.skip = false;
  G.cine = true; document.body.classList.add('cine', 'cinebar'); if (P.lock) setLock(null); if (P.aim) aimEnd(false);
  const sk = $('#skip'); sk.classList.remove('hidden'); sk.onclick = () => CINE.skip = true;
  const p = $('#story p');
  for (const s of shots) {
    if (s.start) s.start();
    if (CINE.skip) { if (s.end) s.end(); continue; }
    const t0 = G.time0; let done = false;
    G.cineCam = dt => { const t = G.time0 - t0, k = Math.min(1, t / s.d); if (s.tick) s.tick(dt || .016); s.cam(cEase(k), k, t); if (t >= s.d) done = true; };
    G.cineCam(0);
    if (s.text) { p.textContent = s.text; p.classList.add('on'); }
    while (!done && !CINE.skip) await wait(40);
    if (s.text) p.classList.remove('on');
    if (s.end) s.end();
  }
  sk.classList.add('hidden'); p.classList.remove('on'); document.body.classList.remove('cinebar');
  if (!o.hold) cineRelease();
  CINE.on = false; return true;
}
function cineRelease() { G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); }

// a bright ball of light with a soft halo (the shard's spark, the Ember's return)
function glowBall(col, r) {
  const g = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, fog: false }));
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); h.scale.setScalar(r * 9); g.add(h);
  g.free = () => { g.geometry.dispose(); g.material.dispose(); h.material.dispose(); }; return g;
}
/* ---------- the opening ---------- */
async function cineOpening(o = {}) {
  const path = u => { camera.position.set(Math.sin(u * 1.3 + 2) * 160, 75 - u * 30, -80 + Math.cos(u * 1.3 + 2) * 160 + u * 200); camera.lookAt(0, 30 - u * 10, -80 + u * 300); };
  const lines = ['For a thousand years, the Ember burned above the wilds.', 'Then something hollow climbed the Spire, and the light began to fade.', 'In the village of Meadowrest, a traveler wakes.'];
  const N = lines.length + 1;
  const shots = lines.map((text, i) => ({ d: 5, text, cam: (e, k) => path((i + k) / N * 1.4) }));
  // a last look down at the village before the hero wakes
  shots.push({ d: 4, cam: (e) => camAt(VILLAGE.x + 60 - e * 30, 34 - e * 14, VILLAGE.z + 70 - e * 25, VILLAGE.x, 4, VILLAGE.z) });
  return cinePlay(shots, o);
}

/* ---------- a tower wakes ---------- */
const revealRing = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
revealRing.visible = false; scene.add(revealRing);
async function cineTower(t) {
  const top = t.top, beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 220, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false }));
  beam.position.set(t.x, top + 112, t.z);
  const old = t.crystal.material.color.getHex();
  return cinePlay([
    { d: 2.4, start: () => { t.crystal.material.color.setHex(0x6fe8ff); scene.add(beam); SFX.reveal(); },
      tick: () => { beam.material.opacity = Math.min(.55, beam.material.opacity + .02); if (Math.random() < .5) spawnBurst(t.x, top + 2, t.z, 0x9ff0ff, 2, 5, .12, { grav: -2 }); },
      cam: (e) => { const a = .8 + e * 1.6, r = 16 - e * 4; camAt(t.x + Math.sin(a) * r, top - 6 + e * 10, t.z + Math.cos(a) * r, t.x, top + 1 + e * 4, t.z); } },
    { d: 3.4, start: () => { revealRing.visible = true; revealRing.position.set(t.x, top - 20, t.z); },
      tick: () => {}, end: () => { revealRing.visible = false; },
      cam: (e, k) => { revealRing.scale.setScalar(10 + k * 330); revealRing.material.opacity = (1 - k) * .9; beam.material.opacity = .55 * (1 - k * .6);
        const a = 2.4 + e * .5; camAt(t.x + Math.sin(a) * (30 + e * 60), top + 18 + e * 70, t.z + Math.cos(a) * (30 + e * 60), t.x, top - e * 10, t.z); } },
  ]).then(r => { scene.remove(beam); beam.geometry.dispose(); beam.material.dispose(); if (CINE.test && !G.towers[t.id]) t.crystal.material.color.setHex(old); return r; });
}

/* ---------- an Ember Shard flies to the Spire ---------- */
function spirePos(v = new V3()) { return v.copy(emberFlame.position); }
async function cineShard(s) {
  const spark = glowBall(0xffc070, .6);
  const from = new V3(s.x, s.y + 2.4, s.z), to = spirePos(), mid = from.clone().lerp(to, .5); mid.y += 60;
  const at = new V3(), wasVis = s.orb.visible;
  return cinePlay([
    { d: 2.2, start: () => { s.orb.visible = true; s.orb.position.set(s.x, s.y + 2.4, s.z); SFX.shrine(); },
      tick: () => { if (Math.random() < .6) spawnBurst(s.orb.position.x, s.orb.position.y, s.orb.position.z, 0xffc070, 1, 2, .1, { grav: -1 }); },
      cam: (e, k) => { s.orb.position.y = s.y + 2.4 + e * 2.2; const a = e * 1.4; camAt(s.x + Math.sin(a) * 4.2, s.y + 1.9 + e * .8, s.z + Math.cos(a) * 4.2, s.x, s.y + 2.8 + e * 1.8, s.z); } },
    { d: 3.2, start: () => { s.orb.visible = false; spark.position.copy(from); spark.position.y += 2.2; scene.add(spark); SFX.reveal(); },
      tick: () => { PART.spawn({ x: spark.position.x, y: spark.position.y, z: spark.position.z, vx: rand(-.5, .5), vy: rand(-.5, .5), vz: rand(-.5, .5), life: .9, size: .3, col: 0xffb050, grav: 0 }); },
      cam: (e, k) => { const u = cEase(k), a = 1 - u; at.set(a * a * from.x + 2 * a * u * mid.x + u * u * to.x, a * a * (from.y + 2.2) + 2 * a * u * mid.y + u * u * to.y, a * a * from.z + 2 * a * u * mid.z + u * u * to.z); spark.position.copy(at);
        const back = from.clone().sub(to).setY(0).normalize(); camAt(from.x + back.x * 14, from.y + 5 + e * 22, from.z + back.z * 14, at.x, at.y, at.z); } },
    { d: 1.6, start: () => { spawnBurst(to.x, to.y, to.z, 0xffd080, 40, 14, .25, { grav: -1 }); SFX.get(); },
      cam: (e) => { const a = 2.6 + e * .3; camAt(to.x + Math.sin(a) * 120, to.y + 5 + e * 8, to.z + Math.cos(a) * 120, to.x, to.y - 12, to.z); } },
  ]).then(r => { scene.remove(spark); spark.free(); if (CINE.test) s.orb.visible = wasVis; return r; });
}

/* ---------- the barrier weakens (all four shards) ---------- */
async function cineBarrier() {
  const a0 = barrierMat.uniforms.a.value;
  return cinePlay([
    { d: 3.4, text: 'Four shards burn as one. Around the Ember Spire, the barrier falters.', tick: () => { barrierMat.uniforms.a.value = 1.2 + Math.sin(G.time0 * 14) * .6; },
      cam: (e) => { const a = -.6 + e * .8; camAt(ARENA.x + Math.sin(a) * 75, ARENA.y + 30 - e * 12, ARENA.z + Math.cos(a) * 75, ARENA.x, ARENA.y + 14, ARENA.z); } },
    { d: 2.6, tick: () => { barrierMat.uniforms.a.value = 1 + Math.sin(G.time0 * 30) * .9; if (Math.random() < .3) spawnBurst(ARENA.x + rand(-30, 30), ARENA.y + rand(2, 25), ARENA.z + rand(-30, 30), 0xff9a50, 3, 4, .15); },
      cam: (e) => { camAt(ARENA.x + 20 - e * 8, ARENA.y + 3 + e * 2, ARENA.z + 44 - e * 10, ARENA.x, ARENA.y + 8 + e * 10, ARENA.z - 10); } },
  ]).then(r => { barrierMat.uniforms.a.value = a0; return r; });
}

/* ---------- the Warden awakens ---------- */
async function cineWarden(o = {}) {
  const shots = [
    { d: 2.6, tick: () => { if (Math.random() < .6) spawnBurst(ARENA.x + rand(-12, 12), ARENA.y + rand(6, 16), ARENA.z - 14 + rand(-12, 12), 0x3a3038, 1, 1, .18, { grav: .4 }); },
      cam: (e) => { const a = e * 1.0; camAt(ARENA.x + Math.sin(a) * 30, ARENA.y + 8 + e * 3, ARENA.z + 28 - e * 6, ARENA.x, ARENA.y + 4, ARENA.z - 14); } },
    { d: 3.4, start: () => { if (!BOSS) spawnBoss(); SFX.boom(); CAM.shake = .5; spawnBurst(ARENA.x, ARENA.y + .5, ARENA.z - 14, 0x6a5a4a, 40, 8, .25); },
      tick: dt => { if (BOSS && BOSS.state === 'intro') updateBoss(BOSS, dt); },
      cam: (e) => { camAt(ARENA.x + 6 - e * 3, ARENA.y + 1.2 + e * 1.5, ARENA.z - 3 - e * 1, ARENA.x, ARENA.y + 4 + e * 3, ARENA.z - 14); } },
    { d: 2.8, start: () => banner('The Hollow Warden', 'Thief of the Ember', 3.5),
      tick: dt => { if (BOSS && BOSS.state === 'intro') updateBoss(BOSS, dt); },
      cam: (e) => { const a = 2.6 - e * .7; camAt(ARENA.x + Math.sin(a) * 16, ARENA.y + 3 + e * 4, ARENA.z - 14 + Math.cos(a) * 16, ARENA.x, ARENA.y + 6, ARENA.z - 14); } },
  ];
  return cinePlay(shots, o);
}

/* ---------- the Warden changes phase (in the fight) ---------- */
function cineWardenPhase(e, ph) {
  const back = Math.atan2(P.pos.x - e.x, P.pos.z - e.z);
  return cinePlay([{ d: 1.9, tick: dt => { if (BOSS === e && e.alive) updateBoss(e, dt); },
    cam: (k) => { const a = back + .9 - k * .5, r = 14 - k * 4; camAt(e.x + Math.sin(a) * r, e.y + 2 + k * 2, e.z + Math.cos(a) * r, e.x, e.y + 5.5, e.z); } }]);
}

/* ---------- the Ember burns again ---------- */
async function cineVictory(x, z) {
  const y0 = groundH(x, z), to = spirePos(), spark = glowBall(0xffd080, .8);
  const oldCol = emberFlame.material.color.getHex(), oldWarm = G.warm;
  return cinePlay([
    { d: 2.6, start: () => { spark.position.set(x, y0 + 2, z); scene.add(spark); },
      tick: () => { if (Math.random() < .8) PART.spawn({ x: spark.position.x, y: spark.position.y, z: spark.position.z, vx: rand(-.6, .6), vy: rand(-.4, .8), vz: rand(-.6, .6), life: 1, size: .3, col: 0xffb050, grav: 0 }); },
      cam: (e) => { spark.position.y = y0 + 2 + e * 6; camAt(x + 9, y0 + 3 + e * 3, z + 9, x, y0 + 2 + e * 6, z); } },
    { d: 3, tick: () => { PART.spawn({ x: spark.position.x, y: spark.position.y, z: spark.position.z, vx: rand(-.6, .6), vy: rand(-.6, .6), vz: rand(-.6, .6), life: 1.2, size: .35, col: 0xffb050, grav: 0 }); },
      cam: (e, k) => { spark.position.set(lerp(x, to.x, cEase(k)), lerp(y0 + 8, to.y, cEase(k)), lerp(z, to.z, cEase(k))); camAt(x + 14, y0 + 6 + e * 30, z + 18, spark.position.x, spark.position.y, spark.position.z); },
      end: () => { scene.remove(spark); emberFlame.material.color.setHex(0xffa040); spawnBurst(to.x, to.y, to.z, 0xffd080, 80, 18, .25, { grav: -1 }); SFX.get(); CAM.shake = .4; } },
    { d: 4.2, text: 'The Ember burns again, and warmth returns to the valley.', start: () => { G.warm = 1; },
      cam: (e) => { const a = 2.2 + e * .5; camAt(to.x + Math.sin(a) * 140, to.y + 10 + e * 25, to.z + Math.cos(a) * 140, to.x, to.y - 20, to.z); } },
  ]).then(r => { scene.remove(spark); spark.free(); if (CINE.test && !G.bossDone) { emberFlame.material.color.setHex(oldCol); G.warm = oldWarm; } return r; });
}

/* ---------- admin: replay any cutscene ---------- */
const CINE_LIST = [
  { n: 'Opening', go: () => cineOpening() },
  { n: 'Tower awakens', at: () => TOWERS[0], go: () => cineTower(TOWERS[0]) },
  { n: 'Ember Shard', at: () => SHRINES[0], go: () => cineShard(SHRINES[0]) },
  { n: 'The barrier falters', at: () => ({ x: ARENA.x, z: ARENA.z + 45 }), go: () => cineBarrier() },
  { n: 'The Warden awakens', at: () => ({ x: ARENA.x, z: ARENA.z + 10 }), boss: true, go: () => cineWarden() },
  { n: 'Warden: phase two', at: () => ({ x: ARENA.x, z: ARENA.z + 10 }), boss: 2, go: () => cineWardenPhase(BOSS, 2) },
  { n: 'Warden: the blade burns', at: () => ({ x: ARENA.x, z: ARENA.z + 10 }), boss: 3, go: () => cineWardenPhase(BOSS, 3) },
  { n: 'The Ember burns again', at: () => ({ x: ARENA.x, z: ARENA.z + 10 }), go: () => cineVictory(ARENA.x, ARENA.z - 14) },
];
async function cineTest(i) {
  const c = CINE_LIST[i]; if (!c || CINE.on) return;
  if (c.boss && BOSS) { toast('Not during the Warden fight'); return; }
  closeMenu(); await wait(60);
  const home = { x: P.pos.x, z: P.pos.z, y: P.pos.y, yaw: P.yaw }, far = c.at && Math.hypot(c.at().x - P.pos.x, c.at().z - P.pos.z) > 90;
  CINE.test = true; const barrier = G.barrier.down;
  if (far) { await fade(true); const a = c.at(); teleport(a.x, a.z); await fade(false); }
  if (c.boss === 2 || c.boss === 3) { spawnBoss(); BOSS.state = 'walk'; BOSS.hp = BOSS.maxHp * (c.boss === 2 ? .6 : .3); BOSS.ph = c.boss; BOSS.state = 'phase'; BOSS.st = 0; BOSS.skin && BOSS.skin.anim.play('Idle_Combat'); }
  try { await c.go(); } catch (e) { console.warn(e); cineRelease(); CINE.on = false; }
  if (c.boss && BOSS) { ENEMIES.filter(e => e.trial && e.alive).forEach(e => killEnemy(e, true)); scene.remove(BOSS.g); ENEMIES.splice(ENEMIES.indexOf(BOSS), 1); BOSS = null; $('#bossbar').classList.add('hidden'); clearTele(); waveMesh.visible = false; }
  G.barrier.down = barrier; CINE.test = false;
  if (far) { await fade(true); teleport(home.x, home.z); P.pos.y = home.y; P.yaw = home.yaw; await fade(false); }
}
