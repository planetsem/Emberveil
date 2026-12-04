
/* ============================================================
   STARWELL: the great fallen star on Starfall Isle launches you up to the
   Orrery, a floating star-keepers' station high above the sea, and a smaller
   star there sends you home.
   ============================================================ */
const ORRERY = { x: ISLE.x, z: ISLE.z, y: ISLE.top + 620 };
const PRE_ORB = new Set(scene.children); // everything of the ground world; hidden while the world is seen as a globe
const SPACE = { k: 0, ride: false, planets: [], rings: [], stars: [], spark: null };
/* a soft, puffy five-point star: smooth radial profile, deep rounded bevel, glowing fresnel shader */
function starGeo(R) {
  // a sphere pressed into a star outline: smooth everywhere, puffy in the middle, thinner at the tips
  const ri = R * .5, rO = a => ri + (R - ri) * Math.pow(Math.cos(5 * (a - Math.PI / 2)) * .5 + .5, 1.35);
  const g = new THREE.ParametricGeometry((u, v, t) => { const a = u * TAU, th = v * Math.PI, r = rO(a), s = Math.sin(th);
    t.set(Math.cos(a) * r * s, Math.sin(a) * r * s, Math.cos(th) * R * .42 * (.45 + .55 * ri / r)); }, 200, 40);
  g.computeVertexNormals(); return g;
}
const STAR_U = { uT: { value: 0 } };
function starMat(hue) {
  return new THREE.ShaderMaterial({ uniforms: { uT: STAR_U.uT, hue: { value: new THREE.Color(hue) } },
    vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float uT;uniform vec3 hue;varying vec3 vN,vV,vP;
    void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));
    vec3 core=vec3(1.,.86,.42),mid=hue*.95,rim=vec3(.95,.32,.05);
    vec3 c=mix(core,mid,smoothstep(.05,.55,f));c=mix(c,rim,smoothstep(.55,.98,f));
    float sh=sin(vP.x*1.7+vP.y*2.3-uT*2.6)*.5+.5;c*=.85+sh*.25;c+=vec3(1.,.9,.6)*pow(sh,14.)*.35*(1.-f);
    gl_FragColor=vec4(c,1.);}` });
}
// long soft rays drawn once on a canvas
const rayTex = (() => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.translate(S / 2, S / 2); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + (i % 2) * .1, L = S * (i % 2 ? .3 : .48), w = i % 2 ? 4 : 7; x.save(); x.rotate(a); const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,240,200,.9)'); g.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.lineTo(L, 0); x.lineTo(0, w); x.fill(); x.restore(); }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, S * .22); g.addColorStop(0, 'rgba(255,250,230,1)'); g.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = g; x.fillRect(-S / 2, -S / 2, S, S);
  const t = new THREE.CanvasTexture(c); return t; })();
function starMesh(R, hue = 0xffc94a) {
  const grp = new THREE.Group(), m = new THREE.Mesh(starGeo(R), starMat(hue)); grp.add(m);
  const add = (map, sc, op, col) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.setScalar(sc); grp.add(sp); return sp; };
  const halo = add(sparkTex, R * 3, .16, 0xffb840), rays = add(rayTex, R * 4.6, .22, 0xffc870), rays2 = add(rayTex, R * 3.6, .16, 0xff9040);
  // star bits: little multicoloured sparks swirling round the star
  const n = 90, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), pg = new THREE.BufferGeometry(); const pal = [[1, .85, .4], [.6, .85, 1], [1, .55, .75], [.75, 1, .6]];
  for (let i = 0; i < n; i++) col.set(pal[i % 4], i * 3);
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: R * .07, map: sparkTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); grp.add(pts);
  grp.userData = { star: m, halo, rays, rays2, pts, R, seed: Math.random() * 10 };
  return grp;
}
function animStar(s, t) {
  const U = s.userData, R = U.R; U.star.rotation.y = Math.sin(t * .7 + U.seed) * .6 + t * .35; U.star.rotation.z = Math.sin(t * .9 + U.seed) * .12; U.star.position.y = Math.sin(t * 1.6 + U.seed) * R * .1;
  const pulse = 1 + Math.sin(t * 2.4 + U.seed) * .06; U.star.scale.setScalar(pulse);
  U.halo.material.opacity = .14 + Math.sin(t * 3.1 + U.seed) * .04; U.rays.material.rotation = t * .12; U.rays2.material.rotation = -t * .2 + 1; U.rays.material.opacity = .19 + Math.sin(t * 1.9) * .05;
  U.rays.scale.setScalar(R * (4.6 + Math.sin(t * 2.1) * .35)); U.rays.position.y = U.rays2.position.y = U.halo.position.y = U.star.position.y;
  const p = U.pts.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const sp = .5 + (i % 7) * .12, a = i * 2.39996 + t * sp * (i % 2 ? 1 : -1), r = R * (1.25 + (i % 5) * .18 + Math.sin(t * 2 + i) * .08), y = Math.sin(a * 2 + t * 1.5 + i * .7) * R * .55; p.setXYZ(i, Math.cos(a) * r, y + U.star.position.y, Math.sin(a) * r); }
  p.needsUpdate = true;
}

/* ---------- the great star on the island summit ---------- */
const GREAT_STAR = starMesh(6.5); GREAT_STAR.position.set(ISLE.x, ISLE.top + 12, ISLE.z); scene.add(GREAT_STAR);
const greatBeam = new THREE.Mesh(new THREE.CylinderGeometry(.9, 2.6, 11, 24, 1, true).translate(0, 5.5, 0), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
greatBeam.position.set(ISLE.x, ISLE.top + .5, ISLE.z); scene.add(greatBeam);
addInter({ x: ISLE.x, z: ISLE.z, y: ISLE.top + 1.5, r: 6.5, label: () => 'Ride the Starwell', act: () => rideStar(true) });

/* ---------- the Orrery ---------- */
const OB = {};
function ob(key, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m4);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  (OB[key] = OB[key] || []).push(g); return g;
}
const OMAT = {
  marble: TOON(0xece5d6, { roughness: .55 }), marble2: TOON(0xd6cdb9, { roughness: .6 }), gold: TOON(0xd9a845, { roughness: .35, metalness: .7 }),
  crystal: new THREE.MeshStandardMaterial({ color: 0x8c7cff, emissive: 0x4a2cd0, emissiveIntensity: .9, roughness: .15, metalness: .1, flatShading: true }),
  warm: new THREE.MeshBasicMaterial({ color: 0xffc46a, toneMapped: false }), blue: new THREE.MeshBasicMaterial({ color: 0x9fdcff, toneMapped: false }),
  wood: TOON(0x7a5233), grass: TOON(0x6aa846), leaf: TOON(0x4d8f3c), bark: TOON(0x6b4a30), b0: TOON(0x8c3a32), b1: TOON(0x2f5a7a), b2: TOON(0x3f6a3a), b3: TOON(0x7a5a2a),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: .18, roughness: .05, metalness: .2, side: THREE.DoubleSide, depthWrite: false }),
};
const G_O = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 32), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 8), sph: new THREE.SphereGeometry(1, 16, 12), tor: new THREE.TorusGeometry(1, .04, 6, 64) };
function oDisk(x, z, r) {
  const Y = ORRERY.y;
  ob('marble', G_O.cyl, x, Y - .7, z, 0, 0, 0, r, 1.4, r);
  ob('marble2', G_O.cyl, x, Y - 1.6, z, 0, 0, 0, r * .9, .5, r * .9);
  ob('gold', G_O.tor, x, Y - .05, z, Math.PI / 2, 0, 0, r, r, 2.2);
  ob('gold', G_O.tor, x, Y - 1.4, z, Math.PI / 2, 0, 0, r * .95, r * .95, 3);
  ob('crystal', G_O.cone, x, Y - 1.85 - r * .55, z, Math.PI, 0, 0, r * .62, r * 1.1, r * .62);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r, d = r * .45; ob('crystal', G_O.cone, x + Math.cos(a) * d, Y - 2.2 - r * .25, z + Math.sin(a) * d, Math.PI + rand(-.3, .3), 0, rand(-.3, .3), r * .16, r * .55, r * .16); }
  PLATS.push({ type: 'c', x, z, r: r + .1, y: Y });
}
function oRail(x, z, r, gaps) {
  const Y = ORRERY.y, n = Math.round(TAU * r / 2.2);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; if (gaps.some(g => Math.abs(angDiff(a, g)) < 2.4 / r)) continue;
    const px = x + Math.cos(a) * (r - .35), pz = z + Math.sin(a) * (r - .35); ob('gold', G_O.cyl8, px, Y + .55, pz, 0, 0, 0, .09, 1.1, .09); ob('gold', G_O.sph, px, Y + 1.15, pz, 0, 0, 0, .14, .14, .14); addCol(px, pz, .3, Y + 1.2); }
  const segs = 96; for (let i = 0; i < segs; i++) { const a = (i + .5) / segs * TAU; if (gaps.some(g => Math.abs(angDiff(a, g)) < 2.4 / r)) continue; ob('gold', G_O.box, x + Math.cos(a) * (r - .35), Y + 1.05, z + Math.sin(a) * (r - .35), 0, -a, 0, .07, .07, TAU * r / segs + .05); }
}
function oBridge(ax, az, bx, bz) {
  const Y = ORRERY.y, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, rot = Math.atan2(dx, dz);
  ob('marble', G_O.box, (ax + bx) / 2, Y - .3, (az + bz) / 2, 0, rot, 0, 3.4, .6, len);
  for (const sd of [-1, 1]) { const ox = Math.cos(rot) * sd * 1.6, oz = -Math.sin(rot) * sd * 1.6;
    ob('gold', G_O.box, (ax + bx) / 2 + ox, Y - .05, (az + bz) / 2 + oz, 0, rot, 0, .12, .12, len);
    ob('gold', G_O.box, (ax + bx) / 2 + ox, Y + 1.05, (az + bz) / 2 + oz, 0, rot, 0, .07, .07, len);
    for (let t = 0; t <= len; t += 2.4) { ob('gold', G_O.cyl8, ax + dx * t + ox, Y + .55, az + dz * t + oz, 0, 0, 0, .08, 1.1, .08); addCol(ax + dx * t + ox * 1.12, az + dz * t + oz * 1.12, .28, Y + 1.2); } }
  for (let t = 1; t < len; t += 3) ob('blue', G_O.box, ax + dx * t, Y + .01, az + dz * t, 0, rot, 0, .5, .02, .5);
  PLATS.push({ type: 'o', x: ax, z: az, dx, dz, len, w: 3.4, y0: Y, y1: Y, arch: 0 });
}
function oPavilion(x, z, r) {
  const Y = ORRERY.y;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6, px = x + Math.cos(a) * (r - 1), pz = z + Math.sin(a) * (r - 1);
    ob('marble', G_O.cyl8, px, Y + 3, pz, 0, 0, 0, .32, 6, .32); ob('gold', G_O.cyl8, px, Y + .2, pz, 0, 0, 0, .45, .4, .45); ob('gold', G_O.cyl8, px, Y + 5.9, pz, 0, 0, 0, .42, .3, .42); addCol(px, pz, .4); }
  ob('gold', G_O.tor, x, Y + 6.1, z, Math.PI / 2, 0, 0, r - 1, r - 1, 4);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; const g = new THREE.TorusGeometry(r - 1, .05, 5, 24, Math.PI); ob('gold', g, x, Y + 6.1, z, 0, -a, 0, 1, .55, 1); }
  ob('glass', new THREE.SphereGeometry(r - 1, 24, 10, 0, TAU, 0, Math.PI / 2), x, Y + 6.1, z, 0, 0, 0, 1, .55, 1);
  ob('gold', G_O.sph, x, Y + 6.1 + (r - 1) * .55, z, 0, 0, 0, .35, .35, .35);
}
const ORR_PODS = [];
(function buildOrrery() {
  const X = ORRERY.x, Z = ORRERY.z, Y = ORRERY.y, R = 20, D = 46, PR = 8;
  const angs = [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4];
  oDisk(X, Z, R); oRail(X, Z, R, angs);
  // deck inlay: glowing rings and a compass star
  for (const rr of [7, 13.5]) ob('blue', G_O.tor, X, Y + .02, Z, Math.PI / 2, 0, 0, rr, rr, 1.4);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ob('blue', G_O.box, X + Math.cos(a) * 10.2, Y + .02, Z + Math.sin(a) * 10.2, 0, -a, 0, 6.2, .02, .08); }
  // the Heartlight: a captured ember inside turning gold rings
  for (let i = 0; i < 3; i++) ob(i % 2 ? 'gold' : 'marble', G_O.cyl, X, Y + .25 + i * .5, Z, 0, 0, 0, 3.2 - i * .7, .5, 3.2 - i * .7);
  ob('marble', G_O.cyl8, X, Y + 2.4, Z, 0, 0, 0, .55, 2.2, .55); ob('gold', G_O.cyl8, X, Y + 3.55, Z, 0, 0, 0, .9, .2, .9);
  PLATS.push({ type: 'c', x: X, z: Z, r: 3.1, y: Y + .5 }, { type: 'c', x: X, z: Z, r: 2.4, y: Y + 1 }, { type: 'c', x: X, z: Z, r: 1.7, y: Y + 1.5 });
  addCol(X, Z, .8, Y + 3.6);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false })); heart.position.set(X, Y + 5.6, Z); scene.add(heart);
  const hHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xff9a40, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); hHalo.scale.setScalar(11); heart.add(hHalo);
  for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * .7, .09, 8, 72), OMAT.gold); ring.position.copy(heart.position); ring.userData.ax = [new V3(1, 0, 0), new V3(0, 0, 1), new V3(1, 0, 1).normalize()][i]; ring.userData.sp = [.5, -.35, .25][i]; scene.add(ring); SPACE.rings.push(ring);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(.28 + i * .06, 12, 8), [OMAT.blue, OMAT.warm, OMAT.crystal][i]); moon.position.x = 2.6 + i * .7; ring.add(moon); }
  SPACE.heart = heart;
  // four pods, each a small pavilion
  angs.forEach((a, i) => { const px = X + Math.cos(a) * D, pz = Z + Math.sin(a) * D;
    oBridge(X + Math.cos(a) * (R - .4), Z + Math.sin(a) * (R - .4), X + Math.cos(a) * (D - PR + .4), Z + Math.sin(a) * (D - PR + .4));
    oDisk(px, pz, PR); oRail(px, pz, PR, [a + Math.PI]); oPavilion(px, pz, PR); ORR_PODS.push({ x: px, z: pz, a }); });
  const [home, lib, scope, garden] = ORR_PODS;
  // pod 1: the homeward star
  const hs = starMesh(1.4, 0xffe08a); hs.position.set(home.x, Y + 2.4, home.z); scene.add(hs); SPACE.stars.push(hs);
  ob('gold', G_O.cyl, home.x, Y + .3, home.z, 0, 0, 0, 1.6, .6, 1.6); ob('blue', G_O.tor, home.x, Y + .62, home.z, Math.PI / 2, 0, 0, 1.4, 1.4, 1.5);
  addInter({ x: home.x, z: home.z, y: Y + 1, r: 3.2, label: () => 'Ride the star home', act: () => rideStar(false) });
  // pod 2: the star library
  for (let i = 0; i < 5; i++) { const a = lib.a + Math.PI + (i - 2) * .55, bx = lib.x + Math.cos(a) * 5.6, bz = lib.z + Math.sin(a) * 5.6;
    ob('wood', G_O.box, bx, Y + 1.5, bz, 0, -a + Math.PI / 2, 0, 2.2, 3, .55);
    for (let s = 0; s < 4; s++) for (let k = 0; k < 7; k++) { const off = (k - 3) * .28, h = .45 + ((k * 7 + s * 3 + i) % 4) * .06; ob('b' + ((k + s + i) % 4), G_O.box, bx + Math.cos(-a + Math.PI / 2) * off - Math.cos(a) * .12, Y + .35 + s * .72 + h / 2, bz - Math.sin(-a + Math.PI / 2) * off - Math.sin(a) * .12, 0, -a + Math.PI / 2, 0, .2, h, .38); } }
  ob('wood', G_O.cyl8, lib.x, Y + .55, lib.z, 0, 0, 0, .18, 1.1, .18); ob('wood', G_O.box, lib.x, Y + 1.15, lib.z, -.4, lib.a, 0, .9, .08, .65); ob('warm', G_O.box, lib.x, Y + 1.22, lib.z, -.4, lib.a, 0, .8, .03, .55);
  addInter({ x: lib.x, z: lib.z, y: Y + 1, r: 2.6, label: () => 'Read the Star Log', act: readStarLog });
  // pod 3: the great telescope
  const tx = scope.x, tz = scope.z, ta = scope.a;
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ob('gold', G_O.cyl8, tx + Math.cos(a) * .7, Y + 1, tz + Math.sin(a) * .7, Math.sin(a) * .3, 0, -Math.cos(a) * .3, .07, 2.1, .07); }
  ob('gold', G_O.sph, tx, Y + 2, tz, 0, 0, 0, .3, .3, .3);
  { const g = new THREE.CylinderGeometry(.32, .48, 4.2, 20).rotateX(Math.PI / 2 - .6); ob('gold', g, tx + Math.cos(ta) * .9, Y + 2.6, tz + Math.sin(ta) * .9, 0, -ta + Math.PI / 2, 0); }
  addInter({ x: tx, z: tz, y: Y + 1, r: 2.8, label: () => 'Look through the telescope', act: lookTelescope });
  // pod 4: a little sky garden
  ob('grass', G_O.cyl, garden.x, Y + .08, garden.z, 0, 0, 0, PR - .7, .16, PR - .7);
  for (let i = 0; i < 3; i++) { const a = garden.a + Math.PI + (i - 1) * .9, gx = garden.x + Math.cos(a) * 4, gz = garden.z + Math.sin(a) * 4, s = .8 + i * .25;
    ob('bark', G_O.cyl8, gx, Y + 1.1 * s, gz, 0, 0, 0, .14 * s, 2.2 * s, .14 * s); ob('leaf', G_O.sph, gx, Y + 2.6 * s, gz, 0, 0, 0, 1.1 * s, .95 * s, 1.1 * s); ob('leaf', G_O.sph, gx + .5 * s, Y + 2.2 * s, gz + .3 * s, 0, 0, 0, .7 * s, .6 * s, .7 * s); addCol(gx, gz, .3); }
  for (let i = 0; i < 26; i++) { const a = rand(0, TAU), d = rand(1, PR - 1.2); ob(i % 3 ? 'blue' : 'warm', G_O.sph, garden.x + Math.cos(a) * d, Y + .3, garden.z + Math.sin(a) * d, 0, 0, 0, .09, .09, .09); }
  ob('wood', G_O.box, garden.x, Y + .55, garden.z, 0, garden.a, 0, 2.2, .14, .6); for (const s of [-.9, .9]) ob('wood', G_O.box, garden.x + Math.cos(garden.a) * 0 + Math.sin(garden.a) * s, Y + .28, garden.z + Math.cos(garden.a) * s, 0, garden.a, 0, .14, .5, .5);
  // merge everything into one mesh per material
  for (const k in OB) { const g = merge(OB[k]); g.computeBoundingSphere(); const m = new THREE.Mesh(g, OMAT[k]); m.castShadow = k !== 'glass' && k !== 'blue' && k !== 'warm'; m.receiveShadow = true; if (k === 'glass') m.renderOrder = 4; scene.add(m); }
  // planets that slowly circle the station, each with a painted surface and a glowing atmosphere
  const PL = [
    { r: 30, d: 320, y: 80, sp: .004, tex: 'bands', a: [.95, .6, .35], atm: 0xffb27a, ring: true, name: 'Cindral' },
    { r: 10, d: 160, y: -26, sp: .017, tex: 'ocean', atm: 0x7fc8ff },
    { r: 6, d: 115, y: 44, sp: -.024, tex: 'moon', atm: 0xb0b8c8 },
    { r: 13, d: 220, y: 18, sp: .01, tex: 'green', atm: 0x9fe08a, trees: true },
    { r: 4.5, d: 88, y: -12, sp: .04, tex: 'crystal', atm: 0xd0a0ff },
  ];
  PL.forEach((p, i) => { const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(p.r, 48, 32), new THREE.MeshStandardMaterial({ map: planetTex(p.tex, i), roughness: .85, fog: false, emissive: p.tex === 'crystal' ? 0x3a1a6a : 0x000000 })); body.rotation.z = .3; g.add(body);
    const atm = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.12, 40, 24), atmoMat(p.atm)); g.add(atm);
    if (p.ring) { const rg = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.4, p.r * 2.3, 96, 1), ringMat(p.r * 1.4, p.r * 2.3)); rg.rotation.x = Math.PI / 2 - .38; rg.rotation.y = .2; g.add(rg); }
    if (p.trees) for (let k = 0; k < 22; k++) { const v = new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), t = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.8, 7), TOON(0x2f6a34, { fog: false })); t.position.copy(v).multiplyScalar(p.r + 1.1); t.quaternion.setFromUnitVectors(new V3(0, 1, 0), v); g.add(t); }
    p.g = g; p.body = body; p.ph = i * 1.7; scene.add(g); SPACE.planets.push(p); });
  // a far spiral galaxy and the ember nebula glow behind the station
  const gal = new THREE.Sprite(new THREE.SpriteMaterial({ map: galaxyTex(), transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gal.scale.setScalar(380); gal.position.set(X - 700, Y + 380, Z - 520); gal.material.rotation = .5; scene.add(gal); SPACE.gal = gal;
  // a shell of twinkling star dust around the station
  const n = 420, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new V3(rand(-1, 1), rand(-.6, 1), rand(-1, 1)).normalize().multiplyScalar(rand(45, 240)); pos.set([X + v.x, Y + v.y, Z + v.z], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  SPACE.spark = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xfff2d0, size: .9, map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(SPACE.spark);
})();

/* ---------- painted planet surfaces (canvas) ---------- */
function planetTex(kind, seed) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W, v = j / H, o = (j * W + i) * 4, n = fbm(u * 8 + seed * 3, v * 4, 4), n2 = fbm(u * 24 + seed, v * 12, 3);
    let r, g, b;
    if (kind === 'bands') { const t = Math.sin(v * 38 + n * 5 + Math.sin(u * TAU * 2) * .6) * .5 + .5; r = lerp(210, 245, t); g = lerp(120, 200, t); b = lerp(70, 150, t); const spot = Math.exp(-(((u - .3) * 5) ** 2 + ((v - .62) * 12) ** 2)); r = lerp(r, 200, spot); g = lerp(g, 80, spot); b = lerp(b, 50, spot); }
    else if (kind === 'ocean') { const land = n > .56; r = land ? 90 + n2 * 60 : 30; g = land ? 140 + n2 * 50 : 90 + n * 50; b = land ? 70 : 180 + n * 50; const cl = smooth(.55, .7, fbm(u * 14 + 5, v * 7, 4)); r = lerp(r, 245, cl); g = lerp(g, 248, cl); b = lerp(b, 255, cl); }
    else if (kind === 'moon') { r = g = b = 120 + n * 70 + n2 * 30; }
    else if (kind === 'green') { const w = n < .4; r = w ? 40 : 80 + n2 * 50; g = w ? 110 : 150 + n2 * 60; b = w ? 170 : 60; }
    else { r = 170 + n * 70; g = 130 + n2 * 60; b = 230; }
    if (v < .06 || v > .94) { r = lerp(r, 240, .6); g = lerp(g, 244, .6); b = lerp(b, 250, .6); }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; }
  x.putImageData(img, 0, 0);
  if (kind === 'moon') for (let k = 0; k < 60; k++) { const cx = Math.random() * W, cy = Math.random() * H, rr = 3 + Math.random() * 14; x.fillStyle = 'rgba(60,60,70,.35)'; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill(); x.strokeStyle = 'rgba(230,230,235,.35)'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx - 1, cy - 1, rr, 0, TAU); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function atmoMat(col) {
  return new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(col) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 c;varying vec3 vN,vV;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float a=pow(f,2.6);gl_FragColor=vec4(c*a*1.6,a);}' });
}
function ringMat(r0, r1) {
  return new THREE.ShaderMaterial({ uniforms: { r0: { value: r0 }, r1: { value: r1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float r0,r1;varying vec3 vP;void main(){float t=(length(vP.xy)-r0)/(r1-r0);
      float b=sin(t*60.)*.5+.5,b2=sin(t*13.+1.)*.5+.5;float a=(.35+.5*b2)*(.6+.4*b)*smoothstep(0.,.05,t)*smoothstep(1.,.9,t)*(1.-smoothstep(.55,.6,t)*smoothstep(.65,.6,t)*.9);
      gl_FragColor=vec4(mix(vec3(.95,.82,.62),vec3(.75,.55,.4),b2),a*.85);}` });
}
function galaxyTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.translate(S / 2, S / 2);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, S * .5); g.addColorStop(0, 'rgba(255,230,200,.9)'); g.addColorStop(.15, 'rgba(220,150,255,.35)'); g.addColorStop(1, 'rgba(40,20,80,0)'); x.fillStyle = g; x.fillRect(-S / 2, -S / 2, S, S);
  for (let i = 0; i < 2600; i++) { const arm = i % 3, t = Math.random(), a = t * 7 + arm * TAU / 3 + (Math.random() - .5) * .5, r = t * S * .46; const px = Math.cos(a) * r, py = Math.sin(a) * r * .55;
    x.fillStyle = Math.random() < .3 ? 'rgba(255,190,140,.5)' : 'rgba(190,200,255,.45)'; x.fillRect(px, py, 1.3, 1.3); }
  return new THREE.CanvasTexture(c);
}
/* shooting stars streaking across space */
const SHOOT = [];
for (let i = 0; i < 4; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, .95, .8, 0, 0, 0]), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); l.frustumCulled = false; l.visible = false; scene.add(l); SHOOT.push({ l, t: 0, p: new V3(), v: new V3() }); }
let shootT = 1;
function updateShooting(dt) {
  shootT -= dt; if (SPACE.k > .5 && shootT < 0) { shootT = rand(.6, 2.2); const s = SHOOT.find(s => s.t <= 0); if (s) { const a = rand(0, TAU); s.p.set(camera.position.x + Math.cos(a) * 500, camera.position.y + rand(80, 380), camera.position.z + Math.sin(a) * 500); s.v.set(rand(-1, 1), rand(-.5, -.15), rand(-1, 1)).normalize().multiplyScalar(rand(380, 620)); s.t = rand(.7, 1.2); } }
  for (const s of SHOOT) { s.l.visible = s.t > 0 && SPACE.k > .3; if (s.t <= 0) continue; s.t -= dt; s.p.addScaledVector(s.v, dt); const a = s.l.geometry.attributes.position; a.setXYZ(0, s.p.x, s.p.y, s.p.z); a.setXYZ(1, s.p.x - s.v.x * .12, s.p.y - s.v.y * .12, s.p.z - s.v.z * .12); a.needsUpdate = true; }
}

