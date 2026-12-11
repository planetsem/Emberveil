'use strict';
/* =========================================================
   EMBERVEIL — core: utils, noise, settings, renderer, audio, input
   ========================================================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a), randi = (a, b) => Math.floor(rand(a, b + 1));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const V3 = THREE.Vector3;
const isTouch = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
if (isTouch) document.body.classList.add('touch');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

/* ---------- noise ---------- */
function hash2(x, y) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 5) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); n += a; f *= 2.03; a *= .5; } return s / n; }
function ridge(x, y, o = 4) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(vnoise(x * f + i * 31.7, y * f + i * 5.3) * 2 - 1)); n += a; f *= 2.1; a *= .5; } return s / n; }
let seedN = 1; const srand = () => { seedN = (seedN * 16807) % 2147483647; return (seedN - 1) / 2147483646; };
const sr = (a, b) => a + srand() * (b - a);

/* ---------- settings ---------- */
const PRESETS = {
  low:    { scale: .6,  shadows: 0,    grass: 2500,  view: 330, bloom: false, aa: false },
  medium: { scale: .8,  shadows: 1024, grass: 7000,  view: 480, bloom: true,  aa: false },
  high:   { scale: 1,   shadows: 2048, grass: 13000, view: 650, bloom: true,  aa: true },
  ultra:  { scale: 1.25,shadows: 4096, grass: 22000, view: 900, bloom: true,  aa: true },
};
const SKEY = 'emberveil_settings_v1';
const cfg = Object.assign({ preset: isTouch ? 'low' : 'high', music: .55, sfx: .8, sens: 1, invertY: false, fps: false, auto: true, gfx: null }, store.get(SKEY, {}));
const gfx = Object.assign({}, PRESETS[cfg.preset] || PRESETS.high, cfg.gfx || {});
function saveCfg() { cfg.gfx = Object.assign({}, gfx); store.set(SKEY, cfg); }

