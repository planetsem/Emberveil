/* =========================================================
   HERO: model, poses, movement, combat, bow, camera
   ========================================================= */
const hero = new THREE.Group(); scene.add(hero);
const HMAT = {
  skin: TOON(0xf2c9a2), tunic: TOON(0x2f6e7a), tunic2: TOON(0x23545e), pants: TOON(0x4c3d35), boot: TOON(0x5c3b27),
  hair: TOON(0x5b3420), scarf: TOON(0xc8433a), leather: TOON(0x7a4e2e), steel: TOON(0xdfe6ee, { emissive: 0xff7a2a, emissiveIntensity: 0 }),
  gold: TOON(0xd9a441), wood: TOON(0x8a5a35), eye: new THREE.MeshBasicMaterial({ color: 0x1b1512 }), sail: TOON(0xf1e4c4, { side: THREE.DoubleSide }), sailR: TOON(0xb9442f, { side: THREE.DoubleSide }), string: new THREE.MeshBasicMaterial({ color: 0xeeeeee })
};
const J = {}; // joints
function grp(parent, x = 0, y = 0, z = 0, order) { const g = new THREE.Group(); g.position.set(x, y, z); if (order) g.rotation.order = order; parent.add(g); return g; }
(function buildHero() {
  const OL = .022;
  J.root = grp(hero); J.hips = grp(J.root, 0, .92, 0); J.torso = grp(J.hips, 0, .02, 0, 'YXZ');
  M(new THREE.CylinderGeometry(.24, .3, .58, 14), HMAT.tunic, 0, .3, 0, J.torso, OL);
  M(new THREE.CylinderGeometry(.31, .4, .34, 14), HMAT.tunic2, 0, -.06, 0, J.torso, OL);
  M(new THREE.CylinderGeometry(.315, .315, .08, 14), HMAT.leather, 0, .08, 0, J.torso);
  M(new THREE.BoxGeometry(.1, .1, .04), HMAT.gold, 0, .08, .31, J.torso);
  M(new THREE.TorusGeometry(.19, .075, 8, 16), HMAT.scarf, 0, .6, 0, J.torso, OL).rotation.x = Math.PI / 2;
  J.scarfTail = grp(J.torso, .08, .6, -.18); M(new THREE.BoxGeometry(.13, .5, .035), HMAT.scarf, 0, -.22, 0, J.scarfTail, OL);
  J.head = grp(J.torso, 0, .78, .02, 'YXZ');
  M(new THREE.SphereGeometry(.26, 18, 14), HMAT.skin, 0, 0, 0, J.head, OL);
  const hairCap = M(new THREE.SphereGeometry(.285, 18, 12, 0, TAU, 0, Math.PI * .56), HMAT.hair, 0, .02, -.02, J.head, OL); hairCap.rotation.x = -.25;
  for (let i = 0; i < 5; i++) { const c = M(new THREE.ConeGeometry(.07, .2, 6), HMAT.hair, -.16 + i * .08, .17, .2, J.head); c.rotation.x = 1.9; c.rotation.z = (i - 2) * .2; }
  for (let i = 0; i < 3; i++) { const c = M(new THREE.ConeGeometry(.09, .3, 6), HMAT.hair, -.1 + i * .1, .05, -.26, J.head); c.rotation.x = -2.3; }
  for (const s of [-1, 1]) { M(new THREE.SphereGeometry(.035, 8, 6), HMAT.eye, s * .09, .01, .235, J.head); M(new THREE.ConeGeometry(.05, .14, 6), HMAT.skin, s * .26, .0, -.02, J.head).rotation.z = -s * 1.4; }
  const arm = (side) => {
    const sh = grp(J.torso, side * .34, .5, 0, 'YXZ');
    M(new THREE.SphereGeometry(.1, 10, 8), HMAT.tunic, 0, 0, 0, sh, OL);
    M(new THREE.CylinderGeometry(.08, .07, .32, 10), HMAT.tunic, 0, -.16, 0, sh, OL);
    const fo = grp(sh, 0, -.32, 0);
    M(new THREE.CylinderGeometry(.068, .058, .27, 10), HMAT.skin, 0, -.13, 0, fo, OL);
    M(new THREE.CylinderGeometry(.075, .075, .1, 10), HMAT.leather, 0, -.18, 0, fo);
    M(new THREE.SphereGeometry(.075, 10, 8), HMAT.skin, 0, -.3, 0, fo, OL);
    const hand = grp(fo, 0, -.3, 0);
    return { sh, fo, hand };
  };
  const R = arm(-1), L = arm(1); J.armR = R.sh; J.foreR = R.fo; J.handR = R.hand; J.armL = L.sh; J.foreL = L.fo; J.handL = L.hand;
  const leg = (side) => {
    const hp = grp(J.hips, side * .14, -.02, 0);
    M(new THREE.CylinderGeometry(.11, .09, .42, 10), HMAT.pants, 0, -.21, 0, hp, OL);
    const sh = grp(hp, 0, -.42, 0);
    M(new THREE.CylinderGeometry(.09, .075, .4, 10), HMAT.boot, 0, -.2, 0, sh, OL);
    M(new THREE.BoxGeometry(.15, .1, .27), HMAT.boot, 0, -.42, .05, sh);
    return { hp, sh };
  };
  const LR = leg(-1), LL = leg(1); J.legR = LR.hp; J.shinR = LR.sh; J.legL = LL.hp; J.shinL = LL.sh;
  // sword
  J.sword = new THREE.Group();
  M(new THREE.CylinderGeometry(.03, .03, .22, 8), HMAT.leather, 0, -.02, 0, J.sword);
  M(new THREE.SphereGeometry(.045, 8, 6), HMAT.gold, 0, -.14, 0, J.sword);
  M(new THREE.BoxGeometry(.3, .05, .07), HMAT.gold, 0, .1, 0, J.sword);
  J.blade = M(new THREE.BoxGeometry(.075, .88, .022), HMAT.steel, 0, .56, 0, J.sword, .015);
  M(new THREE.ConeGeometry(.053, .12, 4), HMAT.steel, 0, 1.06, 0, J.sword).rotation.y = Math.PI / 4;
  // shield
  J.shield = new THREE.Group();
  const sd = M(new THREE.CylinderGeometry(.36, .36, .06, 18), HMAT.wood, 0, 0, 0, J.shield, OL); sd.rotation.z = Math.PI / 2;
  const rim = M(new THREE.TorusGeometry(.36, .03, 6, 22), HMAT.steel, 0, 0, 0, J.shield); rim.rotation.y = Math.PI / 2;
  const em = M(new THREE.CircleGeometry(.14, 4), HMAT.scarf, .035, 0, 0, J.shield); em.rotation.y = Math.PI / 2;
  // bow
  J.bow = new THREE.Group();
  const bowCurve = new THREE.QuadraticBezierCurve3(new V3(0, -.62, 0), new V3(0, 0, .32), new V3(0, .62, 0));
  M(new THREE.TubeGeometry(bowCurve, 12, .025, 6), HMAT.wood, 0, 0, 0, J.bow);
  J.bowString = M(new THREE.CylinderGeometry(.006, .006, 1.24, 3), HMAT.string, 0, 0, 0, J.bow);
  // glider
  J.glider = grp(J.root, 0, 2.15, .05); J.glider.visible = false;
  const sail = new THREE.PlaneGeometry(2.8, 1.3, 12, 2); { const p = sail.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -Math.cos(x / 1.4 * 1.2) * .35); p.setY(i, p.getY(i) - Math.abs(x) * .12); } sail.computeVertexNormals(); }
  const sm = M(sail, HMAT.sail, 0, 0, 0, J.glider); sm.rotation.x = -Math.PI / 2 + .25;
  const stripe = new THREE.PlaneGeometry(2.82, .26, 12, 1); { const p = stripe.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -Math.cos(x / 1.4 * 1.2) * .35 + .01); p.setY(i, p.getY(i) - Math.abs(x) * .12 - .25); } }
  const st = M(stripe, HMAT.sailR, 0, 0, 0, J.glider); st.rotation.x = -Math.PI / 2 + .25;
  for (const s of [-1, 1]) { const h = M(new THREE.CylinderGeometry(.018, .018, .95, 4), HMAT.wood, s * .32, -.48, 0, J.glider); h.rotation.z = s * .3; }
  // back anchors
  J.back = grp(J.torso, 0, .32, -.27);
  hero.traverse(o => { if (o.isMesh) o.castShadow = true; });
})();
const swordTrail = (() => {
  const N = 14, pos = new Float32Array(N * 2 * 3), al = new Float32Array(N * 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
  const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(0xfff2d0) } },
    vertexShader: 'attribute float alpha;varying float vA;void main(){vA=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 col;varying float vA;void main(){gl_FragColor=vec4(col*vA,vA);}' });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  const pts = []; return { mesh, mat, push(a, b, on) { pts.unshift({ a: a.clone(), b: b.clone(), on }); if (pts.length > N) pts.pop(); for (let i = 0; i < N; i++) { const p = pts[Math.min(i, pts.length - 1)]; pos.set([p.a.x, p.a.y, p.a.z], i * 6); pos.set([p.b.x, p.b.y, p.b.z], i * 6 + 3); const v = p.on ? (1 - i / N) * .75 : 0; al[i * 2] = v * .2; al[i * 2 + 1] = v; } g.attributes.position.needsUpdate = true; g.attributes.alpha.needsUpdate = true; } };
})();

