import { NodeIO, Document } from '@gltf-transform/core';
import { prune, dedup, mergeDocuments, unpartition, quantize, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'fs';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const NAT = '/home/claude/q/Stylized_Nature_MegaKit_Standard_/glTF', O = '/home/claude/emberveil/models';
const all = fs.readdirSync(NAT).filter(f => f.endsWith('.gltf')).map(f => f.replace('.gltf', ''));
const target = new Document(); const scene = target.createScene('kit');
for (const n of all) {
  const src = await io.read(`${NAT}/${n}.gltf`);
  src.getRoot().listAnimations().forEach(a => a.dispose());
  const map = mergeDocuments(target, src);
  const holder = target.createNode(n);
  for (const s of src.getRoot().listScenes()) for (const c of s.listChildren()) holder.addChild(map.get(c));
  scene.addChild(holder);
}
for (const s of target.getRoot().listScenes()) if (s !== scene) s.dispose();
const root = target.getRoot();
for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); m.setMetallicFactor(0); }
await target.transform(prune(), dedup(), unpartition());
for (const t of root.listTextures()) {
  const img = sharp(Buffer.from(t.getImage())); const meta = await img.metadata();
  const alpha = meta.hasAlpha && root.listMaterials().some(m => m.getBaseColorTexture() === t && m.getAlphaMode() !== 'OPAQUE');
  let out = img.resize(512, 512, { fit: 'inside' });
  out = alpha ? out.png({ palette: true, quality: 80, compressionLevel: 9 }) : out.flatten({ background: '#808080' }).jpeg({ quality: 80 });
  t.setImage(new Uint8Array(await out.toBuffer())); t.setMimeType(alpha ? 'image/png' : 'image/jpeg'); t.setURI('');
}
await MeshoptSimplifier.ready;
await target.transform(prune(), dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .55, error: .002 }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
console.log('textures', root.listTextures().length, 'materials', root.listMaterials().map(m => m.getName()).join(','));
const { json, resources } = await io.writeJSON(target, { format: 'gltf' });
const uri = (u, m) => `data:${m};base64,` + Buffer.from(resources[u]).toString('base64');
(json.buffers || []).forEach(b => { if (b.uri) b.uri = uri(b.uri, 'application/octet-stream'); });
(json.images || []).forEach(im => { if (im.uri) im.uri = uri(im.uri, im.mimeType || 'image/png'); });
fs.writeFileSync(`${O}/n_kit.json`, JSON.stringify(json)); console.log('n_kit', (fs.statSync(`${O}/n_kit.json`).size / 1024 | 0) + 'KB', all.length, 'models');
