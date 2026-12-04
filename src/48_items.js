/* =========================================================
   ITEMS: weapons with durability, shields, bows, materials, food,
   gathering, cooking, buffs, flurry rush, shield surfing
   ========================================================= */
const ITEMS = {
  // melee — p = power (damage per hit), dur = durability, heavy = two-handed
  sword_traveler: { cat: 'weapons', name: "Traveler's Sword", p: 1, dur: 24, model: 'sword', desc: 'A dependable one-handed sword. Nothing fancy, but it gets the job done.' },
  dagger: { cat: 'weapons', name: "Hunter's Knife", p: .8, dur: 30, model: 'w_dagger', fast: true, desc: 'Light and quick. Strikes faster than a sword but with less force.' },
  rusty_blade: { cat: 'weapons', name: 'Rusty Blade', p: 1.2, dur: 14, model: 's_blade', desc: 'Pried from a skeleton. Pitted and chipped, it will not last long.' },
  axe_wood: { cat: 'weapons', name: "Woodcutter's Axe", p: 1.6, dur: 22, model: 'w_axe1', desc: 'Meant for logs, but skeletons split just as well.' },
  bone_axe: { cat: 'weapons', name: 'Bone Axe', p: 1.8, dur: 16, model: 's_axe', desc: 'A crude skeleton axe. Hits hard, breaks fast.' },
  claymore: { cat: 'weapons', name: "Knight's Claymore", p: 2.6, dur: 30, model: 'w_claymore', heavy: true, desc: 'A two-handed blade. Slow, wide swings that knock foes back. You cannot use a shield with it.' },
  axe_great: { cat: 'weapons', name: "Barbarian's Axe", p: 3, dur: 26, model: 'w_axe2', heavy: true, desc: 'A massive two-handed axe from the northern clans.' },
  royal_blade: { cat: 'weapons', name: 'Ember Greatsword', p: 4, dur: 45, model: 'w_royal', heavy: true, desc: 'Forged in the old kingdom, its edge still holds a little of the Ember\'s heat.' },
  // shields — dur = blocks
  shield_wood: { cat: 'shields', name: 'Wooden Shield', dur: 14, model: 's_round', def: 1, desc: 'Plain planks bound with iron. Better than nothing.' },
  shield_traveler: { cat: 'shields', name: "Traveler's Shield", dur: 20, model: 'shield', def: 2, desc: 'A sturdy shield with a red-and-white crest.' },
  shield_bone: { cat: 'shields', name: 'Bone Buckler', dur: 10, model: 's_shield', def: 1, desc: 'Lashed-together bones. It rattles when hit.' },
  shield_soldier: { cat: 'shields', name: "Soldier's Shield", dur: 30, model: 's_square', def: 3, desc: 'Standard issue of the old Meadowrest guard.' },
  shield_spiked: { cat: 'shields', name: 'Spiked Shield', dur: 24, model: 's_spikes', def: 3, desc: 'Iron spikes on oak. A favourite of the old border guard.' },
  shield_barb: { cat: 'shields', name: 'Clan Shield', dur: 36, model: 's_barb', def: 4, desc: 'Thick hide over oak. Very hard to break.' },
  shield_tower: { cat: 'shields', name: 'Bone Tower Shield', dur: 26, model: 's_bonetower', def: 3, desc: 'Big enough to hide behind. Great for surfing down slopes.' },
  // bows — p = arrow damage
  bow_hunting: { cat: 'bows', name: 'Hunting Bow', p: 2, dur: 30, tint: 0x8a5a35, desc: 'A simple wooden bow.' },
  bow_ranger: { cat: 'bows', name: "Ranger's Bow", p: 3, dur: 40, tint: 0x3c5a3a, desc: 'A recurve bow favoured by the forest rangers. Draws faster.' },
  xbow_bone: { cat: 'bows', name: 'Bone Crossbow', p: 2.5, dur: 18, model: 's_crossbow', xbow: true, desc: 'Taken from a skeleton archer. Slow to aim, strong bolts.' },
  xbow_light: { cat: 'bows', name: 'Light Crossbow', p: 3.5, dur: 32, model: 'b_xbow', xbow: true, desc: 'A finely made crossbow with a steel prod.' },
  // materials — heal in quarter hearts when eaten raw / base for cooking
  apple: { cat: 'mats', name: 'Apple', heal: 2, desc: 'A crisp red apple. Restores a little health. Better when cooked.' },
  mushroom: { cat: 'mats', name: 'Hearty Mushroom', heal: 4, buff: 'hearty', desc: 'A plump mushroom from deep forests. Cook it for extra hearts.' },
  herb: { cat: 'mats', name: 'Swift Herb', heal: 1, buff: 'swift', desc: 'A fragrant meadow herb. Dishes made with it make you faster.' },
  pepper: { cat: 'mats', name: 'Ember Pepper', heal: 1, buff: 'mighty', desc: 'Fiery red. Dishes made with it raise your attack.' },
  ironcap: { cat: 'mats', name: 'Ironcap Mushroom', heal: 1, buff: 'tough', desc: 'Grows on cold rock. Dishes made with it raise your defense.' },
  vigor: { cat: 'mats', name: 'Vigor Root', heal: 1, buff: 'energy', desc: 'A knotted root from the hills. Restores stamina when cooked.' },
  jelly: { cat: 'mats', name: 'Blob Jelly', heal: 0, desc: 'Wobbly and faintly glowing. Traders pay well for it.', sell: 5 },
  bone: { cat: 'mats', name: 'Bone Shard', heal: 0, desc: 'Left behind by a skeleton. Worth a few gems.', sell: 8 },
  essence: { cat: 'mats', name: 'Wisp Essence', heal: 0, desc: 'Captured light from a night wisp. Rare and valuable.', sell: 20 },
  // food
  food: { cat: 'food', name: 'Dish', desc: '' },
};
const MAX = { weapons: 8, shields: 6, bows: 5 };
const BUFFS = { hearty: { name: 'Hearty', col: '#ffd23a' }, swift: { name: 'Swift', col: '#7fd4ff' }, mighty: { name: 'Mighty', col: '#ff7a4a' }, tough: { name: 'Tough', col: '#b8c4d0' }, energy: { name: 'Energizing', col: '#9be36b' } };

