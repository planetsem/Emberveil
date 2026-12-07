/* =========================================================
   FX: hit sparks, dust, fireflies, leaves, weather, ambience, music player
   ========================================================= */
/* ---------- hit spark flashes ---------- */
const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,240,200,.9)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(32, 0); x.lineTo(36, 28); x.lineTo(64, 32); x.lineTo(36, 36); x.lineTo(32, 64); x.lineTo(28, 36); x.lineTo(0, 32); x.lineTo(28, 28); x.closePath(); x.fill(); return new THREE.CanvasTexture(c); })();
const SPARKS = [];
for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.visible = false; scene.add(s); SPARKS.push({ s, t: 0 }); }
let sparkI = 0;
function hitSpark(x, y, z, col = 0xffffff, size = 1.6) { const k = SPARKS[sparkI++ % SPARKS.length]; k.s.position.set(x, y, z); k.s.material.color.setHex(col); k.s.material.rotation = Math.random() * TAU; k.size = size; k.t = .18; k.s.visible = true; }
function updateSparks(dt) { for (const k of SPARKS) { if (k.t <= 0) continue; k.t -= dt; const f = Math.max(0, k.t / .18); k.s.scale.setScalar(k.size * (1.4 - f * .6)); k.s.material.opacity = f; if (k.t <= 0) k.s.visible = false; } }

/* ---------- spin ring ---------- */
const spinRing = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
spinRing.rotation.x = -Math.PI / 2; spinRing.visible = false; scene.add(spinRing); let spinRingT = 0;
function spinFx() { spinRingT = .35; spinRing.visible = true; }

/* ---------- ambient motes: fireflies (night), pollen (day), falling leaves (forest) ---------- */
const MOTE_N = 90;
const moteGeo = new THREE.BufferGeometry(); const motePos = new Float32Array(MOTE_N * 3), moteSeed = new Float32Array(MOTE_N);
for (let i = 0; i < MOTE_N; i++) { motePos.set([rand(-25, 25), rand(.5, 4), rand(-25, 25)], i * 3); moteSeed[i] = Math.random() * 100; }
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const moteMat = new THREE.PointsMaterial({ color: 0xd8ff7a, size: .22, map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; scene.add(motes);
const LEAF_N = 60, leafIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(.22, .14), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), LEAF_N);
leafIM.frustumCulled = false; scene.add(leafIM); const LEAVES = [];
for (let i = 0; i < LEAF_N; i++) { LEAVES.push({ x: rand(-20, 20), y: rand(0, 12), z: rand(-20, 20), s: rand(0, 9), sp: rand(.6, 1.2) }); leafIM.setColorAt(i, new THREE.Color([0x8ab34a, 0xc9a23a, 0xd0703a, 0x6f9a3c][i % 4])); }
const _lm = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(), _ls = new V3(1, 1, 1), _lp = new V3();
let leafK = 0, moteNight = 0;
function updateAmbientFx(dt, dayK) {
  const px = P.pos.x, pz = P.pos.z, py = P.pos.y, t = G.time0;
  // motes
  moteNight = lerp(moteNight, dayK < .4 ? 1 : 0, 1 - Math.exp(-dt));
  const inVillage = Math.hypot(px - VILLAGE.x, pz - VILLAGE.z) < 60;
  moteMat.opacity = moteNight * .95 + (1 - moteNight) * .35; moteMat.size = moteNight > .5 ? .32 : .12; moteMat.color.setHex(moteNight > .5 ? 0xd8ff7a : 0xfff4d0);
  for (let i = 0; i < MOTE_N; i++) {
    let x = motePos[i * 3], y = motePos[i * 3 + 1], z = motePos[i * 3 + 2]; const s = moteSeed[i];
    x += Math.sin(t * .7 + s) * dt * .6; z += Math.cos(t * .6 + s * 1.3) * dt * .6; y += Math.sin(t * 1.3 + s * 2) * dt * .3;
    if (x - px > 26) x -= 52; if (px - x > 26) x += 52; if (z - pz > 26) z -= 52; if (pz - z > 26) z += 52;
    const g = groundH(x, z); y = clamp(y, g + .4, g + 4.5);
    motePos[i * 3] = x; motePos[i * 3 + 1] = y; motePos[i * 3 + 2] = z;
  }
  moteGeo.attributes.position.needsUpdate = true;
  motes.visible = !inVillage || moteNight > .5;
  // leaves
  const forest = typeAt(px, pz) === 6 || forestD(px, pz) > .5 || regionAt(px, pz).id === 'hills';
  leafK = lerp(leafK, forest ? 1 : 0, 1 - Math.exp(-dt * .7));
  leafIM.visible = leafK > .02;
  if (leafIM.visible) {
    for (let i = 0; i < LEAF_N; i++) {
      const L = LEAVES[i]; L.s += dt * L.sp; L.y -= dt * .9 * L.sp; L.x += Math.sin(L.s) * dt * 1.2 + dt * .5; L.z += Math.cos(L.s * .8) * dt * .8;
      if (L.y < -1 || Math.abs(L.x) > 22 || Math.abs(L.z) > 22) { L.x = rand(-20, 20); L.z = rand(-20, 20); L.y = rand(6, 12); }
      const show = i < LEAF_N * leafK;
      _lm.compose(_lp.set(px + L.x, groundH(px + L.x, pz + L.z) + L.y, pz + L.z), _lq.setFromEuler(_le.set(L.s * 2, L.s, L.s * 1.5)), _ls.setScalar(show ? 1 : 0)); leafIM.setMatrixAt(i, _lm);
    }
    leafIM.instanceMatrix.needsUpdate = true; if (leafIM.instanceColor) leafIM.instanceColor.needsUpdate = true;
  }
}

