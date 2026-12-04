/* =========================================================
   HUMANS: realistic characters (Quaternius, CC0) assembled from
   outfit + head + hair on one skeleton, animated with the
   Universal Animation Library
   ========================================================= */
function buildHuman(spec) {
  const src = ASSET.gltf[spec.outfit]; if (!src) return null;
  const root = THREE.SkeletonUtils.clone(src.scene);
  let main = null; root.traverse(o => { if (!main && o.isSkinnedMesh) main = o; });
  if (!main) return null;
  const bones = {}; main.skeleton.bones.forEach(b => bones[b.name] = b);
  const attach = key => {
    const g = ASSET.gltf[key]; if (!g) return;
    const part = THREE.SkeletonUtils.clone(g.scene); const meshes = [];
    part.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const m of meshes) {
      if (m.isSkinnedMesh) {
        const nb = m.skeleton.bones.map(b => bones[b.name] || bones.Head);
        const sm = new THREE.SkinnedMesh(m.geometry, m.material); sm.name = m.name;
        sm.bind(new THREE.Skeleton(nb, m.skeleton.boneInverses), m.bindMatrix); main.parent.add(sm);
      } else {
        const pn = m.parent && m.parent.name, b = bones[pn] || bones.Head; const c = m.clone(); b.add(c);
      }
    }
  };
  (spec.parts || []).forEach(attach);
  root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (spec.hide && spec.hide.some(h => o.name.includes(h))) o.visible = false; } });
  const mats = toonify(root, { tint: spec.tint, ol: .012 });
  if (spec.skin) root.traverse(o => { if (o.isMesh && o.material && o.material.map && /SuperHero|Superhero/i.test(o.name)) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(spec.skin)); mats.push(o.material); } });
  if (spec.eyes) root.traverse(o => { if (o.isMesh && /Eye/i.test(o.name) && !/brow/i.test(o.name)) o.material = new THREE.MeshBasicMaterial({ color: spec.eyes, skinning: !!o.isSkinnedMesh, toneMapped: false }); });
  root.scale.setScalar(spec.scale || 1);
  root.userData.bones = bones; root.userData.mats = mats;
  return root;
}
const HUMAN = {
  hero: { outfit: 'h_ranger_m', parts: ['h_head_m', 'hair_simpleparted'] },
  maren: { outfit: 'h_peasant_f', parts: ['h_head_f', 'hair_buns'], tint: 0xb8a8c8 },
  pip: { outfit: 'h_peasant_m', parts: ['h_head_m', 'hair_buzzed', 'hair_beard'], tint: 0xffe0b0 },
  guard: { outfit: 'h_ranger_m', parts: ['h_head_m', 'hair_beard'], tint: 0x9aa8b8 },
  hollow: { outfit: 'h_peasant_m', parts: ['h_head_m', 'hair_long'], tint: 0xb4b8a8, skin: 0x9aae96, eyes: 0xffb040 },
  hollowF: { outfit: 'h_peasant_f', parts: ['h_head_f', 'hair_long'], tint: 0xb0a8b8, skin: 0x9aae96, eyes: 0xffb040 },
  hollowArcher: { outfit: 'h_ranger_f', parts: ['h_head_f', 'hair_long'], tint: 0x9a7aa8, skin: 0x9aae96, eyes: 0xffb040 },
  brute: { outfit: 'h_body_m', parts: [], tint: 0xc0b8b0, skin: 0x9aa890, eyes: 0xff5030 },
  farmer: { outfit: 'h_peasant_m', parts: ['h_head_m', 'hair_buzzed'], tint: 0xe8dcc8 },
  gardener: { outfit: 'h_peasant_f', parts: ['h_head_f', 'hair_buzzedfemale'], tint: 0xd8e0c8 },
  woodcutter: { outfit: 'h_peasant_m', parts: ['h_head_m', 'hair_long', 'hair_beard'], tint: 0xc8b8a8 },
  teller: { outfit: 'h_peasant_f', parts: ['h_head_f', 'hair_long'], tint: 0xe0c8c0 },
  dancer: { outfit: 'h_peasant_f', parts: ['h_head_f', 'hair_buns'], tint: 0xf0d8b8 },
  porter: { outfit: 'h_peasant_m', parts: ['h_head_m', 'hair_simpleparted'], tint: 0xc0c8d8 },
  watch: { outfit: 'h_ranger_f', parts: ['h_head_f', 'hair_buzzedfemale'], tint: 0xb8b0c0 },
  bruteF: { outfit: 'h_body_f', parts: ['hair_buzzedfemale'], tint: 0xc0b8b0, skin: 0x9aa890, eyes: 0xff5030 },
  warden: { outfit: 'h_ranger_m', parts: ['h_head_m'], tint: 0x5a4a52, skin: 0x7a8078, eyes: 0xff6020 },
};
/* weapon grip: aligns KayKit items (blade along +Y) to the UAL hand bones */
const GRIP = { pos: new V3(.08, .03, .02), rot: new THREE.Euler(0, 0, -Math.PI / 2), scale: .85 };
function gripItem(obj, hand) { obj.position.copy(GRIP.pos); if (hand === 'l') obj.position.x *= 1; obj.rotation.copy(GRIP.rot); obj.scale.multiplyScalar(GRIP.scale); return obj; }
/* KayKit clip names used by the state machines -> UAL clips */
const HUMAN_ALIAS = {
  Idle: 'Idle_Loop', Walking_A: 'Walk_Loop', Walking_B: 'Walk_Loop', Running_A: 'Jog_Fwd_Loop', Running_B: 'Sprint_Loop',
  Jump_Start: 'Jump_Start', Jump_Idle: 'Jump_Loop', Jump_Land: 'Jump_Land', Dodge_Forward: 'Roll',
  '1H_Melee_Attack_Slice_Diagonal': 'Sword_Regular_A', '1H_Melee_Attack_Slice_Horizontal': 'Sword_Regular_B', '1H_Melee_Attack_Chop': 'Sword_Regular_C',
  '2H_Melee_Attack_Slice': 'Sword_Heavy_Combo', '2H_Melee_Attack_Chop': 'Sword_Heavy_Combo', '2H_Melee_Attack_Spinning': 'Sword_Heavy_Combo',
  '2H_Melee_Attack_Spin': 'Sword_Regular_C', '2H_Melee_Idle': 'Sword_Idle', Hit_A: 'Hit_Chest', Hit_B: 'Hit_Head', Death_A: 'Death01', Death_B: 'Death01',
  Blocking: 'Idle_Shield_Loop', Block_Hit: 'Shield_OneShot', '1H_Ranged_Aiming': 'Pistol_Aim_Neutral', '2H_Ranged_Aiming': 'Pistol_Aim_Neutral', '1H_Ranged_Shoot': 'Pistol_Shoot',
  PickUp: 'PickUp_Table', Interact: 'Chest_Open', Cheer: 'Yes', Sit_Floor_Idle: 'Sitting_Idle_Loop', Unarmed_Idle: 'Idle_Loop', Spellcast_Shoot: 'Spell_Simple_Shoot',
  Talk: 'Idle_Talking_Loop', FoldArms: 'Idle_FoldArms_Loop', Lantern: 'Idle_Lantern_Loop', Eat: 'Consume', Surf: 'Slide_Loop', Swim: 'Swim_Fwd_Loop', SwimIdle: 'Swim_Idle_Loop',
  Z_Idle: 'Zombie_Idle_Loop', Z_Walk: 'Zombie_Walk_Fwd_Loop', Z_Scratch: 'Zombie_Scratch', Punch: 'Punch_Cross', Hook: 'Melee_Hook', Throw: 'OverhandThrow', Knockback: 'Hit_Knockback', Harvest: 'Farm_Harvest', Water: 'Farm_Watering', Plant: 'Farm_PlantSeed', Chop: 'TreeChopping_Loop', SitTalk: 'Sitting_Talking_Loop', Dance: 'Dance_Loop', Carry: 'Walk_Carry_Loop', Torch: 'Idle_Torch_Loop', Rise: 'LayToIdle', Sit: 'Sitting_Idle_Loop', Reload: 'Pistol_Reload', Shake: 'Idle_No_Loop', Fix: 'Fixing_Kneeling', Lean: 'Idle_Rail_Loop',
  Walking_D_Skeletons: 'Zombie_Walk_Fwd_Loop', Running_C: 'Jog_Fwd_Loop', Idle_Combat: 'Sword_Idle', Taunt: 'Zombie_Scratch', '2H_Ranged_Shoot': 'Pistol_Shoot',
  Spawn_Ground_Skeletons: 'LayToIdle', Skeletons_Awaken_Floor: 'LayToIdle', Death_C_Skeletons: 'Death01', '1H_Melee_Attack_Jump_Chop': 'Sword_Heavy_Combo',
};
let _hlib = null;
function humanLib() {
  if (_hlib) return _hlib;
  const strip = c => {
    c = c.clone();
    c.tracks = c.tracks.filter(t => !/^root\.(position|quaternion)$/.test(t.name));
    const pt = c.tracks.find(t => t.name === 'pelvis.position');
    if (pt && pt.times.length > 1) { const v = pt.values, n = pt.times.length, T = pt.times[n - 1] || 1; const dx = v[(n - 1) * 3] - v[0], dz = v[(n - 1) * 3 + 2] - v[2];
      if (Math.hypot(dx, dz) > .05) for (let i = 0; i < n; i++) { const k = pt.times[i] / T; v[i * 3] -= dx * k; v[i * 3 + 2] -= dz * k; } }
    return c;
  };
  _hlib = {}; for (const k in ASSET.hclips) _hlib[k] = strip(ASSET.hclips[k]);
  for (const k in HUMAN_ALIAS) if (_hlib[HUMAN_ALIAS[k]]) _hlib[k] = _hlib[HUMAN_ALIAS[k]];
  return _hlib;
}
const HUMAN_SCALE = .97;
/* hand bone for either rig */
/* turn a character's head toward a point, on top of the current animation pose (axis-agnostic: done in world space) */
const _hkV = new THREE.Vector3(), _hkQ1 = new THREE.Quaternion(), _hkQ2 = new THREE.Quaternion(), _hkQ3 = new THREE.Quaternion(), _hkE = new THREE.Euler(), _hkY = new THREE.Vector3(0, 1, 0), _hkA = new THREE.Vector3();
function headLook(m, head, tx, ty, tz, on, dt, maxYaw = 1.1) {
  if (!head || !head.parent) return; const L = m.userData.look || (m.userData.look = { y: 0, p: 0 });
  m.getWorldQuaternion(_hkQ1); const by = _hkE.setFromQuaternion(_hkQ1, 'YXZ').y; let wy = 0, wp = 0;
  if (on) { head.getWorldPosition(_hkV); const dx = tx - _hkV.x, dy = ty - _hkV.y, dz = tz - _hkV.z, a = angDiff(by, Math.atan2(dx, dz));
    if (Math.abs(a) < 2.1) { wy = clamp(a, -maxYaw, maxYaw); wp = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -.45, .35); } }
  const k = 1 - Math.exp(-5 * dt); L.y += (wy - L.y) * k; L.p += (wp - L.p) * k;
  if (Math.abs(L.y) < .002 && Math.abs(L.p) < .002) return;
  head.parent.updateWorldMatrix(true, false); head.updateMatrixWorld(); head.getWorldQuaternion(_hkQ2);
  _hkA.set(Math.cos(by + L.y), 0, -Math.sin(by + L.y));
  _hkQ3.setFromAxisAngle(_hkY, L.y); _hkQ1.setFromAxisAngle(_hkA, L.p); _hkQ3.premultiply(_hkQ1); _hkQ2.premultiply(_hkQ3);
  head.parent.getWorldQuaternion(_hkQ1); head.quaternion.copy(_hkQ1.invert().multiply(_hkQ2));
}
function handBone(m, side) { return m.userData.bones ? m.userData.bones['hand_' + side] : findBone(m, 'handslot.' + side); }
/* seat a held item in a UAL hand (blade along the fist axis, shield on the forearm) */
const ITEM_HELD = .6;
function seatItem(obj, kind, m) {
  if (!m || !m.userData.bones) return obj;
  if (kind === 'shield') { obj.position.set(0, .06, 0); obj.rotation.set(0, 0, Math.PI / 2); }
  else if (kind === 'xbow') { obj.position.set(0, .06, 0); obj.userData.bodyAlign = true; }
  else if (kind === 'weapon') { obj.position.set(0, .08, 0); obj.rotation.set(Math.PI / 2, 0, 0); }
  obj.scale.multiplyScalar(ITEM_HELD); // the kit's weapons are modelled oversized: a sword ~1 m, a shield ~0.6 m on a 1.8 m hero
  return obj;
}
let _zlib = null;
function hollowLib() { if (_zlib) return _zlib; const L = humanLib(); _zlib = Object.assign({}, L, { Idle: L.Zombie_Idle_Loop, Walking_A: L.Zombie_Walk_Fwd_Loop }); return _zlib; }
const _baq = new THREE.Quaternion(), _baq2 = new THREE.Quaternion();
/* keep body-aligned held items (crossbows) pointing where the body faces */
function alignHeld(m) { if (!m.userData.held) { m.userData.held = []; m.traverse(o => { if (o.userData.bodyAlign) m.userData.held.push(o); }); } for (const o of m.userData.held) { m.getWorldQuaternion(_baq); o.parent.getWorldQuaternion(_baq2); o.quaternion.copy(_baq2.invert().multiply(_baq)); } }
