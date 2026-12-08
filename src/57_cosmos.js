/* ============================================================
   COSMOS: more life around the Orrery. An asteroid belt with glowing
   crystal shards, comets with dust and ion tails, and a star whale with
   her calf, swimming slow circles round the station and singing.
   ============================================================ */
const COS = { objs: [], songT: 12, t: 0 };
const crand = mulberry(7177), crr = (a, b) => a + (b - a) * crand(), cgauss = () => (crand() + crand() + crand() - 1.5) / 1.5;
function spaceObj(o) { o.userData.sp = true; const mask = SPACE.planets[0] ? SPACE.planets[0].body.layers.mask : 1; o.traverse(c => { c.layers.mask = mask; c.frustumCulled = false; }); scene.add(o); COS.objs.push(o); return o; }

/* ---------- asteroid belt ---------- */
const BELT = (() => {
  const g = new THREE.Group(); g.position.set(ORRERY.x, ORRERY.y - 14, ORRERY.z); g.rotation.set(.14, 0, .06);
  const rock = new THREE.IcosahedronGeometry(1, 1); { const p = rock.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.7 + v.y * 1.3) * .18 + Math.sin(v.z * 3.9 - v.x * 2.1) * .12 + Math.sin(v.y * 5.3) * .06; v.multiplyScalar(1 + n); v.y *= .78; p.setXYZ(i, v.x, v.y, v.z); } rock.computeVertexNormals(); }
  const N = 720, m = new THREE.InstancedMesh(rock, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, fog: false }), N), d = new THREE.Object3D(), col = new THREE.Color();
  const pal = [0x8a7f74, 0x6f6660, 0x9a8a78, 0x7b5d4a, 0x5f5a58, 0xa08f7c];
  for (let i = 0; i < N; i++) { const a = crr(0, TAU), r = 305 + cgauss() * 34, big = crand() < .04;
    d.position.set(Math.cos(a) * r, cgauss() * (big ? 6 : 11), Math.sin(a) * r); d.rotation.set(crr(0, TAU), crr(0, TAU), crr(0, TAU));
    const s = big ? crr(7, 15) : Math.pow(crand(), 2.2) * 4.5 + .5; d.scale.set(s * crr(.8, 1.3), s * crr(.7, 1.1), s * crr(.8, 1.3)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.setHex(pal[i % pal.length]).offsetHSL(0, 0, crr(-.05, .05))); }
  g.add(m);
  // crystal shards caught in the belt
  const cN = 70, cm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }), cN);
  for (let i = 0; i < cN; i++) { const a = crr(0, TAU), r = 305 + cgauss() * 30; d.position.set(Math.cos(a) * r, cgauss() * 9, Math.sin(a) * r); d.rotation.set(crr(0, TAU), crr(0, TAU), 0); const s = crr(.6, 2); d.scale.set(s * .5, s * 1.6, s * .5); d.updateMatrix(); cm.setMatrixAt(i, d.matrix); cm.setColorAt(i, col.setHex([0xb48cff, 0x7fe8ff, 0xff8fd8, 0x9fffd0][i % 4])); }
  g.add(cm);
  // fine dust lit faintly along the belt
  const dN = 4000, dp = new Float32Array(dN * 3); for (let i = 0; i < dN; i++) { const a = crr(0, TAU), r = 305 + cgauss() * 48; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = cgauss() * 14; dp[i * 3 + 2] = Math.sin(a) * r; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  g.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xc9b8a0, map: sparkTex, size: 2.6, transparent: true, opacity: .45, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })));
  return spaceObj(g);
})();

