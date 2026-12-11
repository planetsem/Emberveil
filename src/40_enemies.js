/* =========================================================
   ENEMIES, PROJECTILES, PARTICLES, PICKUPS, BOSS
   ========================================================= */
const ENEMIES = [], PROJ = [], PICKS = [], HITTABLES = [], _upY = new THREE.Vector3(0, 1, 0);

/* ---------- particles (one instanced mesh) ---------- */
const PART = (() => {
  const N = 600, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N);
  im.frustumCulled = false; scene.add(im); const list = [], m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { list.push({ life: 0 }); im.setMatrixAt(i, m.makeScale(0, 0, 0)); im.setColorAt(i, c.set(0xffffff)); }
  let next = 0;
  return { im, list, spawn(o) { const idx = next, p = list[idx]; next = (next + 1) % N; for (const k in p) delete p[k]; Object.assign(p, { grav: 9, drag: 1.5 }, o, { max: o.life }); im.setColorAt(idx, c.set(o.col)); im.instanceColor.needsUpdate = true; },
    update(dt) { for (let i = 0; i < N; i++) { const p = list[i]; if (p.life <= 0) { if (p.max) { im.setMatrixAt(i, m.makeScale(0, 0, 0)); p.max = 0; } continue; } p.life -= dt; p.vy -= p.grav * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy *= p.grav ? 1 : d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.size * (p.shrink === false ? 1 : Math.max(0, p.life / p.max)); m.makeScale(s, s, s).setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m); } im.instanceMatrix.needsUpdate = true; } };
})();
function spawnBurst(x, y, z, col, n = 8, sp = 4, size = .1, o = {}) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = sp * (.4 + Math.random() * .6); PART.spawn(Object.assign({ x, y, z, vx: Math.cos(a) * r * s, vy: Math.abs(u) * s + (o.up || 0), vz: Math.sin(a) * r * s, life: rand(.35, .75) * (o.lifeK || 1), size: size * rand(.7, 1.3), col }, o)); }
}

/* ---------- shared bits ---------- */
const alertTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#ffcf3a'; x.strokeStyle = '#1a120a'; x.lineWidth = 7; x.font = '900 56px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('!', 32, 34); x.fillText('!', 32, 34); return new THREE.CanvasTexture(c); })();
const alertMat = new THREE.SpriteMaterial({ map: alertTex, depthTest: false, transparent: true });
const hpBgMat = new THREE.SpriteMaterial({ color: 0x14110d, depthTest: false }), hpFgMat = new THREE.SpriteMaterial({ color: 0xe0483e, depthTest: false });
function eMat(c, o) { return TOON(c, Object.assign({ emissive: 0xffffff, emissiveIntensity: 0 }, o)); }

/* ---------- models ---------- */
function makeBlob(col) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const mat = eMat(col, { transparent: true, opacity: .9 });
  const b = M(new THREE.SphereGeometry(.7, 16, 12), mat, 0, .55, 0, body, .03); b.scale.set(1, .82, 1);
  M(new THREE.SphereGeometry(.3, 10, 8), eMat(new THREE.Color(col).multiplyScalar(.6)), 0, .45, -.05, body);
  for (const s of [-1, 1]) { M(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .22, .72, .52, body); M(new THREE.SphereGeometry(.065, 8, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }), s * .22, .72, .63, body); }
  return { g, body, mats: [mat], h: 1.1, r: .7 };
}
function makeGrub(skin, kind = 'grub') {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const OL = .03;
  const sk = eMat(skin), dark = eMat(new THREE.Color(skin).multiplyScalar(.6)), belly = eMat(new THREE.Color(skin).lerp(new THREE.Color(0xf0d0a0), .45)), cloth = eMat(kind === 'brute' ? 0x3d3a36 : 0x6b4a2c), bone = eMat(0xeee2c4), eye = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  const t = M(new THREE.SphereGeometry(.6, 14, 10), sk, 0, .98, 0, body, OL); t.scale.set(1.05, 1.1, .9);
  M(new THREE.SphereGeometry(.42, 12, 8), belly, 0, .9, .2, body).scale.set(1, 1.1, .7);
  M(new THREE.CylinderGeometry(.62, .7, .32, 12), cloth, 0, .48, 0, body);
  const head = new THREE.Group(); head.position.set(0, 1.78, .05); body.add(head);
  M(new THREE.SphereGeometry(.44, 14, 10), sk, 0, 0, 0, head, OL);
  M(new THREE.SphereGeometry(.22, 10, 8), dark, 0, -.1, .38, head).scale.set(1.2, .8, 1);
  for (const s of [-1, 1]) {
    M(new THREE.SphereGeometry(.075, 8, 6), eye, s * .17, .08, .37, head);
    const hn = M(new THREE.ConeGeometry(.1, .42, 7), bone, s * .24, .38, -.02, head); hn.rotation.z = -s * .45;
    const ear = M(new THREE.ConeGeometry(.12, .4, 6), sk, s * .44, .05, -.02, head); ear.rotation.z = -s * 1.75;
    M(new THREE.ConeGeometry(.045, .14, 5), bone, s * .1, -.22, .5, head);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * .66, 1.3, 0); body.add(a); a.rotation.order = 'YXZ';
    M(new THREE.CylinderGeometry(.15, .12, .75, 9), sk, 0, -.36, 0, a, OL); M(new THREE.SphereGeometry(.15, 9, 7), sk, 0, -.76, 0, a);
    arms.push(a);
  }
  const legs = [];
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * .3, .45, 0); body.add(l); M(new THREE.CylinderGeometry(.16, .13, .46, 9), dark, 0, -.22, 0, l, OL); M(new THREE.BoxGeometry(.28, .12, .38), dark, 0, -.44, .07, l); legs.push(l); }
  const weapon = new THREE.Group(); weapon.position.set(0, -.78, 0); arms[0].add(weapon);
  if (kind === 'archer') { const c = new THREE.QuadraticBezierCurve3(new V3(0, -.7, 0), new V3(0, 0, .35), new V3(0, .7, 0)); M(new THREE.TubeGeometry(c, 10, .04, 5), eMat(0x6a4426), 0, 0, 0, weapon); weapon.rotation.x = Math.PI / 2; }
  else if (kind === 'brute') { M(new THREE.CylinderGeometry(.1, .1, 1.1, 7), eMat(0x5a3a22), 0, .2, 0, weapon); M(new THREE.DodecahedronGeometry(.5, 0), eMat(0x777068), 0, .9, 0, weapon); weapon.rotation.x = Math.PI / 2; }
  else { M(new THREE.CylinderGeometry(.07, .17, 1.2, 8), eMat(0x7a5232), 0, .5, 0, weapon, .025); for (let i = 0; i < 3; i++) M(new THREE.ConeGeometry(.05, .16, 4), bone, Math.cos(i * 2.1) * .15, .8 + i * .1, Math.sin(i * 2.1) * .15, weapon).rotation.z = Math.cos(i * 2.1) * -1.4; weapon.rotation.x = Math.PI / 2; }
  const mats = [sk, dark, belly, cloth, bone];
  return { g, body, head, arms, legs, weapon, mats, h: 2.2, r: .8 };
}
function makeWisp() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const core = new THREE.MeshBasicMaterial({ color: 0xd9a8ff }), shell = new THREE.MeshBasicMaterial({ color: 0x8a4dff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false });
  M(new THREE.SphereGeometry(.28, 12, 10), core, 0, 0, 0, body); const sh = M(new THREE.SphereGeometry(.6, 14, 10), shell, 0, 0, 0, body); sh.castShadow = false;
  const tail = M(new THREE.ConeGeometry(.4, 1.1, 10), shell, 0, -.6, 0, body); tail.rotation.x = Math.PI; tail.castShadow = false;
  for (const s of [-1, 1]) M(new THREE.SphereGeometry(.06, 6, 5), new THREE.MeshBasicMaterial({ color: 0x1a0830 }), s * .1, .05, .26, body);
  const mat = eMat(0xffffff); return { g, body, mats: [], h: 1.2, r: .6, core, shell };
}