/* ---------- riding a star ---------- */
const untilGame = sec => { const t0 = G.time0; return new Promise(r => { const f = () => G.time0 - t0 >= sec ? r() : setTimeout(f, 40); f(); }); };
async function rideStar(up) {
  if (SPACE.ride || !G.started) return; SPACE.ride = true;
  const S = up ? GREAT_STAR.position.clone() : SPACE.stars[0].position.clone(), home = ORR_PODS[0];
  const T = up ? new V3(ORRERY.x + Math.cos(home.a) * 12, ORRERY.y, ORRERY.z + Math.sin(home.a) * 12) : new V3(ISLE.x - 8, ISLE.top + .5, ISLE.z + 6);
  const from = P.pos.clone(); P.riding = true; P.onGround = false; P.vel.set(0, 0, 0); G.cine = true; document.body.classList.add('cine');
  SFX.reveal && SFX.reveal(); const t0 = G.time0, pull = .9, fly = up ? 4.2 : 3.4, cam = camera.position.clone(), side = new V3(Math.cos(home.a + 1.2), 0, Math.sin(home.a + 1.2));
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  G.cineCam = dt => {
    const e = G.time0 - t0;
    if (e < pull) { const k = ease(e / pull); P.pos.lerpVectors(from, S, k); P.pos.y -= .8 * k; }
    else { const k = Math.min(1, (e - pull) / fly), q = ease(k), sw = Math.sin(k * Math.PI);
      P.pos.lerpVectors(S, T, q); P.pos.y += sw * (up ? 120 : 60); P.pos.addScaledVector(side, Math.sin(k * 9) * sw * 14); P.pos.x += Math.cos(k * 9) * sw * 10;
      if (Math.random() < .9) PART.spawn({ x: P.pos.x + rand(-.4, .4), y: P.pos.y + 1 + rand(-.4, .4), z: P.pos.z + rand(-.4, .4), vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: rand(.5, 1.1), size: .14, col: Math.random() < .5 ? 0xffe07a : 0xfff6d8, grav: 0 }); }
    const want = _swv.set(P.pos.x - side.x * 9, P.pos.y + (e < pull ? 4 : -4), P.pos.z - side.z * 9);
    cam.lerp(want, 1 - Math.exp(-(e < pull ? 2.5 : 4) * dt)); camera.position.copy(cam); camera.lookAt(P.pos.x, P.pos.y + 1, P.pos.z);
  };
  if (!up) { await untilGame(pull); const fd = $('#fade'); fd.classList.add('white', 'quick', 'on'); setOrb(false); await wait(140); fd.classList.remove('on'); setTimeout(() => fd.classList.remove('white', 'quick'), 400); await untilGame(fly - .35); }
  else await untilGame(pull + fly - .35);
  $('#fade').classList.add('white'); await fade(true);
  P.riding = false; setOrb(up); P.pos.copy(T).add(_swv.set(0, .1, 0)); P.vel.set(0, 0, 0); P.lastSafe.copy(P.pos); P.fallStart = P.pos.y; P.gliding = false;
  CAM.tgt.set(P.pos.x, P.pos.y + 1.5, P.pos.z); P.yaw = up ? Math.atan2(ORRERY.x - P.pos.x, ORRERY.z - P.pos.z) : 0; CAM.yaw = P.yaw + Math.PI; CAM.pitch = .2;
  G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); grassC.x = 1e9; if (up) G.orrery = (G.orrery || 0) + 1;
  await wait(250); await fade(false); $('#fade').classList.remove('white'); SPACE.ride = false;
  if (up) banner('The Starwell Orrery', 'Where the star-keepers counted every ember', 3.6); else banner('Starfall Isle', 'Where a fallen star still burns', 3);
  SFX.chime && SFX.chime(); tryLock(true);
}
const _swv = new V3();
async function readStarLog() {
  await say('Star Log', ['Night four hundred and twelve. The Veil thinned again over the eastern sea. We lit the Heartlight to keep the embers from scattering.',
    'Every ember that drifts down over Emberveil was once a star. We catch the ones that fall too far and send them home.',
    'If you are reading this, keeper, the Orrery is yours now. Mind the rail. It is a long way down.']);
}
async function lookTelescope() {
  if (G.cine) return; const pl = SPACE.planets[0]; G.cine = true; document.body.classList.add('cine'); const t0 = G.time0;
  G.cineCam = () => { const e = G.time0 - t0, k = Math.min(1, e / 2.5), p = pl.g.position, from = _swv.set(ORR_PODS[2].x, ORRERY.y + 2.8, ORR_PODS[2].z);
    camera.position.copy(from).lerp(p, .55 + k * .2); camera.lookAt(p.x, p.y, p.z); };
  banner('Cindral, the Ringed World', 'Too far to reach. For now.', 3.4); await wait(4200);
  G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); tryLock(true);
}

