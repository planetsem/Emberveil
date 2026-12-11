/* =========================================================
   WORLD: terrain, water, sky, vegetation, structures, collision
   ========================================================= */
const WS = 1400, HALF = WS / 2, SEG = 256, CELL = WS / SEG, SEA = 0;
const REGIONS = [
  { id: 'meadow', name: 'Meadowrest', sub: 'Last village of the warm valley', x: 0, z: 250, w: 1.3 },
  { id: 'thorn', name: 'Thornwood', sub: 'Old trees with long memories', x: -340, z: 80, w: 1 },
  { id: 'lake', name: 'Glimmer Lake', sub: 'Where the sky comes to drink', x: 360, z: 70, w: 1 },
  { id: 'peaks', name: 'Ashen Peaks', sub: 'Cold stone, colder wind', x: 0, z: -420, w: 1 },
  { id: 'ruins', name: 'Sunken Ruins', sub: 'A kingdom swallowed by the marsh', x: 290, z: 330, w: 1 },
  { id: 'spire', name: 'Ember Spire', sub: 'Heart of the fading light', x: 0, z: -80, w: 1.9 },
  { id: 'vale', name: 'Greenvale', sub: 'Gentle hills between village and Spire', x: -40, z: 90, w: 1 },
  { id: 'hills', name: 'Windward Hills', sub: 'The wind never quite stops here', x: -260, z: -210, w: 1 },
  { id: 'coast', name: 'Saltmarsh', sub: 'Reeds, gulls and grey water', x: -250, z: 380, w: 1 },
  { id: 'fields', name: 'Amber Fields', sub: 'Wide, golden and quiet', x: 170, z: 120, w: 1 },
  { id: 'isle', name: 'Starfall Isle', sub: 'Where a fallen star still burns', x: 1180, z: 360, w: .7 },
];
function regionAt(x, z) { let best = REGIONS[0], bd = 1e9; for (const r of REGIONS) { const d = Math.hypot(x - r.x, z - r.z) * r.w; if (d < bd) { bd = d; best = r; } } return best; }

/* ---------- key locations ---------- */
const VILLAGE = { x: 0, z: 250 };
/* Starfall Isle: a large island out at sea, east of the mainland, with the Starwell on its summit */
const ISLE = { x: 1180, z: 360, r: 300, top: 0 };
function islandH(x, z) {
  const dx = x - ISLE.x, dz = z - ISLE.z, d = Math.hypot(dx, dz) / ISLE.r; if (d > 1.3) return -26;
  const e = d + (fbm(x / 110, z / 110, 3) - .5) * .38;
  let h = lerp(-26, 2.4, smooth(1.12, .9, e));
  h += smooth(.9, .62, e) * (6 + fbm(x / 45, z / 45, 3) * 12);
  h += smooth(.5, .04, d) * 34 + smooth(.62, .3, d) * ridge(x / 70, z / 70, 3) * 10;
  if (d < .09) { if (ISLE.hc === undefined) { ISLE.hc = 0; ISLE.hc = islandH(ISLE.x, ISLE.z + ISLE.r * .1) + 1; } h = lerp(h, ISLE.hc, smooth(.09, .035, d)); }
  return Math.max(h, -26);
}
function nearStarfall(x, z) { const b = ISLE.bridge; return Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE.r * 1.35 || (b && segDist(x, z, b.x0, b.z0, b.x1, b.z1) < 14); }
const ARENA = { x: 0, z: -72, r: 26 };
const SHRINES = [
  { id: 'blade', name: 'Trial of the Blade', x: -380, z: 40, desc: 'Defeat every challenger.' },
  { id: 'sight', name: 'Trial of Sight', x: 470, z: 60, desc: 'Strike the three crystals before time runs out.' },
  { id: 'weight', name: 'Trial of Weight', x: 290, z: 330, desc: 'Open the cage around the pedestal.' },
  { id: 'wind', name: 'Trial of the Wind', x: -250, z: -190, desc: 'Glide through every ring.' },
];
const TOWERS = [
  { id: 't1', name: 'Thornwood Watch', x: -290, z: 170 },
  { id: 't2', name: 'Glimmer Watch', x: 300, z: -60 },
  { id: 't3', name: 'Ashen Watch', x: 40, z: -360 },
  { id: 't4', name: 'Saltmarsh Watch', x: -230, z: 400 },
];
const CAMPS = [
  { x: -140, z: 120 }, { x: -430, z: -40, brute: 1 }, { x: -340, z: 150, satchel: 1 }, { x: 110, z: 150 },
  { x: 390, z: -130, brute: 1 }, { x: 120, z: -260 }, { x: -70, z: -300 }, { x: 250, z: 230 },
  { x: -390, z: 300 }, { x: 360, z: 410 }, { x: -170, z: -360, brute: 1 },
];
const WIND_PILLAR = { x: -250, z: -250, h: 40 };
const ROADS = [
  [[0, 250], [0, 150], [0, -40]],
  [[0, 250], [-150, 205], [-290, 172], [-380, 45]],
  [[0, 250], [130, 300], [285, 330]],
  [[0, 250], [-120, 330], [-228, 398]],
  [[30, 10], [190, 20], [300, -40], [420, -30], [466, 58]],
  [[-35, -110], [20, -220], [40, -357]],
  [[-40, -80], [-150, -150], [-247, -188]],
];

function riverX(z) { return 150 + 70 * Math.sin(z / 190) + 25 * Math.sin(z / 71 + 1.3); }
const FLATS = [
  { x: VILLAGE.x, z: VILLAGE.z, r0: 58, r1: 95, t: 13 },
  { x: 0, z: -80, r0: 42, r1: 100, t: 40 },
  ...SHRINES.map(s => ({ x: s.x, z: s.z, r0: s.id === 'blade' ? 24 : 16, r1: s.id === 'blade' ? 38 : 30 })),
  ...TOWERS.map(t => ({ x: t.x, z: t.z, r0: 8, r1: 18 })),
  ...CAMPS.map(c => ({ x: c.x, z: c.z, r0: 10, r1: 22 })),
  { x: WIND_PILLAR.x, z: WIND_PILLAR.z, r0: 7, r1: 16 },
];
function baseH(x, z) {
  const r = Math.hypot(x, z);
  let h = 7 + (fbm(x / 250, z / 250, 5) - .5) * 52 + (fbm(x / 60, z / 60, 3) - .5) * 7;
  const m = smooth(-140, -430, z) * (1 - smooth(540, 650, Math.abs(x)));
  h += m * (ridge(x / 140, z / 140, 5) * 125 + 18);
  const hw = Math.exp(-((x + 260) ** 2 + (z + 210) ** 2) / (2 * 140 * 140)); h += hw * (ridge(x / 80, z / 80, 4) * 40 + 6);
  const dl = Math.hypot(x - 340, z - 80); h = lerp(h, -9, smooth(140, 70, dl));
  if (z > -230) { const d = Math.abs(x - riverX(z)); const k = smooth(26, 9, d) * smooth(-230, -150, z); h = lerp(h, Math.min(h, -3.5), k); }
  const marsh = Math.exp(-((x + 260) ** 2 + (z - 390) ** 2) / (2 * 90 * 90)); h = lerp(h, 1.2 + fbm(x / 20, z / 20, 2) * 2.2 - 1, marsh * .8);
  h = lerp(h, -26, smooth(520, 690, r));
  return h;
}
for (const f of FLATS) if (f.t === undefined) f.t = Math.max(3, baseH(f.x, f.z));
function rawH(x, z) {
  let h = baseH(x, z);
  for (const f of FLATS) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > f.r1 || Math.abs(dz) > f.r1) continue; const d = Math.hypot(dx, dz); if (d < f.r1) h = lerp(h, f.t, smooth(f.r1, f.r0, d)); }
  return h;
}

/* ---------- height grid ---------- */
const GN = SEG + 1;
const HG = new Float32Array(GN * GN);
for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) HG[iz * GN + ix] = rawH(-HALF + ix * CELL, -HALF + iz * CELL);
function groundH(x, z) {
  let fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
  if (fx < 0 || fz < 0 || fx >= SEG || fz >= SEG) return islandH(x, z);
  const ix = Math.floor(fx), iz = Math.floor(fz); fx -= ix; fz -= iz;
  const i = iz * GN + ix, ha = HG[i], hd = HG[i + 1], hb = HG[i + GN], hc = HG[i + GN + 1];
  return fx + fz <= 1 ? ha + (hd - ha) * fx + (hb - ha) * fz : hc + (hb - hc) * (1 - fx) + (hd - hc) * (1 - fz);
}
function groundN(x, z) { const e = 1.2; const n = new V3(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)); return n.normalize(); }

/* ---------- ground type raster (2m) ---------- */
const TR = 2, TN = WS / TR; const TYPE = new Uint8Array(TN * TN); // 0 grass 1 road 2 sand 3 rock 4 snow 5 water 6 forest 7 built
function segDist(px, pz, ax, az, bx, bz) { const vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz; let t = l ? ((px - ax) * vx + (pz - az) * vz) / l : 0; t = clamp(t, 0, 1); return Math.hypot(px - ax - vx * t, pz - az - vz * t); }
const ROADSEGS = []; ROADS.forEach(r => { for (let i = 0; i < r.length - 1; i++) ROADSEGS.push([r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]]); });
function roadDist(x, z) { let d = 1e9; for (const s of ROADSEGS) { if (x < Math.min(s[0], s[2]) - 8 || x > Math.max(s[0], s[2]) + 8 || z < Math.min(s[1], s[3]) - 8 || z > Math.max(s[1], s[3]) + 8) continue; d = Math.min(d, segDist(x, z, s[0], s[1], s[2], s[3])); } return d; }
function forestD(x, z) {
  let d = smooth(.48, .66, fbm(x / 110 + 40, z / 110 - 20, 3));
  d += Math.exp(-((x + 340) ** 2 + (z - 80) ** 2) / (2 * 120 * 120)) * .8;
  d *= 1 - Math.exp(-((x - 170) ** 2 + (z - 120) ** 2) / (2 * 90 * 90)) * .9;
  return clamp(d, 0, 1);
}
const BUILT = []; // {x,z,r}
function markBuilt(x, z, r) { BUILT.push({ x, z, r }); }
function typeAt(x, z) { const ix = Math.floor((x + HALF) / TR), iz = Math.floor((z + HALF) / TR); if (ix < 0 || iz < 0 || ix >= TN || iz >= TN) { const h = islandH(x, z); return h < .2 ? 5 : h < 1.6 ? 2 : 0; } return TYPE[iz * TN + ix]; }

