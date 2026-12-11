/* =========================================================
   ASSETS: rigged characters + items (KayKit, CC0), animation helpers
   ========================================================= */
const ASSET = { gltf: {}, clips: {}, skelClips: {}, ready: false };
const MODEL_FILES = {
  hero: 'hero', elder: 'elder', merchant: 'merchant', knight: 'knight',
  sk_warrior: 'skel_warrior', sk_minion: 'skel_minion', sk_rogue: 'skel_rogue', sk_mage: 'skel_mage',
  sword: 'i_sword', shield: 'i_shield', arrow: 'i_arrow', arrows: 'i_arrows', quiver: 'i_quiver', mug: 'i_mug',
  s_blade: 'i_sblade', s_axe: 'i_saxe', s_crossbow: 'i_scrossbow', s_shield: 'i_sshield', s_shield_l: 'i_sshield_l', s_staff: 'i_sstaff',
  w_dagger: 'w_dagger', w_axe1: 'w_axe1', w_axe2: 'w_axe2', w_claymore: 'w_claymore', w_royal: 'w_royal', s_round: 's_round', s_square: 's_square', s_spikes: 's_spikes', s_barb: 's_barb', s_bonetower: 's_bonetower', b_xbow: 'b_xbow',
  n_kit: 'n_kit',
  h_anims1: 'h_anims1', h_anims2: 'h_anims2', h_anims3: 'h_anims3', h_anims4: 'h_anims4', h_body_f: 'h_body_f', hair_buzzedfemale: 'hair_buzzedfemale', h_mannequin: 'h_mannequin', h_ranger_m: 'h_ranger_m', h_ranger_f: 'h_ranger_f', h_peasant_m: 'h_peasant_m', h_peasant_f: 'h_peasant_f', h_head_m: 'h_head_m', h_head_f: 'h_head_f', h_body_m: 'h_body_m',
  hair_simpleparted: 'hair_simpleparted', hair_buns: 'hair_buns', hair_beard: 'hair_beard', hair_long: 'hair_long', hair_buzzed: 'hair_buzzed',
  anims: 'anims', anims_skel: 'anims_skel',
};
function loadAssets(onProgress) {
  const loader = new THREE.GLTFLoader(); const keys = Object.keys(MODEL_FILES); let done = 0;
  ASSET.failed = [];
  // The artifact host's security policy blocks images from data: URLs, so textures are decoded by hand
  // (createImageBitmap on a Blob) and the glTF is parsed without them, then the maps are put back.
  const b64 = u => { const i = u.indexOf(','), bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) a[j] = bin.charCodeAt(j); return a; };
  const decodeImg = async (uri, mime) => {
    const blob = new Blob([b64(uri)], { type: mime || (uri.slice(5, uri.indexOf(';'))) });
    if (self.createImageBitmap) { try { return await createImageBitmap(blob, { premultiplyAlpha: 'none' }); } catch (e) { } }
    return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blob); });
  };
  const loadOne = async k => {
    const r = await fetch('models/' + MODEL_FILES[k] + '.json'); if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const imgs = await Promise.all((j.images || []).map(im => im.uri && im.uri.startsWith('data:') ? decodeImg(im.uri, im.mimeType) : null));
    const texs = (j.textures || []).map(t => { const im = imgs[t.source]; if (!im) return null; const tx = new THREE.Texture(im); tx.flipY = false; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.needsUpdate = true; return tx; });
    const matTex = [];
    (j.materials || []).forEach((m, i) => { const pb = m.pbrMetallicRoughness || {}; matTex[i] = pb.baseColorTexture ? texs[pb.baseColorTexture.index] : null;
      delete pb.baseColorTexture; delete pb.metallicRoughnessTexture; delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; m.name = `__m${i}__` + (m.name || ''); });
    delete j.images; delete j.textures; delete j.samplers;
    if (j.extensionsUsed) j.extensionsUsed = j.extensionsUsed.filter(e => e !== 'KHR_texture_transform');
    const g = await new Promise((res, rej) => loader.parse(JSON.stringify(j), '', res, rej));
    g.scene.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { const mm = /^__m(\d+)__/.exec(m.name); if (!mm) continue; m.name = m.name.slice(mm[0].length); const tx = matTex[+mm[1]]; if (tx) { m.map = tx; m.needsUpdate = true; } } });
    return g;
  };
  const one = async (k, tries) => {
    for (let t = 0; t <= tries; t++) {
      try { ASSET.gltf[k] = await loadOne(k); break; }
      catch (err) { console.warn('model failed', k, err && err.message); if (t === tries) { ASSET.failed.push(k); ASSET.failMsg = (err && err.message || String(err)).slice(0, 80); } else await new Promise(r => setTimeout(r, 600 * (t + 1))); }
    }
    done++; onProgress && onProgress(done / keys.length);
  };
  const queue = keys.slice().sort((a, b) => (b === 'n_kit') - (a === 'n_kit')).reverse(); let qi = 0;
  const worker = async () => { while (qi < queue.length) { const k = queue[qi++]; const m = document.getElementById('lmsg'); if (m) m.textContent = `Loading models ${done}/${keys.length}`; await one(k, 2); } };
  return Promise.all([worker(), worker(), worker()]).then(() => {
    if (ASSET.gltf.anims) ASSET.gltf.anims.animations.forEach(c => ASSET.clips[c.name] = c);
    if (ASSET.gltf.anims_skel) ASSET.gltf.anims_skel.animations.forEach(c => ASSET.skelClips[c.name] = c);
    ASSET.hclips = {}; ['h_anims1', 'h_anims2', 'h_anims3', 'h_anims4'].forEach(k => ASSET.gltf[k] && ASSET.gltf[k].animations.forEach(c => ASSET.hclips[c.name] = c));
    ASSET.human = !!(ASSET.gltf.h_ranger_m && ASSET.gltf.h_head_m && ASSET.gltf.h_anims1);
    ASSET.ready = !!(ASSET.gltf.hero && ASSET.gltf.anims);
    if (ASSET.gltf.hero) recolorHero(ASSET.gltf.hero.scene);
  });
}