/* ---------- comets ---------- */
const tailMat = (c1, c2, streak) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: { uT: { value: 0 }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float uT;uniform vec3 c1,c2;varying vec2 vU;float h(float x){return fract(sin(x*91.7)*43758.5);}
    void main(){float along=vU.y,across=abs(vU.x-.5)*2.;float w=mix(.25,1.,along);
    float s=.6+.4*sin(vU.x*${streak.toFixed(1)}+uT*.7+sin(vU.y*9.-uT)*1.5);
    float a=pow(along,2.2)*(1.-smoothstep(w*.4,w,across))*s;
    gl_FragColor=vec4(mix(c2,c1,pow(along,3.))*a*.75,a*.6);}` });
const COMETS = (() => {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, toneMapped: false, fog: false })); g.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xbfe6ff, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.scale.setScalar(55); g.add(glow);
    // dust tail: broad, curved and warm; ion tail: thin, straight and blue
    const dust = new THREE.Group(), ion = new THREE.Group(); g.add(dust, ion);
    const mk = (len, wid, mat, parent) => { for (let k = 0; k < 2; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(wid, len, 1, 8).translate(0, -len / 2, 0), mat); pl.rotation.y = k * Math.PI / 2; parent.add(pl); } };
    const dm = tailMat(0xfff2d6, 0xffb070, 23), im = tailMat(0xd8f2ff, 0x5fa8ff, 61); mk(320, 80, dm, dust); mk(460, 20, im, ion);
    out.push({ g, dust, ion, mats: [dm, im], t: -crr(0, 60), dur: 0, p0: new V3(), p1: new V3(), prev: new V3() }); spaceObj(g); g.userData.comet = true; g.visible = false;
  }
  return out;
})();
const _cv = new V3(), _cq = new THREE.Quaternion(), _up = new V3(0, 1, 0);
function launchComet(C) {
  const a = crr(0, TAU), b = a + Math.PI + crr(-.9, .9), r = crr(650, 820), y0 = crr(-120, 260), y1 = crr(-120, 260);
  C.p0.set(ORRERY.x + Math.cos(a) * r, ORRERY.y + y0, ORRERY.z + Math.sin(a) * r); C.p1.set(ORRERY.x + Math.cos(b) * r, ORRERY.y + y1, ORRERY.z + Math.sin(b) * r);
  C.dur = C.p0.distanceTo(C.p1) / crr(16, 26); C.t = 0; C.g.position.copy(C.p0); C.prev.copy(C.p0);
}
function updateComets(dt) {
  for (const C of COMETS) {
    C.t += dt; if (C.t < 0) { C.g.visible = false; continue; } if (C.dur === 0 || C.t > C.dur) { if (C.dur) { C.t = -crr(25, 70); C.dur = 0; C.g.visible = false; continue; } launchComet(C); }
    const k = C.t / C.dur; C.g.visible = true; C.prev.copy(C.g.position); C.g.position.lerpVectors(C.p0, C.p1, k);
    // tails point away from the Orrery's heart, which stands in for a sun here
    _cv.copy(C.g.position).sub(_v.set(ORRERY.x, ORRERY.y, ORRERY.z)).normalize(); C.ion.quaternion.setFromUnitVectors(_up, _cv.clone().negate());
    const vel = _v.copy(C.g.position).sub(C.prev).normalize(); C.dust.quaternion.setFromUnitVectors(_up, _cv.multiplyScalar(-.6).addScaledVector(vel, .4).normalize().negate());
    const fade = Math.min(1, k * 20, (1 - k) * 20); C.g.children[1].material.opacity = .5 * fade; for (const m of C.mats) m.uniforms.uT.value = G.time0;
    C.dust.scale.setScalar(.2 + .8 * fade); C.ion.scale.setScalar(.2 + .8 * fade);
  }
}

/* ---------- the star whale and her calf ---------- */
const whaleMat = () => new THREE.ShaderMaterial({ fog: false, uniforms: { uT: { value: 0 }, uL: { value: 1 } },
  vertexShader: `uniform float uT,uL;varying vec3 vN,vV,vP,vON;
    void main(){vec3 p=position;float s=p.z/uL;float tail=pow(clamp(.5-s*.5,0.,1.),2.2);
      p.y+=sin(uT*1.15-s*2.4)*tail*uL*.16;p.x+=sin(uT*.6-s*1.3)*tail*uL*.03;
      vP=position;vON=normal;vec4 mv=modelViewMatrix*vec4(p,1.);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `uniform float uT;varying vec3 vN,vV,vP,vON;
    ` + GLNOISE + `
    float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));
      float belly=1.-smoothstep(-.55,.15,vON.y);
      vec3 c=mix(vec3(.05,.07,.24),vec3(.2,.14,.42),smoothstep(-.3,.9,vON.y)*.6);
      c=mix(c,vec3(.32,.4,.75),belly*.7);
      float nb=fb(vP.xz*.09+vec2(uT*.03,0.)+vP.y*.05),nb2=fb(vP.zy*.13-uT*.02+5.);
      c+=vec3(.42,.12,.5)*smoothstep(.45,.8,nb)*.7+vec3(.05,.35,.45)*smoothstep(.5,.85,nb2)*.6;
      c+=vec3(.55,.75,1.)*smoothstep(.55,1.,sin(vP.x*1.6))*belly*.35;
      vec3 q=vP*.45;float hh=h3(floor(q));float st=smoothstep(.3,.0,length(fract(q)-.5))*step(.88,hh)*(.6+.4*sin(uT*2.+hh*50.));
      vec3 q2=vP*1.3;float h2=h3(floor(q2)+7.);st+=smoothstep(.16,.0,length(fract(q2)-.5))*step(.95,h2)*.6;
      c+=st*mix(vec3(1.,.92,.7),vec3(.7,.85,1.),fract(hh*13.))*2.4;
      c+=vec3(.35,.55,1.)*pow(f,2.4)*1.3+vec3(.8,.4,1.)*pow(f,6.)*.8;
      gl_FragColor=vec4(c,1.);}` });