/* ---------- icons (hand-drawn SVG) ---------- */
function itemIcon(id, it) {
  const d = ITEMS[id] || {}; const s = (b) => `<svg viewBox="0 0 48 48">${b}</svg>`;
  const O = 'stroke="#14110d" stroke-width="1.6" stroke-linejoin="round"';
  if (d.cat === 'weapons') {
    if (id === 'dagger') return s(`<path d="M30 8l4 4-14 14-3-1-1-3z" fill="#dfe6ee" ${O}/><path d="M17 25l6 6M13 33l6-6 3 3-6 6z" fill="#7a4e2e" ${O}/>`);
    if (id.includes('axe')) { const big = d.heavy; return s(`<path d="M12 40L34 14" stroke="#6b4329" stroke-width="${big ? 4 : 3}" stroke-linecap="round"/><path d="M28 8c8 0 13 5 13 13l-6 1-9-9z" fill="${id === 'bone_axe' ? '#e8dcc0' : '#cfd6de'}" ${O}/>${big ? `<path d="M26 12c-6-2-9 2-9 7l7-1z" fill="#cfd6de" ${O}/>` : ''}`); }
    const col = id === 'royal_blade' ? '#ffd27a' : id === 'rusty_blade' ? '#b58a6a' : '#dfe6ee', big = d.heavy;
    return s(`${big ? `<path d="M42 4l2 4L18 36l-6-2-2-6z" fill="${col}" ${O}/><path d="M40 7L16 31" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>` : `<path d="M38 8l2 2L16 34l-3-1-1-3z" fill="${col}" ${O}/>`}<path d="M11 29l8 8" stroke="${id === 'royal_blade' ? '#c4361f' : '#d9a441'}" stroke-width="4" stroke-linecap="round"/><path d="M9 39l5-5" stroke="#7a4e2e" stroke-width="4" stroke-linecap="round"/>${id === 'royal_blade' ? '<path d="M24 24l12-12" stroke="#ff8a3d" stroke-width="1.5"/>' : ''}`);
  }
  if (d.cat === 'shields') {
    const c = { shield_wood: ['#9a6a3e', '#6b4329'], shield_traveler: ['#efe6cf', '#c8433a'], shield_bone: ['#e8dcc0', '#9a8a70'], shield_soldier: ['#3f6aa0', '#e9c46a'], shield_spiked: ['#7a4e2e', '#cfd6de'], shield_barb: ['#6b4329', '#c8433a'], shield_tower: ['#e8dcc0', '#5a4a3a'] }[id] || ['#9a6a3e', '#6b4329'];
    return s(`<path d="M24 5l15 6v11c0 10-7 17-15 21C16 39 9 32 9 22V11z" fill="${c[0]}" ${O}/><path d="M24 14l6 8-6 8-6-8z" fill="${c[1]}"/>${id === 'shield_spiked' ? '<path d="M24 1v5M42 9l-4 3M6 9l4 3" stroke="#cfd6de" stroke-width="2.5"/>' : ''}`);
  }
  if (d.cat === 'bows') {
    if (d.xbow) return s(`<path d="M10 24h28M24 12v24" stroke="#14110d" stroke-width="1.6"/><path d="M8 14c8 3 8 17 0 20" stroke="${id === 'xbow_bone' ? '#e8dcc0' : '#9aa3ad'}" stroke-width="3.5" fill="none"/><rect x="14" y="21" width="26" height="6" rx="2" fill="#7a4e2e" ${O}/>`);
    const c = id === 'bow_ranger' ? '#4f7a4a' : '#9a6a3e';
    return s(`<path d="M14 5c18 6 18 32 0 38" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 5v38" stroke="#efe6cf" stroke-width="1"/><path d="M16 22h22M38 22l-5-3M38 22l-5 3" stroke="#d9c49a" stroke-width="2"/>`);
  }
  if (d.cat === 'mats') {
    switch (id) {
      case 'apple': return s(`<circle cx="24" cy="27" r="13" fill="#d9413a" ${O}/><path d="M24 14v-5" stroke="#5a3a22" stroke-width="2.5"/><path d="M25 11c4-5 9-4 10-3-3 4-7 5-10 3z" fill="#6fae3f" ${O}/><ellipse cx="18" cy="22" rx="3" ry="2" fill="rgba(255,255,255,.55)"/>`);
      case 'mushroom': return s(`<path d="M8 24c0-10 8-15 16-15s16 5 16 15z" fill="#e8a63a" ${O}/><rect x="19" y="24" width="10" height="15" rx="4" fill="#f2e6cc" ${O}/><circle cx="17" cy="17" r="2.5" fill="#fff3d0"/><circle cx="29" cy="15" r="2" fill="#fff3d0"/>`);
      case 'ironcap': return s(`<path d="M9 25c0-9 7-14 15-14s15 5 15 14z" fill="#7d8894" ${O}/><rect x="19" y="25" width="10" height="14" rx="4" fill="#d8d0c0" ${O}/><path d="M14 20h20" stroke="#5a6470" stroke-width="2"/>`);
      case 'herb': return s(`<path d="M24 42V18" stroke="#3f6a2e" stroke-width="2.5"/><path d="M24 30c-9-1-13-8-12-14 7 1 12 6 12 14zM24 24c8-1 12-7 11-13-7 1-11 6-11 13z" fill="#7fc45a" ${O}/>`);
      case 'pepper': return s(`<path d="M18 12c8 0 14 6 13 16-1 8-8 13-14 13 4-5 3-12 0-18-2-4-1-8 1-11z" fill="#e0402a" ${O}/><path d="M18 12c-2-3 0-6 3-7" stroke="#3f6a2e" stroke-width="3" fill="none"/>`);
      case 'vigor': return s(`<path d="M24 8c6 4 8 12 5 20s-2 12 1 14c-6 0-10-4-10-10s-4-8-6-14c4 0 7 2 10-10z" fill="#c9a24a" ${O}/><path d="M20 10c-2-3-6-4-8-3M26 9c2-3 6-4 8-2" stroke="#6fae3f" stroke-width="2.5" fill="none"/>`);
      case 'jelly': return s(`<path d="M10 34c0-12 6-20 14-20s14 8 14 20c0 4-6 6-14 6s-14-2-14-6z" fill="#6fd38e" fill-opacity=".85" ${O}/><ellipse cx="19" cy="24" rx="3" ry="2" fill="rgba(255,255,255,.7)"/>`);
      case 'bone': return s(`<path d="M14 34l20-20" stroke="#e8dcc0" stroke-width="6" stroke-linecap="round"/><circle cx="12" cy="32" r="4" fill="#e8dcc0" ${O}/><circle cx="16" cy="36" r="4" fill="#e8dcc0" ${O}/><circle cx="32" cy="12" r="4" fill="#e8dcc0" ${O}/><circle cx="36" cy="16" r="4" fill="#e8dcc0" ${O}/>`);
      case 'essence': return s(`<circle cx="24" cy="24" r="12" fill="#b07cff" fill-opacity=".5"/><circle cx="24" cy="24" r="6" fill="#f0e0ff"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6" stroke="#d9b8ff" stroke-width="2"/>`);
    }
  }
  if (d.cat === 'food' || id === 'food') {
    const col = it && it.buff ? BUFFS[it.buff].col : it && it.dubious ? '#8a7a5a' : '#e9a24a';
    return s(`<ellipse cx="24" cy="30" rx="17" ry="7" fill="#e8dcc0" ${O}/><path d="M9 28c3 9 27 9 30 0" fill="#c9b48a" ${O}/><path d="M12 28c2-8 22-8 24 0" fill="${col}" ${O}/><path d="M18 16c-2-3 2-5 0-8M24 15c-2-3 2-5 0-8M30 16c-2-3 2-5 0-8" stroke="rgba(255,255,255,.6)" stroke-width="1.6" fill="none"/>`);
  }
  return ICON[id] || '';
}