/* ---------- player state ---------- */
const P = {
  pos: new V3(VILLAGE.x + 2, VY + 1, VILLAGE.z + 22), vel: new V3(), yaw: Math.PI, onGround: false, state: 'ground', st: 0,
  hp: 12, maxHp: 12, sta: 100, maxSta: 100, exhausted: false, staDelay: 0,
  atk: 0, atkT: 0, atkQ: false, atkId: 0, charge: 0, roll: 0, rollDir: new V3(), iframe: 0, hurtT: 0,
  shield: false, aim: false, aimT: 0, gliding: false, climb: false, swim: false, lock: null, lastSafe: new V3(), safeT: 0,
  fallStart: 0, phase: 0, spin: 0, drawn: false, drawT: 0, ladder: null, dead: false, stepT: 0, airT: 0, coyote: 0
};
P.lastSafe.copy(P.pos);
const CAM = { yaw: Math.PI, pitch: .32, dist: 7.5, d: 7.5, tgt: new V3(), shake: 0, aimK: 0, fov: 60, auto: 0, pos: new V3() };
const HAS = { glider: false };

/* ---------- poses ---------- */
const POSE = {};
const JN = ['hipsY', 'hipsX', 'hipsZ', 'torsoX', 'torsoY', 'torsoZ', 'headX', 'headY', 'armRX', 'armRY', 'armRZ', 'foreRX', 'armLX', 'armLY', 'armLZ', 'foreLX', 'legRX', 'legRZ', 'shinRX', 'legLX', 'legLZ', 'shinLX', 'blade', 'rootX', 'rootY'];
JN.forEach(k => POSE[k] = 0); POSE.hipsY = .92; POSE.blade = 2.3;
const cur = Object.assign({}, POSE);
function applyPose(dt, rate = 14) {
  const k = 1 - Math.exp(-rate * dt);
  for (const n of JN) cur[n] += (POSE[n] - cur[n]) * (n === 'rootX' || n === 'rootY' ? 1 : k);
  J.hips.position.y = cur.hipsY; J.hips.rotation.set(cur.hipsX, 0, cur.hipsZ);
  J.torso.rotation.set(cur.torsoX, cur.torsoY, cur.torsoZ); J.head.rotation.set(cur.headX, cur.headY, 0);
  J.armR.rotation.set(cur.armRX, cur.armRY, cur.armRZ); J.foreR.rotation.x = cur.foreRX;
  J.armL.rotation.set(cur.armLX, cur.armLY, cur.armLZ); J.foreL.rotation.x = cur.foreLX;
  J.legR.rotation.set(cur.legRX, 0, cur.legRZ); J.shinR.rotation.x = cur.shinRX;
  J.legL.rotation.set(cur.legLX, 0, cur.legLZ); J.shinL.rotation.x = cur.shinLX;
  J.root.rotation.set(cur.rootX, cur.rootY, 0);
  if (J.sword.parent === J.handR) J.sword.rotation.set(cur.blade - cur.armRX - cur.foreRX, 0, 0);
}
function setBase() { for (const n of JN) POSE[n] = 0; POSE.hipsY = .92; POSE.blade = 2.3; POSE.armRZ = -.12; POSE.armLZ = .12; }
function equip(drawn) {
  P.drawn = drawn;
  if (drawn) { J.handR.add(J.sword); J.sword.position.set(0, 0, 0); J.foreL.add(J.shield); J.shield.position.set(.1, -.16, 0); J.shield.rotation.set(0, 0, 0); }
  else { J.back.add(J.sword); J.sword.position.set(-.12, .05, -.02); J.sword.rotation.set(0, 0, 2.5); J.back.add(J.shield); J.shield.position.set(.05, -.05, -.03); J.shield.rotation.set(0, Math.PI / 2, 0); }
}
function holdBow(on) {
  if (on) { J.handL.add(J.bow); J.bow.position.set(0, -.02, .02); J.bow.rotation.set(Math.PI / 2, 0, 0); }
  else { J.back.add(J.bow); J.bow.position.set(.08, .05, -.05); J.bow.rotation.set(0, Math.PI / 2, -.5); }
}
equip(false); holdBow(false);

