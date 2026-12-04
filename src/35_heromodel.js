/* =========================================================
   HERO MODEL: rigged character, weapons, animation state machine
   (falls back to the procedural hero if models fail to load)
   ========================================================= */
const HV = { on: false, anim: null, model: null, tilt: null, sword: null, shield: null, bow: null, quiver: null, tipL: new V3(0, .9, 0), baseL: new V3(0, .25, 0), swordMats: [], hurtN: 0, lastHurt: 0 };
function measureTip(obj) {
  const b = new THREE.Box3().setFromObject(obj), s = new V3(); b.getSize(s);
  const ax = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z';
  const far = Math.abs(b.max[ax]) > Math.abs(b.min[ax]) ? b.max[ax] : b.min[ax];
  HV.tipL.set(0, 0, 0); HV.tipL[ax] = far * .97; HV.baseL.set(0, 0, 0); HV.baseL[ax] = far * .3;
}
function heroUseModel() {
  if (!ASSET.ready || HV.on) return;
  const human = ASSET.human; HV.human = human;
  const m = human ? buildHuman(HUMAN.hero) : cloneModel('hero'); if (!m) return;
  J.hips.visible = false;
  HV.tilt = new THREE.Group(); J.root.add(HV.tilt);
  if (human) m.scale.setScalar(HUMAN_SCALE); else { m.scale.setScalar(.8); toonify(m); }
  HV.tilt.add(m); HV.model = m;
  HV.anim = new Animator(m, human ? humanLib() : ASSET.clips);
  const hr = handBone(m, 'r'), hl = handBone(m, 'l'), chest = human ? m.userData.bones.spine_03 : findBone(m, 'chest');
  HV.sword = seatItem(itemModel('sword'), 'weapon', m); measureTip(HV.sword); if (hr) hr.add(HV.sword);
  HV.sword.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xff7a2a); o.material.emissiveIntensity = 0; HV.swordMats.push(o.material); } });
  HV.shield = seatItem(itemModel('shield'), 'shield', m); if (hl) hl.add(HV.shield);
  HV.bow = J.bow.clone(); HV.bow.position.set(0, 0, 0); HV.bow.rotation.set(0, 0, 0); HV.bow.scale.setScalar(1.15); HV.bow.visible = false; if (hr) hr.add(HV.bow);
  HV.quiver = itemModel('quiver'); if (human) HV.quiver.scale.multiplyScalar(.55); HV.chest = chest; if (chest) chest.add(HV.quiver);
  m.traverse(o => { if (o.isMesh) o.castShadow = true; });
  HV.on = true;
  HV.anim.play('Idle');
  if (human) { J.glider.children.forEach(c => c.visible = false); HV.glider = gliderModel(); HV.glider.position.set(0, 2.02, .08); J.glider.position.set(0, 0, 0); J.glider.add(HV.glider); }
  if (human && chest) { HV.tilt.updateMatrixWorld(true); HV.tilt.getWorldQuaternion(_hvq1); _hvv.set(.1, 1.22, -.2); HV.tilt.localToWorld(_hvv); HV.quiver.position.copy(chest.worldToLocal(_hvv)); chest.getWorldQuaternion(_hvq2); _hvq3.setFromEuler(_hve.set(.12, 0, -.5)); HV.quiver.quaternion.copy(_hvq2.invert().multiply(_hvq1).multiply(_hvq3)); HV.quiverFixed = true; }
}
/* two-bone IK: put a hand on a world-space target, elbow bending toward pole */
const _ik = { a: new V3(), b: new V3(), c: new V3(), t: new V3(), e: new V3(), d: new V3(), p: new V3(), q: new THREE.Quaternion(), w: new THREE.Quaternion(), pw: new THREE.Quaternion() };
function rotateBoneToward(bone, from, to) {
  const v1 = _ik.d.copy(from).normalize(), v2 = _ik.p.copy(to).normalize(); _ik.q.setFromUnitVectors(v1, v2);
  bone.getWorldQuaternion(_ik.w); _ik.w.premultiply(_ik.q); bone.parent.getWorldQuaternion(_ik.pw); bone.quaternion.copy(_ik.pw.invert().multiply(_ik.w)); bone.updateMatrixWorld(true);
}
function solveArm(up, lo, hand, target, pole) {
  up.updateMatrixWorld(true); const S = up.getWorldPosition(_ik.a), E = lo.getWorldPosition(_ik.b), W = hand.getWorldPosition(_ik.c);
  const L1 = S.distanceTo(E), L2 = E.distanceTo(W); const T = _ik.t.copy(target); let d = T.distanceTo(S); const maxd = (L1 + L2) * .999; const dir = T.clone().sub(S).normalize(); if (d > maxd) { d = maxd; T.copy(S).addScaledVector(dir, d); }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); const pp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const Ed = S.clone().addScaledVector(dir, a).addScaledVector(pp, h);
  rotateBoneToward(up, E.clone().sub(S), Ed.clone().sub(S));
  const E2 = lo.getWorldPosition(new V3()), W2 = hand.getWorldPosition(new V3()); rotateBoneToward(lo, W2.sub(E2), T.clone().sub(E2));
}
function gliderGrip() {
  if (!HV.human || !HV.glider || !P.gliding) return; const B = HV.model.userData.bones; HV.model.updateMatrixWorld(true);
  const fwd = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), right = new V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  for (const [side, sx] of [['r', -1], ['l', 1]]) { const tgt = HV.glider.localToWorld(new V3(sx * .26, 0, 0)); const pole = fwd.clone().multiplyScalar(.25).addScaledVector(right, sx).add(new V3(0, -.35, 0)).normalize();
    solveArm(B['upperarm_' + side], B['lowerarm_' + side], B['hand_' + side], tgt, pole); }
}
const _hvShQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1.1, 0)), _hvq4 = new THREE.Quaternion();
const _hvq1 = new THREE.Quaternion(), _hvq2 = new THREE.Quaternion(), _hvq3 = new THREE.Quaternion(), _hvv = new V3(), _hve = new THREE.Euler();
const HCLIP = { atk: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop'], heavy: ['2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Spinning'] };
function heroAnimModel(dt, mlen, sprint) {
  const A = HV.anim, hs = Math.hypot(P.vel.x, P.vel.z);
  J.glider.visible = P.gliding;
  let tilt = 0;
  if (P.hurtT > .2 && G.time0 - HV.lastHurt > .4) { HV.lastHurt = G.time0; HV.hurtN++; }
  if (P.dead) A.play('Death_A', { once: true, fade: .1 });
  else if (P.state === 'ladder') { A.play('Walking_B', { ts: 1.4 }); tilt = .15; }
  else if (P.swim) { if (HV.human) A.play(hs > .6 ? 'Swim' : 'SwimIdle', { ts: .7 + hs * .06, fade: .3 }); else { A.play('Running_A', { ts: .45 + hs * .08 }); tilt = 1.05; } }
  else if (P.climb) { A.play('Walking_B', { ts: mlen > .1 ? 1.3 : .2 }); tilt = .45; }
  else if (P.gliding) A.play('Jump_Idle', { ts: .4 });
  else if (P.roll > 0) A.play('Dodge_Forward', { once: true, id: 'r' + P.atkId + Math.round(P.rollDir.x * 100), ts: A.dur('Dodge_Forward') / .5, fade: .06 });
  else if (P.atk > 0) { const hv = G.inv && heavyWeapon(), a = atkTable()[P.atk - 1], n = (hv ? HCLIP.heavy : HCLIP.atk)[P.atk - 1], d = A.dur(n); A.play(n, { once: true, id: P.atkId, ts: d * .78 / a.dur, at: d * .12, fade: .06 }); }
  else if (P.spin > 0) A.play('2H_Melee_Attack_Spin', { once: true, id: 's' + P.atkId, ts: A.dur('2H_Melee_Attack_Spin') / .55, fade: .05 });
  else if (P.charge > 0) A.play('2H_Melee_Idle', { fade: .12 });
  else if (P.hurtT > 0) A.play(HV.human && P.kbHit ? 'Knockback' : 'Hit_A', { once: true, id: 'h' + HV.hurtN, ts: HV.human && P.kbHit ? 1.2 : 1.6, fade: .05 });
  else if (P.aim) A.play(HV.bowIsX ? '2H_Ranged_Aiming' : '1H_Ranged_Aiming', { fade: .12 });
  else if (P.surf && HV.human) A.play('Surf', { fade: .15 });
  else if (P.shield && HV.human && HV.parryT > G.time0) A.play('Block_Hit', { once: true, id: 'p' + HV.parryT, ts: 1.4, fade: .05 });
  else if (P.shield) A.play('Blocking', { fade: .1 });
  else if (!P.onGround) A.play(P.vel.y > 2 ? 'Jump_Start' : 'Jump_Idle', { once: P.vel.y > 2, fade: .12 });
  else if (HV.oneShot && G.time0 < HV.oneShot.until) A.play(HV.oneShot.name, { once: true, id: HV.oneShot.id, fade: .1 });
  else if (hs > 7.5) A.play('Running_B', { ts: hs / 8.5, fade: .3 });
  else if (hs > 2.6) A.play('Running_A', { ts: Math.max(.75, hs / 5.6), fade: .28 });
  else if (hs > .4) A.play('Walking_A', { ts: Math.max(.6, hs / 1.8), fade: .28 });
  else A.play(G.inv && heavyWeapon() ? '2H_Melee_Idle' : 'Idle', { fade: .35 });
  if (P.plunge) tilt = 2.6; // head-first dive back to the ground
  HV.tilt.rotation.x = lerp(HV.tilt.rotation.x, tilt, 1 - Math.exp(-8 * dt));
  if (HV.warpK) { if (HV.warpK > 0) { HV.warpS = Math.max(0, (HV.warpS ?? 1) - dt * 1.6); if (HV.warpS <= 0) HV.warpK = 0; } else { HV.warpS = Math.min(1, (HV.warpS ?? 0) + dt * 1.2); if (HV.warpS >= 1) HV.warpK = 0; } HV.tilt.scale.set(1 + (1 - (HV.warpS ?? 1)) * -.7, 1 + (1 - (HV.warpS ?? 1)) * 1.6, 1 + (1 - (HV.warpS ?? 1)) * -.7); HV.tilt.visible = (HV.warpS ?? 1) > .04; }
  HV.tilt.position.y = P.swim ? (HV.human ? .05 : .35) : 0;
  HV.sword.visible = !P.aim && !(HV.human && (P.swim || P.gliding)); HV.bow.visible = P.aim; if (HV.shield && !P.surf) HV.shield.visible = !(G.inv && heavyWeapon()) && !(HV.human && (P.aim || P.swim || P.gliding));
  A.update(dt);
  if (HV.human && HV.model.userData.bones) { const tg = heroLookTarget(); headLook(HV.model, HV.model.userData.bones.Head, tg ? tg.x : 0, tg ? tg.y : 0, tg ? tg.z : 0, !!tg, dt, .95); }
  { const yr = angDiff(HV.lastYaw ?? P.yaw, P.yaw) / Math.max(dt, 1e-3); HV.lastYaw = P.yaw; const want = P.onGround && !P.swim && !P.climb && P.atk === 0 && P.roll <= 0 ? clamp(-yr * hs * .011, -.2, .2) : 0; HV.tilt.rotation.z = lerp(HV.tilt.rotation.z, want, 1 - Math.exp(-6 * dt)); }
  gliderGrip();
  // keep held/worn items aligned to the body, whatever the bone axes are
  HV.tilt.updateMatrixWorld(true); HV.tilt.getWorldQuaternion(_hvq1);
  if (HV.bow.visible && HV.bow.parent && !HV.bowModelled) { HV.bow.parent.getWorldQuaternion(_hvq2); HV.bow.quaternion.copy(_hvq2.invert().multiply(_hvq1)); }
  if (HV.human && HV.shield && HV.shield.parent && !P.surf) { HV.shield.parent.getWorldQuaternion(_hvq2); _hvq4.copy(_hvq1); if (!P.shield) _hvq4.multiply(_hvShQ); const tq = _hvq2.invert().multiply(_hvq4); HV.shield.quaternion.slerp(tq, 1 - Math.exp(-18 * dt)); }
  if (HV.chest && !HV.quiverFixed) { if (HV.human) _hvv.set(.1, 1.22, -.2); else _hvv.set(.13, 1.08, -.27); HV.tilt.localToWorld(_hvv); HV.quiver.position.copy(HV.chest.worldToLocal(_hvv)); HV.chest.getWorldQuaternion(_hvq2); _hvq3.setFromEuler(_hve.set(.12, 0, -.5)); HV.quiver.quaternion.copy(_hvq2.invert().multiply(_hvq1).multiply(_hvq3)); }
  J.root.rotation.set(0, P.spin > 0 && false ? 0 : 0, 0);
  const blink = P.iframe > 0 && P.hurtT > -.55 && P.roll <= 0 && P.spin <= 0 && !P.dead;
  hero.visible = !blink || Math.floor(G.time0 * 18) % 2 === 0;
  const ci = P.charge > .45 ? .9 + Math.sin(G.time0 * 30) * .3 : P.charge > 0 ? .35 : 0; HV.swordMats.forEach(m => m.emissiveIntensity = ci);
}
// what the hero glances at: the locked foe, the thing you can use, or someone nearby
const _hlt = new THREE.Vector3();
function heroLookTarget() {
  if (P.dead || P.aim || P.atk > 0 || P.roll > 0 || P.spin > 0 || P.gliding || P.swim || P.climb || P.state === 'ladder') return null;
  if (P.lock && P.lock.alive) return _hlt.set(P.lock.x, (P.lock.y ?? P.pos.y) + 1.4, P.lock.z);
  let best = null, bd = 9;
  for (const id in NPCS) { const n = NPCS[id], d = Math.hypot(n.g.position.x - P.pos.x, n.g.position.z - P.pos.z); if (d < bd) { bd = d; best = _hlt.set(n.g.position.x, n.g.position.y + 1.55, n.g.position.z); } }
  for (const v of VILLAGERS) { const d = Math.hypot(v.g.position.x - P.pos.x, v.g.position.z - P.pos.z); if (d < bd) { bd = d; best = _hlt.set(v.g.position.x, v.g.position.y + 1.55, v.g.position.z); } }
  for (const e of ENEMIES) { if (!e.alive) continue; const d = Math.hypot(e.x - P.pos.x, e.z - P.pos.z); if (d < bd * 1.4 && d < 12) { bd = d / 1.4; best = _hlt.set(e.x, (e.y ?? P.pos.y) + 1.3, e.z); } }
  if (!best && G.inter) best = _hlt.set(G.inter.x, G.inter.y, G.inter.z);
  return best;
}
function heroOneShot(name, dur = .9) { if (!HV.on) return; HV.oneShot = { name, id: Math.random(), until: G.time0 + dur }; }
function heroSwordPoints(base, tip) { HV.sword.updateWorldMatrix(true, false); base.copy(HV.baseL); HV.sword.localToWorld(base); tip.copy(HV.tipL); HV.sword.localToWorld(tip); }