/* skinned-aware ink outline */
const outlineSkinMat = new THREE.ShaderMaterial({
  uniforms: { th: { value: .022 } }, side: THREE.BackSide, skinning: true,
  vertexShader: `#include <common>
  #include <skinning_pars_vertex>
  uniform float th;
  void main(){
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    transformed += normalize(objectNormal) * th;
    #include <project_vertex>
  }`,
  fragmentShader: 'void main(){gl_FragColor=vec4(.07,.055,.045,1.);}'
});
/* Converts a loaded scene's materials to cel-shading and adds outlines. Returns list of materials (for hit flashes). */
function toonify(root, opts = {}) {
  const mats = [], cache = new Map(), add = [];
  root.traverse(o => {
    if (!o.isMesh || o.material === outlineSkinMat || (o.material && o.material.type === 'ShaderMaterial')) return;
    o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
    const src = o.material; let m = cache.get(src);
    if (!m) {
      m = REAL ? new THREE.MeshStandardMaterial({ map: src.map || null, color: src.color ? src.color.clone() : 0xffffff, roughness: /Metal|Blade|Sword|Steel|Iron/i.test(src.name || '') ? .4 : .8, metalness: 0, skinning: !!o.isSkinnedMesh, emissive: 0xffffff, emissiveIntensity: 0, transparent: !!opts.transparent, alphaTest: src.alphaTest || (src.transparent ? .4 : 0) })
        : new THREE.MeshToonMaterial({ map: src.map || null, color: src.color ? src.color.clone() : 0xffffff, gradientMap: gradTex, skinning: !!o.isSkinnedMesh, emissive: 0xffffff, emissiveIntensity: 0, transparent: !!opts.transparent });
      if (m.map) m.map.encoding = THREE.LinearEncoding;
      if (opts.tint) m.color.multiply(new THREE.Color(opts.tint));
      cache.set(src, m); mats.push(m);
    }
    o.material = m;
    if (!REAL && opts.outline !== false && gfx.shadows !== undefined) {
      if (o.isSkinnedMesh) { const ol = new THREE.SkinnedMesh(o.geometry, outlineSkinMat); ol.bind(o.skeleton, o.bindMatrix); ol.frustumCulled = false; ol.raycast = () => {}; add.push([o.parent, ol]); }
      else add.push([o, null]);
    }
  });
  add.forEach(([p, ol]) => ol ? p.add(ol) : addOutline(p, opts.ol || .02));
  return mats;
}
function cloneModel(key) { const g = ASSET.gltf[key]; if (!g) return null; return THREE.SkeletonUtils.clone(g.scene); }
function findBone(root, name) { const n2 = THREE.PropertyBinding.sanitizeNodeName(name); let b = null; root.traverse(o => { if (!b && (o.name === name || o.name === n2)) b = o; }); return b; }
function hideParts(root, names) { root.traverse(o => { if (o.isMesh && names.some(n => o.name.startsWith(n))) o.visible = false; }); }
function itemModel(key, scale = 1) { if (SHIELD_STYLE[key]) { const m = shieldModel(SHIELD_STYLE[key]); m.scale.setScalar(scale); return m; } const g = ASSET.gltf[key]; if (!g) return new THREE.Group(); const m = g.scene.clone(true); m.scale.setScalar(scale); toonify(m, { ol: .015 }); return m; }

/* animator: crossfading state machine on top of AnimationMixer */
class Animator {
  constructor(root, lib) { this.mixer = new THREE.AnimationMixer(root); this.lib = lib; this.acts = {}; this.cur = null; this.key = null; }
  act(name) {
    if (this.acts[name]) return this.acts[name];
    const clip = this.lib[name] || ASSET.clips[name] || ASSET.skelClips[name]; if (!clip) return null;
    return this.acts[name] = this.mixer.clipAction(clip);
  }
  dur(name) { const a = this.act(name); return a ? a.getClip().duration : 1; }
  play(name, o = {}) {
    const key = name + '|' + (o.id ?? '');
    const a = this.act(name); if (!a) return;
    if (o.ts !== undefined) a.timeScale = o.ts;
    if (this.key === key) return a;
    a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once;
    if (o.at) a.time = o.at;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, o.fade ?? .18, false); else a.fadeIn(o.fade ?? .18);
    a.play(); this.cur = a; this.key = key; return a;
  }
  update(dt) { this.mixer.update(dt); }
}

/* give the hero an original look: turn the green outfit teal/blue and the leather warmer */
function recolorHero(scene) {
  scene.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.map || o.material.map.__rc) return;
    const tex = o.material.map, img = tex.image; if (!img || !img.width) return;
    try {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (g === mx && g - mn > 25 && g > r + 12) { const l = (r + g + b) / 3; p[i] = l * .45; p[i + 1] = l * .95 + 10; p[i + 2] = l * 1.25 + 20; }
      }
      x.putImageData(d, 0, 0);
      const nt = new THREE.CanvasTexture(c); nt.flipY = tex.flipY; nt.encoding = tex.encoding; nt.wrapS = tex.wrapS; nt.wrapT = tex.wrapT; nt.__rc = true; o.material.map = nt; o.material.needsUpdate = true;
    } catch (e) { /* tainted canvas etc: keep original */ }
  });
}