/* ---------- hero actions ---------- */
const ATK = [
  { dur: .36, act: [.09, .2], dmg: 1, arc: 2.1, range: 2.7, k: [{ armRX: -1.35, armRY: -1.5, torsoY: -.55, blade: 1.6 }, { armRX: -1.35, armRY: 1.2, torsoY: .6, blade: 1.6 }] },
  { dur: .36, act: [.09, .2], dmg: 1, arc: 2.1, range: 2.7, k: [{ armRX: -1.6, armRY: 1.1, torsoY: .6, blade: 1.75 }, { armRX: -1.2, armRY: -1.4, torsoY: -.6, blade: 1.45 }] },
  { dur: .48, act: [.16, .28], dmg: 2, arc: 1.5, range: 3.0, k: [{ armRX: -3.0, armRY: -.2, torsoX: -.25, blade: .2 }, { armRX: -.7, armRY: 0, torsoX: .35, blade: 1.9 }] },
];
const ATKH = [
  { dur: .62, act: [.26, .4], dmg: 1.4, arc: 2.6, range: 3.3, k: [{ armRX: -2.4, armRY: -1.2, torsoY: -.7, blade: 1 }, { armRX: -1.1, armRY: 1.2, torsoY: .7, blade: 1.7 }] },
  { dur: .62, act: [.26, .4], dmg: 1.4, arc: 2.2, range: 3.3, k: [{ armRX: -3, armRY: 0, blade: .2 }, { armRX: -.6, armRY: 0, blade: 1.9 }] },
  { dur: .75, act: [.2, .55], dmg: 1.8, arc: TAU, range: 3.4, k: [{ armRX: -1.4, armRY: -1.5, blade: 1.6 }, { armRX: -1.4, armRY: 1.5, blade: 1.6 }] },
];
const ATKF = ATK.map(a => Object.assign({}, a, { dur: a.dur * .75, act: [a.act[0] * .75, a.act[1] * .75] }));
function atkTable() { const d = typeof eqDef === 'function' && G.inv ? eqDef('weapons') : null; return d && d.heavy ? ATKH : d && d.fast ? ATKF : ATK; }
function canAct() { return G.started && !G.paused && !G.dialog && !P.dead && !G.cine && P.state !== 'ladder'; }
/* soft targeting: turn toward and step into the nearest foe in front, like a real action game */
function softTarget(yaw) {
  let best = null, bs = 1e9;
  for (const e of ENEMIES) { if (!e.alive) continue; const dx = e.x - P.pos.x, dz = e.z - P.pos.z, d = Math.hypot(dx, dz); if (d > 5.2 || Math.abs((e.y || 0) - P.pos.y) > 2.5) continue;
    const da = Math.abs(angDiff(yaw, Math.atan2(dx, dz))); if (da > 1.15) continue; const sc = d + da * 2.2; if (sc < bs) { bs = sc; best = e; } }
  return best;
}
function aimAttack() {
  if (P.lock && P.lock.alive) { P.yaw = Math.atan2(P.lock.x - P.pos.x, P.lock.z - P.pos.z); P.atkTgt = P.lock; return; }
  const mv = moveInput(); const want = mv.lengthSq() > .01 ? Math.atan2(mv.x, mv.z) : P.yaw;
  const t = softTarget(want); P.atkTgt = t; P.yaw = t ? Math.atan2(t.x - P.pos.x, t.z - P.pos.z) : want;
}
function startAttack() {
  if (!canAct() || P.swim || P.climb || P.roll > 0) return;
  if (P.gliding) { P.gliding = false; }
  if (P.aim) return;
  if (G.flurry > 0) { doFlurry(); return; }
  if (P.surf) return;
  if (!P.drawn) equip(true);
  P.drawT = 6;
  if (P.atk > 0) { if (P.atk < 3) P.atkQ = true; return; }
  P.atk = 1; P.atkT = 0; P.atkId++; SFX.swing();
  aimAttack();
}
function doRoll() {
  if (!canAct() || !P.onGround || P.roll > 0 || P.swim || P.climb || P.exhausted || P.sta < 10) return;
  useSta(14); P.roll = .46; P.iframe = .42; P.atk = 0; P.charge = 0; P.rollT0 = G.time0;
  const mv = moveInput(); if (mv.lengthSq() < .01) mv.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); mv.normalize();
  P.rollDir.copy(mv); P.yaw = Math.atan2(mv.x, mv.z); SFX.roll();
}
function doJump() {
  if (!canAct()) return;
  if (P.aim) return;
  if (P.climb) { if (P.sta > 15 && !P.exhausted) { useSta(18); P.vel.y = 8; P.climb = false; P.onGround = false; SFX.jump(); } return; }
  if (P.surf) { endSurf(); P.vel.y = 8; P.onGround = false; SFX.jump(); return; }
  if (inp.shield && P.onGround && G.inv && canBlock() && Math.hypot(P.vel.x, P.vel.z) > 1.5 && startSurf()) return;
  if ((P.onGround || P.coyote > 0) && !P.swim) { P.vel.y = 10.2; P.onGround = false; P.coyote = 0; P.airT = 0; SFX.jump(); return; }
  if (P.swim) return;
  if (!P.onGround && HAS.glider) { if (P.gliding) { P.gliding = false; } else if (P.sta > 1 && !P.exhausted && P.airT > .12) { P.gliding = true; SFX.glide(); P.atk = 0; } }
}
function useSta(n) { P.sta = Math.max(0, P.sta - n); P.staDelay = .7; if (P.sta <= 0 && !P.exhausted) { P.exhausted = true; } }
function moveInput() {
  let f = 0, s = 0;
  if (keys.KeyW) f += 1; if (keys.KeyS) f -= 1; if (keys.KeyD) s += 1; if (keys.KeyA) s -= 1;
  if (isTouch) { f = -inp.joyY; s = inp.joyX; }
  const v = new V3(); if (!canAct()) return v;
  const y = CAM.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
  v.set(fx * f + rx * s, 0, fz * f + rz * s);
  const l = v.length(); if (l > 1) v.divideScalar(l);
  return v;
}
function hurtHero(q, sx, sz, opts = {}) {
  if (P.dead || G.cine || P.state === 'ladder') return false;
  if (P.iframe > 0 && !opts.unblockable) return false;
  const dx = P.pos.x - sx, dz = P.pos.z - sz, dl = Math.hypot(dx, dz) || 1;
  const front = Math.abs(angDiff(P.yaw, Math.atan2(sx - P.pos.x, sz - P.pos.z))) < 1.25;
  if (P.shield && front && !opts.unblockable) {
    const perfect = G.time0 - inp.shieldT < .22;
    if (perfect) { HV.parryT = G.time0 + .5; SFX.parry(); G.slow = .5; spawnBurst(P.pos.x + Math.sin(P.yaw), P.pos.y + 1.2, P.pos.z + Math.cos(P.yaw), 0xfff1b0, 18, 6, .12); toast('Perfect guard!'); return 'parry'; }
    if (G.inv) wear('shields', 1); SFX.block(); hitSpark(P.pos.x + Math.sin(P.yaw) * .7, P.pos.y + 1.1, P.pos.z + Math.cos(P.yaw) * .7, 0xffe08a, 1.4); useSta(8); P.vel.x += dx / dl * 5; P.vel.z += dz / dl * 5; spawnBurst(P.pos.x + Math.sin(P.yaw) * .6, P.pos.y + 1.1, P.pos.z + Math.cos(P.yaw) * .6, 0xffe08a, 8, 4, .08);
    return 'block';
  }
  if (G.buff && G.buff.type === 'tough') q = Math.max(1, q - 2);
  if (typeof dmgNum === 'function') dmgNum(P.pos.x, P.pos.y + 2.1, P.pos.z, q / 4, { hero: true, txt: '-' + (Math.round(q / 4 * 100) / 100) + ' ♥', small: true });
  P.kbHit = !!opts.kb || q >= 6; P.hp = Math.max(0, P.hp - q); P.iframe = .9; P.hurtT = P.kbHit ? .6 : .35; P.atk = 0; P.charge = 0; P.gliding = false;
  P.vel.x = dx / dl * (opts.kb || 9); P.vel.z = dz / dl * (opts.kb || 9); if (P.onGround) P.vel.y = 4;
  CAM.shake = Math.max(CAM.shake, .45); G.hitstop = .07; SFX.hurt(); flashHurt();
  spawnBurst(P.pos.x, P.pos.y + 1.1, P.pos.z, 0xff6050, 10, 5, .1);
  if (P.hp <= 0) heroDie();
  return true;
}
function heroDie() { P.dead = true; P.atk = 0; P.gliding = false; SFX.die(); G.stats.deaths++; setTimeout(() => showOver(), 1400); }
function flashHurt() { const h = $('#hurt'); h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 80); }