/* ---------- per frame ---------- */
const SP_TOP = new THREE.Color(0x040616), SP_HOR = new THREE.Color(0x1c1f4f);
function updateStarwell(dt) {
  const t = G.time0, near = Math.hypot(P.pos.x - ISLE.x, P.pos.z - ISLE.z) < 900;
  GREAT_STAR.visible = greatBeam.visible = true; animStar(GREAT_STAR, t); greatBeam.material.opacity = .13 + Math.sin(t * 2) * .03;
  if (near && Math.hypot(P.pos.x - ISLE.x, P.pos.z - ISLE.z) < 40 && Math.random() < dt * 6) PART.spawn({ x: ISLE.x + rand(-3, 3), y: ISLE.top + 1, z: ISLE.z + rand(-3, 3), vx: 0, vy: rand(1.5, 3.5), vz: 0, life: rand(1.5, 3), size: .1, col: 0xffe39a, grav: 0, drag: 0 });
  for (const s of SPACE.stars) animStar(s, t);
  if (SPACE.heart) { SPACE.heart.scale.setScalar(1 + Math.sin(t * 2.2) * .05); for (const r of SPACE.rings) r.rotateOnAxis(r.userData.ax, r.userData.sp * dt); }
  for (const p of SPACE.planets) { const a = p.ph + t * p.sp; p.g.position.set(ORRERY.x + Math.cos(a) * p.d, ORRERY.y + p.y, ORRERY.z + Math.sin(a) * p.d); p.g.rotation.y += dt * .05; }
  if (SPACE.spark) SPACE.spark.material.opacity = .65 + Math.sin(t * 1.7) * .25;
  // falling off the Orrery without the glider: a plunge all the way back down to the island
  if (!SPACE.ride && !P.dead && near && !P.gliding && P.fallStart > ISLE.top + 100 && P.pos.y < P.fallStart - 22) plunge();
  STAR_U.uT.value = t; updateShooting(dt); updateOrb(dt);
  if (SPACE.gal) SPACE.gal.material.opacity = SPACE.k * .9;
}
async function plunge() {
  SPACE.ride = true; G.cine = true; P.riding = true; P.plunge = true; P.vel.set(0, 0, 0); document.body.classList.add('cine');
  const dir = _swv.set(P.pos.x - ISLE.x, 0, P.pos.z - ISLE.z); if (dir.lengthSq() < 1) dir.set(0, 0, 1); dir.normalize();
  const D0 = dir.clone(), side = new V3(-D0.z, 0, D0.x), ex = ISLE.x + D0.x * 70, ez = ISLE.z + D0.z * 70, to = new V3(ex, groundH(ex, ez), ez), cam = camera.position.clone();
  const fireFx = f => { for (let i = 0; i < 3; i++) if (Math.random() < f * 1.3) PART.spawn({ x: P.pos.x + rand(-.6, .6), y: P.pos.y + rand(0, 1.6), z: P.pos.z + rand(-.6, .6), vx: rand(-1, 1), vy: rand(6, 14), vz: rand(-1, 1), life: rand(.25, .6), size: f > .3 ? .2 : .1, col: f > .3 ? (Math.random() < .5 ? 0xff8a2a : 0xffd060) : 0xfff2d0, grav: 0 }); CAM.shake = Math.max(CAM.shake, f * .5); };
  SFX.glide && SFX.glide();
  // 1: falling away from the Orrery towards the whole planet, which swells up beneath you until the air catches fire
  const from = P.pos.clone(), A = 2.8; let t0 = G.time0; setOrb(true);
  const topY0 = ORB.base.y + ORB.R;
  G.cineCam = dt => {
    const e = Math.min(A, G.time0 - t0), k = e / A; P.pos.set(from.x + D0.x * e * 4, from.y - 16 * e * e, from.z + D0.z * e * 4);
    ORB_G.position.y = ORB.base.y + (P.pos.y - 30 - topY0) * k * k * k; fireFx(smooth(.5, 1, k));
    const want = _swv2.set(P.pos.x + side.x * 5 - D0.x * 2, P.pos.y + 9 - k * 3, P.pos.z + side.z * 5 - D0.z * 2);
    cam.lerp(want, 1 - Math.exp(-7 * dt)); camera.position.copy(cam); camera.lookAt(P.pos.x + D0.x * 2, P.pos.y - 6, P.pos.z + D0.z * 2);
  };
  await untilGame(A);
  const fd = $('#fade'); fd.classList.add('white', 'quick', 'on'); await wait(260); setOrb(false);
  // 2: breaking through the clouds over Starfall Isle and slamming into the ground
  const top = new V3(to.x - D0.x * 60, to.y + 340, to.z - D0.z * 60), D = 3.8; P.pos.copy(top); cam.set(top.x + side.x * 7, top.y - 5, top.z + side.z * 7); t0 = G.time0;
  G.cineCam = dt => {
    const k = Math.min(1, (G.time0 - t0) / D), q = k * k * (1.6 - .6 * k);
    P.pos.set(lerp(top.x, to.x, smooth(0, 1, k)), lerp(top.y, to.y, q), lerp(top.z, to.z, smooth(0, 1, k)));
    fireFx(1 - smooth(.25, .7, k));
    const want = k < .78 ? _swv2.set(P.pos.x + side.x * 8 - D0.x * 4, P.pos.y + 5, P.pos.z + side.z * 8 - D0.z * 4) : _swv2.set(to.x + side.x * 16 + D0.x * 14, to.y + 9, to.z + side.z * 16 + D0.z * 14);
    cam.lerp(want, 1 - Math.exp(-(k < .78 ? 8 : 3) * dt)); camera.position.copy(cam); if (CAM.shake > 0) camera.position.x += rand(-1, 1) * CAM.shake * .4;
    if (k < .78) camera.lookAt(P.pos.x + D0.x * 6, P.pos.y - 14, P.pos.z + D0.z * 6); else camera.lookAt(P.pos.x, P.pos.y + 1, P.pos.z);
  };
  fd.classList.remove('on'); setTimeout(() => fd.classList.remove('white', 'quick'), 400);
  await untilGame(D);
  P.pos.copy(to); P.pos.y += .05; P.vel.set(0, 0, 0); P.fallStart = P.pos.y; P.lastSafe.copy(P.pos); P.riding = false; P.plunge = false;
  spawnBurst(to.x, to.y + .3, to.z, 0xd8c8a8, 40, 9, .3); spawnBurst(to.x, to.y + .5, to.z, 0xffb050, 24, 6, .2); SFX.boom(); CAM.shake = 1.1; hitSpark(to.x, to.y + 1, to.z, 0xffe0a0, 6);
  heroOneShot('Knockback', 1.1);
  await untilGame(1.2); CAM.tgt.set(P.pos.x, P.pos.y + 1.5, P.pos.z); CAM.yaw = Math.atan2(D0.x, D0.z); G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); SPACE.ride = false;
  toast('You fell all the way back to Starfall Isle'); tryLock(true);
}
const _swv2 = new V3();
/* space sky: called at the end of updateSky */
function starwellSky(dayK) {
  const k = SPACE.k = smooth(ORRERY.y - 330, ORRERY.y - 90, camera.position.y); const hn = clamp((camera.position.y - 60) * .005, .15, 1.5); // high above the ground: a larger near plane keeps the shoreline from z-fighting
  if (k <= 0) { if (rain) rain.visible = true; skyU.sk.value = 0; skyU.cA.value = 1; if (Math.abs(camera.near - hn) > .01) { camera.near = hn; camera.updateProjectionMatrix(); } return; }
  skyU.top.value.lerp(SP_TOP, k); skyU.hor.value.lerp(SP_HOR, k); skyU.cA.value = 1 - k; skyU.sk.value = k;
  const nr = Math.max(hn, lerp(.15, 1.5, k)); if (Math.abs(camera.near - nr) > .01) { camera.near = nr; camera.updateProjectionMatrix(); }
  stars.material.opacity = Math.max(stars.material.opacity, k * .5);
  scene.fog.color.lerp(SP_HOR, k); renderer.setClearColor(scene.fog.color); scene.fog.near = lerp(scene.fog.near, 380, k); scene.fog.far = lerp(scene.fog.far, 2400, k);
  hemi.color.lerp(_swc.setRGB(.65, .7, 1), k); sun.intensity = Math.max(sun.intensity, .95 * k); sun.color.lerp(_swc.setRGB(1, .93, .82), k);
  if (shaftPass) shaftPass.uniforms.str.value *= 1 - k; rain.visible = k < .5;
}
const _swc = new THREE.Color();