/* ---------- inventory state ---------- */
function newInventory() {
  return { weapons: [{ id: 'sword_traveler', dur: ITEMS.sword_traveler.dur }], shields: [{ id: 'shield_traveler', dur: ITEMS.shield_traveler.dur }], bows: [{ id: 'bow_hunting', dur: ITEMS.bow_hunting.dur }], mats: { apple: 3 }, food: [], eq: { weapons: 0, shields: 0, bows: 0 } };
}
const INV = () => G.inv;
function equipped(cat) { const I = INV(); const i = I.eq[cat]; return i >= 0 && I[cat][i] ? I[cat][i] : null; }
function eqDef(cat) { const e = equipped(cat); return e ? ITEMS[e.id] : null; }
function weaponPower() { const d = eqDef('weapons'); return (d ? d.p : .5) * (G.buff && G.buff.type === 'mighty' ? 1.5 : 1); }
function heavyWeapon() { const d = eqDef('weapons'); return !!(d && d.heavy); }
function canBlock() { return !!equipped('shields') && !heavyWeapon(); }
function addItem(id, n = 1, quiet, dur) {
  const d = ITEMS[id], I = INV();
  if (['weapons', 'shields', 'bows'].includes(d.cat)) {
    if (I[d.cat].length >= MAX[d.cat]) {
      // full: swap with what you are holding, the way you would in the wilds
      const ei = I.eq[d.cat]; if (ei < 0 || quiet) { if (!quiet) toast(`No room for the ${d.name}`); return false; }
      const old = I[d.cat][ei]; I[d.cat][ei] = { id, dur: dur ?? d.dur }; dropItem(old.id, P.pos.x - Math.sin(P.yaw) * 1.2, P.pos.z - Math.cos(P.yaw) * 1.2, undefined, old.dur);
      refreshEquipVisuals(); toastIcon(id, `Swapped for ${d.name}`); return true;
    }
    I[d.cat].push({ id, dur: dur ?? d.dur }); if (I.eq[d.cat] < 0) { I.eq[d.cat] = I[d.cat].length - 1; refreshEquipVisuals(); }
  } else I.mats[id] = (I.mats[id] || 0) + n;
  if (!quiet) toastIcon(id, `${d.name}${n > 1 ? ' ×' + n : ''}`);
  return true;
}
function wear(cat, n = 1) {
  const I = INV(), it = equipped(cat); if (!it) return;
  it.dur -= n;
  const d = ITEMS[it.id];
  if (it.dur <= Math.ceil(d.dur * .2) && it.dur + n > Math.ceil(d.dur * .2)) toast(`Your ${d.name} is badly damaged`);
  if (it.dur <= 0) {
    const idx = I.eq[cat]; I[cat].splice(idx, 1); I.eq[cat] = -1;
    SFX.crate(); tone(1400, .25, 'square', .06, 0, .3); hitSpark(P.pos.x + Math.sin(P.yaw), P.pos.y + 1.2, P.pos.z + Math.cos(P.yaw), 0xffffff, 2.2);
    spawnBurst(P.pos.x + Math.sin(P.yaw), P.pos.y + 1.2, P.pos.z + Math.cos(P.yaw), 0xdfe6ee, 22, 7, .09);
    toast(`Your ${d.name} broke!`);
    // auto-equip the strongest remaining
    let best = -1, bp = -1; I[cat].forEach((w, i) => { const p = (ITEMS[w.id].p || ITEMS[w.id].def || 0) + w.dur / 1000; if (p > bp) { bp = p; best = i; } });
    I.eq[cat] = best; refreshEquipVisuals();
    if (best >= 0) setTimeout(() => toast(`Equipped ${ITEMS[I[cat][best].id].name}`), 500);
  }
}
function toastIcon(id, text) {
  const el = document.createElement('div'); el.className = 'toast txt-o icon'; el.innerHTML = `<span class="ti">${itemIcon(id)}</span>${text}`;
  const box = $('#toasts'); box.appendChild(el); while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 2600);
}