/* ---------- rigged skeleton enemies ---------- */
const SKIN_OF = { grub: r => r === 'thorn' || r === 'hills' ? ['sk_minion', 's_blade', null] : ['sk_warrior', 's_axe', 's_shield'], archer: () => ['sk_rogue', 's_crossbow', null], brute: () => ['sk_warrior', 's_axe', 's_shield_l'] };
function skinEnemy(e) {
  if (!ASSET.ready || e.skin || !SKIN_OF[e.type]) return;
  const [mk, wr, wl] = SKIN_OF[e.type](regionAt(e.x, e.z).id);
  if (ASSET.human) {
    const spec = e.type === 'archer' ? HUMAN.hollowArcher : e.type === 'brute' ? (hash2(Math.round(e.x), Math.round(e.z)) < .4 && ASSET.gltf.h_body_f ? HUMAN.bruteF : HUMAN.brute) : mk === 'sk_minion' ? HUMAN.hollowF : HUMAN.hollow;
    const m = buildHuman(spec); if (!m) return;
    e.body.children.forEach(c => c.visible = false); m.scale.setScalar(e.type === 'brute' ? 1 : .97); e.body.add(m);
    e.mats = m.userData.mats;
    const hr = handBone(m, 'r'), hl = handBone(m, 'l');
    e.shieldy = !!wl; const ws = e.type === 'brute' ? .7 : 1; if (wr && hr) hr.add(seatItem(itemModel(wr, ws), e.type === 'archer' ? 'xbow' : 'weapon', m)); if (wl && hl) hl.add(seatItem(itemModel(wl, ws), 'shield', m));
    e.skin = { m, anim: new Animator(m, e.type === 'archer' ? humanLib() : hollowLib()), hitN: 0, atkN: 0, last: '' };
    e.skin.anim.play('Idle', { at: Math.random() * 2 }); return;
  }
  const m = cloneModel(mk); if (!m) return;
  e.body.children.forEach(c => c.visible = false);
  m.scale.setScalar(.95); e.body.add(m);
  e.mats = toonify(m, { tint: e.type === 'brute' ? 0xb0a8a0 : 0xffffff });
  const hr = findBone(m, 'handslot.r'), hl = findBone(m, 'handslot.l');
  if (wr && hr) hr.add(itemModel(wr)); if (wl && hl) hl.add(itemModel(wl)); e.shieldy = !!wl;
  m.traverse(o => { if (o.isMesh && /Eyes/.test(o.name)) o.material = new THREE.MeshBasicMaterial({ color: e.type === 'brute' ? 0xff5030 : 0xffc040, skinning: !!o.isSkinnedMesh, toneMapped: false }); });
  e.skin = { m, anim: new Animator(m, ASSET.clips), hitN: 0, atkN: 0, last: '' };
  e.skin.anim.play('Idle', { at: Math.random() });
}
function animSkin(e, dt, st, moving) {
  const S = e.skin, A = S.anim, T = e.T;
  if (st !== S.last) { if (st === 'windup') S.atkN++; if (st === 'stun') S.hitN++; S.last = st; }
  if (st === 'stun') A.play('Hit_A', { once: true, id: S.hitN, ts: 1.5, fade: .05 });
  else if (st === 'guard') A.play('Block_Hit', { once: true, id: 'g' + e.guardN, ts: 1.4, fade: .05 });
  else if (st === 'windCharge') A.play('Taunt', { once: true, id: 'c' + S.atkN, ts: 1.5, fade: .1 });
  else if (st === 'charge') A.play('Running_B', { ts: 1.3, fade: .1 });
  else if (st === 'idle' || st === 'return') A.play(moving ? 'Walking_D_Skeletons' : (S.m.userData.bones && e.camp && e.type === 'grub' && hash2(Math.round(e.home.x * 3), Math.round(e.home.z * 3)) < .5 ? 'Sit' : 'Idle'), { ts: 1 });
  else if (st === 'alert') A.play('Taunt', { once: true, id: S.atkN, ts: 1.6, fade: .1 });
  else if (st === 'chase') A.play(moving ? 'Running_C' : 'Idle_Combat', { ts: moving ? T.speed / 4.6 : 1 });
  else if (st === 'windup' || st === 'attack') {
    if (T.ranged) A.play(st === 'windup' ? '2H_Ranged_Aiming' : '2H_Ranged_Shoot', { once: st === 'attack', fade: .1 });
    else if (e.type === 'brute' && S.m.userData.bones && S.atkN % 2) { const n = 'Hook', d = A.dur(n); A.play(n, { once: true, id: S.atkN, ts: d * .5 / (T.tw + .1), fade: .08 }); }
    else { const n = e.type === 'brute' ? '2H_Melee_Attack_Chop' : '1H_Melee_Attack_Chop', d = A.dur(n); A.play(n, { once: true, id: S.atkN, ts: d * .48 / (T.tw + .1), fade: .08 }); }
  } else if (st === 'recover' && T.ranged && S.m.userData.bones) A.play('Reload', { once: true, id: 'rl' + S.atkN, fade: .1 });
  else A.play('Idle_Combat');
  if (Math.hypot(P.pos.x - e.x, P.pos.z - e.z) < 80) { A.update(dt); if (S.m.userData.bones) alignHeld(S.m); }
}

/* ---------- enemy types ---------- */
const ETYPE = {
  blob: { hp: 2, speed: 3.4, sight: 13, atkR: 1.7, dmg: 2, gems: [1, 3], tw: .5 },
  grub: { hp: 5, speed: 4.5, sight: 18, atkR: 2.3, dmg: 4, gems: [3, 7], tw: .55 },
  archer: { hp: 3, speed: 3.8, sight: 26, atkR: 22, dmg: 3, gems: [3, 7], tw: 1.0, ranged: true },
  brute: { hp: 16, speed: 3.5, sight: 18, atkR: 3.6, dmg: 8, gems: [15, 30], tw: .85 },
  wisp: { hp: 2, speed: 5, sight: 24, atkR: 1.8, dmg: 3, gems: [2, 4], tw: .45, fly: true },
};
function spawnEnemy(type, x, z, o = {}) {
  let mdl;
  const reg = regionAt(x, z).id;
  if (type === 'blob') mdl = makeBlob(reg === 'lake' || reg === 'coast' ? 0x4fb3e8 : reg === 'peaks' ? 0xe8eef2 : reg === 'hills' ? 0xf0a64a : reg === 'thorn' ? 0x9b6ad8 : 0x6fd38e);
  else if (type === 'wisp') mdl = makeWisp();
  else if (type === 'brute') { mdl = makeGrub(0x8e8c86, 'brute'); mdl.g.scale.setScalar(1.6); mdl.h = 3.5; mdl.r = 1.3; }
  else mdl = makeGrub(reg === 'thorn' ? 0x7a56a0 : reg === 'peaks' ? 0x5c7fa8 : 0xb4533c, type === 'archer' ? 'archer' : 'grub');
  const T = ETYPE[type];
  const e = Object.assign({ type, T, x, z, y: groundH(x, z), pos: new V3(x, 0, z), yaw: rand(0, TAU), hp: T.hp, maxHp: T.hp, alive: true, state: 'idle', st: rand(0, 3), vx: 0, vz: 0, home: { x, z }, flash: 0, stun: 0, hitBy: -1, phase: rand(0, 9), wander: null, respawnT: 0 }, mdl, o);
  e.alert = new THREE.Sprite(alertMat); e.alert.scale.set(.9, .9, 1); e.alert.position.y = e.h / (e.g.scale.x) + .7; e.alert.visible = false; e.g.add(e.alert);
  e.hpBg = new THREE.Sprite(hpBgMat); e.hpFg = new THREE.Sprite(hpFgMat); e.hpBg.center.set(0, .5); e.hpFg.center.set(0, .5); e.hpBg.visible = e.hpFg.visible = false; scene.add(e.hpBg, e.hpFg);
  scene.add(e.g); ENEMIES.push(e); e.g.position.set(x, e.y, z);
  e.bs = type === 'brute' ? 1.6 : 1;
  if (!o.trial && !o.noElite && (type === 'grub' || type === 'brute' || type === 'archer') && hash2(Math.round(x * 7.3), Math.round(z * 5.1)) < .11) makeElite(e);
  skinEnemy(e);
  if (e.skin && o.trial) { e.spawnT = 1.4; e.skin.anim.play('Spawn_Ground_Skeletons', { once: true, ts: 1.2 }); spawnBurst(x, e.y + .2, z, 0x6a5a4a, 16, 4, .16); }
  return e;
}

