/* =========================================================
   PROPS: hand-made shields, the Windsail glider and the tools
   villagers carry. Built from geometry + small canvas textures
   (no image files, so nothing for the host to block).
   ========================================================= */
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
const PROPTEX = {};
function propTex(name) {
  if (PROPTEX[name]) return PROPTEX[name];
  const rnd = mulberry(name.length * 977 + name.charCodeAt(0));
  const grain = (x, w, h, base, dark, planks) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${dark},${.05 + rnd() * .12})`; x.lineWidth = .5 + rnd() * 1.6; x.beginPath(); const y0 = rnd() * h; x.moveTo(0, y0); for (let px = 0; px <= w; px += 16) x.lineTo(px, y0 + Math.sin(px * .03 + i) * 3 + (rnd() - .5) * 2); x.stroke(); }
    if (planks) for (let i = 1; i < planks; i++) { const px = i * w / planks; x.fillStyle = `rgba(${dark},.55)`; x.fillRect(px - 1.5, 0, 3, h); x.fillStyle = 'rgba(255,240,210,.08)'; x.fillRect(px + 1.5, 0, 2, h); }
    for (let i = 0; i < 3; i++) { x.fillStyle = `rgba(${dark},.35)`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 4, 2 + rnd() * 2, 0, 0, TAU); x.fill(); }
  };
  const t = {
    plank: () => canvasTex(256, 256, (x, w, h) => grain(x, w, h, '#8a5a34', '40,22,10', 5)),
    oak: () => canvasTex(256, 256, (x, w, h) => grain(x, w, h, '#6e4426', '30,16,8', 0)),
    handle: () => canvasTex(128, 128, (x, w, h) => grain(x, w, h, '#7a4f2c', '35,18,8', 0)),
    leather: () => canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#5a3a24'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,220,180'},${rnd() * .07})`; x.fillRect(rnd() * w, rnd() * h, 2, 2); } for (let y = 6; y < h; y += 14) { x.strokeStyle = 'rgba(20,10,4,.5)'; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } }),
    metal: () => canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#8d939b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '40,30,20' : '255,255,255'},${rnd() * .08})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 6, 1); } }),
    sail: () => canvasTex(512, 256, (x, w, h) => {
      const cells = 11; for (let i = 0; i < cells; i++) { x.fillStyle = i % 2 ? '#f1e6cc' : '#e6d6b2'; x.fillRect(i * w / cells, 0, w / cells + 1, h); }
      x.fillStyle = '#b8432f'; x.fillRect(0, h * .72, w, h * .1); x.fillStyle = '#e9b44c'; x.fillRect(0, h * .83, w, h * .03);
      // ember crest in the middle
      x.save(); x.translate(w / 2, h * .38); x.fillStyle = '#b8432f'; x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(30, -10, 26, 30, 0, 42); x.bezierCurveTo(-26, 30, -30, -10, 0, -46); x.fill();
      x.fillStyle = '#e9b44c'; x.beginPath(); x.moveTo(0, -18); x.bezierCurveTo(14, 0, 12, 22, 0, 28); x.bezierCurveTo(-12, 22, -14, 0, 0, -18); x.fill(); x.restore();
      for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(90,60,30,${rnd() * .05})`; x.fillRect(rnd() * w, rnd() * h, 2, 1); }
      for (let i = 1; i < cells; i++) { x.fillStyle = 'rgba(70,45,25,.35)'; x.fillRect(i * w / cells - 1, 0, 2, h); }
    }),
  };
  return PROPTEX[name] = t[name]();
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const PM = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .75, metalness: 0 }, o));
const PMAT = {};
function pmat(k) {
  if (PMAT[k]) return PMAT[k];
  const m = {
    plank: () => PM({ map: propTex('plank') }), oak: () => PM({ map: propTex('oak') }), handle: () => PM({ map: propTex('handle') }),
    leather: () => PM({ map: propTex('leather'), roughness: .9 }), iron: () => PM({ map: propTex('metal'), color: 0x9aa0a8, roughness: .45, metalness: .55 }),
    dark: () => PM({ map: propTex('metal'), color: 0x50545c, roughness: .5, metalness: .5 }), gold: () => PM({ color: 0xd8a84a, roughness: .35, metalness: .7 }),
    bone: () => PM({ color: 0xe6dcc4, roughness: .7 }), red: () => PM({ color: 0xa8382c, roughness: .6 }), blue: () => PM({ color: 0x35598c, roughness: .55 }), cream: () => PM({ color: 0xeee2c6, roughness: .6 }),
    rope: () => PM({ color: 0xc8b48a, roughness: .95 }), cloth: () => PM({ color: 0x8a6a48, roughness: .95 }), fire: () => new THREE.MeshBasicMaterial({ color: 0xffb24a, toneMapped: false }),
    glass: () => PM({ color: 0xffe2a0, emissive: 0xffb050, emissiveIntensity: 1.2, transparent: true, opacity: .85 }), sail: () => PM({ map: propTex('sail'), side: THREE.DoubleSide, roughness: .85 }),
    water: () => PM({ color: 0x8aa0a8, roughness: .4, metalness: .6 }),
  }[k]();
  return PMAT[k] = m;
}
const pm = (geo, mat, x = 0, y = 0, z = 0, parent, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? pmat(mat) : mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; if (parent) parent.add(m); return m; };

/* ---------- shields (front faces +Z, ~0.9 m) ---------- */
function shapeGeo(shape, depth, bevel = .02) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, -depth / 2); return g; }
function planarUV(g, s = 1) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x) * s; uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y) * s; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function bulge(g, k) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + k * (1 - (x * x + y * y) / .25)); } g.computeVertexNormals(); return g; }
const heater = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, h * .55); s.lineTo(w, h * .55); s.lineTo(w, h * .05); s.quadraticCurveTo(w * .95, -h * .55, 0, -h * .95); s.quadraticCurveTo(-w * .95, -h * .55, -w, h * .05); s.closePath(); return s; };
const circle = r => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); return s; };
const rectS = (w, h, r = .05) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
function rimFrom(shape, mat, z, parent, th = .028) { const pts = shape.getSpacedPoints(64).map(p => new V3(p.x, p.y, 0)); const c = new THREE.CatmullRomCurve3(pts, true); const t = pm(new THREE.TubeGeometry(c, 96, th, 6, true), mat, 0, 0, z, parent); return t; }
function rivets(parent, pts, z, mat = 'iron', r = .022) { const g = new THREE.SphereGeometry(r, 8, 6, 0, TAU, 0, Math.PI / 2); for (const [x, y] of pts) pm(g, mat, x, y, z, parent, Math.PI / 2); }
function backHandle(parent) { pm(new THREE.BoxGeometry(.5, .07, .03), 'leather', 0, .05, -.13, parent); pm(new THREE.BoxGeometry(.06, .3, .04), 'handle', 0, -.08, -.13, parent); }
function shieldModel(style) {
  const g = new THREE.Group(); g.name = 'shield_' + style;
  if (style === 'wood') {
    const sh = circle(.44); const body = pm(bulge(planarUV(shapeGeo(sh, .06), 1), .05), 'plank', 0, 0, 0, g);
    rimFrom(sh, 'iron', .03, g, .032);
    for (const y of [-.2, .2]) pm(new THREE.BoxGeometry(.86, .05, .02), 'dark', 0, y, .07 - Math.abs(y) * .05, g);
    pm(new THREE.SphereGeometry(.11, 20, 12, 0, TAU, 0, Math.PI / 2), 'iron', 0, 0, .07, g, Math.PI / 2);
    rivets(g, [[-.36, .2], [.36, .2], [-.36, -.2], [.36, -.2], [0, .38], [0, -.38]], .07);
  } else if (style === 'traveler') {
    const sh = heater(.42, .5); pm(bulge(planarUV(shapeGeo(sh, .05), 1), .04), 'cream', 0, 0, 0, g);
    const band = new THREE.Shape(); band.moveTo(-.09, .27); band.lineTo(.09, .27); band.lineTo(.09, -.44); band.lineTo(0, -.47); band.lineTo(-.09, -.44); band.closePath();
    pm(shapeGeo(band, .01, .004), 'red', 0, 0, .075, g); pm(new THREE.BoxGeometry(.8, .14, .012), 'red', 0, .12, .072, g);
    const crest = new THREE.Shape(); crest.moveTo(0, .24); crest.bezierCurveTo(.12, .14, .1, .0, 0, -.06); crest.bezierCurveTo(-.1, 0, -.12, .14, 0, .24); pm(shapeGeo(crest, .012, .004), 'gold', 0, 0, .085, g);
    rimFrom(sh, 'gold', .03, g, .026); rivets(g, [[-.36, .22], [.36, .22], [-.3, -.15], [.3, -.15]], .066, 'gold');
  } else if (style === 'bone') {
    const sh = circle(.4); pm(bulge(planarUV(shapeGeo(sh, .04), 1), .03), 'leather', 0, 0, 0, g);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI; const b = pm(new THREE.CylinderGeometry(.03, .03, .78, 8), 'bone', 0, 0, .06, g, 0, 0, a); }
    pm(new THREE.SphereGeometry(.09, 14, 10), 'bone', 0, 0, .07, g); rimFrom(sh, 'rope', .02, g, .03);
  } else if (style === 'soldier') {
    const sh = heater(.44, .62); pm(bulge(planarUV(shapeGeo(sh, .05), 1), .05), 'blue', 0, 0, 0, g);
    const inner = heater(.33, .48); rimFrom(inner, 'gold', .07, g, .012);
    pm(new THREE.BoxGeometry(.1, .9, .014), 'cream', 0, -.04, .075, g); pm(new THREE.BoxGeometry(.7, .1, .014), 'cream', 0, .16, .076, g);
    pm(new THREE.SphereGeometry(.07, 16, 10, 0, TAU, 0, Math.PI / 2), 'gold', 0, .16, .08, g, Math.PI / 2);
    rimFrom(sh, 'iron', .03, g, .03);
  } else if (style === 'spiked') {
    const sh = circle(.46); pm(bulge(planarUV(shapeGeo(sh, .06), 1), .06), 'oak', 0, 0, 0, g); rimFrom(sh, 'dark', .03, g, .04);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pm(new THREE.BoxGeometry(.05, .42, .015), 'dark', Math.sin(a) * .2, Math.cos(a) * .2, .085, g, 0, 0, -a); }
    const cone = new THREE.ConeGeometry(.035, .14, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .4; pm(cone, 'iron', Math.sin(a) * .3, Math.cos(a) * .3, .17, g, Math.PI / 2); }
    pm(new THREE.ConeGeometry(.08, .24, 10), 'iron', 0, 0, .24, g, Math.PI / 2);
  } else if (style === 'clan') {
    const s = new THREE.Shape(); const pts = [[0, .5], [.42, .3], [.44, -.2], [0, -.5], [-.44, -.2], [-.42, .3]]; s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
    pm(bulge(planarUV(shapeGeo(s, .07), 1), .03), 'leather', 0, 0, 0, g); rimFrom(s, 'oak', .035, g, .04);
    for (const y of [.18, -.12]) pm(new THREE.BoxGeometry(.84, .07, .02), 'iron', 0, y, .08, g);
    const ring = pm(new THREE.TorusGeometry(.12, .025, 8, 24), 'gold', 0, .03, .09, g); pm(new THREE.CircleGeometry(.1, 20), 'red', 0, .03, .085, g);
    for (const [x, y] of pts) pm(new THREE.ConeGeometry(.03, .1, 6), 'bone', x * 1.02, y * 1.02, .03, g, 0, 0, Math.atan2(-x, y));
  } else if (style === 'tower' || style === 'bonelarge') {
    const sh = rectS(.42, .58, .12); pm(bulge(planarUV(shapeGeo(sh, .07), 1), .03), style === 'tower' ? 'bone' : 'oak', 0, 0, 0, g);
    rimFrom(sh, 'dark', .04, g, .035);
    for (let i = -2; i <= 2; i++) pm(new THREE.CylinderGeometry(.028, .028, 1.02, 8), style === 'tower' ? 'bone' : 'plank', i * .16, 0, .07, g);
    pm(new THREE.BoxGeometry(.9, .06, .02), 'dark', 0, .3, .1, g); pm(new THREE.BoxGeometry(.9, .06, .02), 'dark', 0, -.3, .1, g);
    const boss = pm(new THREE.OctahedronGeometry(.13, 0), 'iron', 0, 0, .12, g); boss.scale.set(.8, 1.1, .45);
  }
  backHandle(g);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.noToon = true; } });
  return g;
}
const SHIELD_STYLE = { s_round: 'wood', shield: 'traveler', s_shield: 'bone', s_square: 'soldier', s_spikes: 'spiked', s_barb: 'clan', s_bonetower: 'tower', s_shield_l: 'bonelarge' };

/* ---------- Windsail glider: arched cell canopy, lines and a wooden bar ---------- */
function gliderModel() {
  const g = new THREE.Group(); g.name = 'windsail';
  const span = 3.3, chord = 1.15, R = 2.3, seg = 28;
  const geo = new THREE.PlaneGeometry(span, chord, seg, 6), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), th = x / R; const camber = Math.sin((y / chord + .5) * Math.PI) * .09;
    p.setXYZ(i, Math.sin(th) * R, Math.cos(th) * R - R + camber, -y); }
  geo.computeVertexNormals();
  const canopy = pm(geo, 'sail', 0, 1.15, 0, g);
  const under = pm(geo.clone(), PM({ map: propTex('sail'), color: 0xd8c8a8, side: THREE.BackSide, roughness: .9 }), 0, 1.13, 0, g);
  // leading-edge tube and cell ribs
  const edge = []; for (let i = 0; i <= 24; i++) { const x = (i / 24 - .5) * span, th = x / R; edge.push(new V3(Math.sin(th) * R, Math.cos(th) * R - R + 1.15, -chord / 2 + .02)); }
  pm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 48, .035, 8), 'cream', 0, 0, 0, g);
  // lines from canopy to the bar ends
  const barW = .62, lineMat = pmat('rope');
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = s * (.25 + k * .42), th = x / R, top = new V3(Math.sin(th) * R, Math.cos(th) * R - R + 1.13, (k % 2 ? .15 : -.25)), bot = new V3(s * barW / 2, 0, 0);
    const d = top.clone().sub(bot), L = d.length(); const ln = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, L, 4), lineMat); ln.position.copy(bot).add(top).multiplyScalar(.5); ln.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); g.add(ln);
  }
  // wooden control bar with leather grips
  pm(new THREE.CylinderGeometry(.03, .03, barW + .16, 10), 'handle', 0, 0, 0, g, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { pm(new THREE.CylinderGeometry(.036, .036, .13, 10), 'leather', s * .26, 0, 0, g, 0, 0, Math.PI / 2); pm(new THREE.SphereGeometry(.045, 10, 8), 'gold', s * (barW / 2 + .08), 0, 0, g); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.noToon = true; } });
  return g;
}

/* ---------- villager tools (held in the right hand, +Y along the handle) ---------- */
function toolModel(kind) {
  const g = new THREE.Group(); g.name = 'tool_' + kind;
  const shaft = (L, r = .022) => pm(new THREE.CylinderGeometry(r, r * 1.1, L, 8), 'handle', 0, L / 2 - .12, 0, g);
  if (kind === 'axe') { shaft(.85); const head = new THREE.Shape(); head.moveTo(0, .06); head.lineTo(.17, .12); head.quadraticCurveTo(.21, 0, .17, -.12); head.lineTo(0, -.05); head.closePath(); pm(shapeGeo(head, .03, .006), 'iron', .01, .62, 0, g); pm(new THREE.BoxGeometry(.07, .1, .055), 'dark', 0, .62, 0, g); }
  else if (kind === 'sickle') { shaft(.32, .02); const c = new THREE.EllipseCurve(0, 0, .2, .17, -.2, Math.PI * .95); const pts = c.getPoints(20).map(q => new V3(q.x, q.y, 0)); pm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .014, 4), 'iron', -.18, .3, 0, g).scale.set(1, 1, .4); }
  else if (kind === 'hoe') { shaft(1.2); pm(new THREE.BoxGeometry(.2, .06, .14), 'dark', 0, 1.02, .07, g); }
  else if (kind === 'hammer') { shaft(.38); pm(new THREE.BoxGeometry(.16, .07, .07), 'dark', 0, .24, 0, g); }
  else if (kind === 'torch') { shaft(.5, .025); pm(new THREE.CylinderGeometry(.045, .035, .1, 8), 'cloth', 0, .4, 0, g); const f = pm(new THREE.ConeGeometry(.06, .2, 8), 'fire', 0, .54, 0, g); f.castShadow = false; f.userData.flame = true; const l = new THREE.PointLight(0xffa040, .9, 7, 2); l.position.y = .6; g.add(l); }
  else if (kind === 'can') { pm(new THREE.CylinderGeometry(.09, .1, .2, 14), 'water', .12, -.05, 0, g); pm(new THREE.CylinderGeometry(.012, .018, .26, 6), 'water', .26, .02, 0, g, 0, 0, -1); pm(new THREE.TorusGeometry(.08, .012, 6, 14, Math.PI), 'water', .12, .06, 0, g); }
  else if (kind === 'lantern') { pm(new THREE.TorusGeometry(.05, .008, 6, 12, Math.PI), 'dark', 0, .02, 0, g); pm(new THREE.CylinderGeometry(.07, .08, .03, 8), 'dark', 0, -.04, 0, g); pm(new THREE.CylinderGeometry(.055, .055, .14, 8), 'glass', 0, -.13, 0, g); pm(new THREE.CylinderGeometry(.08, .08, .02, 8), 'dark', 0, -.21, 0, g); const l = new THREE.PointLight(0xffc070, .7, 6, 2); l.position.y = -.13; g.add(l); }
  else if (kind === 'crate') { pm(new THREE.BoxGeometry(.5, .36, .38), 'plank', 0, 0, 0, g); for (const y of [-.15, .15]) pm(new THREE.BoxGeometry(.52, .04, .4), 'oak', 0, y, 0, g); }
  else if (kind === 'mug') { pm(new THREE.CylinderGeometry(.045, .04, .11, 12), 'oak', 0, 0, 0, g); pm(new THREE.TorusGeometry(.03, .008, 6, 10), 'oak', .05, 0, 0, g); }
  else if (kind === 'book') { pm(new THREE.BoxGeometry(.18, .24, .04), 'red', 0, 0, 0, g); pm(new THREE.BoxGeometry(.17, .23, .042), 'cream', .005, 0, 0, g); }
  else if (kind === 'basket') { pm(new THREE.CylinderGeometry(.16, .12, .16, 14, 1, true), 'rope', 0, -.12, 0, g).material.side = THREE.DoubleSide; pm(new THREE.TorusGeometry(.15, .012, 6, 16, Math.PI), 'rope', 0, -.05, 0, g); for (let i = 0; i < 5; i++) pm(new THREE.SphereGeometry(.045, 8, 6), 'red', Math.cos(i * 1.3) * .07, -.06, Math.sin(i * 1.3) * .07, g); }
  g.traverse(o => { if (o.isMesh) o.userData.noToon = true; });
  return g;
}