/* ---------- terrain colors ---------- */
const C = (h) => new THREE.Color(h);
const COL = { g1: C(0x6a9a3c), g2: C(0x86a84c), g3: C(0x4e7f34), gold: C(0xb4a256), forest: C(0x41662c), road: C(0xc7a674), sand: C(0xe2d09a), rock: C(0x8b8378), rock2: C(0x6f6a66), snow: C(0xf2f5f7), marsh: C(0x7c8f4e), mud: C(0x6f5a3c), under: C(0x5a7d78) };
const _c = new THREE.Color(), _c2 = new THREE.Color();
function groundColor(x, z, h, ny, out) {
  const n = fbm(x / 35, z / 35, 2), n2 = vnoise(x / 7, z / 7);
  out.copy(COL.g1).lerp(COL.g2, smooth(.35, .7, n));
  const fields = Math.exp(-((x - 170) ** 2 + (z - 120) ** 2) / (2 * 110 * 110)); out.lerp(COL.gold, fields * .75 * smooth(.3, .6, n2 * .5 + n * .5));
  out.lerp(COL.forest, forestD(x, z) * .75);
  const marsh = Math.exp(-((x + 260) ** 2 + (z - 390) ** 2) / (2 * 90 * 90)); out.lerp(COL.marsh, marsh * .8);
  out.lerp(COL.g3, (n2 - .5) * .5 + .1);
  if (h < 2.2) out.lerp(COL.sand, smooth(2.2, .9, h));
  if (h < -.3) out.lerp(COL.under, smooth(-.3, -3, h));
  const rd = roadDist(x, z); if (rd < 3.2 && h > .5) out.lerp(COL.road, smooth(3.2, 1.8, rd) * (.75 + n2 * .25));
  const rk = smooth(.82, .66, ny); if (rk > 0) out.lerp(n2 > .5 ? COL.rock : COL.rock2, rk);
  const sn = smooth(68, 92, h + n2 * 12) * smooth(.6, .78, ny); if (sn > 0) out.lerp(COL.snow, sn);
  return out;
}

/* ---------- terrain mesh ---------- */
const terrainGeo = new THREE.PlaneGeometry(WS, WS, SEG, SEG); terrainGeo.rotateX(-Math.PI / 2);
{
  const p = terrainGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const ix = i % GN, iz = Math.floor(i / GN); p.setY(i, HG[iz * GN + ix]); }
  terrainGeo.computeVertexNormals();
}
const GLNOISE = `float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}`;
const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
terrainMat.onBeforeCompile = sh => {
  sh.uniforms.uT = waterU.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;varying vec3 vTN;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvTW=(modelMatrix*vec4(transformed,1.)).xyz;vTN=normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vTW;varying vec3 vTN;\n' + GLNOISE)
    .replace('#include <color_fragment>', `#include <color_fragment>
    float n1=fb(vTW.xz*.09), n2=vn(vTW.xz*.9+n1*3.), n3=vn(vec2(vTW.x*.35,vTW.z*1.6)+n1);
    float slope=1.-vTN.y;
    diffuseColor.rgb*=.86+n1*.2+n2*.08;
    float gr=smoothstep(.12,.32,diffuseColor.g-diffuseColor.b)*(1.-smoothstep(.15,.4,slope));
    float n4=vn(vTW.xz*3.1+n2*2.), n5=vn(vTW.xz*.35+7.);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.78,.86,.7),vec3(1.12,1.1,.92),n4*.6+n5*.4),gr*.8);
    diffuseColor.rgb+=vec3(.05,.045,.0)*smoothstep(.72,.9,vn(vTW.xz*1.7))*gr;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,1.06,.86),smoothstep(.55,.8,n3)*.5*(1.-slope));
    diffuseColor.rgb*=1.-smoothstep(.25,.6,slope)*(.12+.18*step(.5,fract(vTW.y*.7+n2*.6)));
    float uwd=clamp((-.5-vTW.y)/2.5,0.,1.);
    if(uwd>0.){vec2 cp=vTW.xz*.42;float c1=vn(cp+vec2(uT*.45,uT*.3)),c2=vn(cp*1.37-vec2(uT*.32,-uT*.27)+c1*.8);
      float ca=pow(1.-abs(c1-c2),12.)+pow(1.-abs(c1-c2),40.)*.8;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.86,.88),uwd*.55);
      diffuseColor.rgb+=vec3(.55,.85,.8)*ca*uwd*(1.-smoothstep(3.,28.,-vTW.y)*.65)*.4*(.6+.8*n1);}`);
};
const terrain = new THREE.Mesh(terrainGeo, terrainMat); terrain.receiveShadow = true; scene.add(terrain);
function colorTerrain() {
  const p = terrainGeo.attributes.position, nrm = terrainGeo.attributes.normal; const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { groundColor(p.getX(i), p.getZ(i), p.getY(i), nrm.getY(i), _c); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/* ---------- water ---------- */
const waterU = { uTime: { value: 0 } };
const depthTex = (() => { const N = GN, d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const v = clamp((-HG[i] + 2) / 16, 0, 1) * 255; d[i * 4] = v; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; })();
const waterMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, dTex: { value: null }, sunDir: { value: new V3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, skyC: { value: new THREE.Color() }, dayK: { value: 1 } }]),
  vertexShader: `varying vec3 vW;
  #include <fog_pars_vertex>
  void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader: `uniform float uTime,dayK;uniform sampler2D dTex;uniform vec3 sunDir,sunCol,skyC;varying vec3 vW;
  #include <fog_pars_fragment>
  ` + GLNOISE + `
  void main(){
    if(!gl_FrontFacing){ // seen from below: a bright window straight up, total reflection towards the sides
      vec3 Vb=normalize(cameraPosition-vW);float upk=-Vb.y,rp=fb(vW.xz*.22+vec2(uTime*.06,uTime*.045));
      float win=smoothstep(.6,.8,upk+rp*.08);
      vec3 cb=mix(vec3(.04,.22,.28),mix(vec3(.5,.82,.86),skyC,.35)*1.25,win*(.75+.35*rp));
      cb+=vec3(.95,1.,.92)*smoothstep(.72,.9,vn(vW.xz*.8+rp*4.+uTime*.35))*(.25+.75*win)*.45*dayK;
      gl_FragColor=vec4(cb*(.25+.75*dayK),.92);
      #include <fog_fragment>
      return;
    }
    vec2 uv=(vW.xz+${HALF.toFixed(1)})/${WS.toFixed(1)};
    float depth=texture2D(dTex,uv).r*16.-2.;
    vec2 q=vW.xz*.12+vec2(uTime*.05,uTime*.03);
    float w1=fb(q),w2=fb(q*2.3-vec2(uTime*.07,0.));
    vec3 n=normalize(vec3((w1-.5)*.5+(w2-.5)*.25,1.,(w2-.5)*.5-(w1-.5)*.2));
    vec3 V=normalize(cameraPosition-vW);
    float fres=pow(1.-max(dot(V,n),0.),3.);
    vec3 shallow=vec3(.33,.78,.74),deep=vec3(.08,.33,.52);
    float rf=1.-smoothstep(70.,170.,length(vW.xz-vec2(575.,-60.))); // the clear lagoon water over Coralhollow
    vec3 col=mix(shallow,deep,smoothstep(.3,7.,depth));
    col=mix(col,vec3(.14,.6,.66),rf*.5);
    col=mix(col,skyC,fres*.55);
    vec3 H=normalize(sunDir+V);float spec=pow(max(dot(n,H),0.),180.)*2.2;
    col+=sunCol*spec*dayK;
    float caust=smoothstep(.62,.78,vn(vW.xz*.5+w1*4.+uTime*.2))*(1.-smoothstep(0.,3.,depth));
    col+=vec3(.6,.9,.85)*caust*.25*dayK;
    float shore=1.-smoothstep(0.,1.1,depth);
    float band=smoothstep(.55,.95,sin(depth*9.-uTime*1.6+w1*6.)*.5+.5)*smoothstep(1.6,.3,depth);
    float foam=clamp(shore*.85+band*.6,0.,1.)*(.6+.4*w2);
    col=mix(col,vec3(.97,.98,1.),foam*(.55+.45*dayK));
    float a=mix(.5,.93,smoothstep(0.,2.5,depth));a=mix(a,min(a,.6),rf);
    a=max(a,foam*.9);
    gl_FragColor=vec4(col*(.35+.65*dayK+.0),a);
    #include <fog_fragment>
  }`
});
waterMat.uniforms.dTex.value = depthTex; waterU.uTime = waterMat.uniforms.uTime;
const water = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000, 1, 1).rotateX(-Math.PI / 2), waterMat); water.position.y = SEA; water.renderOrder = 2; scene.add(water);

/* ---------- sky, sun, stars, clouds ---------- */
const skyU = { cA: { value: 1 }, sk: { value: 0 }, uT: { value: 0 }, dk: { value: 1 }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new V3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, moonDir: { value: new V3() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 top,hor,sunDir,sunCol,moonDir;uniform float uT,dk,cA,sk;varying vec3 vD;
  ` + GLNOISE + `
  float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  vec3 spaceCol(vec3 d){vec3 c=vec3(.01,.014,.045);
    float b=dot(d,normalize(vec3(.3,.55,.78)));float band=exp(-b*b*12.);
    float n1=fb(d.xz*3.+d.y*2.),n2=fb(d.xy*5.-d.z*3.+7.);
    c+=band*(vec3(.22,.16,.42)*n1+vec3(.6,.34,.2)*n2*n2*1.3);
    c+=vec3(.38,.07,.46)*smoothstep(.45,.85,fb(d.xz*1.6+vec2(d.y*1.3,3.)))*.75;
    c+=vec3(.04,.28,.45)*smoothstep(.5,.9,fb(d.yz*1.9+11.))*.65;
    c+=vec3(.7,.25,.05)*smoothstep(.6,.95,fb(d.xy*2.4-5.))*.55;
    vec3 p=d*170.;float h=h3(floor(p));float s=smoothstep(.16,.0,length(fract(p)-.5))*step(.962,h)*(.5+.9*fract(h*37.));
    s*=.65+.35*sin(uT*2.6+h*60.);c+=s*mix(vec3(.75,.82,1.),vec3(1.,.82,.6),fract(h*91.))*1.7;
    vec3 p2=d*400.;float h2=h3(floor(p2));c+=smoothstep(.22,.0,length(fract(p2)-.5))*step(.985-band*.06,h2)*.8;
    return c;}
  void main(){float y=vD.y;vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.55));if(y<0.)c=mix(hor,hor*.7,clamp(-y*4.,0.,1.));
  float s=max(dot(vD,sunDir),0.);c+=sunCol*(pow(s,700.)*3.+pow(s,12.)*.35);
  float m=max(dot(vD,moonDir),0.);c+=vec3(.85,.9,1.)*smoothstep(.9994,.9997,m)*.9+vec3(.3,.4,.6)*pow(m,40.)*.15;
  float nt=1.-smoothstep(.12,.45,dk);
  if(y>.04&&nt>0.){vec2 ap=vD.xz/(y+.35);float cu=0.; // the northern lights: slow curtains of green and violet on clear nights
    for(int i=0;i<3;i++){float fi=float(i);float x=ap.x*.55+fi*1.7+sin(ap.y*.7+uT*.05+fi)*.9;float bd=exp(-pow((ap.y+1.6-fi*.8+sin(x*1.3+uT*.04)*.45)*2.,2.));
      cu+=bd*(.35+.65*vn(vec2(ap.x*3.2+uT*.1,fi*7.)))*(.6+.4*sin(ap.x*9.+uT*.3+fi));}
    float hg=smoothstep(.04,.25,y)*(1.-smoothstep(.6,.95,y));
    c+=mix(vec3(.12,1.,.5),vec3(.6,.28,1.),smoothstep(.15,.6,y))*cu*hg*nt*.32*cA;}
  if(y>.02){vec2 cp=vD.xz/(y+.12)*1.4+vec2(uT*.006,uT*.002);float cl=fb(cp)*.65+fb(cp*3.1)*.35;cl=smoothstep(.52,.78,cl)*smoothstep(.02,.25,y);
    float lit=max(dot(normalize(vec3(sunDir.x,.0,sunDir.z)),normalize(vec3(vD.x,0.,vD.z))),0.);
    vec3 cc=mix(hor*1.05,vec3(1.)*(.35+.65*dk),.6)+sunCol*lit*.25;c=mix(c,cc,cl*.75*cA);}
  if(sk>0.){float s2=max(dot(vD,sunDir),0.);c=mix(c,spaceCol(vD)+sunCol*(pow(s2,900.)*4.+pow(s2,40.)*.25),sk);}
  gl_FragColor=vec4(c,1.);}`
}));
sky.renderOrder = -10; scene.add(sky);
const hemi = new THREE.HemisphereLight(0xbcd6f4, 0x5d6b3a, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.0);
sun.shadow.camera.left = sun.shadow.camera.bottom = -42; sun.shadow.camera.right = sun.shadow.camera.top = 42;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 260; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);
const amb = new THREE.AmbientLight(0xffffff, .12); scene.add(amb);
const stars = (() => { const n = 1500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new V3(rand(-1, 1), rand(.02, 1), rand(-1, 1)).normalize().multiplyScalar(950); p.set([v.x, v.y, v.z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); s.renderOrder = -9; scene.add(s); return s; })();
const clouds = (() => {
  const parts = []; for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(1, 9, 7); g.scale(rand(1, 1.6), rand(.55, .8), rand(.9, 1.3)); g.translate((i - 2.5) * .9, rand(-.1, .25), rand(-.4, .4)); parts.push(g); }
  const geo = merge(parts); const n = 46;
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8090a0, emissiveIntensity: .35, transparent: true, opacity: .92, fog: false }), n);
  im.visible = !REAL;
  const d = []; const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const c = { x: rand(-900, 900), z: rand(-900, 900), y: rand(170, 260), s: rand(14, 30), sp: rand(1.5, 3.5) }; d.push(c); }
  im.userData.d = d; im.frustumCulled = false; scene.add(im);
  im.userData.update = dt => { d.forEach((c, i) => { c.x += c.sp * dt; if (c.x > 950) c.x = -950; m.makeScale(c.s, c.s, c.s).setPosition(c.x, c.y, c.z); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; };
  im.userData.update(0); return im;
})();