/* ---------- bow ---------- */
function aimStart() { if (!canAct() || P.swim || P.climb || P.roll > 0 || P.surf) return; if (G.inv && !equipped('bows')) { toast('No bow equipped'); return; } if (G.arrows <= 0) { toast('No arrows left'); return; } P.aim = true; P.aimT = 0; P.atk = 0; holdBow(true); SFX.draw(); if (P.drawn) equip(false); }
function aimEnd(shoot = true) {
  if (!P.aim) return; P.aim = false;
  const bd = G.inv ? eqDef('bows') : null;
  if (shoot) shootArrow();
  setTimeout(() => { if (!P.aim) holdBow(false); }, 250);
}
/* fire at whatever is under the crosshair: march the camera ray to the first enemy, target or ground, then aim a little high for the drop */
function aimPoint() {
  const dir = new V3(); camera.getWorldDirection(dir); const p = new V3();
  for (let d = 2; d < 160; d += .5) { p.copy(camera.position).addScaledVector(dir, d);
    if (d > CAM.dist + .5) { for (const e of ENEMIES) if (e.alive && Math.hypot(p.x - e.x, p.z - e.z) < e.r + .25 && p.y > e.y - .2 && p.y < e.y + e.h + .2) return p;
      for (const h of HITTABLES) if (!h.dead && p.distanceTo(_v.set(h.x, h.y, h.z)) < h.r + .2) return p; }
    if (!P.planet && p.y < groundH(p.x, p.z) && d > CAM.dist) return p; }
  return p;
}
function shootArrow() {
  const bd = G.inv ? eqDef('bows') : null;
  if (P.aimT <= (bd && bd.xbow ? .5 : bd && bd.p >= 3 && !bd.xbow ? .2 : .28) || G.arrows <= 0) return false;
  G.arrows--; SFX.bow(); if (G.inv) wear('bows', 1);
  const from = new V3(P.pos.x, P.pos.y + 1.45, P.pos.z).addScaledVector(new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), .5);
  const tgt = aimPoint(), sp = 62, t = from.distanceTo(tgt) / sp; tgt.y += .5 * 6 * t * t;
  fireArrow(from, tgt.sub(from).normalize().multiplyScalar(sp), 'hero', bd ? bd.p : 2);
  P.aimT = 0; if (G.arrows <= 0) aimEnd(false); return true;
}