/* ---------- the whole world as a globe, seen from the Orrery ----------
   Up there the flat world is switched off (camera layer 1 only) and Emberveil is drawn as a planet far below:
   the real terrain painted onto it with an azimuthal projection centred on Starfall Isle, plus ocean, clouds and air. */
const ORB = { R: 520, D: 900, on: false, t: 0 };
ORB.base = new V3(ORRERY.x, ORRERY.y - ORB.D, ORRERY.z);
ORB.span = 2280; ORB.cx = 380; ORB.cz = 0; ORB.S = 2650; // texture square (m) and metres per radian on the globe
function orbTex() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, s = ORB.span / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const wx = ORB.cx - ORB.span / 2 + (i + .5) * s, wz = ORB.cz - ORB.span / 2 + (j + .5) * s, h = groundH(wx, wz), o = (j * N + i) * 4;
    if (h >= 0) { groundColor(wx, wz, h, groundN(wx, wz).y, _swc); const hs = clamp(.8 + (groundH(wx - s, wz - s) - groundH(wx + s, wz + s)) * .03, .55, 1.25);
      d[o] = clamp(_swc.r * 255 * hs, 0, 255); d[o + 1] = clamp(_swc.g * 255 * hs, 0, 255); d[o + 2] = clamp(_swc.b * 255 * hs, 0, 255); d[o + 3] = 255; }
    else { const k = clamp(-h / 16, 0, 1); d[o] = 70; d[o + 1] = 190; d[o + 2] = 200; d[o + 3] = 200 * (1 - k); }
  }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const orbU = { map: { value: null }, sunD: { value: new V3(0, 1, 0) }, uT: { value: 0 }, isle: { value: new THREE.Vector2(ISLE.x, ISLE.z) },
  box: { value: new THREE.Vector3(ORB.cx - ORB.span / 2, ORB.cz - ORB.span / 2, ORB.span) }, S: { value: ORB.S } };