/* ---------- collision ---------- */
const COLS = new Map(), CG = 12; // circles {x,z,r,top}
const BOXES = []; // {x0,x1,z0,z1,top}
const PLATS = []; // walkable surfaces {type:'c',x,z,r,y} {type:'b',x0,x1,z0,z1,y} {type:'o',x,z,dx,dz,len,w,y0,y1}
function addCol(x, z, r, top = 1e9) { const k = Math.floor(x / CG) + ',' + Math.floor(z / CG); let a = COLS.get(k); if (!a) COLS.set(k, a = []); const c = { x, z, r, top }; a.push(c); return c; }
function addBox(x0, x1, z0, z1, top = 1e9) { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), top }; BOXES.push(b); return b; }
function collide(p, r, y = -1e9) {
  const ix = Math.floor(p.x / CG), iz = Math.floor(p.z / CG); let hit = false;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const arr = COLS.get((ix + a) + ',' + (iz + b)); if (!arr) continue;
    for (const c of arr) { if (c.off || y > c.top - .2) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; hit = true; } }
  }
  for (const bx of BOXES) {
    if (bx.off || y > bx.top - .2) continue;
    if (p.x > bx.x0 - r && p.x < bx.x1 + r && p.z > bx.z0 - r && p.z < bx.z1 + r) {
      const l = p.x - (bx.x0 - r), rr = bx.x1 + r - p.x, t = p.z - (bx.z0 - r), bt = bx.z1 + r - p.z, mn = Math.min(l, rr, t, bt);
      if (mn === l) p.x = bx.x0 - r; else if (mn === rr) p.x = bx.x1 + r; else if (mn === t) p.z = bx.z0 - r; else p.z = bx.z1 + r; hit = true;
    }
  }
  return hit;
}
function platY(pl, x, z) {
  if (pl.off) return null;
  if (pl.type === 'c') return Math.hypot(x - pl.x, z - pl.z) < pl.r ? pl.y : null;
  if (pl.type === 'b') return x > pl.x0 && x < pl.x1 && z > pl.z0 && z < pl.z1 ? pl.y : null;
  const rx = x - pl.x, rz = z - pl.z, along = rx * pl.dx + rz * pl.dz, side = -rx * pl.dz + rz * pl.dx;
  if (Math.abs(side) > pl.w / 2 || along < 0 || along > pl.len) return null;
  return lerp(pl.y0, pl.y1, along / pl.len) + Math.sin(Math.PI * along / pl.len) * pl.arch;
}
function getFloor(x, z, y = 1e9) {
  let f = groundH(x, z);
  for (const pl of PLATS) { const py = platY(pl, x, z); if (py !== null && py > f && py <= y + .65) f = py; }
  return f;
}

/* ---------- static geometry batch (one draw call) ---------- */
const SB = [];
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _p = new V3();
function sg(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m4);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  const shade = 1 + (Math.random() - .5) * .06;
  for (let i = 0; i < n; i++) { a[i * 3] = c.r * shade; a[i * 3 + 1] = c.g * shade; a[i * 3 + 2] = c.b * shade; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  SB.push(g); return g;
}
// warm window and lantern light that shows at night (one extra draw call, faded in updateSky)
const GLOW = [];
function sgGlow(geo, x, y, z, rx, ry, rz, sx, sy, sz) { const g = sg(geo, 0xffffff, x, y, z, rx, ry, rz, sx, sy, sz); SB.pop(); GLOW.push(g); return g; }
const G_BOX = new THREE.BoxGeometry(1, 1, 1), G_CYL = new THREE.CylinderGeometry(1, 1, 1, 10), G_CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6), G_CONE4 = new THREE.ConeGeometry(1, 1, 4), G_CONE = new THREE.ConeGeometry(1, 1, 10), G_SPH = new THREE.SphereGeometry(1, 10, 8), G_DOD = new THREE.DodecahedronGeometry(1, 0);
const STONE = 0xb8b0a0, STONE2 = 0x9d9586, DARK = 0x4c4652, WOOD = 0x8a5a3b, WOOD2 = 0x6b4329, ROOF = 0xb5503f, ROOF2 = 0x4f6f94, PLASTER = 0xf0e3c6, MOSS = 0x6d8f45;

/* ---------- builders ---------- */
const G_TRI = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2); // triangle in z-y, length along x
const SHUTTER = [0x4f6b46, 0x3f5d7a, 0x7a4a36];
function house(x, z, rot, w = 7, d = 6, roof = ROOF) {
  const y = groundH(x, z) - .4, cs = Math.cos(rot), sn = Math.sin(rot), WH = 4.2;
  const L = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  const at = (geo, col, lx, ly, lz, rx, rz, sx, sy, sz) => { const [px, pz] = L(lx, lz); sg(geo, col, px, y + ly, pz, rx || 0, rot, rz || 0, sx, sy, sz); };
  const atG = (geo, lx, ly, lz, sx, sy, sz) => { const [px, pz] = L(lx, lz); sgGlow(geo, px, y + ly, pz, 0, rot, 0, sx, sy, sz); };
  // stone footing, plaster walls, timber frame (sill, head beam, studs and braces)
  at(G_BOX, STONE2, 0, .6, 0, 0, 0, w + .3, 1.2, d + .3);
  at(G_BOX, PLASTER, 0, 2.7, 0, 0, 0, w, 3, d);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(G_BOX, WOOD2, sx * w / 2, 2.7, sz * d / 2, 0, 0, .34, 3.1, .34);
  for (const by of [1.3, WH - .1]) { at(G_BOX, WOOD2, 0, by, d / 2 + .02, 0, 0, w + .2, .26, .14); at(G_BOX, WOOD2, 0, by, -d / 2 - .02, 0, 0, w + .2, .26, .14); at(G_BOX, WOOD2, w / 2 + .02, by, 0, 0, 0, .14, .26, d + .2); at(G_BOX, WOOD2, -w / 2 - .02, by, 0, 0, 0, .14, .26, d + .2); }
  for (const sz of [-1, 1]) { const zz = sz * (d / 2 + .03);
    for (const sx of [-1, 1]) { at(G_BOX, WOOD2, sx * w * .17, 2.7, zz, 0, 0, .18, 2.7, .1); at(G_BOX, WOOD2, sx * (w / 2 - .75), 2.7, zz, 0, sx * .62, .16, 3.1, .1); } }
  for (const sx of [-1, 1]) at(G_BOX, WOOD2, sx * (w / 2 + .03), 2.7, 0, 0, 0, .1, 2.7, .18);
  // gable ends and a pitched roof with overhang
  const rh = Math.min(2.6, d * .42), dd = d / 2 + .7, sl = Math.hypot(dd, rh), ang = Math.atan2(rh, dd);
  at(G_TRI, PLASTER, 0, WH + rh / 3, 0, 0, 0, w, rh / 1.5, d / 2 / .866);
  for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(w + 1.1, .24, sl).rotateX(sz * ang).translate(0, 0, sz * dd / 2); const [px, pz] = L(0, 0); sg(g, roof, px, y + WH + rh / 2 + .05, pz, 0, rot, 0); }
  const rd = new THREE.Color(roof).multiplyScalar(.82).getHex(); for (const sz of [-1, 1]) for (let i = 1; i < 6; i++) { const t = i / 6 - .5, g = new THREE.BoxGeometry(w + 1.1, .07, .1).translate(0, .15, t * sl).rotateX(sz * ang).translate(0, 0, sz * dd / 2); const [px, pz] = L(0, 0); sg(g, rd, px, y + WH + rh / 2 + .05, pz, 0, rot, 0); }
  at(G_BOX, WOOD2, 0, WH + rh + .1, 0, 0, 0, w + 1.2, .22, .3);
  for (const sx of [-1, 1]) { const g = new THREE.BoxGeometry(.14, .2, sl).rotateX(ang).translate(0, 0, dd / 2); const g2 = new THREE.BoxGeometry(.14, .2, sl).rotateX(-ang).translate(0, 0, -dd / 2); const [px, pz] = L(sx * (w / 2 + .5), 0); sg(g, WOOD2, px, y + WH + rh / 2 + .02, pz, 0, rot, 0); sg(g2, WOOD2, px, y + WH + rh / 2 + .02, pz, 0, rot, 0); }
  // door with frame, step and lantern
  at(G_BOX, WOOD2, 0, 2.25, d / 2 + .06, 0, 0, 1.6, 2.5, .14); at(G_BOX, 0x5a3a24, 0, 2.15, d / 2 + .12, 0, 0, 1.2, 2.2, .1);
  at(G_BOX, STONE, 0, .25, d / 2 + .6, 0, 0, 1.8, .5, 1);
  at(G_BOX, 0x2c2620, .95, 3.5, d / 2 + .25, 0, 0, .22, .3, .22); at(G_BOX, 0xffc870, .95, 3.48, d / 2 + .25, 0, 0, .16, .2, .16); atG(G_BOX, .95, 3.48, d / 2 + .25, .18, .22, .18);
  // windows with shutters and flower boxes, front, back and gable sides
  const sh = SHUTTER[Math.floor(Math.abs(x * 7 + z * 3)) % 3];
  const win = (lx, lz, side) => { const o = side === 'z' ? [0, 0, .06] : [.06, 0, 0], sx2 = Math.sign(side === 'z' ? lz : lx);
    const P2 = (a, b) => side === 'z' ? [lx + a, lz + sx2 * b] : [lx + sx2 * b, lz + a];
    let [qx, qz] = P2(0, o[2] || o[0]); at(G_BOX, 0x2b3b4a, qx, 3, qz, 0, 0, side === 'z' ? .9 : .1, .85, side === 'z' ? .1 : .9);
    [qx, qz] = P2(0, .09); atG(G_BOX, qx, 3, qz, side === 'z' ? .82 : .04, .76, side === 'z' ? .04 : .82);
    [qx, qz] = P2(0, .1); at(G_BOX, WOOD, qx, 3, qz, 0, 0, side === 'z' ? 1.05 : .14, .12, side === 'z' ? .14 : 1.05); at(G_BOX, WOOD, qx, 3.48, qz, 0, 0, side === 'z' ? 1.1 : .16, .14, side === 'z' ? .16 : 1.1);
    for (const t of [-1, 1]) { [qx, qz] = P2(t * .75, .08); at(G_BOX, sh, qx, 3, qz, 0, 0, side === 'z' ? .45 : .08, 1, side === 'z' ? .08 : .45); }
    [qx, qz] = P2(0, .3); at(G_BOX, WOOD2, qx, 2.42, qz, 0, 0, side === 'z' ? 1.1 : .35, .28, side === 'z' ? .35 : 1.1);
    for (let i = 0; i < 4; i++) { [qx, qz] = P2(-.4 + i * .27, .3); at(G_SPH, [0xe0503a, 0xf2c84a, 0xb07ad8, 0xf6efe0][(i + Math.floor(Math.abs(x))) % 4], qx, 2.68, qz, 0, 0, .17, .14, .17); } };
  for (const sx of [-1, 1]) { win(sx * w * .32, d / 2, 'z'); win(sx * w * .26, -d / 2, 'z'); } win(w / 2, 0, 'x'); win(-w / 2, 0, 'x');
  // chimney through the roof
  at(G_BOX, STONE2, w * .25, WH + rh * .6 + 1, -d * .18, 0, 0, .8, 3, .8); at(G_BOX, DARK, w * .25, WH + rh * .6 + 2.55, -d * .18, 0, 0, .95, .18, .95);
  // a barrel and crates by the wall
  at(G_CYL, 0x7a5233, -w * .38, .95, d / 2 + .55, 0, 0, .38, .9, .38); at(G_CYL, 0x3a3a3a, -w * .38, 1.2, d / 2 + .55, 0, 0, .4, .06, .4);
  at(G_BOX, WOOD, w / 2 + .5, .95, -d * .2, 0, 0, .8, .7, .8); at(G_BOX, WOOD2, w / 2 + .45, 1.55, -d * .25, 0, 0, .55, .5, .55);
  const hw = Math.abs(w / 2 * cs) + Math.abs(d / 2 * sn), hd = Math.abs(w / 2 * sn) + Math.abs(d / 2 * cs);
  addBox(x - hw, x + hw, z - hd, z + hd); markBuilt(x, z, Math.max(w, d) * .8);
}
function fence(x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 2.5)), rot = Math.atan2(x2 - x1, z2 - z1);
  for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = groundH(x, z); sg(G_BOX, WOOD, x, y + .6, z, 0, rot, 0, .22, 1.3, .22); addCol(x, z, .25); }
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = groundH(x, z); for (const hh of [.5, 1]) sg(G_BOX, WOOD2, x, y + hh, z, 0, rot, 0, .12, .14, len / n + .1); }
}
function pillar(x, z, h, r = .8, broken = false, col = STONE) {
  const y = groundH(x, z) - .3;
  sg(G_CYL6, STONE2, x, y + .4, z, 0, 0, 0, r * 1.35, .8, r * 1.35);
  sg(G_CYL6, col, x, y + h / 2, z, 0, Math.random(), 0, r, h, r);
  if (!broken) sg(G_BOX, STONE2, x, y + h + .3, z, 0, Math.random(), 0, r * 2.4, .6, r * 2.4);
  else sg(G_DOD, col, x + rand(-2, 2), groundH(x + 1.5, z + 1) + .3, z + rand(-2, 2), rand(0, 3), rand(0, 3), 0, r * 1.2, r * .8, r);
  addCol(x, z, r + .1, y + h);
  return y + h;
}
function rockAt(x, z, s, col = 0x8f877c) { const y = groundH(x, z); sg(G_DOD, col, x, y + s * .25, z, rand(0, 3), rand(0, 3), rand(0, 3), s * rand(.9, 1.3), s * rand(.6, .9), s * rand(.9, 1.2)); addCol(x, z, s * .9, y + s * .7); }