/* ---------- enemy logic ---------- */
function canSee(e, d) {
  if (P.dead || G.cine || P.state === 'ladder') return false;
  if (Math.hypot(P.pos.x - VILLAGE.x, P.pos.z - VILLAGE.z) < 75 && !e.trial) return false;
  return d < e.T.sight * (isNight() ? .8 : 1) * (e.alertBoost || 1);
}
function moveE(e, dx, dz, sp, dt) {
  const l = Math.hypot(dx, dz) || 1; let nx = e.x + dx / l * sp * dt, nz = e.z + dz / l * sp * dt;
  if (!e.T.fly && groundH(nx, nz) < .3) return false;
  const p = { x: nx, z: nz }; collide(p, e.r * .7, e.y);
  e.x = p.x; e.z = p.z; return true;
}
function hitEnemy(e, dmg, nx, nz, kind) {
  if (!e.alive) return;
  if (e.boss) return hitBoss(e, dmg, nx, nz, kind);
  // shield bearers raise their guard against blows from the front (spins, flurries and reflected fire break through)
  const fromFront = Math.abs(angDiff(e.yaw, Math.atan2(-nx, -nz))) < .9;
  if (e.shieldy && fromFront && (kind === 'sword' || kind === 'arrow') && !(P.spin > 0) && !(G.flurry > 0) && (e.guardCd || 0) <= 0 && ['chase', 'alert', 'recover', 'guard'].includes(e.state) && Math.random() < (e.type === 'brute' ? .5 : .4) + (e.elite ? .15 : 0)) {
    e.guardCd = 2.2; e.guardN = (e.guardN || 0) + 1; e.state = 'guard'; e.st = 0; SFX.block(); hitSpark(e.x - nx * e.r * .7, e.y + e.h * .5, e.z - nz * e.r * .7, 0xffe08a, 1.6);
    spawnBurst(e.x - nx * e.r * .7, e.y + e.h * .5, e.z - nz * e.r * .7, 0xfff0c0, 8, 5, .07); dmgNum(e.x, e.y + e.h + .3, e.z, 0, { txt: 'Blocked', col: '#c8d4e0', small: true });
    if (kind === 'sword') { P.vel.x += nx * 5; P.vel.z += nz * 5; G.hitstop = Math.max(G.hitstop, .05); } return;
  }
  // a blow on an enemy that has not noticed you, or one reeling from a parry, lands twice as hard
  const sneak = kind !== 'reflect' && e.state === 'idle', reel = e.stun > .6 && kind === 'sword';
  if (sneak || reel) dmg *= sneak ? 2 : 1.5;
  dmgNum(e.x, e.y + e.h + .25, e.z, dmg, { crit: sneak || reel }); if (sneak) dmgNum(e.x, e.y + e.h + .9, e.z, 0, { txt: 'Sneak!', col: '#ffd24a', small: true });
  e.hp -= dmg; e.flash = .18; e.vx = nx * (kind === 'arrow' ? 4 : 9) / (e.type === 'brute' ? 3 : 1); e.vz = nz * (kind === 'arrow' ? 4 : 9) / (e.type === 'brute' ? 3 : 1);
  if (e.type !== 'brute' || e.state !== 'attack') { e.stun = e.type === 'brute' ? .2 : .38; if (e.state === 'windup' || e.state === 'attack') e.state = 'recover', e.st = 0; }
  if (e.state === 'idle' || e.state === 'return') { e.state = 'chase'; e.st = 0; }
  SFX.hit(); G.hitstop = Math.max(G.hitstop, kind === 'sword' ? .055 : .02); CAM.shake = Math.max(CAM.shake, .18); hitSpark(e.x - nx * e.r * .5, e.y + e.h * .55, e.z - nz * e.r * .5, kind === 'sword' ? 0xffffff : 0xffe0a0, 1.8);
  spawnBurst(e.x, e.y + e.h * .55, e.z, 0xffffff, 6, 6, .07); spawnBurst(e.x, e.y + e.h * .55, e.z, e.type === 'blob' ? 0x8ff0b0 : 0xffb070, 5, 4, .1);
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e, silent) {
  e.alive = false; e.dieT = .45; e.state = 'dead'; e.alert.visible = false; e.hpBg.visible = e.hpFg.visible = false;
  if (P.lock === e) setLock(null);
  if (silent) { e.g.visible = false; e.dieT = 0; return; }
  SFX.die(); G.stats.kills++;
  if (e.skin) { e.dieT = 1.7; e.skin.anim.play('Death_C_Skeletons', { once: true, fade: .05, id: Math.random() }); }
  spawnBurst(e.x, e.y + e.h * .5, e.z, 0x2a1f30, 18, 4, .28, { grav: -1.5, lifeK: 1.6 }); spawnBurst(e.x, e.y + e.h * .5, e.z, 0xb07cff, 10, 5, .1);
  const [a, b] = e.T.gems; let n = randi(a, b);
  while (n > 0) { const v = n >= 20 && Math.random() < .5 ? 20 : n >= 5 && Math.random() < .5 ? 5 : 1; n -= v; dropPickup(e.x, e.y + 1, e.z, 'gem', v); }
  if (P.hp < P.maxHp && Math.random() < .3) dropPickup(e.x, e.y + 1, e.z, 'heart', 4);
  if (e.type === 'archer' || Math.random() < .15) dropPickup(e.x, e.y + 1, e.z, 'arrow', randi(3, 6));
  if (e.elite) eliteLoot(e);
  e.respawnT = e.trial || e.boss || e.type === 'wisp' ? -1 : 300;
  if (e.camp) checkCamp(e.camp);
  if (typeof onEnemyKilled === 'function') onEnemyKilled(e);
}
let ATKN = 0; // how many foes are swinging at the hero right now (the rest wait their turn)
function updateEnemies(dt) {
  ATKN = 0; for (const e of ENEMIES) if (e.alive && !e.boss && /windup|attack|Charge|charge/.test(e.state) && Math.hypot(P.pos.x - e.x, P.pos.z - e.z) < 12) ATKN++;
  updateTele(dt); updateDmgNums(dt);
  for (let i = ENEMIES.length - 1; i >= 0; i--) {
    const e = ENEMIES[i];
    if (e.boss) { updateBoss(e, dt); continue; }
    if (!e.alive) {
      if (e.dieT > 0) { e.dieT -= dt; const bs = e.bs || 1; if (e.skin) { e.skin.anim.update(dt); if (e.dieT < .35) e.g.scale.setScalar(bs * Math.max(.01, e.dieT / .35)); } else { const k = Math.max(0, e.dieT / .45); e.g.scale.setScalar(bs * (k * .7 + .3)); e.body.rotation.x = (1 - k) * -1.2; } if (e.dieT <= 0) e.g.visible = false; }
      else if (e.respawnT > 0) { e.respawnT -= dt; if (e.respawnT <= 0) { if (Math.hypot(P.pos.x - e.home.x, P.pos.z - e.home.z) > 70) reviveEnemy(e); else e.respawnT = 20; } }
      else if (e.respawnT < 0 && e.dieT <= 0) { scene.remove(e.g, e.hpBg, e.hpFg); ENEMIES.splice(i, 1); }
      continue;
    }
    const dx = P.pos.x - e.x, dz = P.pos.z - e.z, d = Math.hypot(dx, dz);
    const near = d < (gfx.view > 500 ? 120 : gfx.view > 400 ? 100 : 75);
    e.g.visible = near;
    if (!near && !e.trial) { e.alert.visible = false; continue; }
    updEnemy(e, dt, dx, dz, d);
    e.y = e.T.fly ? lerp(e.y, getFloor(e.x, e.z) + 1.5 + Math.sin(G.time0 * 2 + e.phase) * .35, 1 - Math.exp(-4 * dt)) : groundH(e.x, e.z);
    e.pos.set(e.x, e.y + e.h * .5, e.z);
    e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw;
    if (e.flash > 0) e.flash -= dt; const fi = e.flash > 0 ? .9 : (e.state === 'windup' ? (Math.sin(G.time0 * 30) > 0 ? .45 : .1) : 0);
    const warn = (e.state === 'windup' || e.state === 'windCharge' || e.state === 'windSpit') && e.flash <= 0, fi2 = e.state === 'windCharge' || e.state === 'windSpit' ? (Math.sin(G.time0 * 30) > 0 ? .45 : .1) : fi;
    for (const m of e.mats) { if (e.elite && fi2 === 0) { m.emissiveIntensity = .07; m.emissive.setHex(0xffa030); continue; } m.emissiveIntensity = fi2; m.emissive.setHex(warn ? 0xff5a2a : 0xffffff); }
    eliteFx(e, dt);
    if (e.core) e.core.color.setHex(e.flash > 0 ? 0xffffff : e.state === 'windup' ? 0xff8ad8 : 0xd9a8ff);
    const showHp = e.hp < e.maxHp && d < 22;
    e.hpBg.visible = e.hpFg.visible = showHp;
    if (showHp) { const w = (e.type === 'brute' ? 1.8 : 1.1) * (e.elite ? 1.2 : 1), top = e.y + e.h + .55; e.hpBg.position.set(e.x - w / 2 - .04, top, e.z); e.hpBg.scale.set(w + .08, .17, 1); e.hpFg.position.set(e.x - w / 2, top, e.z); e.hpFg.scale.set(Math.max(.001, w * e.hp / e.maxHp), .1, 1); }
  }
  // separation
  for (let i = 0; i < ENEMIES.length; i++) { const a = ENEMIES[i]; if (!a.alive || !a.g.visible) continue; for (let j = i + 1; j < ENEMIES.length; j++) { const b = ENEMIES[j]; if (!b.alive || !b.g.visible) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = (a.r + b.r) * .8; if (d < m && d > .01) { const k = (m - d) / d * .5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } } }
}
function reviveEnemy(e) { e.alive = true; e.hp = e.maxHp; e.state = 'idle'; e.x = e.home.x; e.z = e.home.z; e.g.visible = true; e.g.scale.setScalar(e.bs || 1); e.body.rotation.x = 0; if (e.skin) { e.spawnT = 1.4; e.skin.anim.play('Spawn_Ground_Skeletons', { once: true, ts: 1.2, id: Math.random() }); } }
function updEnemy(e, dt, dx, dz, d) {
  const T = e.T; e.st += dt; e.phase += dt; if (e.guardCd > 0) e.guardCd -= dt; if (e.chargeCd > 0) e.chargeCd -= dt; if (e.hopCd > 0) e.hopCd -= dt;
  if (e.spawnT > 0) { e.spawnT -= dt; e.yaw += angDiff(e.yaw, Math.atan2(dx, dz)) * .1; e.skin.anim.update(dt); return; }
  if (e.stun > 0) { e.stun -= dt; moveE(e, e.vx, e.vz, Math.hypot(e.vx, e.vz), dt); e.vx *= .88; e.vz *= .88; animEnemy(e, dt, 'stun'); return; }
  if (Math.abs(e.vx) + Math.abs(e.vz) > .1) { moveE(e, e.vx, e.vz, Math.hypot(e.vx, e.vz), dt); e.vx *= .85; e.vz *= .85; }
  const face = (spd = 8) => { e.yaw += angDiff(e.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-spd * dt)); };
  const leash = Math.hypot(e.x - e.home.x, e.z - e.home.z);
  let moving = 0;
  switch (e.state) {
    case 'idle': {
      if (!e.wander || e.st > e.wander.t) { e.st = 0; const a = rand(0, TAU), r = rand(0, e.camp ? 7 : 10); e.wander = { x: e.home.x + Math.cos(a) * r, z: e.home.z + Math.sin(a) * r, t: rand(2, 5) }; }
      const wx = e.wander.x - e.x, wz = e.wander.z - e.z; if (Math.hypot(wx, wz) > 1 && e.st < e.wander.t * .6) { moveE(e, wx, wz, T.speed * .35, dt); e.yaw += angDiff(e.yaw, Math.atan2(wx, wz)) * .1; moving = .35; }
      if (canSee(e, d)) { e.state = 'alert'; e.st = 0; e.alert.visible = true; if (d < 40) SFX.alert(); }
      break;
    }
    case 'alert': face(10); if (e.st > .55) { e.state = 'chase'; e.st = 0; e.alert.visible = false; } break;
    case 'chase': {
      if ((leash > 45 && d > 10 && !e.trial) || P.dead || (!canSee(e, d * .6) && d > T.sight * 1.6)) { e.state = 'return'; e.st = 0; break; }
      face(8); e.combo = false;
      if (!e.circ || (e.ct = (e.ct || 0) + dt) > e.circT) { e.circ = Math.random() < .5 ? -1 : 1; e.circT = rand(1.2, 2.6); e.ct = 0; }
      const l = d || 1, tx = -dz / l * e.circ, tz = dx / l * e.circ; // sideways around the hero
      if (T.ranged) {
        if (d < 4.6 && !(e.hopCd > 0)) { e.hopCd = 3.2; e.vx = -dx / l * 11; e.vz = -dz / l * 11; spawnBurst(e.x, e.y + .2, e.z, 0xc8b490, 8, 3, .14); SFX.swing(); }
        else if (d < 7) { moveE(e, -dx, -dz, T.speed * .8, dt); moving = .8; }
        else if (d > 20) { moveE(e, dx, dz, T.speed, dt); moving = 1; }
        else { moveE(e, tx, tz, T.speed * .45, dt); moving = .5; } // keep moving while reloading
        if (d < T.atkR && e.st > (e.elite ? .8 : 1.2)) { e.state = 'windup'; e.st = 0; }
      } else if (e.type === 'wisp' && d > 6 && d < 14 && e.st > 1.4 && Math.random() < dt * .8) { e.state = 'windSpit'; e.st = 0; }
      else if (e.type === 'brute' && d > 8 && d < 18 && e.st > .8 && !(e.chargeCd > 0) && Math.random() < dt * 1.2) {
        e.state = 'windCharge'; e.st = 0; e.cdir = Math.atan2(dx, dz); e.chargeCd = 7; teleLane(e.x, e.z, e.cdir, 17, 2.6, .9); SFX.alert();
      } else if (ATKN >= 2 && d < 7.5 && !T.fly) { // others are already swinging: circle at a distance and wait for an opening
        const want = 4.8 + e.r, rk = clamp((d - want) * .9, -1, 1);
        moveE(e, tx + dx / l * rk, tz + dz / l * rk, T.speed * .55, dt); moving = .55;
      } else {
        if (d > T.atkR * .85) { moveE(e, dx, dz, T.speed * (e.elite ? 1.1 : 1) * (T.fly ? 1 : (d > 8 ? 1 : .8)), dt); moving = 1; }
        else if (e.st > .1 && e.type !== 'blob') { moveE(e, tx, tz, T.speed * .3, dt); moving = .3; }
        if (d < T.atkR && e.st > .25) { e.state = 'windup'; e.st = 0; }
      }
      break;
    }
    case 'guard': face(10); if (e.st > .38) { e.state = 'windup'; e.st = T.tw * .4; } break; // shield up, then a quick counter
    case 'windSpit': face(10); if (e.st > .6) { const from = new V3(e.x, e.y + e.h * .5, e.z), v = new V3(P.pos.x - e.x, P.pos.y + 1 - from.y, P.pos.z - e.z).normalize().multiplyScalar(11); fireBolt(from, v, 2, e); SFX.spin(); e.state = 'recover'; e.st = 0; } break;
    case 'windCharge': e.yaw += angDiff(e.yaw, e.cdir) * (1 - Math.exp(-10 * dt)); if (Math.random() < .4) spawnBurst(e.x, e.y + .1, e.z, 0xc8b89a, 1, 2, .14); if (e.st > .9) { e.state = 'charge'; e.st = 0; e.didHit = false; SFX.swing(); } break;
    case 'charge': {
      const x0 = e.x, z0 = e.z, sp = 13 * (e.elite ? 1.1 : 1); moveE(e, Math.sin(e.cdir), Math.cos(e.cdir), sp, dt); moving = 1;
      if (Math.random() < .6) spawnBurst(e.x, e.y + .15, e.z, 0xc8b89a, 2, 2.5, .16);
      if (!e.didHit && d < e.r + 1.3 && Math.abs(P.pos.y - e.y) < 2.5) { e.didHit = true; const r = hurtHero(eDmg(e) + 1, e.x, e.z, { kb: 15 }); if (r === 'parry' || r === 'block') { e.stun = r === 'parry' ? 2.2 : 1; e.state = 'recover'; e.st = 0; e.vx = -Math.sin(e.cdir) * 5; e.vz = -Math.cos(e.cdir) * 5; } }
      if (e.state === 'charge' && e.st > .1 && Math.hypot(e.x - x0, e.z - z0) < sp * dt * .35) { e.stun = 1.8; e.state = 'recover'; e.st = 0; CAM.shake = Math.max(CAM.shake, .4); SFX.boom(); spawnBurst(e.x + Math.sin(e.cdir) * e.r, e.y + 1, e.z + Math.cos(e.cdir) * e.r, 0xc8b89a, 20, 6, .2); dmgNum(e.x, e.y + e.h + .4, e.z, 0, { txt: 'Dazed', col: '#ffd24a', small: true }); }
      else if (e.st > 1.15) { e.state = 'recover'; e.st = 0; }
      break;
    }
    case 'windup': face(T.ranged ? 10 : 5); if (e.st > T.tw * (e.elite ? .8 : 1)) { e.state = 'attack'; e.st = 0; e.didHit = false; if (T.ranged) { const from = new V3(e.x, e.y + 1.7, e.z); const tgt = new V3(P.pos.x + P.vel.x * .35, P.pos.y + 1.1, P.pos.z + P.vel.z * .35); const v = tgt.sub(from); const dist = v.length(); v.normalize().multiplyScalar(34); v.y += dist * .14; fireArrow(from, v, 'enemy', eDmg(e), e); if (e.captain) for (const s of [-1, 1]) fireArrow(from, v.clone().applyAxisAngle(_upY, s * .09), 'enemy', eDmg(e), e); SFX.bow(); } else { const l = d || 1; e.vx = dx / l * (e.type === 'blob' ? 8 : 6); e.vz = dz / l * (e.type === 'blob' ? 8 : 6); if (e.type === 'brute') { e.vx *= .4; e.vz *= .4; } } } break;
    case 'attack': {
      if (!T.ranged && !e.didHit && e.st > .05 && e.st < .25) {
        const reach = T.atkR + .5;
        if (P.roll > 0 && G.time0 - (P.rollT0 || 0) < .32 && d < reach + 1.2 && !e.didHit) { e.didHit = true; perfectDodge(e); }
        else if (d < reach && Math.abs(angDiff(e.yaw, Math.atan2(dx, dz))) < 1.2 && Math.abs(P.pos.y - e.y) < 2.5) { e.didHit = true; const r = hurtHero(eDmg(e), e.x, e.z); if (r === 'parry') { e.stun = 1.4; e.state = 'recover'; e.st = 0; e.flash = .2; e.vx = -dx / d * 7; e.vz = -dz / d * 7; } }
        if (e.type === 'brute' && e.st > .12 && !e.slam) { e.slam = true; CAM.shake = Math.max(CAM.shake, .35); SFX.boom(); spawnBurst(e.x + Math.sin(e.yaw) * 2.5, e.y + .2, e.z + Math.cos(e.yaw) * 2.5, 0xc8b89a, 14, 5, .18); }
      }
      if (e.st > .35) { e.slam = false; // sword Hollow sometimes follow up with a second, quicker swing
        if (e.type === 'grub' && !e.combo && d < T.atkR + .7 && Math.random() < (e.elite ? .6 : .35)) { e.combo = true; e.state = 'windup'; e.st = T.tw * .45; } else { e.state = 'recover'; e.st = 0; } }
      break;
    }
    case 'recover': if (e.st > (T.ranged ? 1.2 : e.type === 'brute' ? 1.1 : .7)) { e.state = 'chase'; e.st = 0; } break;
    case 'return': {
      const hx = e.home.x - e.x, hz = e.home.z - e.z; if (Math.hypot(hx, hz) < 2) { e.state = 'idle'; e.st = 0; e.hp = e.maxHp; break; }
      moveE(e, hx, hz, T.speed * .8, dt); e.yaw += angDiff(e.yaw, Math.atan2(hx, hz)) * .15; moving = .8;
      if (canSee(e, d) && e.st > 2) { e.state = 'chase'; e.st = 0; }
      break;
    }
  }
  animEnemy(e, dt, e.state, moving);
}
function animEnemy(e, dt, st, moving = 0) {
  if (e.skin) return animSkin(e, dt, st, moving);
  const t = e.phase;
  if (e.type === 'blob') {
    const hop = moving ? Math.abs(Math.sin(t * 7)) : Math.abs(Math.sin(t * 2)) * .15;
    e.body.position.y = hop * .6; e.body.scale.set(1 + (1 - hop) * .12, 1 - (1 - hop) * .12 + (st === 'windup' ? -.2 : 0), 1 + (1 - hop) * .12);
    if (st === 'attack') { e.body.position.y = .5; e.body.scale.set(.9, 1.2, .9); }
    return;
  }
  if (e.type === 'wisp') { e.body.rotation.z = Math.sin(t * 3) * .2; e.body.scale.setScalar(st === 'windup' || st === 'windSpit' ? 1.25 + (st === 'windSpit' ? Math.sin(t * 40) * .08 : 0) : 1 + Math.sin(t * 6) * .05); if (e.shell) e.shell.opacity = .3 + Math.sin(t * 5) * .08; return; }
  const [aR, aL] = e.arms, [lR, lL] = e.legs, s = Math.sin(t * 9 * Math.max(.4, moving));
  lR.rotation.x = s * .7 * moving; lL.rotation.x = -s * .7 * moving; e.body.position.y = Math.abs(s) * .08 * moving;
  aL.rotation.x = -s * .5 * moving; aL.rotation.z = .2;
  e.body.rotation.x = 0; e.head.rotation.x = 0;
  if (e.type === 'archer') {
    if (st === 'windup') { aR.rotation.set(-1.5, .2, 0); aL.rotation.set(-1.5, -.3, 0); }
    else { aR.rotation.set(-.3 + s * .3 * moving, 0, -.2); }
  } else if (st === 'windup') { aR.rotation.set(-2.7, -.3, 0); e.body.rotation.x = -.15; }
  else if (st === 'attack') { aR.rotation.set(-.4, 0, 0); e.body.rotation.x = .3; }
  else if (st === 'stun') { aR.rotation.set(.3, 0, -.6); aL.rotation.set(.3, 0, .6); e.body.rotation.x = -.25; e.head.rotation.x = -.3; }
  else if (st === 'alert') { aR.rotation.set(-1.2, 0, -.4); e.head.rotation.x = -.15; }
  else { aR.rotation.set(-.6 + s * .4 * moving, 0, -.2); }
}

