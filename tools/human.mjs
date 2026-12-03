import { NodeIO } from '@gltf-transform/core';
import { prune, dedup, weld, resample } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'fs';
const io = new NodeIO();
const Q = '/home/claude/q', O = '/home/claude/emberveil/models';
const UBC = `${Q}/Universal_Base_Characters_Standard_/Universal Base Characters[Standard]`;
const MCO = `${Q}/Modular_Character_Outfits_-_Fantasy_Standard_/Modular Character Outfits - Fantasy[Standard]/Exports/glTF (Godot-Unreal)`;
const NAT = `${Q}/Stylized_Nature_MegaKit_Standard_/glTF`;
const UAL1 = `${Q}/5b387e58-Universal_Animation_LibraryStandard/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb`;
const UAL2 = `${Q}/5bfb61fb-Universal_Animation_Library_2Standard/Universal Animation Library 2[Standard]/Unreal-Godot/UAL2_Standard.glb`;
async function slimTextures(doc, max) {
  const root = doc.getRoot();
  for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); m.setMetallicFactor(0); }
  for (const t of root.listTextures()) {
    const used = t.listParents().some(p => p.propertyType === 'Material'); if (!used) continue;
    const img = sharp(Buffer.from(t.getImage())); const meta = await img.metadata();
    const alpha = meta.hasAlpha && root.listMaterials().some(m => m.getBaseColorTexture() === t && m.getAlphaMode() !== 'OPAQUE');
    const size = Math.min(max, meta.width);
    let out = img.resize(size, size, { fit: 'inside' });
    out = alpha ? out.png({ palette: true, quality: 80, compressionLevel: 9 }) : out.flatten({ background: '#808080' }).jpeg({ quality: 80 });
    t.setImage(new Uint8Array(await out.toBuffer())); t.setMimeType(alpha ? 'image/png' : 'image/jpeg'); t.setURI('');
  }
}
async function writeJSON(doc, out) {
  await doc.transform(prune(), dedup());
  const { json, resources } = await io.writeJSON(doc, { format: 'gltf' });
  const uri = (u, m) => `data:${m};base64,` + Buffer.from(resources[u]).toString('base64');
  (json.buffers || []).forEach(b => { if (b.uri) b.uri = uri(b.uri, 'application/octet-stream'); });
  (json.images || []).forEach(im => { if (im.uri) im.uri = uri(im.uri, im.mimeType || 'image/png'); });
  fs.writeFileSync(out, JSON.stringify(json)); console.log(out.split('/').pop(), (fs.statSync(out).size / 1024 | 0) + 'KB');
}
const killAnims = root => root.listAnimations().forEach(a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); });
async function part(src, out, max = 1024, fn) {
  const doc = await io.read(src); killAnims(doc.getRoot()); if (fn) await fn(doc); await slimTextures(doc, max); await writeJSON(doc, out);
}
// keep only head/neck triangles of a full body
function headOnly(doc) {
  const root = doc.getRoot(), skin = root.listSkins()[0], joints = skin.listJoints().map(j => j.getName());
  const keepJ = new Set(['Head', 'neck_01'].map(n => joints.indexOf(n)));
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    for (const prim of mesh.listPrimitives()) {
      const J0 = prim.getAttribute('JOINTS_0'), W0 = prim.getAttribute('WEIGHTS_0'), idx = prim.getIndices(); if (!J0 || !idx) continue;
      const dom = v => { const j = J0.getElement(v, []), w = W0.getElement(v, []); let b = 0; for (let k = 1; k < 4; k++) if (w[k] > w[b]) b = k; return j[b]; };
      const arr = idx.getArray(), keep = [];
      for (let i = 0; i < arr.length; i += 3) if (keepJ.has(dom(arr[i])) && keepJ.has(dom(arr[i + 1])) && keepJ.has(dom(arr[i + 2]))) keep.push(arr[i], arr[i + 1], arr[i + 2]);
      idx.setArray(new Uint32Array(keep));
    }
  }
}
async function anims(src, keep, out) {
  const doc = await io.read(src), root = doc.getRoot();
  for (const a of root.listAnimations()) if (!keep.includes(a.getName())) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); }
  for (const n of root.listNodes()) { if (n.getMesh()) n.setMesh(null); if (n.getSkin()) n.setSkin(null); }
  root.listMeshes().forEach(m => m.dispose()); root.listSkins().forEach(s => s.dispose()); root.listMaterials().forEach(m => m.dispose()); root.listTextures().forEach(t => t.dispose());
  // drop finger/leaf channels to save space
  for (const a of root.listAnimations()) for (const c of a.listChannels()) { const nm = c.getTargetNode() ? c.getTargetNode().getName() : ''; if (/leaf|_04_/.test(nm)) { const s = c.getSampler(); c.dispose(); if (s && !s.listParents().some(p => p.propertyType === 'AnimationChannel')) s.dispose(); } }
  await doc.transform(resample({ tolerance: 2e-3 }));
  await writeJSON(doc, out);
}
const step = process.argv[2] || 'all';
if (step === 'all' || step === 'anims') {
  await anims(UAL1, ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Roll', 'Sword_Idle', 'Sword_Attack', 'Hit_Chest', 'Hit_Head', 'Death01', 'Swim_Fwd_Loop', 'Swim_Idle_Loop', 'Interact', 'PickUp_Table', 'Idle_Talking_Loop', 'Pistol_Aim_Neutral', 'Pistol_Shoot', 'Punch_Jab', 'Punch_Cross', 'Spell_Simple_Shoot', 'Crouch_Idle_Loop', 'Sitting_Idle_Loop', 'Idle_Torch_Loop', 'Push_Loop'], `${O}/h_anims1.json`);
  await anims(UAL2, ['ClimbUp_1m', 'Consume', 'Chest_Open', 'Hit_Knockback', 'Idle_FoldArms_Loop', 'Idle_Lantern_Loop', 'Idle_Shield_Loop', 'Idle_Shield_Break', 'Shield_OneShot', 'Shield_Dash', 'Slide_Loop', 'Slide_Start', 'Sword_Block', 'Sword_Dash', 'Sword_Heavy_Combo', 'Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C', 'Zombie_Idle_Loop', 'Zombie_Scratch', 'Zombie_Walk_Fwd_Loop', 'NinjaJump_Idle_Loop', 'Farm_Harvest', 'Yes', 'Melee_Hook', 'OverhandThrow'], `${O}/h_anims2.json`);
}
if (step === 'all' || step === 'chars') {
  for (const [f, o] of [['Male_Ranger', 'h_ranger_m'], ['Female_Ranger', 'h_ranger_f'], ['Male_Peasant', 'h_peasant_m'], ['Female_Peasant', 'h_peasant_f']]) await part(`${MCO}/Outfits/${f}.gltf`, `${O}/${o}.json`, 1024);
  await part(`${UBC}/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf`, `${O}/h_head_m.json`, 512, headOnly);
  await part(`${UBC}/Base Characters/Godot - UE/Superhero_Female_FullBody.gltf`, `${O}/h_head_f.json`, 512, headOnly);
  await part(`${UBC}/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf`, `${O}/h_body_m.json`, 512);
  for (const h of ['Hair_SimpleParted', 'Hair_Buns', 'Hair_Beard', 'Hair_Long', 'Hair_Buzzed']) await part(`${UBC}/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/${h}.gltf`, `${O}/${h.toLowerCase()}.json`, 512);
}
if (step === 'all' || step === 'nature') {
  const list = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5', 'Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5', 'TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3', 'DeadTree_1', 'DeadTree_2', 'Bush_Common', 'Bush_Common_Flowers', 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Fern_1', 'Plant_1_Big', 'Plant_7_Big', 'Flower_3_Group', 'Flower_4_Group', 'Mushroom_Common', 'Mushroom_Laetiporus', 'Grass_Common_Tall', 'Pebble_Round_1', 'Pebble_Round_3'];
  for (const n of list) await part(`${NAT}/${n}.gltf`, `${O}/n_${n.toLowerCase()}.json`, 512);
}
if (step === 'more') {
  const used = new Set(['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Jump_Start','Jump_Loop','Jump_Land','Roll','Sword_Idle','Sword_Attack','Hit_Chest','Hit_Head','Death01','Swim_Fwd_Loop','Swim_Idle_Loop','Interact','PickUp_Table','Idle_Talking_Loop','Pistol_Aim_Neutral','Pistol_Shoot','Punch_Jab','Punch_Cross','Spell_Simple_Shoot','Crouch_Idle_Loop','Sitting_Idle_Loop','Idle_Torch_Loop','Push_Loop','ClimbUp_1m','Consume','Chest_Open','Hit_Knockback','Idle_FoldArms_Loop','Idle_Lantern_Loop','Idle_Shield_Loop','Idle_Shield_Break','Shield_OneShot','Shield_Dash','Slide_Loop','Slide_Start','Sword_Block','Sword_Dash','Sword_Heavy_Combo','Sword_Regular_A','Sword_Regular_B','Sword_Regular_C','Zombie_Idle_Loop','Zombie_Scratch','Zombie_Walk_Fwd_Loop','NinjaJump_Idle_Loop','Farm_Harvest','Yes','Melee_Hook','OverhandThrow','A_TPose','Driving_Loop','Idle_TalkingPhone_Loop']);
  for (const [src, out] of [[UAL1, 'h_anims3'], [UAL2, 'h_anims4']]) { const d = await io.read(src); const keep = d.getRoot().listAnimations().map(a => a.getName()).filter(n => !used.has(n)); console.log(out, keep.join(' ')); await anims(src, keep, `${O}/${out}.json`); }
  await part(`${UBC}/Base Characters/Godot - UE/Superhero_Female_FullBody.gltf`, `${O}/h_body_f.json`, 512);
  await part(`${UBC}/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/Hair_BuzzedFemale.gltf`, `${O}/hair_buzzedfemale.json`, 512);
  const mq = fs.readdirSync(`${Q}/5bfb61fb-Universal_Animation_Library_2Standard`, { recursive: true }).find(f => String(f).endsWith('Mannequin_F.glb'));
  await part(`${Q}/5bfb61fb-Universal_Animation_Library_2Standard/${mq}`, `${O}/h_mannequin.json`, 512);
}