const ORB_NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}`;
const orbGlobe = new THREE.Mesh(new THREE.SphereGeometry(ORB.R, 128, 96), new THREE.ShaderMaterial({ uniforms: orbU,
  vertexShader: 'varying vec3 vO,vW,vV;void main(){vO=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=normalize(mat3(modelMatrix)*position);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform sampler2D map;uniform vec3 sunD,box;uniform vec2 isle;uniform float uT,S;varying vec3 vO,vW,vV;${ORB_NOISE}
  void main(){vec3 n=normalize(vO);float th=acos(clamp(n.y,-1.,1.));vec2 dir=n.xz/max(length(n.xz),1e-4);vec2 w=isle+dir*th*S;vec2 uv=(w-box.xy)/box.z;
    float ns=fbm(n*9.);vec3 ocean=mix(vec3(.02,.12,.32),vec3(.04,.26,.5),ns);
    // a few far-off continents beyond the edge of the map so the planet is not all sea
    float far=smoothstep(.56,.6,fbm(n*3.1+7.))*smoothstep(.95,1.25,th);vec3 farC=mix(vec3(.35,.5,.22),vec3(.62,.56,.38),fbm(n*12.));
    vec3 col=mix(ocean,farC,far);
    if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.){vec4 m=texture2D(map,uv);float e=smoothstep(0.,.03,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));col=mix(col,m.rgb,m.a*e);}
    vec3 N=normalize(vW);float l=dot(N,normalize(sunD));float dif=smoothstep(-.15,.4,l);
    float cl=smoothstep(.44,.7,fbm(n*5.+vec3(uT*.006,0.,uT*.004)))*.9;cl*=smoothstep(.06,.22,th);
    col=mix(col,vec3(1.,.99,.96),cl);
    vec3 H=normalize(normalize(sunD)+vV);
    col*=.08+dif*1.05;col+=vec3(1.,.9,.7)*pow(max(dot(N,H),0.),400.)*.35*(1.-cl)*dif;
    float f=1.-max(dot(N,vV),0.);col=mix(col,vec3(.45,.7,1.)*(.2+dif),pow(f,3.)*.55);
    gl_FragColor=vec4(col,1.);}`, fog: false }));