/* ---------- equipment on the hero model ---------- */
const bowCache = {};
function proceduralBow(tint) {
  if (bowCache[tint]) return bowCache[tint].clone();
  const g = J.bow.clone(); g.traverse(o => { if (o.isMesh && o.material === HMAT.wood) o.material = TOON(tint); }); bowCache[tint] = g; return g.clone();
}
function refreshEquipVisuals() {
  if (!HV.on) return;
  const m = HV.model, hr = handBone(m, 'r'), hl = handBone(m, 'l');
  const wd = eqDef('weapons'), sd = eqDef('shields'), bd = eqDef('bows');
  if (HV.sword && HV.sword.parent) HV.sword.parent.remove(HV.sword);
  HV.swordMats = [];
  HV.sword = wd ? seatItem(itemModel(wd.model), 'weapon', m) : new THREE.Group();
  if (wd) { measureTip(HV.sword); HV.sword.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xff7a2a); o.material.emissiveIntensity = 0; HV.swordMats.push(o.material); } }); }
  else HV.tipL.set(0, .3, 0), HV.baseL.set(0, 0, 0);
  if (hr) hr.add(HV.sword);
  if (HV.shield && HV.shield.parent) HV.shield.parent.remove(HV.shield);
  HV.shield = sd ? seatItem(itemModel(sd.model), 'shield', m) : new THREE.Group(); if (hl) hl.add(HV.shield);
  if (HV.bow && HV.bow.parent) HV.bow.parent.remove(HV.bow);
  HV.bow = bd ? (bd.model ? itemModel(bd.model) : proceduralBow(bd.tint)) : new THREE.Group(); if (!bd || !bd.model) HV.bow.scale.setScalar(1.15);
  HV.bow.visible = false; HV.bowIsX = !!(bd && bd.xbow); HV.bowModelled = !!(bd && bd.model);
  if (hr) hr.add(HV.bow);
  if (typeof invPreviewDirty !== 'undefined') invPreviewDirty = true;
}