/* ---------- update ---------- */
const _v = new V3(), _tip = new V3(), _base = new V3();
const GRAV = 30;
function updateHero(dt) {
  if (P.riding) { hero.position.copy(P.pos); hero.rotation.y += dt * (P.plunge ? 2.5 : 9); if (HV.on) heroAnimModel(dt, 0, false); return; }
  if (P.planet && !P.dead) return planetHero(dt);
  if (P.dead && HV.on) { heroAnimModel(dt, 0, false); hero.position.copy(P.pos); return; }
  if (P.dead) { setBase(); POSE.hipsY = .25; POSE.rootX = -1.5; POSE.torsoX = .2; applyPose(dt, 5); hero.position.copy(P.pos); return; }
  P.iframe -= dt; P.hurtT -= dt; P.drawT -= dt; P.staDelay -= dt; P.coyote -= dt;
  if (P.drawn && P.drawT < 0 && !P.lock && !P.shield && P.atk === 0) equip(false);
  if (P.state === 'ladder') return updateLadder(dt);
  if (P.surf) return updateSurf(dt);
  if (P.flurryHits > 0) { updateFlurry(dt); hero.position.copy(P.pos); hero.rotation.y = P.yaw; animateHero(dt, 0, false); return; }
  const mv = moveInput(), mlen = mv.length();
  P.shield = inp.shield && (!G.inv || canBlock()) && canAct() && !P.aim && !P.swim && !P.climb && P.roll <= 0 && P.atk === 0 && !P.gliding;
  if (P.shield && !P.drawn) equip(true); if (P.shield) P.drawT = 4;
  const sprint = (keys.ShiftLeft || keys.ShiftRight || inp.sprint) && mlen > .2 && !P.exhausted && !P.shield && !P.aim && P.atk === 0 && P.charge <= 0;
  if (P.lock && (!P.lock.alive || P.lock.pos.distanceTo(P.pos) > 32)) setLock(null);

  // charge spin
  if (inp.atk && P.atk === 0 && P.roll <= 0 && !P.aim && canAct() && !P.swim && !P.climb && inp.atkHeld > .32 && P.sta > 5 && !P.exhausted) P.charge += dt; else if (!inp.atk && P.charge > 0) { if (P.charge > .45 && P.sta >= 20) spinAttack(); P.charge = 0; } else if (!inp.atk) P.charge = 0;

  // water / climb detection
  const floor = getFloor(P.pos.x, P.pos.z, P.pos.y);
  const depth = SEA - floor;
  const wasSwim = P.swim;
  P.swim = !P.climb && (wasSwim ? depth > .85 : depth > 1.3) && P.pos.y < SEA + .2;
  if (P.swim && !wasSwim) { SFX.splash(); spawnBurst(P.pos.x, SEA, P.pos.z, 0xcfeeff, 14, 4, .1); P.gliding = false; P.atk = 0; P.charge = 0; if (P.aim) aimEnd(false); }

  let speed = 5.4;
  if (sprint) speed = 9.2; if (P.shield) speed = 2.6; if (P.aim) speed = 2.8; if (P.exhausted) speed = 3.2; if (P.charge > 0) speed = 1.6;
  if (P.swim) speed = (sprint ? 6.2 : 4) * (G.pearls && G.pearls.charm ? 1.25 : 1);
  if (G.buff && G.buff.type === 'swift') speed *= 1.25; if (heavyWeapon && G.inv && heavyWeapon() && P.atk > 0) speed *= .6;
  const target = mv.clone().multiplyScalar(speed);

  if (P.roll > 0) {
    P.roll -= dt; const k = P.roll / .46; target.copy(P.rollDir).multiplyScalar(5 + k * 8);
    P.vel.x = target.x; P.vel.z = target.z;
  } else if (P.atk > 0) {
    const a = atkTable()[P.atk - 1]; P.atkT += dt;
    let fwd = P.atkT < a.act[1] ? 3.2 : 0;
    if (fwd && P.atkTgt && P.atkTgt.alive) { const d = Math.hypot(P.atkTgt.x - P.pos.x, P.atkTgt.z - P.pos.z); fwd = clamp((d - 1.45) / Math.max(.08, a.act[1] - P.atkT), 0, 10); P.yaw = Math.atan2(P.atkTgt.x - P.pos.x, P.atkTgt.z - P.pos.z); }
    P.vel.x = lerp(P.vel.x, Math.sin(P.yaw) * fwd, 1 - Math.exp(-14 * dt)); P.vel.z = lerp(P.vel.z, Math.cos(P.yaw) * fwd, 1 - Math.exp(-14 * dt));
    if (P.atkT >= a.act[0] && P.atkT <= a.act[1]) swordHits(a);
    if (P.atkT >= a.dur) { if (P.atkQ && P.atk < 3) { P.atk++; P.atkT = 0; P.atkQ = false; P.atkId++; SFX.swing(); aimAttack(); } else { P.atk = 0; P.atkQ = false; } }
  } else if (P.spin > 0) {
    P.spin -= dt; P.vel.x *= .9; P.vel.z *= .9;
    if (P.spin > .1) swordHits({ dmg: 2, arc: TAU, range: heavyWeapon && G.inv && heavyWeapon() ? 4 : 3.3, spin: true });
  } else {
    const acc = P.onGround || P.swim ? 13 : (P.gliding ? 2.2 : 3.2);
    if (P.gliding) { const gs = 9.5; const fw = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); const dir = mlen > .1 ? mv.clone().normalize() : fw; target.copy(dir).multiplyScalar(mlen > .1 ? gs : 6.5); }
    P.vel.x = lerp(P.vel.x, target.x, 1 - Math.exp(-acc * dt)); P.vel.z = lerp(P.vel.z, target.z, 1 - Math.exp(-acc * dt));
    // facing
    let want = null;
    if (P.aim) want = CAM.yaw + Math.PI;
    else if (P.lock && P.lock.alive && !P.gliding) want = Math.atan2(P.lock.x - P.pos.x, P.lock.z - P.pos.z);
    else if (mlen > .1) want = Math.atan2(mv.x, mv.z);
    if (want !== null) P.yaw += angDiff(P.yaw, want) * (1 - Math.exp(-(P.gliding ? 4 : 14) * dt));
  }

  // stamina
  let drain = 0;
  if (sprint && P.onGround && !P.swim) drain = 18; if (P.swim) drain = sprint ? 16 : 0; if (P.gliding) drain = 6.5; if (P.charge > 0) drain = 10;
  if (P.climb) drain = mlen > .1 ? 11 : 3;
  if (drain > 0) useSta(drain * dt);
  else if (P.staDelay <= 0 && (P.onGround || P.state === 'ladder')) { P.sta = Math.min(P.maxSta, P.sta + (P.exhausted ? 26 : 38) * dt); if (P.exhausted && P.sta >= P.maxSta * .999) P.exhausted = false; }
  if (P.gliding && (P.sta <= 0 || P.exhausted)) P.gliding = false;
  if (P.swim && P.sta <= 0) P.exhausted = true;

  // vertical
  if (P.swim) { P.vel.y = 0; P.onGround = false; P.climb = false; P.gliding = false;
    // diving: hold roll (F / L) to swim down, hold jump (Space) to swim up, otherwise drift slowly to the surface
    const down = (keys.KeyF || keys.KeyL || inp.dive) && depth > 2.4 && !P.exhausted, up = keys.Space || inp.rise;
    P.dvy = lerp(P.dvy || 0, down ? -3.6 : up ? 3.8 : (P.pos.y < SEA - .7 ? .45 : 0), 1 - Math.exp(-4 * dt));
    if (P.pos.y < SEA - .6 || P.dvy < -.2) { P.pos.y = clamp(P.pos.y + P.dvy * dt, floor + .55, SEA - .3); if (P.pos.y > SEA - .62 && P.dvy > 0) { P.dvy = 0; spawnBurst(P.pos.x, SEA, P.pos.z, 0xcfeeff, 10, 3, .1); SFX.splash(); } }
    else { P.dvy = Math.min(P.dvy, 0); P.pos.y = lerp(P.pos.y, SEA - .3 + Math.sin(G.time0 * 2.4) * .05, 1 - Math.exp(-8 * dt)); } }
  else if (P.climb) { P.vel.y = 0; }
  else {
    P.vel.y -= GRAV * dt * (P.gliding ? .0 : 1);
    if (P.gliding) P.vel.y = lerp(P.vel.y, -2.6, 1 - Math.exp(-6 * dt));
    if (P.vel.y < -42) P.vel.y = -42;
  }

  // horizontal move with slope / climb
  const nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt;
  let climbing = false;
  // reaching the shore: step out onto low banks, climb out where it is steep
  P.under = P.swim && P.pos.y < SEA - .9; updateBreath(dt);
  if (P.swim && !P.under && mlen > .1) { const ax = mv.x / mlen, az = mv.z / mlen, f1 = getFloor(P.pos.x + ax * .9, P.pos.z + az * .9, SEA + 2);
    if (f1 > SEA - .45 && f1 < SEA + .9) { P.pos.set(P.pos.x + ax * .5, f1, P.pos.z + az * .5); P.swim = false; P.onGround = true; P.vel.y = 0; heroOneShot('Jump_Land', .3); }
    else if (f1 >= SEA + .9 && !P.exhausted) { P.swim = false; P.climb = true; P.pos.y = SEA - .3; } }
  if ((P.onGround || P.climb) && !P.swim && mlen > .1 && P.roll <= 0 && P.atk === 0) {
    const ahead = new V3(mv.x, 0, mv.z).normalize();
    const f0 = getFloor(P.pos.x, P.pos.z, P.pos.y), f1 = getFloor(P.pos.x + ahead.x * .7, P.pos.z + ahead.z * .7, P.pos.y + .5);
    const rise = (f1 - f0) / .7;
    if (rise > 1.2) {
      if (!P.exhausted && P.sta > 0) { climbing = true; P.climb = true; P.vel.set(0, 0, 0); const cs = 2.3; P.pos.x += ahead.x * cs * dt * .55; P.pos.z += ahead.z * cs * dt * .55; P.pos.y = Math.max(P.pos.y, getFloor(P.pos.x, P.pos.z, P.pos.y + 1)); P.yaw += angDiff(P.yaw, Math.atan2(ahead.x, ahead.z)) * .2; }
      else { P.vel.x *= .2; P.vel.z *= .2; }
    }
  }
  if (!climbing) {
    if (P.climb) { P.climb = false; if (mlen > .1 && !P.exhausted) { P.vel.y = 3; } }
    P.pos.x = nx; P.pos.z = nz;
  }
  P.pos.y += P.vel.y * dt;
  collide(P.pos, .42, P.pos.y);
  if (G.barrier && !G.barrier.down) { const dx = P.pos.x - ARENA.x, dz = P.pos.z - ARENA.z, d = Math.hypot(dx, dz); if (d < 32.5) { P.pos.x = ARENA.x + dx / d * 32.5; P.pos.z = ARENA.z + dz / d * 32.5; } }
  if (G.arenaLock) { const dx = P.pos.x - ARENA.x, dz = P.pos.z - ARENA.z, d = Math.hypot(dx, dz); if (d > 27) { P.pos.x = ARENA.x + dx / d * 27; P.pos.z = ARENA.z + dz / d * 27; } }
  const lim = HALF - 30; if (Math.hypot(P.pos.x, P.pos.z) > lim && !nearStarfall(P.pos.x, P.pos.z)) { const d = Math.hypot(P.pos.x, P.pos.z); P.pos.x *= lim / d; P.pos.z *= lim / d; }

  const fl = getFloor(P.pos.x, P.pos.z, P.pos.y);
  if (!P.swim && !P.climb) {
    if (P.pos.y <= fl + .02 || (P.onGround && P.pos.y - fl < .55 && P.vel.y <= 0)) {
      if (!P.onGround) { const fall = P.fallStart - fl; P.gliding = false; if (P.vel.y < -24 && fall > 9) { const q = Math.round((fall - 9) / 2.2); if (q > 0) hurtHero(q, P.pos.x, P.pos.z, { unblockable: true, kb: .1 }); } SFX.land(); if (fall > 2) spawnBurst(P.pos.x, fl + .1, P.pos.z, 0xd8c8a8, 6, 2.5, .1); }
      P.pos.y = fl; P.vel.y = 0; P.onGround = true; P.coyote = .12; P.airT = 0;
    } else { if (P.onGround) { P.fallStart = P.pos.y; } P.onGround = false; P.airT += dt; if (P.vel.y > 0 || P.gliding) P.fallStart = P.pos.y; }
  }
  if (P.climb) P.onGround = false;
  if (P.pos.y < fl - .5 && !P.swim) P.pos.y = fl;
  // safe point
  P.safeT -= dt; if (P.onGround && !P.swim && P.safeT < 0 && fl > 1) { P.lastSafe.copy(P.pos); P.safeT = 1; }
  if (P.pos.y < -30) drown();

  hero.position.copy(P.pos); hero.rotation.y = P.yaw;
  animateHero(dt, mlen, sprint);
  // trail
  if (HV.on) heroSwordPoints(_base, _tip); else { J.blade.getWorldPosition(_base); _tip.set(0, .5, 0); J.blade.localToWorld(_tip); _base.set(0, -.35, 0); J.blade.localToWorld(_base); }
  swordTrail.push(_base, _tip, (P.atk > 0 && P.atkT < atkTable()[P.atk - 1].act[1] + .06) || P.spin > 0 || P.flurryHits > 0);
  HMAT.steel.emissiveIntensity = P.charge > .45 ? .8 + Math.sin(G.time0 * 30) * .3 : P.charge > 0 ? .3 : 0;
  // footsteps
  if (P.onGround && mlen > .2 && P.atk === 0) { P.stepT -= dt * (sprint ? 1.6 : 1); if (P.stepT < 0) { SFX.step(); P.stepT = .32; const wet = getFloor(P.pos.x, P.pos.z) < SEA + .25; if (wet) { SFX.splash(); spawnBurst(P.pos.x, SEA + .05, P.pos.z, 0xd8f0ff, 6, 2.5, .07); } else if (sprint || typeAt(P.pos.x, P.pos.z) === 1 || typeAt(P.pos.x, P.pos.z) === 2) spawnBurst(P.pos.x - Math.sin(P.yaw) * .3, P.pos.y + .1, P.pos.z - Math.cos(P.yaw) * .3, typeAt(P.pos.x, P.pos.z) === 2 ? 0xe8d8a8 : 0xc8b490, sprint ? 3 : 2, 1.2, .14, { grav: -.5, lifeK: 1.3 }); } }
  if (P.roll > .3 && Math.random() < .5) spawnBurst(P.pos.x, P.pos.y + .1, P.pos.z, 0xc8b490, 1, 1.5, .16, { grav: -.3 });
  if (spinRingT > 0) { spinRingT -= dt; const k = 1 - spinRingT / .35; spinRing.position.set(P.pos.x, P.pos.y + .3, P.pos.z); spinRing.scale.setScalar(.5 + k * 3.6); spinRing.material.opacity = 1 - k; if (spinRingT <= 0) spinRing.visible = false; }
}
function drown() { SFX.splash(); hurtHero(4, P.pos.x, P.pos.z, { unblockable: true, kb: .1 }); if (!P.dead) { P.pos.copy(P.lastSafe); P.vel.set(0, 0, 0); P.sta = P.maxSta; P.exhausted = false; P.swim = false; toast('Swept back to shore'); } }
function spinAttack() { useSta(22); P.spin = .5; P.atkId++; SFX.spin(); P.iframe = .2; spinFx(); }
const hitStamp = new Map();
function swordHits(a) {
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  for (const e of ENEMIES) {
    if (!e.alive || e.hitBy === P.atkId) continue;
    const dx = e.x - P.pos.x, dz = e.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > a.range + e.r || Math.abs(e.y + e.h * .5 - (P.pos.y + 1)) > e.h + 1.2) continue;
    if (!a.spin && Math.abs(angDiff(P.yaw, Math.atan2(dx, dz))) > a.arc / 2 + .3) continue;
    e.hitBy = P.atkId; hitEnemy(e, a.dmg * (G.inv ? weaponPower() : 1), dx / (d || 1), dz / (d || 1), 'sword'); if (G.inv && P.woreId !== P.atkId) { P.woreId = P.atkId; wear('weapons', 1); }
  }
  for (const h of HITTABLES) {
    if (h.dead || h.hitBy === P.atkId) continue; const dx = h.x - P.pos.x, dz = h.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > a.range + h.r || Math.abs(h.y - (P.pos.y + 1)) > 2.2) continue;
    if (!a.spin && Math.abs(angDiff(P.yaw, Math.atan2(dx, dz))) > a.arc / 2 + .3) continue;
    h.hitBy = P.atkId; h.onHit(a.dmg * (G.inv ? weaponPower() : 1), 'sword'); if (G.inv && P.woreId !== P.atkId) { P.woreId = P.atkId; wear('weapons', 1); }
  }
  for (const pr of PROJ) { if (pr.owner !== 'enemy' || !pr.reflectable) continue; if (pr.pos.distanceTo(_v.set(P.pos.x + fx, P.pos.y + 1.2, P.pos.z + fz)) < 1.8) reflectProj(pr); }
  if (P.onGround) { const c = cutGrass(P.pos.x + fx * 1.2, P.pos.z + fz * 1.2, a.range, P.yaw, a.arc); if (c > 2 && Math.random() < .04 * c) dropPickup(P.pos.x + fx * 1.8, P.pos.y + .5, P.pos.z + fz * 1.8, Math.random() < .7 ? 'gem' : 'heart', 1); }
}