/* ---------- Meadowrest ---------- */
const VY = groundH(VILLAGE.x, VILLAGE.z);
const NPCSPOTS = {};
(function village() {
  const V = VILLAGE;
  house(V.x - 22, V.z - 14, .3); house(V.x + 20, V.z - 18, -.25, 8, 6, ROOF2); house(V.x - 26, V.z + 16, 2.6, 6, 6);
  house(V.x + 24, V.z + 14, -2.4, 7, 7, ROOF2); house(V.x + 2, V.z - 32, 0, 9, 7); house(V.x - 40, V.z - 2, 1.4, 6, 5);
  // well
  const wy = groundH(V.x, V.z + 2); sg(G_CYL, STONE, V.x, wy + .5, V.z + 2, 0, 0, 0, 1.5, 1.1, 1.5); sg(G_CYL, 0x2a3a48, V.x, wy + 1.06, V.z + 2, 0, 0, 0, 1.15, .05, 1.15);
  for (const s of [-1, 1]) sg(G_BOX, WOOD2, V.x + s * 1.2, wy + 2, V.z + 2, 0, 0, 0, .2, 2.4, .2); sg(G_CONE4, ROOF, V.x, wy + 3.6, V.z + 2, 0, Math.PI / 4, 0, 2.2, 1.2, 2.2);
  addCol(V.x, V.z + 2, 1.6);
  // market stall (Pip)
  const sx = V.x + 12, sz = V.z + 8, sy = groundH(sx, sz);
  sg(G_BOX, WOOD, sx, sy + .5, sz, 0, -.5, 0, 4, 1, 1.6); for (const a of [-1.8, 1.8]) for (const b of [-.7, .7]) { const c = Math.cos(-.5), s = Math.sin(-.5); sg(G_BOX, WOOD2, sx + a * c + b * s, sy + 1.4, sz - a * s + b * c, 0, -.5, 0, .15, 2.8, .15); }
  sg(G_BOX, 0xd9a441, sx, sy + 2.9, sz, -.15, -.5, 0, 4.6, .12, 2.4); sg(G_BOX, 0xc4472f, sx + .02, sy + 2.95, sz, -.15, -.5, 0, 4.62, .13, .8);
  for (let i = 0; i < 5; i++) sg(G_SPH, [0xd94f3a, 0xe3b33c, 0x7cb342][i % 3], sx - 1.4 + i * .7 * Math.cos(-.5), sy + 1.15, sz + i * .7 * -Math.sin(-.5), 0, 0, 0, .25, .25, .25);
  addCol(sx, sz, 1.8); NPCSPOTS.pip = { x: sx - 1.2, z: sz + 1.4, yaw: 2.6 };
  NPCSPOTS.maren = { x: V.x - 6, z: V.z - 6, yaw: .7 };
  // hearthstone
  const hy = groundH(V.x - 4, V.z + 12); sg(G_CYL6, STONE2, V.x - 4, hy + .3, V.z + 12, 0, 0, 0, 1.6, .6, 1.6); addCol(V.x - 4, V.z + 12, 1.2, hy + 3);
  // fences, crates, lamp posts
  fence(V.x - 50, V.z + 30, V.x - 34, V.z + 42); fence(V.x + 34, V.z + 40, V.x + 52, V.z + 26); fence(V.x - 54, V.z - 24, V.x - 48, V.z - 40);
  for (const [lx, lz] of [[8, 20], [-14, -2], [14, -6], [-6, 26], [30, -2], [-30, 4]]) { const x = V.x + lx, z = V.z + lz, y = groundH(x, z); sg(G_BOX, WOOD2, x, y + 1.6, z, 0, 0, 0, .18, 3.2, .18); sg(G_BOX, WOOD2, x + .4, y + 3.1, z, 0, 0, 0, .9, .12, .12); sg(G_BOX, WOOD2, x + .22, y + 2.85, z, 0, 0, .8, .08, .5, .08); sg(G_BOX, 0x2c2620, x + .75, y + 2.82, z, 0, 0, 0, .06, .5, .06); sg(G_CYL6, 0x2c2620, x + .75, y + 2.55, z, 0, 0, 0, .2, .08, .2); sg(G_CYL6, 0xffd08a, x + .75, y + 2.32, z, 0, 0, 0, .15, .4, .15); sgGlow(G_CYL6, x + .75, y + 2.32, z, 0, 0, 0, .17, .38, .17); sg(G_CONE, 0x2c2620, x + .75, y + 2.05, z, Math.PI, 0, 0, .2, .14, .2); sg(G_BOX, STONE2, x, y + .15, z, 0, 0, 0, .5, .3, .5); addCol(x, z, .25); }
  // fields
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = V.x + 38 + i * 2.2, z = V.z - 40 + j * 3; sg(G_BOX, 0x6f5a3c, x, groundH(x, z) + .05, z, 0, 0, 0, 1.6, .3, 2.6); }
  markBuilt(V.x, V.z, 46);
})();

/* ---------- towers ---------- */
function buildTower(t, h = 30) {
  const y = groundH(t.x, t.z) - .5; t.y0 = y; t.top = y + h + .6;
  sg(G_CYL, STONE2, t.x, y + 1, t.z, 0, 0, 0, 4.4, 2, 4.4);
  sg(new THREE.CylinderGeometry(2.6, 3.5, 1, 10), STONE, t.x, y + h / 2, t.z, 0, 0, 0, 1, h, 1);
  for (let k = 1; k < 4; k++) sg(G_CYL, STONE2, t.x, y + k * h / 4, t.z, 0, 0, 0, 3.5 - k * .22, .5, 3.5 - k * .22);
  sg(G_CYL, STONE2, t.x, y + h, t.z, 0, 0, 0, 4.6, 1.2, 4.6);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; sg(G_BOX, STONE, t.x + Math.cos(a) * 4.2, y + h + 1.1, t.z + Math.sin(a) * 4.2, 0, -a, 0, .8, 1, 1.4); }
  for (let i = 0; i < Math.floor(h / .8); i++) sg(G_BOX, WOOD, t.x, y + .6 + i * .8, t.z + 3.25 - i * .8 / h * .9, 0, 0, 0, 1.4, .1, .14);
  for (const s of [-.7, .7]) sg(G_BOX, WOOD2, t.x + s, y + h / 2, t.z + 2.8, -.03, 0, 0, .12, h, .12);
  for (const s of [-1, 1]) sg(G_BOX, 0xa8453a, t.x + s * 2.4, y + h - 3, t.z + 2.5, 0, 0, 0, .08, 4, 1.4);
  addCol(t.x, t.z, 3.5, t.top - .3);
  PLATS.push({ type: 'c', x: t.x, z: t.z, r: 4.4, y: t.top });
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; addCol(t.x + Math.cos(a) * 4.6, t.z + Math.sin(a) * 4.6, .7); }
  markBuilt(t.x, t.z, 9);
}
TOWERS.forEach(t => buildTower(t));