/* ---------- world: drops & gathering ---------- */
const DROPS = [];
function dropItem(id, x, z, y, dur) {
  const d = ITEMS[id]; let mesh;
  if (d.model && ASSET.ready) { mesh = itemModel(d.model, ITEM_HELD); }
  else if (d.cat === 'bows') mesh = proceduralBow(d.tint || 0x8a5a35);
  else { mesh = gatherMesh(id); mesh.scale.setScalar(.7); }
  const g = new THREE.Group(); g.add(mesh); mesh.rotation.set(Math.PI / 2, 0, rand(0, TAU));
  const gy = (y ?? groundH(x, z)) + .15; g.position.set(x, gy, z); scene.add(g);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.4, 6).translate(0, .7, 0), new THREE.MeshBasicMaterial({ color: d.cat === 'weapons' ? 0xfff0c0 : 0xbfe8ff, transparent: true, opacity: .55, toneMapped: false })); g.add(beam);
  const D = { id, g, x, z, y: gy, t: 0, dur };
  D.inter = addInter({ x, z, y: gy + 1, r: 2, label: () => `Pick up ${d.name}`, act: () => { if (addItem(id, 1, false, D.dur)) { removeDrop(D); heroOneShot('PickUp', .8); SFX.gem(); } } });
  DROPS.push(D); while (DROPS.length > 30) removeDrop(DROPS[0]);
  return D;
}
function removeDrop(D) { scene.remove(D.g); const i = DROPS.indexOf(D); if (i >= 0) DROPS.splice(i, 1); const k = INTER.indexOf(D.inter); if (k >= 0) INTER.splice(k, 1); }
function gatherMesh(id) {
  const g = new THREE.Group();
  if (id === 'apple') { M(new THREE.SphereGeometry(.16, 12, 10), TOON(0xd9413a), 0, .16, 0, g, .012); M(new THREE.CylinderGeometry(.012, .012, .08, 4), TOON(0x5a3a22), 0, .34, 0, g); }
  else if (id === 'mushroom' || id === 'ironcap') { const c = id === 'mushroom' ? 0xe8a63a : 0x7d8894; M(new THREE.CylinderGeometry(.06, .08, .22, 8), TOON(0xf2e6cc), 0, .11, 0, g); const cap = M(new THREE.SphereGeometry(.18, 12, 8, 0, TAU, 0, Math.PI / 2), TOON(c), 0, .2, 0, g, .012); cap.scale.y = .7; }
  else if (id === 'herb' || id === 'vigor') { for (let i = 0; i < 5; i++) { const l = M(new THREE.ConeGeometry(.05, .35, 4), TOON(id === 'herb' ? 0x7fc45a : 0xc9a24a), Math.cos(i * 1.3) * .06, .17, Math.sin(i * 1.3) * .06, g); l.rotation.set(Math.cos(i * 1.3) * .5, 0, Math.sin(i * 1.3) * .5); } }
  else if (id === 'pepper') { const p = M(new THREE.ConeGeometry(.07, .3, 8), TOON(0xe0402a), 0, .15, 0, g, .01); p.rotation.z = Math.PI; }
  else if (id === 'jelly') { const j = M(new THREE.SphereGeometry(.16, 10, 8), TOON(0x6fd38e, { transparent: true, opacity: .8 }), 0, .12, 0, g); j.scale.y = .7; }
  else if (id === 'bone') { M(new THREE.CylinderGeometry(.03, .03, .4, 5), TOON(0xe8dcc0), 0, .05, 0, g).rotation.z = Math.PI / 2; }
  else if (id === 'essence') { M(new THREE.SphereGeometry(.12, 10, 8), glowMat(0xd9b8ff), 0, .3, 0, g); }
  return g;
}
const GATHER = [];
const GATHER_KIND = (x, z, t, h) => {
  const r = regionAt(x, z).id;
  if (t === 6) return srand() < .55 ? 'mushroom' : 'apple';
  if (h > 55) return 'ironcap';
  if (r === 'hills') return srand() < .5 ? 'vigor' : 'herb';
  if (r === 'ruins' || r === 'coast' || r === 'lake') return srand() < .6 ? 'pepper' : 'herb';
  return srand() < .55 ? 'herb' : 'apple';
};
function spawnGatherables() {
  seedN = 5151;
  for (let i = 0, tries = 0; i < 260 && tries < 6000; tries++) {
    const a = sr(0, TAU), r = sr(40, 560), x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundH(x, z), t = typeAt(x, z);
    if (h < 1.5 || t === 5 || t === 7 || t === 1 || t === 3) continue;
    if (Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 50) continue;
    const id = GATHER_KIND(x, z, t, h);
    const g = gatherMesh(id); g.position.set(x, h, z); g.rotation.y = sr(0, TAU); scene.add(g); PROPS.push(g);
    const G1 = { id, x, z, y: h, g, gone: 0 };
    G1.inter = addInter({ x, z, y: h + 1, r: 1.8, label: () => G1.gone > 0 ? null : `Pick ${ITEMS[id].name}`, act: () => { if (G1.gone > 0) return; addItem(id); G1.gone = 400; g.visible = false; g.userData.gone = true; heroOneShot('PickUp', .8); SFX.gem(); spawnBurst(x, h + .3, z, 0xfff0c0, 8, 2, .06, { grav: -1 }); } });
    GATHER.push(G1); i++;
  }
}
function updateGather(dt) { for (const g of GATHER) if (g.gone > 0) { g.gone -= dt; if (g.gone <= 0) { g.g.visible = true; g.g.userData.gone = false; } } for (const D of DROPS) { D.t += dt; D.g.children[0].rotation.z += dt * .5; D.g.children[1].material.opacity = .35 + Math.sin(D.t * 3) * .2; } }

