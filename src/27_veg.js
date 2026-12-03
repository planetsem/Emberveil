/* =========================================================
   DETAILED VEGETATION: Quaternius Stylized Nature (CC0) trees,
   bushes, rocks and ground plants, instanced per 100 m chunk.
   Near chunks swap the low-poly placeholders for these.
   ========================================================= */
const VEG_VARIANTS = {
  oak: ['n_commontree_1', 'n_commontree_3', 'n_commontree_5'], autumn: ['n_commontree_2', 'n_commontree_3'], birch: ['n_commontree_4'],
  pine: ['n_pine_2', 'n_pine_4', 'n_pine_5'], bush: ['n_bush_common', 'n_bush_common_flowers'], rock: ['n_rock_medium_1', 'n_rock_medium_2', 'n_rock_medium_3'],
  fern: ['n_fern_1', 'n_plant_1_big', 'n_flower_3_group', 'n_flower_4_group', 'n_mushroom_common', 'n_grass_common_tall'],
};
const VEG_SCALE = { oak: .95, autumn: .95, birch: .9, pine: 1, bush: 1.1, rock: 1, fern: 1.1 };
function vegParts(key) {
  const g = ASSET.gltf[key]; if (!g) return null;
  g.scene.updateMatrixWorld(true); const parts = [];
  g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); parts.push({ geo, mat: o.material }); });
  return parts;
}
const _vegMats = new Map();
function vegMat(src) {
  if (_vegMats.has(src)) return _vegMats.get(src);
  const leafy = /Leaves|Grass|Flowers|Fern/i.test(src.name || '');
  const m = new THREE.MeshStandardMaterial({ map: src.map || null, color: 0xffffff, roughness: .9, metalness: 0, alphaTest: leafy ? .45 : 0, side: leafy ? THREE.DoubleSide : THREE.FrontSide });
  if (m.map) m.map.encoding = THREE.LinearEncoding;
  if (leafy && VEG_PAINT) VEG_PAINT(m, /Grass|Flowers/i.test(src.name) ? .03 : .025, .72, 1.12);
  m.userData.leafy = leafy;
  if (leafy && m.map) m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: .45 });
  _vegMats.set(src, m); return m;
}
function upgradeVeg() {
  if (!ASSET.ready || VEG_DET_ON || !ASSET.gltf.n_commontree_1) return;
  const P0 = {}; for (const k in VEG_VARIANTS) for (const v of VEG_VARIANTS[k]) if (!P0[v]) P0[v] = vegParts(v);
  // ground plants under forest trees (detail only)
  const extra = []; seedN = 777;
  for (const t of TREES) if (t.k !== 'rock' && t.k !== 'bush') { const n = t.k === 'pine' ? 1 : 2; for (let i = 0; i < n; i++) { const a = srand() * TAU, r = 1.6 + srand() * 3, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; const ty = typeAt(x, z); if (ty === 1 || ty === 5 || ty === 7) continue; extra.push({ x, z, h: groundH(x, z), k: 'fern', s: .7 + srand() * .6 }); } }
  const all = TREES.concat(extra), byCk = {};
  for (const t of all) { const ck = Math.floor((t.x + HALF) / VEG_CH) + ',' + Math.floor((t.z + HALF) / VEG_CH); (byCk[ck] = byCk[ck] || []).push(t); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new V3(0, 1, 0), sv = new V3(), pv = new V3();
  for (const ck in byCk) {
    const list = byCk[ck]; let cx = 0, cz = 0; list.forEach(t => { cx += t.x; cz += t.z; }); cx /= list.length; cz /= list.length;
    let rad = 0; list.forEach(t => rad = Math.max(rad, Math.hypot(t.x - cx, t.z - cz)));
    const groups = {};
    for (const t of list) { const vs = VEG_VARIANTS[t.k]; if (!vs) continue; const v = vs[Math.floor(hash2(Math.round(t.x * 3), Math.round(t.z * 3)) * vs.length) % vs.length]; (groups[v] = groups[v] || []).push(t); }
    const D = { c: { x: cx, z: cz, r: rad }, meshes: [] };
    for (const v in groups) {
      const parts = P0[v]; if (!parts) continue; const ts = groups[v];
      for (const pt of parts) {
        const mat = vegMat(pt.mat), geo = new THREE.BufferGeometry(); geo.index = pt.geo.index; for (const a in pt.geo.attributes) geo.setAttribute(a, pt.geo.attributes[a]); geo.boundingSphere = new THREE.Sphere(new V3(cx, 30, cz), rad + 30);
        const im = new THREE.InstancedMesh(geo, mat, ts.length); im.frustumCulled = true;
        ts.forEach((t, i) => {
          const s = t.s * (VEG_SCALE[t.k] || 1), ry = hash2(Math.round(t.x * 10), Math.round(t.z * 10)) * TAU; q.setFromAxisAngle(up, ry);
          m4.compose(pv.set(t.x, t.h - (t.k === 'rock' ? s * .25 : .1), t.z), q, sv.set(s, t.k === 'rock' ? s * .8 : s, s)); im.setMatrixAt(i, m4);
          const vr = hash2(Math.round(t.x * 7), Math.round(t.z * 3)) - .5;
          if (mat.userData.leafy) { if (t.k === 'autumn') col.set(vr > 0 ? 0xffb070 : 0xff9060); else if (t.k === 'birch') col.set(0xe8ffb0); else if (t.k === 'pine') col.set(t.z < -250 && t.h > 60 ? 0x90b0a8 : 0xa8b898); else col.setRGB(.92, .95, .9); col.offsetHSL(vr * .03, 0, vr * .1); }
          else if (t.k === 'birch') col.set(0xfff4e8); else if (t.k === 'rock') col.set(t.h > 70 ? 0xd8dce4 : 0xffffff).offsetHSL(0, 0, vr * .1); else col.setRGB(1, 1, 1);
          im.setColorAt(i, col);
        });
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        const small = ts[0].k === 'fern' || ts[0].k === 'bush';
        im.castShadow = !small && ts[0].k !== 'rock' || (ts[0].k === 'rock' && false); im.receiveShadow = true;
        if (mat.userData.depth) im.customDepthMaterial = mat.userData.depth;
        im.userData.always = ts[0].k === 'rock';
        im.visible = false; scene.add(im); D.meshes.push(im);
      }
    }
    VEG_DET[ck] = D;
  }
  VEG_DET_ON = true; cullVeg(camera.position.x, camera.position.z);
}