/* ---------- shrines ---------- */
function buildShrinePlatform(s) {
  const y = groundH(s.x, s.z) - .2; s.y = y + .8;
  sg(G_CYL, STONE2, s.x, y + .2, s.z, 0, 0, 0, 7.2, .8, 7.2); sg(G_CYL, STONE, s.x, y + .55, s.z, 0, 0, 0, 6.2, .5, 6.2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; const px = s.x + Math.cos(a) * 6.6, pz = s.z + Math.sin(a) * 6.6; sg(G_BOX, DARK, px, y + 1.8, pz, 0, -a, 0, .7, 3.4, .7); sg(G_BOX, STONE2, px, y + 3.6, pz, 0, -a, 0, 1, .3, 1); addCol(px, pz, .55); }
  sg(G_CYL6, DARK, s.x, y + 1.3, s.z, 0, 0, 0, 1, 1.6, 1); sg(G_CYL6, STONE2, s.x, y + 2.15, s.z, 0, 0, 0, 1.3, .25, 1.3);
  PLATS.push({ type: 'c', x: s.x, z: s.z, r: 7.1, y: s.y });
  addCol(s.x, s.z, 1.1, s.y + 1.5);
  markBuilt(s.x, s.z, 12);
}
SHRINES.forEach(buildShrinePlatform);
const SH = Object.fromEntries(SHRINES.map(s => [s.id, s]));
// blade arena stones
for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; pillar(SH.blade.x + Math.cos(a) * 22, SH.blade.z + Math.sin(a) * 22, rand(2.5, 6), .8, i % 3 === 0); }
markBuilt(SH.blade.x, SH.blade.z, 24);
// sight crystals pillars
SH.sight.crystals = [[-18, -10, 7], [14, -20, 9], [6, 22, 11]].map(([dx, dz, h]) => { const x = SH.sight.x + dx, z = SH.sight.z + dz; const top = pillar(x, z, h, 1); markBuilt(x, z, 3); return { x, z, y: top + 1.6 }; });
// weight: ruins walls, cage, block, plate
(function () {
  const s = SH.weight;
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, r = 15; const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (i === 3 || i === 7) continue; const h = rand(2, 5); sg(G_BOX, STONE2, x, groundH(x, z) + h / 2 - .3, z, 0, -a + Math.PI / 2, rand(-.05, .05), 7, h, 1.2); }
  s.block = { x: s.x - 9, z: s.z + 4, s: 2.4 }; s.plate = { x: s.x + 1, z: s.z + 11 };
  markBuilt(s.x, s.z, 18);
})();
// wind pillar
const WP = WIND_PILLAR; { const o = { x: WP.x, z: WP.z, name: 'Wind Pillar' }; buildTower(o, WP.h); WP.top = o.top; WP.y0 = o.y0; }

/* ---------- Ember Spire ---------- */
(function spire() {
  const cy = groundH(ARENA.x, ARENA.z); ARENA.y = cy;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; if (i === 3) continue; pillar(ARENA.x + Math.cos(a) * 29, ARENA.z + Math.sin(a) * 29, i % 2 ? rand(3, 5) : rand(7, 10), 1.1, i % 2 === 1, DARK); }
  // floor tiles
  for (let r = 6; r < 27; r += 6) for (let i = 0; i < Math.floor(r * .9); i++) { const a = i / Math.floor(r * .9) * TAU + r; const x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r; sg(G_BOX, 0x8a8290, x, groundH(x, z) + .02, z, 0, -a, 0, 3.6, .2, 3.4); }
  const sx = 0, sz = -112, sy = groundH(sx, sz) - .5;
  for (let i = 0; i < 9; i++) { const s = 7 - i * .6; sg(G_BOX, DARK, sx, sy + 3 + i * 6, sz, 0, i * .35, 0, s, 6.2, s); }
  sg(G_CONE4, DARK, sx, sy + 60, sz, 0, 3.15, 0, 2.6, 8, 2.6);
  addCol(sx, sz, 5.5);
  markBuilt(ARENA.x, ARENA.z, 34); markBuilt(sx, sz, 8);
})();

/* ---------- camps ---------- */
CAMPS.forEach((c, i) => {
  const y = groundH(c.x, c.z); c.y = y;
  for (let k = 0; k < 2; k++) { const a = k * 2.4 + i, tx = c.x + Math.cos(a) * 6.5, tz = c.z + Math.sin(a) * 6.5; const ty = groundH(tx, tz); sg(G_CONE, k ? 0x8f6b4a : 0x7a5d84, tx, ty + 1.6, tz, 0, a, 0, 2.6, 3.4, 2.6); sg(G_BOX, 0x2a1d16, tx + Math.cos(a) * -2.2, ty + .7, tz + Math.sin(a) * -2.2, 0, -a, 0, .2, 1.4, 1); addCol(tx, tz, 2.4); }
  for (let k = 0; k < 4; k++) { const a = k * .8; sg(G_CYL6, WOOD2, c.x, y + .15, c.z, Math.PI / 2, a, 0, .15, 1.6, .15); }
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; sg(G_DOD, 0x6f6a66, c.x + Math.cos(a), y + .1, c.z + Math.sin(a), k, k, 0, .3, .25, .3); }
  for (let k = 0; k < 5; k++) { const a = i + k * 1.25; const px = c.x + Math.cos(a) * 11, pz = c.z + Math.sin(a) * 11; const py = groundH(px, pz); sg(G_CYL6, WOOD2, px, py + 1.3, pz, 0, 0, 0, .16, 2.6, .16); sg(G_SPH, 0xe8dcc4, px, py + 2.8, pz, 0, 0, 0, .32, .36, .32); addCol(px, pz, .25); }
  markBuilt(c.x, c.z, 13);
});

/* ---------- scattered ruins ---------- */
const RUINS = [];
seedN = 777;
for (let i = 0; i < 260 && RUINS.length < 16; i++) {
  const a = sr(0, TAU), r = sr(80, 500), x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundH(x, z);
  if (h < 2 || h > 70 || groundN(x, z).y < .9) continue;
  if (BUILT.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 30) || RUINS.some(q => Math.hypot(q.x - x, q.z - z) < 70) || roadDist(x, z) < 10) continue;
  RUINS.push({ x, z });
  const rot = sr(0, TAU), kind = i % 3;
  if (kind === 0) { for (const s of [-1, 1]) pillar(x + Math.cos(rot) * s * 3, z + Math.sin(rot) * s * 3, 6); sg(G_BOX, STONE, x, h + 6.4, z, 0, -rot, 0, 8, 1, 1.6); }
  else if (kind === 1) { for (let k = 0; k < 5; k++) { const aa = rot + k / 5 * TAU; pillar(x + Math.cos(aa) * 6, z + Math.sin(aa) * 6, sr(1.5, 5), .7, k % 2 === 0); } }
  else { sg(G_BOX, STONE2, x, h + 1.2, z, 0, rot, .05, 9, 3, 1.2); sg(G_BOX, STONE2, x + Math.cos(rot) * 4, h + .8, z - Math.sin(rot) * 4, 0, rot + Math.PI / 2, 0, 6, 2, 1.2); addBox(x - 3, x + 3, z - 3, z + 3, h + 3); }
  for (let k = 0; k < 3; k++) rockAt(x + sr(-9, 9), z + sr(-9, 9), sr(.6, 1.4), 0xa39b8c);
  markBuilt(x, z, 10);
}

/* ---------- bridges ---------- */
const BRIDGES = [];
ROADSEGS.forEach(s => {
  const len = Math.hypot(s[2] - s[0], s[3] - s[1]), dx = (s[2] - s[0]) / len, dz = (s[3] - s[1]) / len; let run = null;
  for (let t = 0; t <= len; t += 1) {
    const x = s[0] + dx * t, z = s[1] + dz * t, wet = groundH(x, z) < .8;
    if (wet && !run) run = { a: t }; if (!wet && run) { run.b = t; BRIDGES.push({ s, dx, dz, a: Math.max(0, run.a - 5), b: Math.min(len, run.b + 5) }); run = null; }
  }
});
BRIDGES.forEach(B => {
  const x0 = B.s[0] + B.dx * B.a, z0 = B.s[1] + B.dz * B.a, x1 = B.s[0] + B.dx * B.b, z1 = B.s[1] + B.dz * B.b;
  const y0 = Math.max(groundH(x0, z0), 1) + .25, y1 = Math.max(groundH(x1, z1), 1) + .25, len = B.b - B.a, rot = Math.atan2(B.dx, B.dz), arch = 1.6;
  const n = Math.ceil(len / .7);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = lerp(y0, y1, t) + Math.sin(Math.PI * t) * arch; sg(G_BOX, i % 2 ? WOOD : 0x9a6b47, x, y - .12, z, 0, rot, 0, 3.6, .24, .62); }
  for (const sd of [-1, 1]) for (let i = 0; i <= n; i += 3) { const t = i / n, x = lerp(x0, x1, t) + Math.cos(rot) * sd * 1.8, z = lerp(z0, z1, t) - Math.sin(rot) * sd * 1.8, y = lerp(y0, y1, t) + Math.sin(Math.PI * t) * arch; sg(G_BOX, WOOD2, x, y + .5, z, 0, rot, 0, .16, 1.2, .16); if (i % 6 === 0) sg(G_BOX, WOOD2, x, y - 2, z, 0, rot, 0, .3, 4, .3); }
  for (const sd of [-1, 1]) { for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t) + Math.cos(rot) * sd * 1.8, z = lerp(z0, z1, t) - Math.sin(rot) * sd * 1.8, y = lerp(y0, y1, t) + Math.sin(Math.PI * t) * arch; sg(G_BOX, WOOD2, x, y + 1.05, z, 0, rot, 0, .12, .12, len / n + .05); } }
  PLATS.push({ type: 'o', x: x0, z: z0, dx: B.dx, dz: B.dz, len, w: 3.6, y0, y1, arch });
  for (const sd of [-1, 1]) for (let t = 0; t <= len; t += 1.5) addCol(x0 + B.dx * t + Math.cos(rot) * sd * 2.05, z0 + B.dz * t - Math.sin(rot) * sd * 2.05, .3, lerp(y0, y1, t / len) + Math.sin(Math.PI * t / len) * arch + 1.3).bridge = true;
});

/* ---------- ground type raster fill ---------- */
for (let iz = 0; iz < TN; iz++) for (let ix = 0; ix < TN; ix++) {
  const x = -HALF + (ix + .5) * TR, z = -HALF + (iz + .5) * TR, h = groundH(x, z);
  let t = 0;
  if (h < .2) t = 5; else if (h < 1.6) t = 2;
  else {
    const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL, i = Math.floor(fz) * GN + Math.floor(fx);
    const ny = 2 * CELL / Math.hypot(HG[i] - HG[i + 1], 2 * CELL, HG[i] - HG[i + GN]);
    if (ny < .8) t = 3; else if (h > 76) t = 4; else if (roadDist(x, z) < 2.6) t = 1; else if (forestD(x, z) > .55) t = 6;
  }
  TYPE[iz * TN + ix] = t;
}
const YARD = new Uint8Array(TN * TN); // inside built areas: 1 = building / plaza plot, no grass
BUILT.forEach(b => { if (b.r < 40) for (let z = b.z - b.r * .7; z <= b.z + b.r * .7; z += TR) for (let x = b.x - b.r * .7; x <= b.x + b.r * .7; x += TR) { const ix = Math.floor((x + HALF) / TR), iz = Math.floor((z + HALF) / TR); if (ix >= 0 && iz >= 0 && ix < TN && iz < TN && Math.hypot(x - b.x, z - b.z) <= b.r * .7) YARD[iz * TN + ix] = 1; } });
BUILT.forEach(b => { for (let z = b.z - b.r; z <= b.z + b.r; z += TR) for (let x = b.x - b.r; x <= b.x + b.r; x += TR) { if (Math.hypot(x - b.x, z - b.z) > b.r) continue; const ix = Math.floor((x + HALF) / TR), iz = Math.floor((z + HALF) / TR); if (ix >= 0 && iz >= 0 && ix < TN && iz < TN && TYPE[iz * TN + ix] !== 5) TYPE[iz * TN + ix] = 7; } });
colorTerrain();
const isleTerrain = (() => {
  const S = ISLE.r * 2.7, N = 170, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); g.translate(ISLE.x, 0, ISLE.z);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, islandH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const nrm = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { groundColor(p.getX(i), p.getZ(i), p.getY(i), nrm.getY(i), _c); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = true; scene.add(m); ISLE.top = islandH(ISLE.x, ISLE.z); return m;
})();