/* ---------- renderer ---------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .15, 1400);
scene.fog = new THREE.Fog(0xc4d2dc, 50, gfx.view);
// Atmosphere (v1.9): every fogged material gets sun-lit haze, low valley mist and drifting cloud shadows.
// The uniforms are typed arrays, which three.js shares by reference when it clones material uniforms, so one update per frame reaches all of them.
const ATMO = { cam: new Float32Array(3), sun: new Float32Array([0, 1, 0]), sunCol: new Float32Array(3), mist: new Float32Array([0, 0, .07]), cloud: new Float32Array([0, 0, 0, .011]) };
(() => {
  const SC = THREE.ShaderChunk;
  SC.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float fogDepth;\n\tvarying vec3 vFogW;\n#endif';
  SC.fog_vertex = '#ifdef USE_FOG\n\tfogDepth = - mvPosition.z;\n\tvFogW = vec3( dot( viewMatrix[0].xyz, mvPosition.xyz ), dot( viewMatrix[1].xyz, mvPosition.xyz ), dot( viewMatrix[2].xyz, mvPosition.xyz ) );\n#endif';
  SC.fog_pars_fragment = SC.fog_pars_fragment.replace('varying float fogDepth;', 'varying float fogDepth;\n\tvarying vec3 vFogW;\n\tuniform vec3 atCam, atSun, atSunCol, atMist;\n\tuniform vec4 atCloud;');
  SC.fog_fragment = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, fogDepth );
	#endif
	float atD = length( vFogW ); vec3 atV = vFogW / max( atD, .001 ); vec3 atP = atCam + vFogW;
	if ( atCloud.x > 0.0 ) {
		vec2 cq = atP.xz * atCloud.w + atCloud.yz;
		float cn = sin( cq.x ) * sin( cq.y * 1.31 + cq.x * .43 ) + .55 * sin( cq.x * 2.17 - cq.y * 1.73 + 1.3 ) * sin( cq.y * 2.41 + .7 );
		gl_FragColor.rgb *= 1.0 - atCloud.x * smoothstep( .05, .85, cn ) * ( 1.0 - fogFactor );
	}
	float atH0 = exp( - max( atCam.y - atMist.y, 0.0 ) * atMist.z ), atH1 = exp( - max( atP.y - atMist.y, 0.0 ) * atMist.z );
	float atMf = 1.0 - exp( - atD * atMist.x * .5 * ( atH0 + atH1 ) );
	float atS = max( dot( atV, atSun ), 0.0 );
	vec3 atFc = fogColor + atSunCol * ( pow( atS, 10.0 ) + pow( atS, 3.0 ) * .25 );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, atFc, 1.0 - ( 1.0 - fogFactor ) * ( 1.0 - atMf ) );
#endif`;
  const add = u => { u.atCam = { value: ATMO.cam }; u.atSun = { value: ATMO.sun }; u.atSunCol = { value: ATMO.sunCol }; u.atMist = { value: ATMO.mist }; u.atCloud = { value: ATMO.cloud }; };
  add(THREE.UniformsLib.fog); for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) add(u); }
})();
let autoScale = 1;
const baseDPR = () => Math.min(window.devicePixelRatio || 1, 2);
let composer = null, bloomPass = null, gradePass = null;
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.3 }, con: { value: 1.08 }, vig: { value: .38 }, gt: { value: 0 }, grain: { value: .022 }, warm: { value: 0 }, expo: { value: 1.15 }, uw: { value: 0 }, ut: { value: 0 }, ul: { value: 1 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,con,vig,warm,expo,gt,grain,uw,ut,ul;varying vec2 vUv;
  vec3 aces(vec3 x){x*=expo*.6;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 uv=vUv;if(uw>0.)uv+=vec2(sin(vUv.y*21.+ut*1.6),cos(vUv.x*17.+ut*1.25))*.0022*uw;vec4 c=texture2D(tDiffuse,uv);c.rgb=aces(c.rgb);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l2=dot(c.rgb,vec3(.299,.587,.114));c.rgb+=vec3(-.012,.004,.022)*(1.-smoothstep(.0,.45,l2))+vec3(.03,.012,-.022)*smoothstep(.55,1.,l2);float gr=fract(sin(dot(vUv*vec2(1733.,971.)+gt,vec2(12.9898,78.233)))*43758.5453);c.rgb+=(gr-.5)*grain*(1.-l2*.6);
  c.rgb+=vec3(.04,.015,-.02)*warm;vec2 d=vUv-.5;
  if(uw>0.){float l3=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(c.rgb,mix(vec3(.01,.12,.17),vec3(.42,.86,.86),l3)*.85+c.rgb*.3,uw*.5);
    float sx=vUv.x+(1.-vUv.y)*.3*(vUv.x-.5);float sh=pow(max(0.,sin(sx*24.+ut*.33)*sin(sx*9.3-ut*.21+1.7)),3.)+pow(max(0.,sin(sx*41.-ut*.5)),8.)*.5;
    c.rgb+=vec3(.5,.86,.9)*sh*smoothstep(.15,1.,vUv.y)*.16*uw*ul;c.rgb*=1.-dot(d,d)*uw*1.1;}
  c.rgb*=1.-dot(d,d)*vig*1.6;gl_FragColor=c;}`
};
let composerKey = '', fxaaPass = null, shaftPass = null;
const ShaftShader = {
  uniforms: { tDiffuse: { value: null }, sunUV: { value: new THREE.Vector2(.5, .5) }, str: { value: 0 }, asp: { value: 1 }, tint: { value: new THREE.Color(1, .82, .55) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 sunUV;uniform float str,asp;uniform vec3 tint;varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv);if(str<.001){gl_FragColor=c;return;}
  vec2 d=(sunUV-vUv)*(1./28.)*.9;vec2 uv=vUv;float acc=0.,w=1.;
  for(int i=0;i<28;i++){uv+=d;vec3 s=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;float l=dot(s,vec3(.3,.59,.11));acc+=smoothstep(.62,.95,l)*w;w*=.95;}
  vec2 q=(vUv-sunUV)*vec2(asp,1.);float fall=exp(-dot(q,q)*1.6);
  gl_FragColor=vec4(c.rgb+tint*acc/28.*str*fall,c.a);}`
};
const canMSAA = () => renderer.capabilities.isWebGL2 && !!THREE.WebGLMultisampleRenderTarget;
function buildComposer() {
  composer = null; bloomPass = null; gradePass = null; fxaaPass = null; shaftPass = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; composerKey = '';
  if (!gfx.bloom && !gfx.aa) return;
  try {
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), msaa = gfx.aa && canMSAA();
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
    // HDR scene buffer on WebGL2 (high/ultra): sunlit highlights keep their detail until the tone map instead of clipping at white
    if (msaa && gfx.shadows >= 2048 && renderer.extensions.get('EXT_color_buffer_float')) opt.type = THREE.HalfFloatType;
    // real multisampling on WebGL2 (sharp edges); FXAA only as the fallback, it smears fine detail
    let rt; if (msaa) { rt = new THREE.WebGLMultisampleRenderTarget(sz.x, sz.y, opt); rt.samples = 4; } else rt = new THREE.WebGLRenderTarget(sz.x, sz.y, opt);
    renderer.toneMapping = THREE.NoToneMapping; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
    composer = new THREE.EffectComposer(renderer, rt);
    composer.addPass(new THREE.RenderPass(scene, camera));
    if (gfx.bloom) { shaftPass = new THREE.ShaderPass(ShaftShader); composer.addPass(shaftPass); }
    if (gfx.bloom) { bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(sz.x / 2, sz.y / 2), .42, .55, .8); composer.addPass(bloomPass); }
    gradePass = new THREE.ShaderPass(GradeShader); composer.addPass(gradePass);
    if (gfx.aa && !msaa) { fxaaPass = new THREE.ShaderPass(THREE.FXAAShader); fxaaPass.uniforms.resolution.value.set(1 / sz.x, 1 / sz.y); composer.addPass(fxaaPass); }
    composerKey = gfx.bloom + '|' + gfx.aa;
  } catch (e) { console.warn('composer off', e); composer = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
}
function applyRes() {
  renderer.setPixelRatio(baseDPR() * gfx.scale * autoScale);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  // a size change only resizes the buffers; rebuilding the composer recompiles every material (a long hitch)
  if (composer && composerKey === gfx.bloom + '|' + gfx.aa) {
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2()); composer.setSize(sz.x, sz.y);
    if (fxaaPass) fxaaPass.uniforms.resolution.value.set(1 / sz.x, 1 / sz.y);
  } else buildComposer();
}
function applyGfx() {
  renderer.shadowMap.enabled = gfx.shadows > 0;
  if (typeof sun !== 'undefined') {
    sun.castShadow = gfx.shadows > 0;
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    sun.shadow.mapSize.set(gfx.shadows || 512, gfx.shadows || 512);
  }
  scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => x.needsUpdate = true); } });
  camera.far = gfx.view + 950; camera.updateProjectionMatrix();
  if (typeof rebuildGrass === 'function') rebuildGrass(true);
  try { vegLodFlush(); vegLeafAAAll(); } catch (e) {}
  applyRes();
}
addEventListener('resize', applyRes);

/* ---------- materials ---------- */
const gradTex = (() => { const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
/* realistic shading: physically based materials instead of cel bands, no ink outlines */
const REAL = true;
const TOON = (c, o = {}) => { if (!REAL) return new THREE.MeshToonMaterial(Object.assign({ color: c, gradientMap: gradTex }, o)); const q = Object.assign({ color: c, roughness: .86, metalness: 0 }, o); delete q.gradientMap; return new THREE.MeshStandardMaterial(q); };
const outlineCache = {};
function outlineMat(th) {
  if (!outlineCache[th]) outlineCache[th] = new THREE.ShaderMaterial({
    uniforms: { th: { value: th } }, side: THREE.BackSide,
    vertexShader: 'uniform float th;void main(){vec3 p=position+normal*th;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(.07,.055,.045,1.);}'
  });
  return outlineCache[th];
}
function addOutline(mesh, th = .035) { if (REAL) return new THREE.Object3D(); const o = new THREE.Mesh(mesh.geometry, outlineMat(th)); o.raycast = () => {}; mesh.add(o); return o; }
function M(geo, mat, x = 0, y = 0, z = 0, parent, ol) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; if (parent) parent.add(m); if (ol) addOutline(m, ol); return m; }
const merge = gs => THREE.BufferGeometryUtils.mergeBufferGeometries(gs.map(g => g.index ? g : g), false);

/* ---------- audio ---------- */
const AC = window.AudioContext || window.webkitAudioContext;
let ac = null, musicBus, sfxBus, revBus;
function audioInit() {
  if (ac || !AC) return;
  try {
    ac = new AC();
    musicBus = ac.createGain(); sfxBus = ac.createGain();
    musicBus.gain.value = cfg.music * .5; sfxBus.gain.value = cfg.sfx;
    const conv = ac.createConvolver(); const len = ac.sampleRate * 2.6, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    conv.buffer = buf; revBus = ac.createGain(); revBus.gain.value = .5; revBus.connect(conv); conv.connect(ac.destination);
    musicBus.connect(ac.destination); sfxBus.connect(ac.destination); // the score carries its own hall, so music skips the effects reverb
    const sg = ac.createGain(); sg.gain.value = .18; sfxBus.connect(sg); sg.connect(revBus);
  } catch (e) { ac = null; }
}
function setVolumes() { if (!ac) return; musicBus.gain.value = cfg.music * .5; sfxBus.gain.value = cfg.sfx; }
function tone(f, d = .2, type = 'sine', v = .2, when = 0, slide = 0, bus) {
  if (!ac) return; const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + d + .05);
}
function noiseB(d = .15, v = .2, fc = 1200, q = 1, type = 'bandpass', when = 0, fEnd) {
  if (!ac) return; const t = ac.currentTime + when, n = Math.floor(ac.sampleRate * d);
  const b = ac.createBuffer(1, n, ac.sampleRate), da = b.getChannelData(0); for (let i = 0; i < n; i++) da[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fc, t); f.Q.value = q;
  if (fEnd) f.frequency.exponentialRampToValueAtTime(fEnd, t + d);
  const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + d);
}
const SFX = {
  swing() { noiseB(.16, .22, 900, 1.2, 'bandpass', 0, 3200); },
  spin() { noiseB(.4, .3, 500, 1, 'bandpass', 0, 4000); tone(300, .35, 'sawtooth', .05, 0, 2.2); },
  hit() { noiseB(.08, .45, 2400, .8); tone(140, .12, 'square', .12, 0, .5); },
  hurt() { tone(220, .25, 'sawtooth', .16, 0, .45); noiseB(.12, .3, 600); },
  block() { tone(900, .12, 'square', .08); noiseB(.06, .3, 4000, 2); },
  parry() { [1200, 1800, 2400].forEach((f, i) => tone(f, .25, 'triangle', .12, i * .03)); },
  step() { noiseB(.05, .05, 500 + Math.random() * 300, 1.5); },
  jump() { noiseB(.08, .08, 700); },
  land() { noiseB(.1, .14, 300); },
  roll() { noiseB(.25, .12, 400, 1, 'lowpass'); },
  glide() { noiseB(.3, .12, 1500, .7, 'highpass'); },
  gem() { tone(1568, .14, 'triangle', .12); tone(2093, .2, 'triangle', .1, .06); },
  heart() { tone(880, .12, 'sine', .14); tone(1320, .2, 'sine', .12, .08); },
  bow() { noiseB(.07, .15, 3000, 2); tone(160, .08, 'triangle', .1, 0, .6); },
  draw() { tone(120, .3, 'triangle', .04, 0, 1.6); },
  thunk() { noiseB(.06, .25, 700); },
  alert() { tone(660, .09, 'square', .07); tone(990, .12, 'square', .07, .08); },
  die() { noiseB(.4, .25, 800, 1, 'lowpass', 0, 120); tone(200, .4, 'triangle', .1, 0, .3); },
  chest() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, 'triangle', .13, i * .09)); },
  get() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .6, 'triangle', .12, i * .1)); [523, 659, 784].forEach(f => tone(f, 1.6, 'sine', .06, .62)); },
  open() { tone(300, .2, 'triangle', .1, 0, 1.5); },
  talk() { tone(520 + Math.random() * 200, .05, 'triangle', .05); },
  ui() { tone(700, .06, 'triangle', .07); },
  shrine() { [262, 330, 392, 523, 392, 523, 659, 784].forEach((f, i) => tone(f, .9, 'sine', .08, i * .14)); },
  reveal() { [523, 784, 1047, 1568].forEach((f, i) => tone(f, 1.2, 'sine', .08, i * .18)); },
  boom() { noiseB(.8, .5, 200, .8, 'lowpass', 0, 40); tone(60, .7, 'sine', .3, 0, .4); },
  crystal() { tone(1760, .5, 'sine', .1); tone(2637, .6, 'sine', .06, .05); },
  splash() { noiseB(.35, .2, 1000, .6, 'lowpass', 0, 300); },
  crate() { noiseB(.15, .35, 900, .6); tone(180, .1, 'square', .06, 0, .6); },
  ring() { tone(1046, .3, 'sine', .1); tone(1568, .4, 'sine', .08, .07); },
};
/* generative music */
const Music = { t: 0, mode: 'calm', step: 0 };
const SCALE_DAY = [293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740, 880];
const SCALE_NIGHT = [293.7, 349.2, 392, 440, 523.3, 587.3, 698.5, 784];
function musicTick(dt, combat, night) {
  if (!ac || cfg.music <= 0) return;
  Music.t -= dt;
  if (Music.t > 0) return;
  if (combat) {
    const bass = [146.8, 146.8, 174.6, 130.8][(Music.step >> 2) % 4];
    tone(bass, .22, 'triangle', .14, 0, 0, musicBus);
    if (Music.step % 2 === 0) tone(bass * 4 * (1 + (Music.step % 8 === 0 ? .5 : 0)), .12, 'square', .025, 0, 0, musicBus);
    Music.step++; Music.t = .2;
  } else {
    const sc = night ? SCALE_NIGHT : SCALE_DAY;
    const f = sc[Math.floor(Math.random() * sc.length)];
    tone(f, 2.6, 'sine', .07, 0, 0, musicBus); tone(f * 2, 1.2, 'triangle', .012, 0, 0, musicBus);
    if (Math.random() < .35) tone(sc[Math.floor(Math.random() * 3)] / 2, 3.5, 'sine', .05, .3, 0, musicBus);
    Music.t = rand(1.2, 4.2);
  }
}