const orbAir = new THREE.Mesh(new THREE.SphereGeometry(ORB.R * 1.06, 96, 64), new THREE.ShaderMaterial({ uniforms: { sunD: orbU.sunD }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vW,vV;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=normalize(mat3(modelMatrix)*position);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'uniform vec3 sunD;varying vec3 vW,vV;void main(){float f=max(dot(normalize(vW),-vV),0.);float a=pow(smoothstep(.55,.95,1.-f),2.)*smoothstep(1.,.95,1.-f);float d=.25+.75*smoothstep(-.3,.5,dot(normalize(vW),normalize(sunD)));gl_FragColor=vec4(vec3(.35,.62,1.)*a*1.4*d,a);}', fog: false }));
const ORB_G = new THREE.Group(); ORB_G.add(orbGlobe, orbAir); ORB_G.position.copy(ORB.base); ORB_G.visible = false; orbGlobe.frustumCulled = orbAir.frustumCulled = false; scene.add(ORB_G);
function orbLayers() {
  for (const o of scene.children) { if (o === GREAT_STAR || o === greatBeam) continue;
    if (!PRE_ORB.has(o) || o.isLight || o === sun.target || o === sky || o === stars || o === hero || o === PART.im) o.traverse(c => c.layers.enable(1)); }
}
function setOrb(on) {
  if (ORB.on === on) return; ORB.on = on; ORB_G.visible = on;
  if (on) { if (!orbU.map.value) orbU.map.value = orbTex(); orbLayers(); camera.layers.set(1); ORB_G.position.copy(ORB.base); ORB_G.scale.setScalar(1); }
  else { camera.layers.set(0); camera.far = gfx.view + 950; camera.updateProjectionMatrix(); }
}
function updateOrb(dt) {
  if (!SPACE.ride) { const want = Math.hypot(P.pos.x - ISLE.x, P.pos.z - ISLE.z) < 900 && P.pos.y > ORRERY.y - 70;
    if (want !== ORB.on) { const fd = $('#fade'); fd.classList.add('white', 'quick', 'on'); setOrb(want); setTimeout(() => fd.classList.remove('on'), 60); setTimeout(() => fd.classList.remove('white', 'quick'), 500); } }
  if (!ORB.on) return;
  ORB.t -= dt; if (ORB.t < 0) { ORB.t = .5; orbLayers(); }
  orbU.uT.value = G.time0; orbU.sunD.value.copy(sun.position).sub(sun.target.position).normalize();
  if (camera.far < 3200) { camera.far = 3200; camera.updateProjectionMatrix(); }
}