/* ---------- vegetation (instanced) ---------- */
const TREES = [];
seedN = 4242;
for (let gz = -HALF + 4; gz < HALF - 4; gz += 6.5) for (let gx = -HALF + 4; gx < HALF - 4; gx += 6.5) {
  const x = gx + sr(-2.8, 2.8), z = gz + sr(-2.8, 2.8), t = typeAt(x, z);
  if (t === 5 || t === 2 || t === 1 || t === 7) continue;
  const h = groundH(x, z); if (h < 1.8) continue;
  if (roadDist(x, z) < 4.5) continue;
  const fd = forestD(x, z), r = srand();
  const dens = t === 6 ? .55 : t === 3 ? .02 : t === 4 ? .04 : .03 + fd * .25;
  if (r > dens) { if (r < dens + (t === 3 ? .1 : .012)) TREES.push({ x, z, h, k: 'rock', s: sr(.8, 2.4) }); else if (r < dens + .03 && t !== 3 && t !== 4) TREES.push({ x, z, h, k: 'bush', s: sr(.7, 1.3) }); continue; }
  let k = 'oak';
  if (h > 45 || z < -200) k = 'pine'; else if (fd > .6) k = srand() < .55 ? 'pine' : 'oak'; else if (Math.hypot(x + 260, z + 210) < 170 && srand() < .5) k = 'autumn'; else if (srand() < .18) k = 'birch';
  if (t === 4) k = 'pine';
  TREES.push({ x, z, h, k, s: sr(.8, 1.35) });
}
seedN = 777;
for (let gz = ISLE.z - ISLE.r; gz < ISLE.z + ISLE.r; gz += 7) for (let gx = ISLE.x - ISLE.r; gx < ISLE.x + ISLE.r; gx += 7) {
  const x = gx + sr(-3, 3), z = gz + sr(-3, 3), h = islandH(x, z), d = Math.hypot(x - ISLE.x, z - ISLE.z); if (h < 3 || d < 40) continue;
  const grove = fbm(x / 60 + 40, z / 60, 2), r = srand(); if (r > .03 + smooth(.5, .7, grove) * .5) { if (r < .05) TREES.push({ x, z, h, k: 'rock', s: sr(.8, 2) }); continue; }
  TREES.push({ x, z, h, k: h > 30 ? 'pine' : srand() < .3 ? 'birch' : 'oak', s: sr(.85, 1.4) });
}
const VEG_CHUNKS = [], VEG_CH = 100;
let VEG_PAINT = null; const VEG_DET = {}; let VEG_DET_ON = false;
/* Vegetation level of detail, decided per tree rather than per 100 m chunk: inside a radius the detailed
   models are drawn, outside it the light ones. Chunks that straddle the radius get their instance lists
   rebuilt, a couple of chunks per frame, so walking never causes a hitch. */