/* ---------- weather: rain ---------- */
const RAIN_N = 2200, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6);
for (let i = 0; i < RAIN_N; i++) { const x = rand(-40, 40), y = rand(0, 30), z = rand(-40, 40); rainPos.set([x, y, z, x + .05, y - .9, z + .05], i * 6); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xbfd6ea, transparent: true, opacity: 0, depthWrite: false });
const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
const WX = { rain: 0, target: 0, next: 300, noise: null };
function updateWeather(dt) {
  WX.next -= dt; if (WX.next < 0) { WX.target = Math.random() < .3 ? 1 : 0; WX.next = WX.target ? rand(120, 240) : rand(240, 520); }
  WX.rain = lerp(WX.rain, WX.target, 1 - Math.exp(-dt * .15));
  rainMat.opacity = WX.rain * .45; rain.visible = WX.rain > .03;
  if (rain.visible) {
    rain.position.set(camera.position.x, camera.position.y - 12, camera.position.z);
    const sp = 28 * dt;
    for (let i = 0; i < RAIN_N; i++) { let y = rainPos[i * 6 + 1] - sp; if (y < 0) y += 30; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 4] = y - .9; }
    rainGeo.attributes.position.needsUpdate = true;
    if (Math.random() < WX.rain * dt * 30) { const x = P.pos.x + rand(-8, 8), z = P.pos.z + rand(-8, 8); PART.spawn({ x, y: groundH(x, z) + .05, z, vx: 0, vy: 1.2, vz: 0, life: .2, size: .05, col: 0xdfefff, grav: 9 }); }
  }
  // rain sound
  if (ac) {
    if (!WX.noise) { const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxBus); s.start(); WX.noise = g; WX.wind = makeWind(); }
    WX.noise.gain.value = WX.rain * .12 * (G.started ? 1 : 0);
    if (WX.wind) WX.wind.gain.value = G.started ? clamp((P.pos.y - 25) / 60, 0, 1) * .06 + (P.gliding ? .05 : 0) + .012 : 0;
  }
  return WX.rain;
}
function makeWind() { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .985 + (Math.random() * 2 - 1) * .015; d[i] = l * 6; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .6; const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxBus); s.start(); return g; }