/* ---------- input ---------- */
const keys = {};
const inp = { mx: 0, my: 0, atk: false, atkT: 0, shield: false, shieldT: -9, aim: false, sprint: false, joyX: 0, joyY: 0, camDX: 0, camDY: 0, wheel: 0 };
let pointerLocked = false;
const actions = {};
function onAction(name, fn) { actions[name] = fn; }
function fire(name, ...a) { if (actions[name]) actions[name](...a); }
addEventListener('keydown', e => {
  audioInit();
  if (e.repeat) { if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); return; }
  keys[e.code] = true;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  fire('key', e.code, true, e);
});
addEventListener('keyup', e => { keys[e.code] = false; fire('key', e.code, false, e); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; inp.atk = inp.shield = inp.aim = false; });
let mdown = null;
canvas.addEventListener('mousedown', e => {
  audioInit();
  if (isTouch) return;
  fire('mouse', e.button, true, e);
});
addEventListener('mouseup', e => { if (!isTouch) fire('mouse', e.button, false, e); });
addEventListener('mousemove', e => {
  if (isTouch) return;
  if (pointerLocked) { inp.camDX += e.movementX; inp.camDY += e.movementY; }
  else if (mdown && mdown.drag !== false) {
    const dx = e.clientX - mdown.x, dy = e.clientY - mdown.y;
    if (!mdown.drag && Math.hypot(dx, dy) > 7) mdown.drag = true;
    if (mdown.drag) { inp.camDX += e.movementX; inp.camDY += e.movementY; }
  }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { inp.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === canvas; fire('lockchange', pointerLocked); });
// Pointer lock can be refused for a moment (e.g. right after leaving it to open the inventory). Only give up
// (and fall back to drag-to-look) after several refused clicks in a row; a refused automatic retry never counts.
let lockFailed = false, lockFails = 0, lockSoft = false, lockReq = 0;
function lockRefused() { if (!lockReq) return; lockReq = 0; if (lockSoft) { if (typeof toast === 'function') toast('Click to control the camera'); } else if (++lockFails >= 3) lockFailed = true; lockSoft = false; }
document.addEventListener('pointerlockerror', lockRefused);
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === canvas) { lockFails = 0; lockSoft = false; lockReq = 0; } });
function tryLock(soft) {
  if (isTouch || lockFailed || pointerLocked || !canvas.requestPointerLock) return;
  lockSoft = !!soft; lockReq = 1;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { if (!pointerLocked) lockRefused(); }); } catch (e) { lockRefused(); }
}