function whaleGeo(L) {
  const prof = [[0, -1], [.05, -.96], [.1, -.85], [.17, -.62], [.26, -.32], [.33, -.05], [.36, .2], [.35, .45], [.3, .68], [.21, .86], [.1, .97], [0, 1]].map(([r, y]) => new THREE.Vector2(r * L * .5, y * L * .5));
  const body = new THREE.LatheGeometry(prof, 28); body.rotateX(Math.PI / 2); body.scale(1, .82, 1);
  const fin = s => { const f = new THREE.SphereGeometry(1, 16, 8); f.scale(L * .19, L * .018, L * .07); f.rotateY(s * .5); f.rotateZ(-s * .35); f.translate(s * L * .2, -L * .07, L * .12); return f; };
  const fluke = s => { const f = new THREE.SphereGeometry(1, 16, 8); f.scale(L * .15, L * .014, L * .055); f.rotateY(-s * .55); f.translate(s * L * .11, 0, -L * .5); return f; };
  const dorsal = new THREE.ConeGeometry(L * .03, L * .07, 8).scale(.35, 1, 1.4).rotateX(-.6).translate(0, L * .14, -L * .18);
  const g = THREE.BufferGeometryUtils.mergeBufferGeometries([body, fin(1), fin(-1), fluke(1), fluke(-1), dorsal].map(x => { x.computeVertexNormals(); x = x.index ? x.toNonIndexed() : x; x.deleteAttribute('uv'); return x; }));
  return g;
}
const WHALES = (() => {
  const out = [];
  [[46, 0, 175, 1], [17, -.13, 186, .8]].forEach(([L, ph, R, sp], i) => {
    const g = new THREE.Group(), mat = whaleMat(); mat.uniforms.uL.value = L * .5; const m = new THREE.Mesh(whaleGeo(L), mat); g.add(m);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(L * .012, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4c8, toneMapped: false, fog: false })); e.position.set(s * L * .15, L * .02, L * .32); g.add(e); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0x6f8fff, transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(L * 2.2); g.add(halo);
    out.push({ g, mat, L, ph, R, sp, a: ph, prev: new V3() }); spaceObj(g);
  });
  return out;
})();
// a stream of star dust shed from the whales' flukes
const WTRAIL = (() => {
  const N = 500, pos = new Float32Array(N * 3), age = new Float32Array(N).fill(9);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('age', new THREE.BufferAttribute(age, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uS: { value: 600 } },
    vertexShader: 'attribute float age;uniform float uS;varying float vA;void main(){vA=clamp(1.-age/6.,0.,1.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=uS*(.3+vA*.8)/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d)*vA;gl_FragColor=vec4(mix(vec3(.5,.6,1.),vec3(1.,.9,.7),vA)*a,a);}' });
  const pts = new THREE.Points(geo, mat); spaceObj(pts); return { N, pos, age, geo, pts, i: 0, t: 0 };
})();
function whaleSong(near) {
  if (!ac || !sfxBus) return; const t0 = ac.currentTime, v = clamp(near, 0, 1) * .09; if (v < .005) return;
  const notes = [[crr(150, 190), 2.6, 1.35], [crr(220, 260), 2.2, .72], [crr(120, 150), 3, 1.18]];
  let at = 0; for (const [f, d, sl] of notes.slice(0, 2 + Math.floor(crand() * 2))) { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o2.type = 'triangle';
    o.frequency.setValueAtTime(f, t0 + at); o.frequency.exponentialRampToValueAtTime(f * sl, t0 + at + d * .8); o2.frequency.setValueAtTime(f * 2.01, t0 + at); o2.frequency.exponentialRampToValueAtTime(f * sl * 2.01, t0 + at + d * .8);
    g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v, t0 + at + d * .35); g.gain.exponentialRampToValueAtTime(.0005, t0 + at + d);
    const g2 = ac.createGain(); g2.gain.value = .25; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(sfxBus); o.start(t0 + at); o2.start(t0 + at); o.stop(t0 + at + d + .1); o2.stop(t0 + at + d + .1); at += d * .7; }
}
function updateWhales(dt) {
  for (const W of WHALES) {
    W.a += dt * .034 * W.sp * (W.L < 20 ? 1.07 : 1); const a = W.L < 20 ? WHALES[0].a - .11 + Math.sin(G.time0 * .3) * .02 : W.a;
    const y = ORRERY.y + 34 + Math.sin(a * 2) * 28 + (W.L < 20 ? 6 + Math.sin(G.time0 * .8) * 2 : 0);
    W.prev.copy(W.g.position); W.g.position.set(ORRERY.x + Math.cos(a) * W.R, y, ORRERY.z + Math.sin(a) * W.R);
    if (W.prev.lengthSq() > 0) { _cv.copy(W.g.position).multiplyScalar(2).sub(W.prev); W.g.lookAt(_cv); }
    W.mat.uniforms.uT.value = G.time0 * (W.L < 20 ? 1.5 : 1);
  }
  const T = WTRAIL; T.t -= dt; if (T.t < 0) { T.t = .04; for (const W of WHALES) { const i = T.i = (T.i + 1) % T.N; _v.set(crr(-.15, .15) * W.L, crr(-.05, .05) * W.L, -W.L * .48); W.g.localToWorld(_v); T.pos.set([_v.x, _v.y, _v.z], i * 3); T.age[i] = 0; } }
  for (let i = 0; i < T.N; i++) { T.age[i] += dt; T.pos[i * 3 + 1] += dt * .4; }
  T.geo.attributes.position.needsUpdate = true; T.geo.attributes.age.needsUpdate = true; T.pts.material.uniforms.uS.value = innerHeight * .5;
  COS.songT -= dt; if (COS.songT < 0) { COS.songT = crr(16, 30); const d = camera.position.distanceTo(WHALES[0].g.position); whaleSong(SPACE.k * (1 - d / 520)); }
}

function updateCosmos(dt) {
  const show = ORB.on || SPACE.k > .02;
  for (const o of COS.objs) o.visible = show && (!o.userData.comet || o.visible);
  if (!show) return;
  BELT.rotation.y += dt * .006;
  updateComets(dt); updateWhales(dt);
}