/* ---------- ladder (towers) ---------- */
function startLadder(t) {
  P.state = 'ladder'; P.ladder = { t, k: 0, from: P.pos.clone() }; P.gliding = false; P.atk = 0; if (P.aim) aimEnd(false); equip(false);
  P.yaw = Math.PI; P.vel.set(0, 0, 0);
}
function updateLadder(dt) {
  const L = P.ladder, t = L.t; L.k += dt / Math.max(3, (t.top - t.y0) / 9);
  const k = Math.min(1, L.k);
  if (k < .92) { P.pos.set(t.x, lerp(t.y0 + .3, t.top - 1, k / .92), t.z + 3.75); P.yaw = Math.PI; }
  else { const kk = (k - .92) / .08; P.pos.set(t.x, lerp(t.top - 1, t.top, kk), t.z + lerp(3.75, 2.2, kk)); }
  hero.position.copy(P.pos); hero.rotation.y = P.yaw;
  if (HV.on) heroAnimModel(dt, 0, false); else { setBase(); const w = L.k * 22;
  POSE.armRX = -2.6 + Math.sin(w) * .35; POSE.armLX = -2.6 - Math.sin(w) * .35; POSE.armRZ = -.15; POSE.armLZ = .15; POSE.foreRX = -.5; POSE.foreLX = -.5;
  POSE.legRX = -.6 + Math.sin(w) * .5; POSE.legLX = -.6 - Math.sin(w) * .5; POSE.shinRX = .9; POSE.shinLX = .9; POSE.torsoX = .12;
  applyPose(dt); }
  if (k >= 1) { P.state = 'ground'; P.onGround = true; P.vel.set(0, 0, 0); P.pos.y = t.top; P.fallStart = t.top; if (t.onTop) t.onTop(); }
}