/* ---------- camps ---------- */
function checkCamp(c) {
  if (c.cleared) return;
  if (c.enemies.every(e => !e.alive)) { c.cleared = true; toast('Camp cleared'); SFX.chest(); if (c.chest && !c.chest.opened) c.chest.locked = false; }
}

/* ---------- projectiles ---------- */
const arrowGeo = merge([new THREE.CylinderGeometry(.025, .025, .9, 5).rotateX(Math.PI / 2), new THREE.ConeGeometry(.06, .16, 5).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.BoxGeometry(.14, .01, .16).translate(0, 0, -.4)]);
const arrowMat = TOON(0xd8c49a), boltMat = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false });
function fireArrow(from, vel, owner, dmg, src) {
  const mesh = new THREE.Mesh(arrowGeo, arrowMat); mesh.position.copy(from); scene.add(mesh);
  PROJ.push({ mesh, pos: from.clone(), vel: vel.clone(), owner, dmg, kind: 'arrow', life: 5, grav: owner === 'hero' ? 6 : 12, src, reflectable: false });
}
function fireBolt(from, vel, dmg, src) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(.38, 10, 8), boltMat); mesh.position.copy(from); scene.add(mesh);
  PROJ.push({ mesh, pos: from.clone(), vel: vel.clone(), owner: 'enemy', dmg, kind: 'bolt', life: 6, grav: 0, src, reflectable: true, home: 1.2 });
}
function reflectProj(pr) {
  pr.owner = 'hero'; SFX.parry(); G.hitstop = .08; const s = pr.src; const tgt = s ? new V3(s.x, s.y + s.h * .6, s.z) : pr.pos.clone().sub(pr.vel);
  pr.vel = tgt.sub(pr.pos).normalize().multiplyScalar(26); pr.dmg = 6; pr.reflected = true; spawnBurst(pr.pos.x, pr.pos.y, pr.pos.z, 0xfff2b0, 14, 6, .1);
}
const _fw = new V3(), _sgA = new V3(), _sgB = new V3();
/* distance from point c to segment a-b (so fast arrows cannot tunnel through targets) */
function segDist3(a, b, c) { _sgA.copy(b).sub(a); const L = _sgA.lengthSq(); let t = L ? _sgB.copy(c).sub(a).dot(_sgA) / L : 0; t = clamp(t, 0, 1); return _sgB.copy(a).addScaledVector(_sgA, t).distanceTo(c); }
function updateProjectiles(dt) {
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const p = PROJ[i]; p.life -= dt;
    if (p.stuck) { if (p.life < 0) { scene.remove(p.mesh); PROJ.splice(i, 1); } continue; }
    if (p.home && p.owner === 'enemy') { const t = _fw.set(P.pos.x, P.pos.y + 1.1, P.pos.z).sub(p.pos).normalize().multiplyScalar(p.vel.length()); p.vel.lerp(t, 1 - Math.exp(-p.home * dt)); }
    p.prev = (p.prev || new V3()).copy(p.pos); p.vel.y -= p.grav * dt; p.pos.addScaledVector(p.vel, dt); p.mesh.position.copy(p.pos);
    if (p.kind === 'arrow') p.mesh.lookAt(_fw.copy(p.pos).add(p.vel));
    else { p.mesh.scale.setScalar(1 + Math.sin(G.time0 * 20) * .15); if (Math.random() < .5) PART.spawn({ x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: .4, size: .14, col: 0xff8a30, grav: 0 }); }
    let dead = p.life < 0;
    if (p.owner === 'hero') {
      for (const e of ENEMIES) { if (!e.alive) continue; const dy = p.pos.y - (e.y + e.h * .5); if (Math.hypot(p.pos.x - e.x, p.pos.z - e.z) < e.r + .35 && Math.abs(dy) < e.h * .6 + .3) { const l = Math.hypot(p.vel.x, p.vel.z) || 1; hitEnemy(e, p.dmg, p.vel.x / l, p.vel.z / l, p.reflected ? 'reflect' : 'arrow'); dead = true; break; } }
      if (!dead) for (const h of HITTABLES) { if (h.dead) continue; if (segDist3(p.prev, p.pos, _fw.set(h.x, h.y, h.z)) < h.r + .3) { h.onHit(p.dmg, 'arrow'); dead = true; break; } }
    } else if (!P.dead && p.pos.distanceTo(_fw.set(P.pos.x, P.pos.y + 1, P.pos.z)) < .85) {
      const r = hurtHero(p.dmg, p.pos.x - p.vel.x, p.pos.z - p.vel.z);
      if (r === 'parry' && p.reflectable) { reflectProj(p); continue; }
      if (r === 'block' && p.reflectable && P.shield) { reflectProj(p); continue; }
      if (r) dead = true;
    }
    const gy = groundH(p.pos.x, p.pos.z);
    if (!dead && p.pos.y < gy) { if (p.kind === 'arrow') { p.stuck = true; p.life = 4; SFX.thunk(); continue; } dead = true; spawnBurst(p.pos.x, gy + .2, p.pos.z, 0xff8a30, 10, 4, .12); }
    if (!dead && p.pos.y < SEA && gy < SEA) dead = true;
    if (dead) { scene.remove(p.mesh); PROJ.splice(i, 1); }
  }
}