const VEG_LOD = { q: [], inQ: new Set(), lp: null, last: {} };
function vegRadii() { const v = gfx.view; return v > 800 ? { tree: 160, bush: 95, small: 75 } : v > 600 ? { tree: 125, bush: 75, small: 58 } : v > 400 ? { tree: 100, bush: 60, small: 46 } : { tree: 75, bush: 45, small: 34 }; }
function vegKindR(R, k) { return k === 'bush' ? R.bush : /fern|meadow|stone|fungus/.test(k) ? R.small : k === 'dead' ? R.bush * 1.15 : R.tree; } // bare dead trees are the heaviest detailed model and read fine as the light one
function lodApply(im, cx, cz, R, keepNear) {
  const u = im.userData; if (!u.m0) { u.m0 = im.instanceMatrix.array.slice(); u.c0 = im.instanceColor ? im.instanceColor.array.slice() : null; u.n0 = im.count; }
  const m0 = u.m0, c0 = u.c0, ma = im.instanceMatrix.array, ca = im.instanceColor ? im.instanceColor.array : null, R2 = R * R; let k = 0;
  for (let i = 0; i < u.n0; i++) { const dx = m0[i * 16 + 12] - cx, dz = m0[i * 16 + 14] - cz; if ((dx * dx + dz * dz < R2) !== keepNear) continue;
    if (k !== i) { for (let j = 0; j < 16; j++) ma[k * 16 + j] = m0[i * 16 + j]; if (ca) { ca[k * 3] = c0[i * 3]; ca[k * 3 + 1] = c0[i * 3 + 1]; ca[k * 3 + 2] = c0[i * 3 + 2]; } }
    else if (u.cut) { for (let j = 0; j < 16; j++) ma[k * 16 + j] = m0[i * 16 + j]; if (ca) { ca[k * 3] = c0[i * 3]; ca[k * 3 + 1] = c0[i * 3 + 1]; ca[k * 3 + 2] = c0[i * 3 + 2]; } }
    k++; }
  u.cut = k !== u.n0; im.count = k; im.instanceMatrix.needsUpdate = true; if (ca) im.instanceColor.needsUpdate = true; return k;
}
function lodFull(im) { const u = im.userData; if (!u.m0 || !u.cut) return; im.instanceMatrix.array.set(u.m0); if (u.c0) im.instanceColor.array.set(u.c0); im.count = u.n0; u.cut = false; im.instanceMatrix.needsUpdate = true; if (u.c0) im.instanceColor.needsUpdate = true; }
// one chunk: the light trees outside the radius, the detailed ones inside it
function vegLodChunk(ck, cx, cz) {
  const R = vegRadii(), D = VEG_DET[ck], far = gfx.view + 60;
  for (const im of VEG_LOD.lp[ck] || []) { const c = im.userData.c, dc = Math.hypot(c.x - cx, c.z - cz), name = im.userData.name;
    if (!D) { lodFull(im); im.visible = dc - c.r < far; continue; }
    if (dc - c.r > far) { im.visible = false; continue; }
    const r = name === 'bush' ? R.bush : name === 'rock' ? R.tree * 1.7 : R.tree; // trunks, crowns, boulders
    if (dc - c.r >= r) { lodFull(im); im.visible = true; } else if (dc + c.r < r) im.visible = false; else im.visible = lodApply(im, cx, cz, r, false) > 0; }
  if (D) for (const im of D.meshes) { const dc = Math.hypot(D.c.x - cx, D.c.z - cz);
    const r = im.userData.always ? R.tree * 1.7 : vegKindR(R, im.userData.kind || '');
    if (dc - D.c.r >= r) im.visible = false; else if (dc + D.c.r < r) { lodFull(im); im.visible = true; } else im.visible = lodApply(im, cx, cz, r, true) > 0; }
  VEG_LOD.last[ck] = { x: cx, z: cz };
}
function cullVeg(cx, cz) {
  const far = gfx.view + 60;
  if (!VEG_DET_ON) { for (const im of VEG_CHUNKS) { const c = im.userData.c; im.visible = Math.hypot(c.x - cx, c.z - cz) - c.r < far; } return; }
  if (!VEG_LOD.lp) { VEG_LOD.lp = {}; for (const im of VEG_CHUNKS) (VEG_LOD.lp[im.userData.ck] = VEG_LOD.lp[im.userData.ck] || []).push(im); for (const ck in VEG_DET) VEG_LOD.lp[ck] = VEG_LOD.lp[ck] || []; }
  const R = vegRadii(), band = R.tree * 1.7 + 75;
  for (const ck in VEG_LOD.lp) {
    const D = VEG_DET[ck], ims = VEG_LOD.lp[ck], c = D ? D.c : ims[0].userData.c, dc = Math.hypot(c.x - cx, c.z - cz) - c.r, L = VEG_LOD.last[ck];
    // chunks well outside every radius only need the cheap far/near switch; the rest are queued when the camera has moved
    if (dc > band) { if (!L || !L.out) { for (const im of ims) { lodFull(im); im.visible = dc < far; } if (D) for (const im of D.meshes) im.visible = false; VEG_LOD.last[ck] = { out: true }; } continue; }
    if (L && !L.out && Math.hypot(L.x - cx, L.z - cz) < 4) continue;
    if (!VEG_LOD.inQ.has(ck)) { VEG_LOD.inQ.add(ck); VEG_LOD.q.push(ck); }
  }
  VEG_LOD.cx = cx; VEG_LOD.cz = cz;
  if (!VEG_LOD.warm) { VEG_LOD.warm = true; vegLodTick(1e9); }
}
function vegLodFlush(x = camera.position.x, z = camera.position.z) { if (!VEG_DET_ON) return; VEG_LOD.last = {}; cullVeg(x, z); vegLodTick(1e9); }
function vegLodTick(n = 2) { // called every frame: rebuild a few queued chunks
  const Q = VEG_LOD.q; while (n-- > 0 && Q.length) { const ck = Q.shift(); VEG_LOD.inQ.delete(ck); vegLodChunk(ck, VEG_LOD.cx, VEG_LOD.cz); }
}
(function buildVeg() {
  const trunk = new THREE.CylinderGeometry(.28, .42, 3.2, 7); trunk.translate(0, 1.5, 0);
  const oakC = merge([new THREE.SphereGeometry(2.1, 9, 6).translate(0, 4.4, 0), new THREE.SphereGeometry(1.5, 7, 5).translate(1.3, 3.8, .5), new THREE.SphereGeometry(1.4, 7, 5).translate(-1.2, 4, -.6), new THREE.SphereGeometry(1.3, 7, 5).translate(.2, 5.4, -.3)]);
  const pineC = merge([new THREE.ConeGeometry(2.3, 3.2, 8).translate(0, 3, 0), new THREE.ConeGeometry(1.8, 2.8, 8).translate(0, 4.6, 0), new THREE.ConeGeometry(1.25, 2.4, 8).translate(0, 6.1, 0)]);
  const birchC = merge([new THREE.SphereGeometry(1.3, 8, 6).scale(1, 1.5, 1).translate(0, 4.6, 0), new THREE.SphereGeometry(1, 7, 5).translate(.7, 3.6, .3)]);
  const bushG = merge([new THREE.SphereGeometry(1, 7, 5).translate(0, .5, 0), new THREE.SphereGeometry(.8, 6, 4).translate(.8, .35, .2), new THREE.SphereGeometry(.75, 6, 4).translate(-.7, .3, -.3)]);
  const rockG = new THREE.DodecahedronGeometry(1, 0); { const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + (hash2(Math.round(p.getX(i) * 50), Math.round(p.getZ(i) * 50 + p.getY(i) * 20)) - .5) * .35; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .75, p.getZ(i) * f); } rockG.computeVertexNormals(); }
  const defs = {
    trunk: { geo: trunk, mat: TOON(0xffffff), list: TREES.filter(t => ['oak', 'pine', 'autumn', 'birch'].includes(t.k)) },
    oak: { geo: oakC, mat: TOON(0xffffff), list: TREES.filter(t => t.k === 'oak' || t.k === 'autumn') },
    pine: { geo: pineC, mat: TOON(0xffffff), list: TREES.filter(t => t.k === 'pine') },
    birch: { geo: birchC, mat: TOON(0xffffff), list: TREES.filter(t => t.k === 'birch') },
    bush: { geo: bushG, mat: TOON(0xffffff), list: TREES.filter(t => t.k === 'bush') },
    rock: { geo: rockG, mat: TOON(0xffffff), list: TREES.filter(t => t.k === 'rock') },
  };
  const paint = VEG_PAINT = (mat, sway, lo, hi) => { mat.onBeforeCompile = sh => { sh.uniforms.uTime = grassU.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying float vNy;varying float vLy;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vLy=position.y;
      #ifdef USE_INSTANCING
      vec3 ip=instanceMatrix[3].xyz;vNy=normalize(mat3(instanceMatrix)*normal).y;
      #else
      vec3 ip=vec3(0.);vNy=normal.y;
      #endif
      float sw=${sway.toFixed(3)}*max(position.y-2.,0.);transformed.x+=sin(uTime*1.3+ip.x*.07+ip.z*.05)*sw;transformed.z+=cos(uTime*1.1+ip.z*.08)*sw*.7;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNy;varying float vLy;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=mix(${lo.toFixed(2)},${hi.toFixed(2)},smoothstep(-.6,.9,vNy));
      diffuseColor.rgb+=vec3(.06,.05,-.01)*smoothstep(.4,1.,vNy);`);
  }; };
  defs.oak.mat = TOON(0xffffff); paint(defs.oak.mat, .05, .62, 1.18);
  defs.pine.mat = TOON(0xffffff); paint(defs.pine.mat, .04, .66, 1.12);
  defs.birch.mat = TOON(0xffffff); paint(defs.birch.mat, .06, .65, 1.15);
  defs.bush.mat = TOON(0xffffff); paint(defs.bush.mat, 0, .68, 1.12);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const CH = VEG_CH, chunks = {};
  for (const [name, d] of Object.entries(defs)) for (const t of d.list) { const ck = Math.floor((t.x + HALF) / CH) + ',' + Math.floor((t.z + HALF) / CH), k = name + '|' + ck; (chunks[k] = chunks[k] || { name, d, ck, list: [] }).list.push(t); }
  for (const [key, ch] of Object.entries(chunks)) {
    const name = ch.name, d = ch.d;
    const geo = d.geo.clone(); let cx = 0, cz = 0; ch.list.forEach(t => { cx += t.x; cz += t.z; }); cx /= ch.list.length; cz /= ch.list.length;
    let rad = 0; ch.list.forEach(t => rad = Math.max(rad, Math.hypot(t.x - cx, t.z - cz))); geo.boundingSphere = new THREE.Sphere(new V3(cx, 30, cz), rad + 40);
    const im = new THREE.InstancedMesh(geo, d.mat, ch.list.length); im.userData.c = { x: cx, z: cz, r: rad }; im.userData.ck = ch.ck; im.userData.name = name;
    VEG_CHUNKS.push(im);
    ch.list.forEach((t, i) => {
      const s = t.s, ry = hash2(Math.round(t.x * 10), Math.round(t.z * 10)) * TAU;
      q.setFromAxisAngle(new V3(0, 1, 0), ry);
      let yOff = -.15, sy = s;
      if (name === 'rock') { sy = s; yOff = s * .15; }
      m.compose(new V3(t.x, t.h + yOff, t.z), q, new V3(s, sy, s)); im.setMatrixAt(i, m);
      const v = hash2(Math.round(t.x * 7), Math.round(t.z * 3)) - .5;
      if (name === 'trunk') col.set(t.k === 'birch' ? 0xe8e2d4 : t.k === 'pine' ? 0x6b4a33 : 0x7a5235);
      else if (name === 'oak') col.set(t.k === 'autumn' ? (v > 0 ? 0xe0883a : 0xd0603a) : 0x5f9a3c).offsetHSL(v * .04, 0, v * .08);
      else if (name === 'pine') col.set(t.z < -250 && t.h > 60 ? 0x4f7a6a : 0x3f7448).offsetHSL(v * .03, 0, v * .06);
      else if (name === 'birch') col.set(0xa8c950).offsetHSL(v * .05, 0, v * .06);
      else if (name === 'bush') col.set(0x5b8f3a).offsetHSL(v * .05, 0, v * .08);
      else col.set(t.h > 70 ? 0x9a9aa0 : 0x8d857a).offsetHSL(0, 0, v * .12);
      im.setColorAt(i, col);
      if (name === 'trunk') addCol(t.x, t.z, .45 * s, t.h + 8);
      if (name === 'rock') addCol(t.x, t.z, s * .95, t.h + s * .85);
      if (name === 'bush') addCol(t.x, t.z, s * .5, t.h + 1);
    });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = name !== 'bush' && name !== 'rock'; im.receiveShadow = true; im.frustumCulled = true;
    scene.add(im);
  }
})();

(function starfall() {
  // find the mainland coast and the island beach along the line between them
  const ax = ISLE.x, az = ISLE.z, ux = -ax / Math.hypot(ax, az), uz = -az / Math.hypot(ax, az);
  let a = 0; while (a < ISLE.r * 1.3 && islandH(ax + ux * a, az + uz * a) > 1.4) a += 1;
  let b = a; while (b < 2000 && groundH(ax + ux * b, az + uz * b) < 1.4) b += 1;
  const x0 = ax + ux * (b + 6), z0 = az + uz * (b + 6), x1 = ax + ux * (a - 8), z1 = az + uz * (a - 8);
  const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, rot = Math.atan2(dx, dz), y = 2.6;
  ISLE.bridge = { x0, z0, x1, z1 };
  const n = Math.ceil(len / 1.2);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); sg(G_BOX, i % 2 ? 0xcfc6b4 : 0xbdb3a0, x, y - .25, z, 0, rot, 0, 4.4, .5, 1.22); }
  for (let i = 0; i <= n; i += 6) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); sg(G_CYL6, STONE2, x, -6, z, 0, 0, 0, 1.6, 17, 1.6);
    for (const sd of [-1, 1]) { const px = x + Math.cos(rot) * sd * 2.1, pz = z - Math.sin(rot) * sd * 2.1; sg(G_BOX, STONE, px, y + .45, pz, 0, rot, 0, .4, .9, .4);
      if (i % 18 === 0) { sg(G_BOX, 0x2c2620, px, y + 1.4, pz, 0, rot, 0, .12, 1, .12); sg(G_CYL6, 0xffd08a, px, y + 2, pz, 0, 0, 0, .16, .34, .16); sgGlow(G_CYL6, px, y + 2, pz, 0, 0, 0, .18, .32, .18); } } }
  for (const sd of [-1, 1]) for (let i = 0; i < n; i += 2) { const t = (i + 1) / n, x = lerp(x0, x1, t) + Math.cos(rot) * sd * 2.1, z = lerp(z0, z1, t) - Math.sin(rot) * sd * 2.1; sg(G_BOX, STONE2, x, y + .78, z, 0, rot, 0, .28, .14, 2.45); }
  PLATS.push({ type: 'o', x: x0, z: z0, dx, dz, len, w: 4.4, y0: y, y1: y, arch: 0 });
  for (const sd of [-1, 1]) for (let t = 0; t <= len; t += 1.5) addCol(x0 + dx * t + Math.cos(rot) * sd * 2.3, z0 + dz * t - Math.sin(rot) * sd * 2.3, .3, y + 1).bridge = true;
  // summit: a ring of standing stones and a stepped dais under the Starwell
  const T = ISLE.top;
  for (let i = 0; i < 3; i++) sg(G_CYL, i % 2 ? STONE : 0xd8d0be, ISLE.x, T - .6 + i * .35, ISLE.z, 0, 0, 0, 9 - i * 2.2, .7, 9 - i * 2.2);
  PLATS.push({ type: 'c', x: ISLE.x, z: ISLE.z, r: 4.6, y: T + .45 }, { type: 'c', x: ISLE.x, z: ISLE.z, r: 6.8, y: T + .1 });
  for (let i = 0; i < 9; i++) { const ang = i / 9 * TAU, x = ISLE.x + Math.cos(ang) * 17, z = ISLE.z + Math.sin(ang) * 17, h = 4 + (i % 3) * 1.5, gy = groundH(x, z);
    sg(G_BOX, 0xa8a090, x, gy + h / 2 - .4, z, 0, -ang, rand(-.05, .05), 1.4, h, .8); sgGlow(G_BOX, x - Math.cos(ang) * .42, gy + h * .6, z - Math.sin(ang) * .42, 0, -ang, 0, .06, h * .5, .4); addCol(x, z, .9, gy + h); }
  markBuilt(ISLE.x, ISLE.z, 20);
})();

/* ---------- grass near player (instanced, wind shader, cuttable) ---------- */
const grassU = { uTime: { value: 0 }, uP: { value: new THREE.Vector3(0, -999, 0) } };
const grassGeo = (() => {
  const g = new THREE.BufferGeometry();
  const pos = [], nor = [];
  const blade = (ox, oz, rot, h) => {
    const c = Math.cos(rot), s = Math.sin(rot), w = .045, lx = Math.cos(rot + 1.57) * h * .18, lz = Math.sin(rot + 1.57) * h * .18;
    const P = (x, y) => { const k = (y / h) * (y / h); return [ox + x * c + lx * k, y, oz + x * s + lz * k]; };
    const v = [P(-w, 0), P(w, 0), P(-w * .7, h * .5), P(w * .7, h * .5), P(0, h)];
    [[0, 1, 2], [1, 3, 2], [2, 3, 4]].forEach(t => t.forEach(i => { pos.push(...v[i]); nor.push(0, 1, 0); }));
  };
  blade(0, 0, 0, .72); blade(.12, .08, 1.1, .58); blade(-.1, .1, 2.2, .66); blade(.05, -.12, 3.3, .5); blade(-.14, -.05, 4.4, .62); blade(.16, -.1, 5.4, .44);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
})();
const grassMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
grassMat.onBeforeCompile = sh => {
  sh.uniforms.uTime = grassU.uTime; sh.uniforms.uP = grassU.uP;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;uniform vec3 uP;varying float vH;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vH=position.y;
    #ifdef USE_INSTANCING
    vec3 ip=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);
    #else
    vec3 ip=vec3(0.);
    #endif
    float hh=position.y*position.y;
    transformed.x+=(sin(uTime*1.7+ip.x*.3+ip.z*.21)*.55+sin(uTime*3.1+ip.z*.9)*.15)*hh*.35;
    transformed.z+=cos(uTime*1.3+ip.x*.17)*hh*.2;
    vec2 pd=ip.xz-uP.xz;float pl=length(pd);float push=1.-smoothstep(.2,1.5,pl);transformed.xz+=normalize(pd+vec2(.001))*push*hh*.75;transformed.y*=1.-push*.35;`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;')
    .replace(/\( gl_FrontFacing \) \? vLightFront : vLightBack/g, 'vLightFront').replace(/\( gl_FrontFacing \) \? vIndirectFront : vIndirectBack/g, 'vIndirectFront')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb*=mix(.5,1.15,smoothstep(0.,.7,vH));gl_FragColor.rgb+=vec3(.08,.07,0.)*smoothstep(.4,.72,vH);');
};
let grass = null, flowers = null, grassC = { x: 1e9, z: 1e9 }, grassIdx = new Map();
const CUT = new Map(); // key -> time cut
const flowerGeo = merge([new THREE.CylinderGeometry(.008, .012, .32, 3).translate(0, .16, 0), ...[0, 1, 2, 3, 4].map(i => new THREE.SphereGeometry(.045, 5, 3).scale(1, .35, .6).translate(.05, .33, 0).rotateY(i / 5 * Math.PI * 2)), new THREE.SphereGeometry(.03, 5, 3).translate(0, .34, 0)]);
function rebuildGrass(force) {
  const want = gfx.grass;
  if (!grass || grass.userData.cap !== want) {
    if (grass) { scene.remove(grass); scene.remove(flowers); grass.dispose(); flowers.dispose(); }
    grass = new THREE.InstancedMesh(grassGeo, grassMat, Math.max(1, want)); grass.userData.cap = want; grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
    flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, Math.floor(want / 8))); flowers.frustumCulled = false; scene.add(flowers);
    grass.setColorAt(0, _c.set(0xffffff)); flowers.setColorAt(0, _c);
    force = true;
  }
  if (typeof P === 'undefined') return;
  const cx = P.pos.x, cz = P.pos.z;
  if (!force && Math.hypot(cx - grassC.x, cz - grassC.z) < 5) return;
  grassC.x = cx; grassC.z = cz;
  const R = want > 15000 ? 46 : want > 9000 ? 38 : want > 5000 ? 32 : 24, sp = Math.sqrt(Math.PI * R * R / want) * .98;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), sc = new V3(), ps = new V3();
  let n = 0, fn = 0; grassIdx.clear(); const now = performance.now();
  const ix0 = Math.floor((cx - R) / sp), ix1 = Math.ceil((cx + R) / sp), iz0 = Math.floor((cz - R) / sp), iz1 = Math.ceil((cz + R) / sp);
  for (let iz = iz0; iz <= iz1 && n < want; iz++) for (let ix = ix0; ix <= ix1 && n < want; ix++) {
    const hx = hash2(ix, iz), hz = hash2(iz + 999, ix - 77);
    const x = (ix + hx) * sp, z = (iz + hz) * sp; if ((x - cx) ** 2 + (z - cz) ** 2 > R * R) continue;
    const t = typeAt(x, z); if (t !== 0 && t !== 6 && t !== 7) continue;
    if (t === 7 && (Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > 46 || YARD[Math.floor((z + HALF) / TR) * TN + Math.floor((x + HALF) / TR)] || roadDist(x, z) < 3)) continue;
    const key = ix + ',' + iz; const ct = CUT.get(key); const cut = ct && now - ct < 90000;
    const y = groundH(x, z); const hv = hash2(ix * 3, iz * 7);
    if (hv < (t === 7 ? .04 : .09) && fn < flowers.count && !cut && t !== 6) {
      q.setFromAxisAngle(up, hv * 60); m.compose(ps.set(x + .3, y, z + .2), q, sc.set(1, .8 + hv * 3, 1)); flowers.setMatrixAt(fn, m);
      flowers.setColorAt(fn, _c.set([0xfff4d6, 0xf3d34a, 0xb48be0, 0xe65a5a, 0x9fd0ff][Math.floor(hv * 55) % 5])); fn++;
    }
    const s = cut ? .18 : (t === 6 ? .75 : t === 7 ? .5 : 1) * (.75 + hv * .7);
    q.setFromAxisAngle(up, hz * TAU); m.compose(ps.set(x, y - .05, z), q, sc.set(1, s, 1)); grass.setMatrixAt(n, m);
    groundColor(x, z, y, .95, _c2); _c2.multiplyScalar(t === 6 ? .82 : 1.02 + (hx - .5) * .16); grass.setColorAt(n, _c2);
    if (!cut) grassIdx.set(key, { i: n, x, z, y }); n++;
  }
  grass.count = n; flowers.count = fn;
  grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  flowers.instanceMatrix.needsUpdate = true; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
}
function cutGrass(x, z, r, arcYaw, arc) {
  let cut = 0; const now = performance.now(); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
  for (const [k, g] of grassIdx) {
    const dx = g.x - x, dz = g.z - z; if (dx * dx + dz * dz > r * r) continue;
    if (arc < TAU - .1 && Math.abs(angDiff(arcYaw, Math.atan2(dx, dz))) > arc / 2) continue;
    CUT.set(k, now); m.compose(new V3(g.x, g.y - .05, g.z), q.setFromAxisAngle(up, 0), new V3(1, .18, 1)); grass.setMatrixAt(g.i, m); grassIdx.delete(k); cut++;
    if (cut % 3 === 0) spawnBurst(g.x, g.y + .3, g.z, 0x8fc95a, 2, 2.5, .09);
  }
  if (cut) grass.instanceMatrix.needsUpdate = true;
  return cut;
}