/* enemies drop their gear and parts */
function onEnemyKilled(e) {
  if (e.trial && e.type === 'wisp') return;
  if (e.type === 'blob' && Math.random() < .6) dropItem('jelly', e.x + rand(-.8, .8), e.z + rand(-.8, .8));
  if (e.type === 'wisp' && Math.random() < .7) dropItem('essence', e.x, e.z);
  if (e.skin) {
    if (Math.random() < .55) dropItem('bone', e.x + rand(-1, 1), e.z + rand(-1, 1));
    const reg = regionAt(e.x, e.z).id;
    if (e.type === 'grub' && Math.random() < .6) dropItem(reg === 'thorn' || reg === 'hills' ? 'rusty_blade' : 'bone_axe', e.x + .8, e.z);
    if (e.type === 'grub' && Math.random() < .25 && reg !== 'thorn' && reg !== 'hills') dropItem('shield_bone', e.x - .8, e.z);
    if (e.type === 'archer' && Math.random() < .5) dropItem('xbow_bone', e.x + .8, e.z);
    if (e.type === 'brute') { dropItem(Math.random() < .5 ? 'axe_great' : 'claymore', e.x + 1, e.z); dropItem('shield_tower', e.x - 1, e.z); }
  }
}

/* ---------- eating, buffs ---------- */
function eatItem(kind, ref) {
  let heal = 0, buff = null, dur = 0, sta = 0, extra = 0;
  if (kind === 'mat') { const d = ITEMS[ref]; if (!d.heal) { toast("You can't eat that"); return false; } INV().mats[ref]--; if (!INV().mats[ref]) delete INV().mats[ref]; heal = d.heal; }
  else { const f = ref; heal = f.heal; buff = f.buff; dur = f.dur; sta = f.sta || 0; extra = f.extra || 0; INV().food.splice(INV().food.indexOf(f), 1); }
  IV.ate = true;
  P.hp = Math.min(P.maxHp + (G.extraHp || 0), P.hp + heal);
  if (extra) { G.extraHp = Math.max(G.extraHp || 0, extra); P.hp = P.maxHp + G.extraHp; }
  if (sta) { P.sta = Math.min(P.maxSta, P.sta + sta); P.exhausted = false; }
  if (buff && dur) { G.buff = { type: buff, t: dur }; toast(`${BUFFS[buff].name} for ${Math.round(dur)}s`); }
  SFX.heart(); spawnBurst(P.pos.x, P.pos.y + 1.2, P.pos.z, 0xffc080, 12, 3, .07, { grav: -2 });
  return true;
}
function updateBuffs(dt) {
  if (G.buff) { G.buff.t -= dt; if (G.buff.t <= 0) { toast(`${BUFFS[G.buff.type].name} wore off`); G.buff = null; } }
  if (G.extraHp && P.hp <= P.maxHp) G.extraHp = 0;
  const el = $('#buffs'); if (!el) return;
  const html = G.buff ? `<span class="buff" style="--c:${BUFFS[G.buff.type].col}">${BUFFS[G.buff.type].name} ${Math.ceil(G.buff.t)}s</span>` : '';
  if (el.innerHTML !== html) el.innerHTML = html;
}