/* ---------- pickups ---------- */
const gemGeo = new THREE.OctahedronGeometry(.22, 0); gemGeo.scale(1, 1.5, 1);
const GEMMAT = { 1: TOON(0x4fe08a, { emissive: 0x1a6a3a, emissiveIntensity: .6 }), 5: TOON(0x5aa8ff, { emissive: 0x1a3a8a, emissiveIntensity: .6 }), 20: TOON(0xff5a6a, { emissive: 0x8a1a2a, emissiveIntensity: .6 }) };
const heartGeo = merge([new THREE.SphereGeometry(.15, 10, 8).translate(-.11, .05, 0), new THREE.SphereGeometry(.15, 10, 8).translate(.11, .05, 0), new THREE.ConeGeometry(.21, .3, 10).rotateZ(Math.PI).translate(0, -.14, 0)]);
const heartMat = TOON(0xe8424a, { emissive: 0x801010, emissiveIntensity: .5 });
function dropPickup(x, y, z, kind, val) {
  let mesh;
  if (kind === 'gem') mesh = new THREE.Mesh(gemGeo, GEMMAT[val] || GEMMAT[1]);
  else if (kind === 'heart') mesh = new THREE.Mesh(heartGeo, heartMat);
  else { mesh = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(arrowGeo, arrowMat); a.rotation.y = i * .3 - .3; a.scale.setScalar(.8); mesh.add(a); } }
  mesh.position.set(x, y, z); scene.add(mesh);
  PICKS.push({ kind, val, mesh, pos: new V3(x, y, z), vel: new V3(rand(-3, 3), rand(5, 8), rand(-3, 3)), t: 0 });
}
function updatePickups(dt) {
  for (let i = PICKS.length - 1; i >= 0; i--) {
    const p = PICKS[i]; p.t += dt;
    const hx = P.pos.x - p.pos.x, hy = P.pos.y + .8 - p.pos.y, hz = P.pos.z - p.pos.z, d = Math.hypot(hx, hy, hz);
    if (p.t > .45 && d < 3.4 && !P.dead) { p.vel.set(hx, hy, hz).normalize().multiplyScalar(14); p.pos.addScaledVector(p.vel, dt); }
    else { p.vel.y -= 22 * dt; p.pos.addScaledVector(p.vel, dt); const g = getFloor(p.pos.x, p.pos.z, p.pos.y) + .35; if (p.pos.y < g) { p.pos.y = g; p.vel.multiplyScalar(.4); p.vel.y = Math.abs(p.vel.y) > 1 ? -p.vel.y * .4 : 0; } }
    p.mesh.position.copy(p.pos); p.mesh.position.y += Math.sin(p.t * 3) * .08; p.mesh.rotation.y += dt * 3;
    p.mesh.visible = p.t < 55 || Math.floor(p.t * 8) % 2 === 0;
    if (d < 1 && p.t > .3 && !P.dead) {
      if (p.kind === 'gem') { G.gems += p.val; SFX.gem(); bumpGems(); }
      else if (p.kind === 'heart') { P.hp = Math.min(P.maxHp, P.hp + p.val); SFX.heart(); }
      else { G.arrows = Math.min(G.maxArrows, G.arrows + p.val); SFX.gem(); toast(`+${p.val} arrows`); }
      spawnBurst(p.pos.x, p.pos.y, p.pos.z, p.kind === 'heart' ? 0xff8090 : 0xbfffd0, 6, 3, .06);
      scene.remove(p.mesh); PICKS.splice(i, 1); continue;
    }
    if (p.t > 60) { scene.remove(p.mesh); PICKS.splice(i, 1); }
  }
}