/* ---------- animation ---------- */
function animateHero(dt, mlen, sprint) {
  if (HV.on) return heroAnimModel(dt, mlen, sprint);
  setBase();
  const hs = Math.hypot(P.vel.x, P.vel.z);
  J.glider.visible = P.gliding;
  if (P.swim) {
    P.phase += dt * (3 + hs);
    POSE.hipsY = .55; POSE.hipsX = 1.15; POSE.torsoX = -.25; POSE.headX = -.9;
    POSE.armRX = -2.2 + Math.sin(P.phase) * 1.3; POSE.armLX = -2.2 - Math.sin(P.phase) * 1.3; POSE.armRZ = -.5; POSE.armLZ = .5;
    POSE.legRX = Math.sin(P.phase * 1.6) * .5; POSE.legLX = -Math.sin(P.phase * 1.6) * .5;
  } else if (P.climb) {
    P.phase += dt * (mlen > .1 ? 7 : 1);
    POSE.torsoX = .35; POSE.armRX = -2.6 + Math.sin(P.phase) * .5; POSE.armLX = -2.6 - Math.sin(P.phase) * .5; POSE.foreRX = -.6; POSE.foreLX = -.6;
    POSE.legRX = -.7 + Math.sin(P.phase) * .5; POSE.legLX = -.7 - Math.sin(P.phase) * .5; POSE.shinRX = 1; POSE.shinLX = 1;
  } else if (P.gliding) {
    POSE.armRX = -2.95; POSE.armLX = -2.95; POSE.armRZ = .15; POSE.armLZ = -.15; POSE.legRX = .35 + Math.sin(G.time0 * 5) * .15; POSE.legLX = .25 - Math.sin(G.time0 * 5) * .15; POSE.shinRX = .5; POSE.shinLX = .6; POSE.torsoX = .1;
    J.glider.rotation.z = Math.sin(G.time0 * 2) * .05;
  } else if (P.roll > 0) {
    const k = 1 - P.roll / .46;
    POSE.rootX = k * TAU; POSE.hipsY = .55 + Math.abs(Math.sin(k * Math.PI)) * -.15; POSE.torsoX = .9; POSE.legRX = -1.6; POSE.legLX = -1.6; POSE.shinRX = 2; POSE.shinLX = 2; POSE.armRX = -1; POSE.armLX = -1; POSE.headX = .5;
  } else if (!P.onGround) {
    POSE.legRX = -.6; POSE.shinRX = .9; POSE.legLX = .2; POSE.shinLX = .4; POSE.armRX = -.6; POSE.armLX = -.6; POSE.armRZ = -.6; POSE.armLZ = .6;
    if (P.vel.y < -6) { POSE.armRZ = -1.2; POSE.armLZ = 1.2; POSE.legLX = -.3; }
  } else {
    const k = clamp(hs / 9, 0, 1); P.phase += dt * (4 + hs * 1.55);
    const s = Math.sin(P.phase), c = Math.cos(P.phase);
    if (hs > .4) {
      POSE.legRX = s * (.5 + k * .55); POSE.legLX = -s * (.5 + k * .55); POSE.shinRX = Math.max(0, -c) * (.6 + k * .7) + .1; POSE.shinLX = Math.max(0, c) * (.6 + k * .7) + .1;
      POSE.armRX = -s * (.4 + k * .6); POSE.armLX = s * (.4 + k * .6); POSE.foreRX = -.4 - k * .6; POSE.foreLX = -.4 - k * .6;
      POSE.hipsY = .92 - Math.abs(c) * .06 * (1 + k); POSE.torsoX = .08 + k * .22; POSE.torsoY = s * .12; POSE.hipsZ = c * .04;
    } else { const b = Math.sin(G.time0 * 2.2); POSE.torsoX = b * .02; POSE.hipsY = .92 + b * .006; POSE.armRZ = -.15 - b * .02; POSE.armLZ = .15 + b * .02; POSE.foreRX = -.15; POSE.foreLX = -.15; }
  }
  if (P.drawn) {
    POSE.blade = 2.1;
    if (P.atk > 0) {
      const a = ATK[P.atk - 1], t = P.atkT;
      const k0 = a.k[0], k1 = a.k[1], ph = t < a.act[0] ? 0 : t < a.act[1] ? (t - a.act[0]) / (a.act[1] - a.act[0]) : 1;
      const src = t < a.act[0] ? k0 : null;
      for (const kk of new Set([...Object.keys(k0), ...Object.keys(k1)])) { const v0 = k0[kk] ?? 0, v1 = k1[kk] ?? 0; POSE[kk] = src ? v0 : lerp(v0, v1, Math.pow(ph, .6)); }
      POSE.legRX = -.4; POSE.legLX = .3; POSE.shinRX = .3; POSE.hipsY = .86; POSE.armLX = -.4; POSE.armLZ = .5;
    } else if (P.spin > 0) {
      const k = 1 - P.spin / .5; POSE.rootY = -k * TAU * 1.05; POSE.armRX = -1.45; POSE.armRY = -1.45; POSE.blade = 1.55; POSE.hipsY = .8; POSE.legRX = -.5; POSE.legLX = .4;
    } else if (P.charge > 0) {
      POSE.armRX = -.9; POSE.armRY = -1.7; POSE.blade = 1.6; POSE.torsoY = -.6; POSE.hipsY = .8; POSE.legRX = -.5; POSE.legLX = .5; POSE.shinRX = .5;
    } else if (P.shield) {
      POSE.armLX = -1.45; POSE.armLY = -1.15; POSE.foreLX = -.2; POSE.armRX = -.5; POSE.armRZ = -.4; POSE.torsoX = .12; POSE.hipsY = .84; POSE.legRX = -.35; POSE.legLX = .25; POSE.shinRX = .45;
    } else if (!P.swim && !P.climb && !P.gliding) { POSE.armRX = Math.min(POSE.armRX, -.25); POSE.foreRX = -.6; }
  }
  if (P.aim) {
    POSE.armLX = -1.52; POSE.armLY = .0; POSE.foreLX = 0; POSE.armRX = -1.5; POSE.armRY = -.35; POSE.foreRX = -.2 - Math.min(1, P.aimT * 3) * 1.6; POSE.torsoY = -.4; POSE.headY = .35;
    const pit = clamp(CAM.pitch, -.6, .9); POSE.torsoX = -pit * .5;
  }
  if (P.hurtT > 0) { POSE.torsoX = -.35; POSE.headX = -.3; }
  J.scarfTail.rotation.x = .3 + Math.min(1.2, Math.hypot(P.vel.x, P.vel.z) * .1 + Math.max(0, -P.vel.y) * .04) + Math.sin(G.time0 * 9) * .08;
  applyPose(dt, P.atk > 0 || P.spin > 0 ? 30 : 14);
  const blink = P.iframe > 0 && P.hurtT > -.55 && P.roll <= 0 && P.spin <= 0 && !P.dead;
  hero.visible = !blink || Math.floor(G.time0 * 18) % 2 === 0;
}