/* ---------- cooking ---------- */
function cookDish(ids) {
  if (!ids.length) return null;
  let heal = 0; const buffs = {};
  ids.forEach(id => { const d = ITEMS[id]; heal += (d.heal || 0) * 2; if (d.buff) buffs[d.buff] = (buffs[d.buff] || 0) + 1; });
  const types = Object.keys(buffs);
  const allJunk = ids.every(id => !ITEMS[id].heal);
  if (allJunk || types.length > 1) return { name: 'Dubious Food', heal: 4, dubious: true, desc: 'It is... technically edible.' };
  const main = ids.reduce((a, id) => (a[id] = (a[id] || 0) + 1, a), {});
  const top = Object.keys(main).sort((a, b) => main[b] - main[a])[0];
  const b = types[0], n = b ? buffs[b] : 0;
  const names = { apple: 'Baked Apples', mushroom: 'Hearty Mushroom Skewer', herb: 'Swift Herb Tea', pepper: 'Ember Stir-fry', ironcap: 'Ironcap Soup', vigor: 'Vigor Stew', jelly: 'Jelly Pudding', bone: 'Bone Broth' };
  const dish = { name: ids.length > 2 && top === 'apple' && !b ? 'Honeyed Apple Pie' : names[top] || 'Simple Meal', heal: Math.max(4, heal) };
  if (b === 'hearty') { dish.heal = 999; dish.extra = 4 * n; dish.buff = null; dish.desc = `Restores all hearts and adds ${n} temporary heart${n > 1 ? 's' : ''}.`; }
  else if (b === 'energy') { dish.sta = 50 * n; dish.desc = `Restores ${Math.round(heal / 4)} heart(s) and a lot of stamina.`; }
  else if (b) { dish.buff = b; dish.dur = 60 + 50 * n; dish.desc = `Restores ${Math.round(heal / 4)} heart(s). ${BUFFS[b].name} for ${dish.dur}s.`; }
  else dish.desc = `Restores ${Math.round(dish.heal / 4)} heart(s).`;
  return dish;
}

/* ---------- flurry rush (perfect dodge) ---------- */
function perfectDodge(e) {
  if (G.flurry > 0 || P.dead) return;
  G.flurry = 1.6; G.flurryTarget = e; document.body.classList.add('flurry'); SFX.parry(); tone(500, .6, 'sine', .08, 0, 2);
}
function doFlurry() {
  const e = G.flurryTarget; G.flurry = 0; document.body.classList.remove('flurry');
  if (!e || !e.alive) return;
  P.flurryHits = 6; P.flurryT = 0; P.flurryE = e; P.iframe = 1.2;
}
function updateFlurry(dt) {
  if (G.flurry > 0) { G.flurry -= dt; if (G.flurry <= 0) { document.body.classList.remove('flurry'); } }
  if (P.flurryHits > 0) {
    P.flurryT -= dt; const e = P.flurryE;
    if (!e || !e.alive) { P.flurryHits = 0; return; }
    const a = rand(0, TAU); P.pos.x = e.x + Math.sin(P.yaw + Math.PI) * (e.r + 1.2); P.pos.z = e.z + Math.cos(P.yaw + Math.PI) * (e.r + 1.2); P.yaw = Math.atan2(e.x - P.pos.x, e.z - P.pos.z);
    if (P.flurryT <= 0) { P.flurryT = .085; P.flurryHits--; P.atkId++; P.atk = (P.flurryHits % 2) + 1; P.atkT = .1; hitEnemy(e, weaponPower() * .9, Math.sin(P.yaw), Math.cos(P.yaw), 'sword'); hitSpark(e.x + rand(-.5, .5), e.y + e.h * rand(.3, .8), e.z + rand(-.5, .5), 0x9fe8ff, 1.6); SFX.swing(); wear('weapons', 1); if (P.flurryHits <= 0) { P.atk = 0; } }
  }
}