/* ---------- crates ---------- */
const crateMat = TOON(0x9a6a3e);
function addCrate(x, z) {
  const y = groundH(x, z), s = rand(.9, 1.15);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat); mesh.position.set(x, y + s / 2, z); mesh.rotation.y = rand(0, 3); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, .1, s * 1.02), TOON(0x5a3a22)); b.position.y = k * s * .33; mesh.add(b); }
  const col = addCol(x, z, s * .6, y + s);
  const h = { x, y: y + s / 2, z, r: s * .7, mesh, onHit() { if (h.dead) return; h.dead = true; col.off = true; scene.remove(mesh); SFX.crate(); spawnBurst(x, y + .5, z, 0x9a6a3e, 14, 5, .14); const r = Math.random(); if (r < .45) dropPickup(x, y + .6, z, 'gem', Math.random() < .2 ? 5 : 1); else if (r < .75) dropPickup(x, y + .6, z, 'arrow', randi(2, 5)); else if (r < .85) dropPickup(x, y + .6, z, 'heart', 4); } };
  HITTABLES.push(h); return h;
}

/* ---------- boss: the Hollow Warden ---------- */
let BOSS = null;
function makeWarden() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const OL = .03;
  const arm = eMat(0x37323f), arm2 = eMat(0x4b4555), glow = new THREE.MeshBasicMaterial({ color: 0xff8a3a, toneMapped: false }), cape = TOON(0x6a1f24, { side: THREE.DoubleSide });
  const legs = [];
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * .5, 1.5, 0); body.add(l); M(new THREE.CylinderGeometry(.32, .26, 1.5, 8), arm2, 0, -.75, 0, l, OL); M(new THREE.BoxGeometry(.6, .3, .9), arm, 0, -1.45, .15, l); legs.push(l); }
  const torso = new THREE.Group(); torso.position.y = 1.6; body.add(torso);
  M(new THREE.CylinderGeometry(.95, .7, 1.7, 8), arm, 0, .85, 0, torso, OL);
  for (let i = 0; i < 4; i++) M(new THREE.BoxGeometry(.06, .5 + i * .1, .05), glow, -.4 + i * .27, .9 + Math.sin(i) * .2, .86 - Math.abs(i - 1.5) * .05, torso).rotation.z = (i - 1.5) * .4;
  const core = M(new THREE.SphereGeometry(.24, 12, 10), glow, 0, 1.1, .82, torso);
  for (const s of [-1, 1]) M(new THREE.SphereGeometry(.55, 12, 10), arm2, s * 1.05, 1.55, 0, torso, OL).scale.set(1, .75, 1);
  const head = new THREE.Group(); head.position.set(0, 2.05, .05); torso.add(head);
  M(new THREE.CylinderGeometry(.42, .5, .8, 8), arm2, 0, 0, 0, head, OL);
  M(new THREE.BoxGeometry(.6, .08, .1), glow, 0, .05, .45, head);
  for (const s of [-1, 1]) { const h = M(new THREE.ConeGeometry(.12, 1, 6), arm, s * .45, .5, 0, head); h.rotation.z = -s * .6; }
  const capeM = M(new THREE.PlaneGeometry(1.8, 2.4, 1, 4), cape, 0, .5, -.75, torso); capeM.rotation.x = .12;
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 1.1, 1.4, 0); a.rotation.order = 'YXZ'; torso.add(a); M(new THREE.CylinderGeometry(.26, .22, 1.3, 8), arm2, 0, -.65, 0, a, OL); M(new THREE.SphereGeometry(.28, 9, 7), arm, 0, -1.35, 0, a); arms.push(a); }
  const sword = new THREE.Group(); sword.position.y = -1.4; arms[0].add(sword);
  M(new THREE.BoxGeometry(.16, .7, .16), arm, 0, 0, 0, sword); M(new THREE.BoxGeometry(.9, .14, .2), arm2, 0, .4, 0, sword);
  M(new THREE.BoxGeometry(.34, 3.6, .1), eMat(0x2a2630), 0, 2.25, 0, sword, .03); M(new THREE.BoxGeometry(.05, 3.4, .12), glow, .17, 2.2, 0, sword); M(new THREE.BoxGeometry(.05, 3.4, .12), glow, -.17, 2.2, 0, sword);
  sword.rotation.x = Math.PI / 2;
  g.scale.setScalar(1.35);
  return { g, body, torso, head, arms, legs, sword, core, mats: [arm, arm2], h: 6, r: 1.7 };
}
const waveMesh = new THREE.Mesh(new THREE.TorusGeometry(1, .25, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: .9, toneMapped: false })); waveMesh.rotation.x = Math.PI / 2; waveMesh.visible = false; scene.add(waveMesh);
function spawnBoss() {
  const m = makeWarden();
  const e = Object.assign({ type: 'warden', boss: true, T: { fly: false }, x: ARENA.x, z: ARENA.z - 14, y: ARENA.y, pos: new V3(), yaw: 0, hp: 75, maxHp: 75, alive: true, state: 'intro', st: 0, phase: 0, ph: 1, poise: 0, stun: 0, flash: 0, vx: 0, vz: 0, wave: null, summoned: false, combo: 0, sdir: 1, rainCd: 4, crashes: 0, home: { x: ARENA.x, z: ARENA.z } }, m);
  e.alert = new THREE.Sprite(alertMat); e.alert.visible = false; e.hpBg = e.hpFg = { visible: false };
  if (ASSET.ready) {
    const sm = ASSET.human ? buildHuman(HUMAN.warden) : cloneModel('sk_warrior');
    if (sm && ASSET.human) { e.body.children.forEach(c => c.visible = false); sm.scale.setScalar(2.1); e.body.add(sm); e.mats = sm.userData.mats;
      const hr = handBone(sm, 'r'); if (hr) hr.add(seatItem(itemModel('w_claymore') || itemModel('s_axe', 1.5), 'weapon', sm)); e.hand = hr;
      e.skin = { m: sm, anim: new Animator(sm, humanLib()) }; e.skin.anim.play('Skeletons_Awaken_Floor', { once: true, ts: .8 }); }
    else if (sm) { e.body.children.forEach(c => c.visible = false); sm.scale.setScalar(2.05); e.body.add(sm); e.mats = toonify(sm, { tint: 0x8a7a80 });
      const hr = findBone(sm, 'handslot.r'); if (hr) { const ax = itemModel('s_axe', 1.5); hr.add(ax); } e.hand = hr;
      sm.traverse(o => { if (o.isMesh && /Eyes/.test(o.name)) o.material = new THREE.MeshBasicMaterial({ color: 0xff6020, skinning: !!o.isSkinnedMesh, toneMapped: false }); });
      e.skin = { m: sm, anim: new Animator(sm, ASSET.clips) }; e.skin.anim.play('Skeletons_Awaken_Floor', { once: true, ts: .8 }); }
  }
  if (!e.hand) e.hand = e.sword;
  scene.add(e.g); ENEMIES.push(e); BOSS = e; e.g.position.set(e.x, e.y, e.z);
  $('#bossbar').classList.remove('hidden'); updateBossBar();
  return e;
}
const BOSS_POISE = [0, 8, 9, 11];
function updateBossBar() { if (!BOSS) return; const w = (BOSS.hp / BOSS.maxHp * 100) + '%'; $('#bossbar .b i').style.width = w; $('#bossbar .b em').style.width = w;
  const pz = $('#bossbar .pz i'); if (pz) pz.style.width = (BOSS.state === 'stunned' ? 100 : Math.min(100, BOSS.poise / BOSS_POISE[BOSS.ph] * 100)) + '%'; }
