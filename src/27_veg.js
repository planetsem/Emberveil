/* =========================================================
   DETAILED VEGETATION: Quaternius Stylized Nature (CC0) trees,
   bushes, rocks and ground plants, instanced per 100 m chunk.
   Near chunks swap the low-poly placeholders for these.
   ========================================================= */
const VEG_VARIANTS = {
  oak: ['CommonTree_1', 'CommonTree_3', 'CommonTree_5'], autumn: ['CommonTree_2', 'CommonTree_3'], birch: ['CommonTree_4'],
  pine: ['Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5'], bush: ['Bush_Common', 'Bush_Common_Flowers'], rock: ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'],
  twisted: ['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3', 'TwistedTree_4', 'TwistedTree_5'], dead: ['DeadTree_1', 'DeadTree_2', 'DeadTree_3', 'DeadTree_4', 'DeadTree_5'],
  fern: ['Fern_1', 'Plant_1', 'Plant_1_Big', 'Plant_7', 'Plant_7_Big', 'Flower_3_Group', 'Flower_4_Group', 'Mushroom_Common', 'Grass_Common_Tall', 'Grass_Wispy_Tall'],
  meadow: ['Grass_Common_Short', 'Grass_Wispy_Short', 'Clover_1', 'Clover_2', 'Flower_3_Single', 'Flower_4_Single', 'Grass_Common_Tall', 'Petal_1', 'Petal_2', 'Petal_3', 'Petal_4', 'Petal_5'],
  stone: ['Pebble_Round_1', 'Pebble_Round_2', 'Pebble_Round_3', 'Pebble_Round_4', 'Pebble_Round_5', 'Pebble_Square_1', 'Pebble_Square_2', 'Pebble_Square_3', 'Pebble_Square_4', 'Pebble_Square_5', 'Pebble_Square_6',
    'RockPath_Round_Small_1', 'RockPath_Round_Small_2', 'RockPath_Round_Small_3', 'RockPath_Round_Thin', 'RockPath_Round_Wide', 'RockPath_Square_Small_1', 'RockPath_Square_Small_2', 'RockPath_Square_Small_3', 'RockPath_Square_Thin', 'RockPath_Square_Wide'],
  fungus: ['Mushroom_Laetiporus', 'Mushroom_Common'],
};
const VEG_SCALE = { oak: .95, autumn: .95, birch: .9, pine: 1, bush: 1.1, rock: 1, fern: .8, twisted: .55, dead: .7, meadow: 1, stone: 1.2, fungus: 1.2 };
function vegParts(key) {
  const kit = ASSET.gltf.n_kit; if (!kit) return null;
  const node = kit.scene.children.find(c => c.name === key) || kit.scene.getObjectByName(key); if (!node) return null;
  kit.scene.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), mm = new THREE.Matrix4(); const parts = [];
  node.traverse(o => { if (!o.isMesh) return; const g0 = o.geometry; const geo = new THREE.BufferGeometry();
    for (const a in g0.attributes) { const at = g0.attributes[a], src = at.isInterleavedBufferAttribute ? at.data.array : at.array; const n = at.count * at.itemSize, out = new Float32Array(n);
      const div = src instanceof Float32Array || !src ? 1 : src instanceof Int8Array ? 127 : src instanceof Uint8Array ? 255 : src instanceof Int16Array ? 32767 : src instanceof Uint16Array ? 65535 : 1;
      for (let i = 0; i < at.count; i++) for (let c = 0; c < at.itemSize; c++) { const v = c === 0 ? at.getX(i) : c === 1 ? at.getY(i) : c === 2 ? at.getZ(i) : at.getW(i); out[i * at.itemSize + c] = div === 1 ? v : Math.max(v / div, -1); }
      geo.setAttribute(a, new THREE.BufferAttribute(out, at.itemSize)); }
    if (g0.index) geo.setIndex(g0.index.clone());
    geo.applyMatrix4(mm.multiplyMatrices(inv, o.matrixWorld)); parts.push({ geo, mat: o.material }); });
  return parts;
}
const _vegMats = new Map();
// leaves: with real multisampling the cut-out edge becomes alpha-to-coverage (soft, no crawling speckles at a distance); without it a hard cut-out
function vegLeafAA(m) { const a2c = !!(gfx.aa && composer && canMSAA()); if (m.alphaToCoverage === a2c && m.alphaTest === (a2c ? .22 : .45)) return; m.alphaToCoverage = a2c; m.alphaTest = a2c ? .22 : .45; m.needsUpdate = true; }
function vegLeafAAAll() { for (const m of _vegMats.values()) if (m.userData.leafy) vegLeafAA(m); }
function vegMat(src) {
  if (_vegMats.has(src)) return _vegMats.get(src);
  const leafy = /Leaves|Grass|Flowers|Fern/i.test(src.name || '') || src.transparent || src.alphaTest > 0;
  const m = new THREE.MeshStandardMaterial({ map: src.map || null, color: 0xffffff, roughness: .9, metalness: 0, alphaTest: leafy ? .45 : 0, side: leafy ? THREE.DoubleSide : THREE.FrontSide });
  if (m.map) m.map.encoding = THREE.LinearEncoding;
  if (leafy && VEG_PAINT) VEG_PAINT(m, /Grass|Flowers/i.test(src.name) ? .03 : .025, .72, 1.12);
  m.userData.leafy = leafy; if (leafy) vegLeafAA(m);
  if (leafy && m.map) m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: .45 });
  _vegMats.set(src, m); return m;
}
function upgradeVeg() {
  if (!ASSET.ready || VEG_DET_ON || !ASSET.gltf.n_kit) return;
  const P0 = {}; for (const k in VEG_VARIANTS) for (const v of VEG_VARIANTS[k]) if (!P0[v]) P0[v] = vegParts(v);
  for (const k in VEG_VARIANTS) VEG_VARIANTS[k] = VEG_VARIANTS[k].filter(v => P0[v] && P0[v].length);
  // ground plants under forest trees (detail only)
  const extra = []; seedN = 777;
  for (const t of TREES) if (t.k !== 'rock' && t.k !== 'bush') { const n = t.k === 'pine' ? 1 : 2; for (let i = 0; i < n; i++) { const a = srand() * TAU, r = 1.6 + srand() * 3, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; const ty = typeAt(x, z); if (ty === 1 || ty === 5 || ty === 7) continue; extra.push({ x, z, h: groundH(x, z), k: 'fern', s: .7 + srand() * .6 }); } }
  // landmark twisted trees, dead trees in the gloomy south-east and high peaks, fungus at their feet
  const reK = t => { if (t.k === 'rock' || t.k === 'bush') return t.k; const hh = hash2(Math.round(t.x * 1.7), Math.round(t.z * 2.3)); const reg = regionAt(t.x, t.z).id;
    if (reg === 'thorn' && hh < .45) return 'dead'; if (t.k === 'pine' && t.h > 62 && hh < .25) return 'dead'; if ((t.k === 'oak' || t.k === 'autumn') && hh < .035) return 'twisted'; return t.k; };
  const trees = TREES.map(t => { const k = reK(t); return k === t.k ? t : Object.assign({}, t, { k, s: k === 'twisted' ? t.s * 1.1 : t.s }); });
  for (const t of trees) if (t.k === 'dead' || t.k === 'twisted') { const a = hash2(Math.round(t.x), Math.round(t.z)) * TAU; extra.push({ x: t.x + Math.cos(a) * .9, z: t.z + Math.sin(a) * .9, h: groundH(t.x + Math.cos(a) * .9, t.z + Math.sin(a) * .9), k: 'fungus', s: .8 + hash2(Math.round(t.z), 3) * .5 }); }
  // meadow detail and stones along the roads
  seedN = 991;
  for (let gz = -HALF + 3; gz < HALF - 3; gz += 3.4) for (let gx = -HALF + 3; gx < HALF - 3; gx += 3.4) {
    const x = gx + sr(-1.6, 1.6), z = gz + sr(-1.6, 1.6), ty = typeAt(x, z), rd = roadDist(x, z), r = srand();
    if (ty === 5 || ty === 7) continue; const h = groundH(x, z); if (h < 1.6) continue;
    if (rd < 3.6 && rd > 1.4 && r < .32) extra.push({ x, z, h, k: 'stone', s: .7 + srand() * .7 });
    else if (rd > 4 && (ty === 0 || ty === 6) && r < .3) extra.push({ x, z, h, k: 'meadow', s: .8 + srand() * .6 });
    else if (ty === 3 && r < .05) extra.push({ x, z, h, k: 'stone', s: 1.4 + srand() });
  }
  const all = trees.concat(extra), byCk = {};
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
        const small = /fern|bush|meadow|stone|fungus/.test(ts[0].k);
        im.castShadow = !small && ts[0].k !== 'rock' || (ts[0].k === 'rock' && false); im.receiveShadow = true;
        if (mat.userData.depth) im.customDepthMaterial = mat.userData.depth;
        im.userData.always = ts[0].k === 'rock'; im.userData.kind = ts[0].k;
        im.visible = false; scene.add(im); D.meshes.push(im);
      }
    }
    VEG_DET[ck] = D;
  }
  VEG_DET_ON = true; cullVeg(camera.position.x, camera.position.z);
}