/* ---------- static batch mesh ---------- */
const nightGlowMat = new THREE.MeshBasicMaterial({ color: 0xffb860, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false });
const glowMesh = (() => { if (!GLOW.length) return null; const g = merge(GLOW); g.computeBoundingSphere(); const m = new THREE.Mesh(g, nightGlowMat); m.renderOrder = 3; scene.add(m); GLOW.length = 0; return m; })();
const staticMesh = (() => { const g = merge(SB); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, TOON(0xffffff, { vertexColors: true })); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); SB.length = 0; return mesh; })();

/* ---------- map image ---------- */
const MAPN = 512;
const mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = MAPN;
const MAPH = new Float32Array(MAPN * MAPN);
(function drawMap() {
  // painted cartographer's map: soft biome colours, hill shading lit from the north-west, contour lines, shore foam and water depth
  const ctx = mapCanvas.getContext('2d'), img = ctx.createImageData(MAPN, MAPN), d = img.data, s = WS / MAPN, N = MAPN;
  const col = new Float32Array(N * N * 3);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -HALF + (i + .5) * s, z = -HALF + (j + .5) * s, h = groundH(x, z), k = j * N + i; MAPH[k] = h;
    if (h >= 0) { groundColor(x, z, h, groundN(x, z).y, _c); if (typeAt(x, z) === 6) _c.lerp(COL.forest, .35); col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b; }
  }
  const L = new V3(-1, 1.35, -1).normalize(), n = new V3();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, h = MAPH[k], o = k * 4;
    const hl = MAPH[j * N + Math.max(0, i - 1)], hr = MAPH[j * N + Math.min(N - 1, i + 1)], hu = MAPH[Math.max(0, j - 1) * N + i], hd = MAPH[Math.min(N - 1, j + 1) * N + i];
    let r, g, b;
    if (h < 0) {
      const dp = clamp(-h / 14, 0, 1); r = lerp(132, 52, dp); g = lerp(186, 104, dp); b = lerp(190, 138, dp);
      const shore = Math.max(hl, hr, hu, hd) >= 0; if (shore) { r = 232; g = 240; b = 232; }
      else if (dp < .55 && ((i + j * .35) % 7) < 1) { r += 10; g += 12; b += 12; }
    } else {
      n.set((hl - hr) / (2 * s), 1, (hu - hd) / (2 * s)).normalize(); const lam = clamp(n.dot(L), 0, 1); const sh = .62 + .58 * lam;
      r = col[k * 3] * 255; g = col[k * 3 + 1] * 255; b = col[k * 3 + 2] * 255;
      const pr = (r + g + b) / 3; r = lerp(pr, r, .78); g = lerp(pr, g, .78); b = lerp(pr, b, .78);
      r = (r * .86 + 232 * .14) * sh; g = (g * .86 + 222 * .14) * sh; b = (b * .86 + 192 * .14) * sh;
      const c0 = Math.floor(h / 8); if (h > 3 && (Math.floor(hr / 8) !== c0 || Math.floor(hd / 8) !== c0)) { const major = Math.floor(Math.max(h, hr, hd) / 8) % 5 === 0; const f = major ? .74 : .87; r *= f; g *= f * .98; b *= f * .95; }
      if (h < 1.2) { r = lerp(r, 226, .5); g = lerp(g, 210, .5); b = lerp(b, 160, .5); }
    }
    const grain = (hash2(i, j) - .5) * 10; d[o] = clamp(r + grain, 0, 255); d[o + 1] = clamp(g + grain, 0, 255); d[o + 2] = clamp(b + grain * .8, 0, 255); d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.lineCap = 'round';
  ROADS.forEach(r => { const path = () => { ctx.beginPath(); r.forEach((p, i) => { const X = (p[0] + HALF) / s, Y = (p[1] + HALF) / s; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); };
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 3.2; path(); ctx.stroke(); ctx.strokeStyle = 'rgba(236,222,186,.95)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); path(); ctx.stroke(); });
  ctx.setLineDash([]);
})();
/* the big map: the painted base upscaled, with woods, paper grain, grid and a frame (built once, on first open) */
let bigMapCanvas = null;
function buildBigMap() {
  if (bigMapCanvas) return bigMapCanvas; const S = 1400, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(mapCanvas, 0, 0, S, S);
  const k = S / WS, P2 = (wx, wz) => [(wx + HALF) * k, (wz + HALF) * k];
  // woods: little painted crowns with a shadow, pines as dark spikes
  for (const t of TREES) { if (t.k === 'bush') continue; const [px, py] = P2(t.x, t.z);
    if (t.k === 'rock') { x.fillStyle = 'rgba(110,104,96,.65)'; x.beginPath(); x.arc(px, py, 1.6, 0, TAU); x.fill(); continue; }
    if (t.k === 'pine') { x.fillStyle = 'rgba(30,50,36,.35)'; x.beginPath(); x.moveTo(px + 1, py + 2.6); x.lineTo(px + 3.4, py + 2.6); x.lineTo(px + 1.8, py - 2); x.fill();
      x.fillStyle = t.z < -250 && t.h > 60 ? '#5f7d70' : '#3f6440'; x.beginPath(); x.moveTo(px - 2.2, py + 2.2); x.lineTo(px + 2.2, py + 2.2); x.lineTo(px, py - 3.6); x.closePath(); x.fill(); continue; }
    const r = 2.1 + t.s * .9; x.fillStyle = 'rgba(30,45,25,.3)'; x.beginPath(); x.arc(px + 1, py + 1.2, r, 0, TAU); x.fill();
    x.fillStyle = t.k === 'autumn' ? '#b97a3c' : t.k === 'birch' ? '#9fb260' : '#5a8040'; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,220,.22)'; x.beginPath(); x.arc(px - r * .3, py - r * .35, r * .45, 0, TAU); x.fill(); }
  // paper grain and a soft vignette
  for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(80,60,30,.05)' : 'rgba(255,248,230,.06)'; x.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 2, 1); }
  const v = x.createRadialGradient(S / 2, S / 2, S * .35, S / 2, S / 2, S * .75); v.addColorStop(0, 'rgba(60,40,20,0)'); v.addColorStop(1, 'rgba(60,40,20,.38)'); x.fillStyle = v; x.fillRect(0, 0, S, S);
  // faint survey grid
  x.strokeStyle = 'rgba(70,50,30,.12)'; x.lineWidth = 1; for (let g = 0; g <= WS; g += 100) { x.beginPath(); x.moveTo(g * k, 0); x.lineTo(g * k, S); x.stroke(); x.beginPath(); x.moveTo(0, g * k); x.lineTo(S, g * k); x.stroke(); }
  return bigMapCanvas = c;
}
const w2m = (x, z, size = MAPN) => [(x + HALF) / WS * size, (z + HALF) / WS * size];