function hitBoss(e, dmg, nx, nz, kind) {
  if (e.state === 'intro' || e.state === 'dying' || e.state === 'phase' || e.state === 'leap') return;
  const crit = e.state === 'stunned', d = dmg * (crit ? 2 : 1);
  e.hp -= d; e.flash = .15; e.poise += kind === 'reflect' ? 10 : kind === 'arrow' ? .5 : 1;
  dmgNum(e.x - nx * 1.2, e.y + 6.4, e.z - nz * 1.2, d, { crit });
  SFX.hit(); G.hitstop = Math.max(G.hitstop, .06); CAM.shake = Math.max(CAM.shake, .22); hitSpark(e.x - nx * 1.5, e.y + 3.4, e.z - nz * 1.5, crit ? 0xffe070 : 0xffd0a0, crit ? 4 : 3);
  spawnBurst(e.x, e.y + 3.5, e.z, 0xffc080, 10, 7, .1);
  if (e.poise >= BOSS_POISE[e.ph] && e.state !== 'stunned') bossStagger(e, 'The Warden staggers! Strike now!');
  const ph = e.hp <= e.maxHp / 3 ? 3 : e.hp <= e.maxHp * 2 / 3 ? 2 : 1;
  if (e.hp <= 0) { e.hp = 0; e.state = 'dying'; e.st = 0; updateBossBar(); if (P.lock === e) setLock(null); SFX.boom(); G.slow = 1.2; clearTele(); e.wave = null; waveMesh.visible = false; G.arenaLock = false; return; }
  if (ph > e.ph) { e.ph = ph; e.state = 'phase'; e.st = 0; e.poise = 0; clearTele(); e.wave = null; waveMesh.visible = false; }
  updateBossBar();
}
function bossStagger(e, msg) { e.state = 'stunned'; e.st = 0; e.poise = 0; clearTele(); if (msg) toast(msg); SFX.parry(); updateBossBar(); }
// pick the next move from the distance and the phase
function bossChoose(e, d) {
  const r = Math.random(), ph = e.ph;
  if (ph === 3 && e.rainCd <= 0 && d > 5) return 'windRain';
  if (d < 6.5) { if (r < .6) { e.combo = ph === 3 ? 2 : ph === 2 && r < .4 ? 1 : 0; return 'windSweep'; } return r < .85 ? 'windSlam' : 'windLeap'; }
  if (d < 14) { if (r < .3) return 'windSlam'; if (r < .55) return 'windLeap'; if (ph >= 2 && r < .8) return 'windCharge'; return ph >= 2 ? 'windBolt' : 'windLeap'; }
  if (ph >= 2) return r < .45 ? 'windCharge' : r < .75 ? 'windBolt' : 'windLeap';
  return 'windLeap';
}
function bossRain(e) { // ember rain: glowing circles around the hero, each bursts when it has filled
  const n = 5 + e.ph;
  for (let i = 0; i < n; i++) {
    let x = P.pos.x, z = P.pos.z; if (i) { const a = rand(0, TAU), rr = rand(3, 10); x += Math.cos(a) * rr; z += Math.sin(a) * rr; }
    const dc = Math.hypot(x - ARENA.x, z - ARENA.z); if (dc > 25) { x = ARENA.x + (x - ARENA.x) / dc * 25; z = ARENA.z + (z - ARENA.z) / dc * 25; }
    const R = 2.6;
    setTimeout(() => { if (!BOSS || !BOSS.alive || BOSS.state === 'dying') return;
      tele(x, z, R, 1.25, { col: 0xff5a1a, done: () => {
        const y = getFloor(x, z); SFX.boom(); spawnBurst(x, y + .3, z, 0xff8a30, 22, 9, .18); spawnBurst(x, y + .3, z, 0xfff0b0, 10, 6, .1); CAM.shake = Math.max(CAM.shake, .25);
        if (Math.hypot(P.pos.x - x, P.pos.z - z) < R + .3 && P.pos.y - y < 2.5) hurtHero(4, x, z, { unblockable: true, kb: 7 });
      } }); }, i * 140);
  }
}
const _bh = new V3();
function updateBoss(e, dt) {
  if (!e.alive) return;
  const dx = P.pos.x - e.x, dz = P.pos.z - e.z, d = Math.hypot(dx, dz);
  e.st += dt; e.phase += dt; if (e.flash > 0) e.flash -= dt; if (e.ph === 3) e.rainCd -= dt;
  const hot = e.ph === 3 && e.state !== 'dying';
  for (const m of e.mats) { m.emissiveIntensity = e.flash > 0 ? .8 : e.state.startsWith('wind') ? (Math.sin(G.time0 * 24) > 0 ? .35 : .05) : hot ? .12 + Math.sin(G.time0 * 5) * .05 : 0; m.emissive.setHex(e.flash > 0 ? 0xffffff : 0xff5a2a); }
  e.core.scale.setScalar(e.state === 'stunned' ? 1.8 + Math.sin(G.time0 * 12) * .3 : 1);
  if (hot && e.hand && Math.random() < dt * 40) { e.hand.getWorldPosition(_bh); PART.spawn({ x: _bh.x + rand(-.6, .6), y: _bh.y + rand(-.3, 1.5), z: _bh.z + rand(-.6, .6), vx: rand(-.4, .4), vy: rand(1.5, 3), vz: rand(-.4, .4), life: rand(.4, .8), size: rand(.12, .22), col: Math.random() < .5 ? 0xff7a20 : 0xffc040, grav: 0 }); }
  const face = (k = 4) => { e.yaw += angDiff(e.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-k * dt)); };
  const [aR, aL] = e.arms, ph = e.ph, spd = ph === 3 ? 1.25 : ph === 2 ? 1.1 : 1;
  let walk = 0;
  aL.rotation.set(-.2, 0, .3); e.torso.rotation.set(0, 0, 0); e.body.position.y = 0;
  switch (e.state) {
    case 'intro': aR.rotation.set(-.4, 0, -.1); e.head.rotation.x = .4 - Math.min(1, e.st / 2) * .4; if (e.st > 3) { e.state = 'walk'; e.st = 0; } break;
    case 'walk': {
      face(3 * spd); aR.rotation.set(-.5, 0, -.2);
      if (d > 4.5) { moveE(e, dx, dz, (ph === 3 ? 4.8 : ph === 2 ? 4.2 : 3.4), dt); walk = 1; }
      if (e.st > (ph === 3 ? .55 : ph === 2 ? .8 : 1.1)) { e.state = bossChoose(e, d); e.st = 0; }
      break;
    }
    case 'phase': { // phase change: an unstoppable roar that pushes the hero back
      aR.rotation.set(-2.6, 0, -.6); aL.rotation.set(-2.6, 0, .6); e.head.rotation.x = -.4;
      if (e.st - dt <= 0) { if (typeof cineWardenPhase === 'function' && !CINE.on) cineWardenPhase(e, ph); SFX.boom(); CAM.shake = .7; banner(ph === 3 ? 'The Warden burns' : 'The Warden rises in fury', ph === 3 ? 'Its blade catches the stolen Ember' : 'Phase two', 2.4); }
      if (e.st > .5 && !e.pushed) { e.pushed = true; e.wave = { r: 1, x: e.x, z: e.z, hit: false }; spawnBurst(e.x, e.y + 2, e.z, ph === 3 ? 0xff6a1a : 0xffa040, 40, 12, .2);
        if (d < 9) { P.vel.x += dx / (d || 1) * 18; P.vel.z += dz / (d || 1) * 18; } }
      if (e.st > 1.8) { e.pushed = false; e.state = 'walk'; e.st = 0; e.head.rotation.x = 0;
        if (ph === 2 && !e.summoned) { e.summoned = true; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const w = spawnEnemy('wisp', ARENA.x + Math.cos(a) * 15, ARENA.z + Math.sin(a) * 15, { trial: true }); w.state = 'chase'; } }
        if (ph === 3) { e.rainCd = 1.5; for (let i = 0; i < 2; i++) { const a = rand(0, TAU); const w = spawnEnemy('wisp', ARENA.x + Math.cos(a) * 15, ARENA.z + Math.sin(a) * 15, { trial: true }); w.state = 'chase'; } } }
      break;
    }
    case 'windSweep': face(5 * spd); aR.rotation.set(-1.4, -1.6 * e.sdir, 0); e.torso.rotation.y = -.6 * e.sdir; if (e.st > (e.combo2 ? .35 : .75) / spd) { e.state = 'sweep'; e.st = 0; e.didHit = false; SFX.swing(); } break;
    case 'sweep': { const k = Math.min(1, e.st / .25); aR.rotation.set(-1.4, lerp(-1.6, 1.6, k) * e.sdir, 0); e.torso.rotation.y = lerp(-.6, .7, k) * e.sdir;
      if (!e.didHit && e.st > .06 && e.st < .25 && d < 8.6 && P.roll > 0 && G.time0 - (P.rollT0 || 0) < .32) { e.didHit = true; perfectDodge(e); }
      if (!e.didHit && e.st > .06 && e.st < .25 && d < 7.6 && Math.abs(angDiff(e.yaw, Math.atan2(dx, dz))) < 1.8 && P.pos.y - e.y < 3) { e.didHit = true; const r = hurtHero(ph === 3 ? 7 : 6, e.x, e.z, { kb: 14 }); if (r === 'parry') { bossStagger(e, 'Parried! The Warden reels!'); e.combo = 0; e.combo2 = false; break; } }
      if (e.combo > 0 && e.st > .45) { e.combo--; e.combo2 = true; e.sdir = -e.sdir; e.state = 'windSweep'; e.st = 0; break; }
      if (e.st > .9) { e.combo2 = false; e.sdir = 1; e.state = 'walk'; e.st = 0; } break; }
    case 'windSlam': face(3); aR.rotation.set(-3, 0, -.1); e.body.position.y = Math.min(1, e.st) * .4;
      if (e.st - dt <= 0) { e.slamAt = { x: e.x + Math.sin(e.yaw) * 3, z: e.z + Math.cos(e.yaw) * 3 }; tele(e.slamAt.x, e.slamAt.z, 5, .9 / spd, { col: 0xffa040 }); }
      if (e.st > .9 / spd) { e.state = 'slam'; e.st = 0; e.didHit = false; } break;
    case 'slam': aR.rotation.set(-.6, 0, 0); e.torso.rotation.x = .35;
      if (!e.wave && !e.didHit && e.st > .05) { e.didHit = true; const w = e.slamAt || { x: e.x, z: e.z }; e.wave = { r: 1, x: w.x, z: w.z, hit: false }; SFX.boom(); CAM.shake = .55; spawnBurst(w.x, e.y + .3, w.z, 0xffa040, 26, 9, .16); if (Math.hypot(P.pos.x - w.x, P.pos.z - w.z) < 5) hurtHero(6, w.x, w.z, { kb: 12 }); }
      if (e.st > 1.0) { e.state = ph === 1 && Math.random() < .5 ? 'stunned' : 'walk'; e.st = 0; } break;
    case 'windLeap': { // crouch, then leap onto where the hero is heading; the landing spot glows
      face(6); e.body.position.y = -Math.min(1, e.st / .5) * .5; aR.rotation.set(-2.4, 0, -.2);
      const wt = (ph === 3 ? .5 : .65);
      if (e.st > wt) { let tx = P.pos.x + P.vel.x * .45, tz = P.pos.z + P.vel.z * .45; const dc = Math.hypot(tx - ARENA.x, tz - ARENA.z); if (dc > 24) { tx = ARENA.x + (tx - ARENA.x) / dc * 24; tz = ARENA.z + (tz - ARENA.z) / dc * 24; }
        e.leap = { x0: e.x, z0: e.z, x: tx, z: tz, t: .85 }; tele(tx, tz, 4.6, .85, { col: 0xff7a2a }); e.yaw = Math.atan2(tx - e.x, tz - e.z); e.state = 'leap'; e.st = 0; SFX.swing(); spawnBurst(e.x, e.y + .2, e.z, 0xc8b89a, 16, 5, .18); }
      break; }
    case 'leap': { const L = e.leap, k = Math.min(1, e.st / L.t); e.x = lerp(L.x0, L.x, k); e.z = lerp(L.z0, L.z, k); e.body.position.y = Math.sin(k * Math.PI) * 7; aR.rotation.set(-3, 0, -.1);
      if (k >= 1) { e.state = 'land'; e.st = 0; SFX.boom(); CAM.shake = .7; spawnBurst(e.x, e.y + .3, e.z, 0xc8b89a, 30, 10, .22); spawnBurst(e.x, e.y + .3, e.z, 0xffa040, 16, 8, .14);
        if (ph >= 2) e.wave = { r: 1, x: e.x, z: e.z, hit: false };
        if (d < 4.9 && P.pos.y - e.y < 3) hurtHero(ph === 3 ? 7 : 6, e.x, e.z, { kb: 15 }); }
      break; }
    case 'land': aR.rotation.set(-.6, 0, 0); e.torso.rotation.x = .3; e.body.position.y = -.3; if (e.st > (ph === 3 ? .7 : 1.1)) { e.state = 'walk'; e.st = 0; } break; // open for a moment after landing
    case 'windCharge': { // lowers its blade, a lane lights up, then it charges; if it misses it slams into the barrier and is dazed
      if (e.st - dt <= 0) { e.cdir = Math.atan2(dx, dz); teleLane(e.x, e.z, e.cdir, 32, 3.6, (ph === 3 ? .7 : .95), { col: 0xff5a1a }); }
      e.yaw += angDiff(e.yaw, e.cdir) * (1 - Math.exp(-10 * dt)); aR.rotation.set(-1.2, .6, 0); e.torso.rotation.x = .3; e.body.position.y = -.25;
      if (e.st > (ph === 3 ? .7 : .95)) { e.state = 'charge'; e.st = 0; e.didHit = false; SFX.swing(); } break; }
    case 'charge': { aR.rotation.set(-1.2, .6, 0); e.torso.rotation.x = .4; walk = 1;
      const sp = ph === 3 ? 20 : 17; e.x += Math.sin(e.cdir) * sp * dt; e.z += Math.cos(e.cdir) * sp * dt;
      if (Math.random() < .8) spawnBurst(e.x, e.y + .2, e.z, hot ? 0xff7a20 : 0xc8b89a, 2, 3, .18);
      if (!e.didHit && d < 3.2 && P.pos.y - e.y < 3) { e.didHit = true; const r = hurtHero(ph === 3 ? 7 : 6, e.x, e.z, { kb: 18 }); if (r === 'parry') { bossStagger(e, 'Parried! The Warden reels!'); break; } }
      if (Math.hypot(e.x - ARENA.x, e.z - ARENA.z) > 25.5) { const dc = Math.hypot(e.x - ARENA.x, e.z - ARENA.z); e.x = ARENA.x + (e.x - ARENA.x) / dc * 25.5; e.z = ARENA.z + (e.z - ARENA.z) / dc * 25.5;
        SFX.boom(); CAM.shake = .8; spawnBurst(e.x, e.y + 3, e.z, 0xffd080, 40, 12, .2); e.crashes++; bossStagger(e, e.crashes === 1 ? 'The Warden crashed into the barrier! Strike now!' : ''); break; }
      if (e.st > 2) { e.state = 'walk'; e.st = 0; } break; }
    case 'windBolt': face(6); aL.rotation.set(-1.6, 0, 0); if (e.st > .8 / spd) { const from = new V3(e.x + Math.sin(e.yaw) * 2, e.y + 4.5, e.z + Math.cos(e.yaw) * 2), n = ph === 3 ? 2 : 1; for (let i = -n; i <= n; i++) { const a = e.yaw + i * .3; fireBolt(from, new V3(Math.sin(a) * 13, -1, Math.cos(a) * 13), 4, e); } SFX.spin(); e.state = 'recover'; e.st = 0;
      if (!G.boltTip) { G.boltTip = true; toast('Block the fire with your shield to send it back'); } } break;
    case 'windRain': aR.rotation.set(-3, 0, -.4); aL.rotation.set(-3, 0, .4); e.head.rotation.x = -.5; if (e.st > .9) { bossRain(e); e.rainCd = 9; e.state = 'recover'; e.st = 0; e.head.rotation.x = 0; SFX.boom(); spawnBurst(e.x, e.y + 7, e.z, 0xff7a20, 30, 8, .2); } break;
    case 'recover': aL.rotation.set(-1, 0, 0); if (e.st > (ph === 3 ? .7 : 1.1)) { e.state = 'walk'; e.st = 0; } break;
    case 'stunned': aR.rotation.set(.2, 0, -.4); aL.rotation.set(.2, 0, .4); e.torso.rotation.x = .5; e.body.position.y = -.5; e.head.rotation.x = .5; if (Math.random() < dt * 8) spawnBurst(e.x, e.y + 6, e.z, 0xfff0a0, 1, 1.5, .12); if (e.st > 2.6) { e.state = 'walk'; e.st = 0; e.head.rotation.x = 0; updateBossBar(); } break;
    case 'dying': e.torso.rotation.x = Math.min(.9, e.st * .4); e.body.position.y = -e.st * .3; if (Math.random() < .5) spawnBurst(e.x + rand(-2, 2), e.y + rand(1, 5), e.z + rand(-2, 2), Math.random() < .5 ? 0xffa040 : 0xfff0c0, 3, 5, .15);
      if (e.st > 3.2) { e.alive = false; e.g.visible = false; spawnBurst(e.x, e.y + 3, e.z, 0xfff0c0, 60, 14, .2); SFX.get(); $('#bossbar').classList.add('hidden'); onBossDefeated(); } break;
  }
  const s = Math.sin(e.phase * 6);
  e.legs[0].rotation.x = s * .5 * walk; e.legs[1].rotation.x = -s * .5 * walk;
  if (e.wave) { const w = e.wave; w.r += 15 * dt; waveMesh.visible = true; waveMesh.position.set(w.x, getFloor(w.x, w.z) + .3, w.z); waveMesh.scale.set(w.r, w.r, 1); waveMesh.material.opacity = Math.max(0, 1 - w.r / 26);
    const pd = Math.hypot(P.pos.x - w.x, P.pos.z - w.z); if (!w.hit && Math.abs(pd - w.r) < .9 && P.pos.y - getFloor(P.pos.x, P.pos.z) < .5) { w.hit = true; hurtHero(4, w.x, w.z, { unblockable: true, kb: 8 }); }
    if (w.r > 26) { e.wave = null; waveMesh.visible = false; } }
  if (e.skin) {
    const A = e.skin.anim, st = e.state, d2 = n => A.dur(n);
    if (st !== e.skin.last) { if (/^wind|stunned|phase|land|leap/.test(st)) e.skin.n = (e.skin.n || 0) + 1; e.skin.last = st; }
    if (st === 'intro') A.play('Skeletons_Awaken_Floor', { once: true, ts: .8 });
    else if (st === 'walk') A.play(walk ? (ph >= 2 ? 'Running_C' : 'Walking_D_Skeletons') : 'Idle_Combat', { ts: walk ? (ph >= 2 ? .8 * spd : .75) : 1 });
    else if (st === 'phase') A.play('Taunt', { once: true, ts: .9, id: e.skin.n });
    else if (st === 'windSweep' || st === 'sweep') A.play('2H_Melee_Attack_Slice', { once: true, id: 'sw' + e.skin.n, ts: d2('2H_Melee_Attack_Slice') * .5 / ((e.combo2 ? .35 : .75) / spd + .07) });
    else if (st === 'windSlam' || st === 'slam') A.play('1H_Melee_Attack_Jump_Chop', { once: true, id: 'sl' + e.skin.n, ts: d2('1H_Melee_Attack_Jump_Chop') * .55 / (.9 / spd + .05) });
    else if (st === 'windLeap') A.play('Jump_Start', { once: true, id: e.skin.n, ts: 1 });
    else if (st === 'leap') A.play('Jump_Idle', { ts: 1 });
    else if (st === 'land') A.play('Jump_Land', { once: true, id: e.skin.n, ts: .8 });
    else if (st === 'windCharge') A.play('Idle_Combat', { ts: 1.6 });
    else if (st === 'charge') A.play('Running_B', { ts: 1.4 });
    else if (st === 'windBolt' || st === 'windRain') A.play('Spellcast_Shoot', { once: true, ts: st === 'windRain' ? .7 : 1, id: e.skin.n });
    else if (st === 'recover') A.play('Idle_Combat');
    else if (st === 'stunned') A.play('Hit_B', { once: true, ts: .5, id: e.skin.n });
    else if (st === 'dying') A.play('Death_C_Skeletons', { once: true, ts: .6 });
    A.update(dt);
  }
  e.y = groundH(e.x, e.z); e.pos.set(e.x, e.y + 3, e.z); e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw;
  const pdx = P.pos.x - e.x, pdz = P.pos.z - e.z, pd = Math.hypot(pdx, pdz); if (pd < 2.2 && pd > .01 && e.state !== 'dying' && e.state !== 'leap') { P.pos.x = e.x + pdx / pd * 2.2; P.pos.z = e.z + pdz / pd * 2.2; }
}