/* ---------- ambience: birds by day, crickets by night ---------- */
let ambT = 2;
function updateAmbience(dt, dayK) {
  if (!ac || !G.started || G.paused) return; ambT -= dt; if (ambT > 0) return;
  if (WX.rain > .5) { ambT = 3; return; }
  if (dayK > .5) { const f = rand(2400, 3800), n = randi(2, 5); for (let i = 0; i < n; i++) tone(f * (1 + (i % 2) * .12), .09, 'sine', .025, i * .11, 1.25); ambT = rand(2.5, 7); }
  else { for (let i = 0; i < 6; i++) noiseB(.03, .02, 4800, 8, 'bandpass', i * .07); ambT = rand(.8, 2.2); }
}

/* ---------- music player (streamed tracks, crossfades) ---------- */
const TRACKS = { field: 'music/field.mp3', village: 'music/village.mp3', forest: 'music/forest.mp3', night: 'music/night.mp3', shrine: 'music/shrine.mp3', combat: 'music/combat.mp3', boss: 'music/boss.mp3', title: 'music/title.mp3', space: 'music/space.mp3' };
const MP = { buf: {}, loading: {}, failed: {}, src: {}, gains: {}, cur: null, combatHold: 0, used: [] };
function musicLoad(id) {
  if (MP.buf[id] || MP.loading[id] || MP.failed[id] || !ac) return;
  MP.loading[id] = true;
  fetch(TRACKS[id]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
    .then(buf => { MP.buf[id] = buf; MP.loading[id] = false; })
    .catch(() => { MP.failed[id] = true; MP.loading[id] = false; });
}
function musicStart(id) {
  const g = MP.gains[id] || (MP.gains[id] = (() => { const x = ac.createGain(); x.gain.value = 0; x.connect(musicBus); return x; })());
  if (MP.src[id]) return;
  const s = ac.createBufferSource(); s.buffer = MP.buf[id]; s.loop = true; s.loopStart = 0; s.loopEnd = MP.buf[id].duration; s.connect(g);
  const off = id === 'combat' || id === 'boss' ? 0 : (MP.pos && MP.pos[id] || 0) % MP.buf[id].duration;
  s.start(0, off); s._t0 = ac.currentTime - off; MP.src[id] = s;
  MP.used = MP.used.filter(x => x !== id); MP.used.push(id);
  // keep memory low: forget decoded tracks that are not playing
  while (MP.used.length > 3) { const old = MP.used.shift(); if (!MP.src[old] && old !== MP.cur) delete MP.buf[old]; else MP.used.push(old); if (MP.used.length > 3 && MP.used.every(x => MP.src[x])) break; }
}
function musicStop(id) { const s = MP.src[id]; if (!s) return; MP.pos = MP.pos || {}; MP.pos[id] = ac.currentTime - s._t0; try { s.stop(); } catch (e) {} s.disconnect(); delete MP.src[id]; }
function wantedTrack(combat) {
  if (BOSS && BOSS.alive) return 'boss';
  if (combat) MP.combatHold = 4; if (MP.combatHold > 0) return 'combat';
  if (!G.started) return 'title';
  if (ORB.on || P.planet || SPACE.ride || SPACE.k > .25 || P.pos.y > ORRERY.y - 260) return 'space';
  if (G.trial || SHRINES.some(s => !G.shrines[s.id] && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 30)) return 'shrine';
  if (Math.hypot(P.pos.x - VILLAGE.x, P.pos.z - VILLAGE.z) < 110) return 'village';
  if (isNight()) return 'night';
  const r = regionAt(P.pos.x, P.pos.z).id; if (r === 'thorn' || forestD(P.pos.x, P.pos.z) > .6 || r === 'spire') return 'forest';
  return 'field';
}
function updateMusic(dt, combat) {
  MP.combatHold -= dt;
  if (!ac || cfg.music <= 0) return false;
  let want = wantedTrack(combat);
  if (MP.failed[want]) want = ['field', 'village', 'forest', 'night'].find(k => !MP.failed[k]) || null;
  if (!want) return false;
  musicLoad(want);
  if (MP.buf[want]) { MP.cur = want; musicStart(want); }
  const fast = MP.cur === 'combat' || MP.cur === 'boss';
  for (const id in MP.gains) {
    const g = MP.gains[id], on = id === MP.cur, target = on ? (fast ? 1.1 : 1) : 0;
    const rate = on ? (fast ? 3 : .7) : (fast ? 2.5 : .6);
    g.gain.value = lerp(g.gain.value, target, 1 - Math.exp(-rate * dt));
    if (!on && g.gain.value < .01 && MP.src[id]) musicStop(id);
  }
  // while a track is still downloading stay quiet rather than fall back to the synth tune
  return !!(MP.cur && MP.src[MP.cur]) || !!MP.loading[want];
}

/* ---------- warp (fast travel, respawn, shard) ---------- */
const warpMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 }, col: { value: new THREE.Color(0x9fe8ff) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float t,a;uniform vec3 col;varying vec2 vUv;void main(){float s=sin(vUv.x*62.8+t*8.)*.5+.5;float v=pow(1.-vUv.y,1.6)*(.55+.45*s)*smoothstep(0.,.08,vUv.y);gl_FragColor=vec4(col*v*a*1.6,v*a);}' });
const warpBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 34, 32, 1, true).translate(0, 17, 0), warpMat); warpBeam.visible = false; warpBeam.frustumCulled = false; scene.add(warpBeam);
const warpRing = new THREE.Mesh(new THREE.RingGeometry(.6, 1, 48), new THREE.MeshBasicMaterial({ color: 0xbff2ff, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); warpRing.rotation.x = -Math.PI / 2; warpRing.visible = false; scene.add(warpRing);
const WARP = { t: 0, dur: 0, mode: '', x: 0, y: 0, z: 0 };
function warpFx(mode, x, y, z, col = 0x9fe8ff) {
  Object.assign(WARP, { t: 0, dur: mode === 'out' ? 1.1 : 1.3, mode, x, y, z });
  warpMat.uniforms.col.value.setHex(col); warpRing.material.color.setHex(col);
  warpBeam.position.set(x, y, z); warpRing.position.set(x, y + .08, z); warpBeam.visible = warpRing.visible = true;
  if (ac) { tone(mode === 'out' ? 220 : 880, 1.1, 'sine', .12, 0, mode === 'out' ? 4 : .25); tone(mode === 'out' ? 330 : 1320, .9, 'triangle', .05, .05, mode === 'out' ? 3 : .3); noiseB(1, .08, 3000, 1, 'highpass'); }
  for (let i = 0; i < 40; i++) { const a = rand(0, TAU), r = rand(.2, 1.6); PART.spawn({ x: x + Math.cos(a) * r, y: y + rand(0, 2), z: z + Math.sin(a) * r, vx: -Math.sin(a) * 1.5, vy: rand(4, 11), vz: Math.cos(a) * 1.5, life: rand(.6, 1.2), size: rand(.05, .11), col: i % 3 ? col : 0xffffff, grav: -2, drag: .6 }); }
}
function updateWarp(dt) {
  if (!warpBeam.visible) return;
  WARP.t += dt; const k = WARP.t / WARP.dur;
  const a = WARP.mode === 'out' ? Math.sin(Math.min(1, k) * Math.PI) : Math.sin(Math.min(1, k) * Math.PI) * (k < .5 ? 1 : 1);
  warpMat.uniforms.a.value = Math.max(0, a); warpMat.uniforms.t.value = WARP.t;
  const w = WARP.mode === 'out' ? 1 + k * .2 - Math.max(0, k - .6) * 2 : 1.6 - k * .6; warpBeam.scale.set(Math.max(.05, w), 1, Math.max(.05, w));
  warpRing.scale.setScalar(.5 + k * 4); warpRing.material.opacity = Math.max(0, 1 - k);
  if (Math.random() < .6) PART.spawn({ x: WARP.x + rand(-.8, .8), y: WARP.y + rand(0, 3), z: WARP.z + rand(-.8, .8), vx: 0, vy: rand(3, 7), vz: 0, life: .7, size: .06, col: 0xffffff, grav: 0 });
  if (k >= 1) { warpBeam.visible = warpRing.visible = false; }
}