/* ---------- shield surfing ---------- */
function startSurf() {
  if (!equipped('shields') || P.swim || P.climb || !P.onGround) return false;
  P.surf = true; P.vel.y = 5.5; P.onGround = false; P.surfT = 0; P.surfWear = 0; SFX.jump();
  if (HV.on) { const r = J.root; r.add(HV.shield); HV.shield.position.set(0, .05, 0); HV.shield.rotation.set(-Math.PI / 2, 0, 0); HV.shield.scale.setScalar(HV.human ? 1.6 / HUMAN_SCALE : 1.6); }
  return true;
}
function endSurf() {
  P.surf = false; if (HV.on) { const hl = handBone(HV.model, 'l'); if (hl) { hl.add(HV.shield); HV.shield.position.set(0, 0, 0); HV.shield.rotation.set(0, 0, 0); HV.shield.scale.setScalar(1); seatItem(HV.shield, 'shield', HV.model); } }
}
function updateSurf(dt) {
  const mv = moveInput();
  const n = groundN(P.pos.x, P.pos.z);
  // gravity along the slope
  P.vel.x += n.x * 26 * dt; P.vel.z += n.z * 26 * dt;
  if (mv.lengthSq() > .01) { P.vel.x += mv.x * 7 * dt; P.vel.z += mv.z * 7 * dt; }
  const hs = Math.hypot(P.vel.x, P.vel.z), fr = Math.exp(-(.35 + (n.y > .97 ? .9 : 0)) * dt); P.vel.x *= fr; P.vel.z *= fr;
  if (hs > 22) { P.vel.x *= 22 / hs; P.vel.z *= 22 / hs; }
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
  P.vel.y -= GRAV * dt; P.pos.y += P.vel.y * dt;
  collide(P.pos, .45, P.pos.y);
  const fl = getFloor(P.pos.x, P.pos.z, P.pos.y);
  if (P.pos.y <= fl) { P.pos.y = fl; P.vel.y = 0; P.onGround = true; } else P.onGround = false;
  if (hs > .5) P.yaw += angDiff(P.yaw, Math.atan2(P.vel.x, P.vel.z)) * (1 - Math.exp(-6 * dt));
  P.surfT += dt; P.surfWear += dt * (hs / 10);
  if (P.surfWear > 2.5) { P.surfWear = 0; wear('shields', 1); if (!equipped('shields')) { endSurf(); return; } }
  if (P.onGround && hs > 3 && Math.random() < .6) spawnBurst(P.pos.x, P.pos.y + .1, P.pos.z, 0xd8c8a8, 1, 2, .12, { grav: -.5 });
  if (SEA - fl > 1) { endSurf(); }
  if ((P.surfT > .6 && hs < .8 && P.onGround) || P.dead) endSurf();
  hero.position.copy(P.pos); hero.rotation.y = P.yaw;
  if (HV.on) { HV.anim.play(HV.human ? 'Surf' : 'Block', { fade: .15 }); HV.tilt.rotation.x = lerp(HV.tilt.rotation.x, 0, .2); HV.anim.update(dt); J.root.position.y = .12; }
  if (!P.surf) J.root.position.y = 0;
}

/* ---------- equipped gear HUD + quick switching (Z weapon, X shield, C bow) ---------- */
let gearKey = '';
function updateGearHUD() {
  const el = $('#gear'); if (!el || !G.inv) return;
  const parts = [['weapons', 'Z'], ['shields', 'X'], ['bows', 'C']].map(([c, k]) => { const it = equipped(c); return [c, k, it ? it.id : '', it ? it.dur / ITEMS[it.id].dur : 0, G.inv[c].length]; });
  const key = JSON.stringify(parts); if (key === gearKey) return; gearKey = key;
  if (!el.onclick) el.onclick = e => { const g = e.target.closest('.g'); if (g) cycleGear(g.dataset.c); };
  el.innerHTML = parts.map(([c, k, id, f, n]) => `<div class="g${id ? '' : ' none'}" data-c="${c}">${n > 1 ? `<kbd>${k}</kbd>` : ''}${id ? itemIcon(id) : ''}${id ? `<span class="dr"><i style="width:${Math.max(4, f * 100)}%;background:${f < .25 ? '#e0483e' : f < .5 ? '#f0c23a' : '#9be36b'}"></i></span>` : ''}</div>`).join('');
}
function cycleGear(cat) {
  const I = INV(); if (!I || !I[cat].length || !canAct()) return;
  if (cat === 'shields' && heavyWeapon()) { toast('Two-handed weapons need both hands'); return; }
  if (P.atk > 0 || P.aim && cat === 'bows' && false) return;
  if (I[cat].length === 1 && I.eq[cat] === 0) { toast(`Only one ${cat === 'weapons' ? 'weapon' : cat === 'shields' ? 'shield' : 'bow'}`); return; }
  I.eq[cat] = (I.eq[cat] + 1) % I[cat].length; refreshEquipVisuals(); SFX.block();
  const d = eqDef(cat); toastIcon(I[cat][I.eq[cat]].id, d.name);
  const g = $(`#gear .g[data-c="${cat}"]`); if (g) { g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash'); }
}