/* ---------- lock-on ---------- */
function setLock(e) { P.lock = e; $('#lockret').classList.toggle('hidden', !e); }
function toggleLock() {
  if (P.lock) { setLock(null); return; }
  let best = null, bs = 1e9; const fw = new V3(); camera.getWorldDirection(fw);
  for (const e of ENEMIES) { if (!e.alive || !e.g.visible) continue; const d = Math.hypot(e.x - P.pos.x, e.z - P.pos.z); if (d > 26) continue; const ang = Math.abs(angDiff(Math.atan2(fw.x, fw.z), Math.atan2(e.x - P.pos.x, e.z - P.pos.z))); const sc = d + ang * 12; if (sc < bs) { bs = sc; best = e; } }
  if (best) { setLock(best); SFX.ui(); }
}

/* ---------- camera ---------- */
function updateCamera(dt) {
  const sens = .0024 * cfg.sens;
  CAM.yaw -= inp.camDX * sens; CAM.pitch += inp.camDY * sens * (cfg.invertY ? -1 : 1) * .9; inp.camDX = inp.camDY = 0;
  if (keys.ArrowLeft) CAM.yaw += dt * 2.2; if (keys.ArrowRight) CAM.yaw -= dt * 2.2; if (keys.ArrowUp) CAM.pitch -= dt * 1.4; if (keys.ArrowDown) CAM.pitch += dt * 1.4;
  CAM.pitch = clamp(CAM.pitch, -.55, 1.25);
  if (inp.wheel) { CAM.d = clamp(CAM.d + inp.wheel * .8, 3.5, 13); inp.wheel = 0; }
  if (G.cine && G.cineCam) { G.cineCam(dt); return; }
  if (P.planet) return planetCam(dt);
  if (P.lock && P.lock.alive && !P.aim) {
    const want = Math.atan2(P.pos.x - P.lock.x, P.pos.z - P.lock.z);
    CAM.yaw += angDiff(CAM.yaw, want) * (1 - Math.exp(-5 * dt)); CAM.pitch = lerp(CAM.pitch, .3, 1 - Math.exp(-3 * dt));
  } else if (isTouch && !inp.camTouch && G.started) {
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (hs > 2 && !P.aim) { const want = P.yaw + Math.PI; CAM.yaw += angDiff(CAM.yaw, want) * (1 - Math.exp(-.8 * dt)); }
  }
  CAM.aimK = lerp(CAM.aimK, P.aim ? 1 : 0, 1 - Math.exp(-12 * dt));
  const dist = lerp(CAM.d + (P.gliding ? 2 : 0), 2.4, CAM.aimK);
  const tgt = _v.set(P.pos.x, P.pos.y + 1.55 - (P.swim ? .4 : 0), P.pos.z);
  const rx = Math.cos(CAM.yaw), rz = -Math.sin(CAM.yaw);
  tgt.x += rx * .75 * CAM.aimK; tgt.z += rz * .75 * CAM.aimK; tgt.y += .15 * CAM.aimK;
  const kxz = 1 - Math.exp(-(P.state === 'ladder' ? 8 : 14) * dt), ky = 1 - Math.exp(-(P.state === 'ladder' ? 6 : P.onGround ? 9 : 5) * dt);
  CAM.tgt.x += (tgt.x - CAM.tgt.x) * kxz; CAM.tgt.z += (tgt.z - CAM.tgt.z) * kxz; CAM.tgt.y += (tgt.y - CAM.tgt.y) * ky;
  const off = new V3(Math.sin(CAM.yaw) * Math.cos(CAM.pitch), Math.sin(CAM.pitch), Math.cos(CAM.yaw) * Math.cos(CAM.pitch));
  let dd = dist;
  for (let i = 1; i <= 10; i++) { const k = i / 10, x = CAM.tgt.x + off.x * dist * k, y = CAM.tgt.y + off.y * dist * k, z = CAM.tgt.z + off.z * dist * k; if (groundH(x, z) + .45 > y) { dd = Math.max(1.2, dist * (k - .1)); break; } }
  CAM.dist = dd < CAM.dist ? dd : lerp(CAM.dist, dd, 1 - Math.exp(-4 * dt));
  camera.position.copy(CAM.tgt).addScaledVector(off, CAM.dist);
  const gy = groundH(camera.position.x, camera.position.z) + .4; if (camera.position.y < gy) camera.position.y = gy;
  if (!G.cine && Math.abs(camera.position.y - SEA) < .35 && Math.hypot(camera.position.x, camera.position.z) < 900) camera.position.y = P.under ? Math.min(camera.position.y, SEA - .35) : Math.max(camera.position.y, SEA + .35);
  if (CAM.shake > 0) { CAM.shake = Math.max(0, CAM.shake - dt * 1.8); const s = CAM.shake * CAM.shake * .5; camera.position.x += rand(-s, s); camera.position.y += rand(-s, s); }
  camera.lookAt(CAM.tgt);
  const fov = lerp(cfg.fov || 60, 44, CAM.aimK) + (Math.hypot(P.vel.x, P.vel.z) > 8.5 ? 4 : 0);
  CAM.fov = lerp(CAM.fov, fov, 1 - Math.exp(-6 * dt)); if (Math.abs(camera.fov - CAM.fov) > .01) { camera.fov = CAM.fov; camera.updateProjectionMatrix(); }
}
