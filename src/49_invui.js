/* =========================================================
   INVENTORY SCREEN (category tabs, slot grid, hero preview, details)
   and COOKING screen
   ========================================================= */
const INV_TABS = [
  ['weapons', 'Weapons', '<path d="M30 6l4 4-16 16-4-1-1-4zM9 31l6 6M6 38l4-4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>'],
  ['bows', 'Bows', '<path d="M12 5c16 6 16 28 0 34M12 5v34M14 22h20m-5-4 5 4-5 4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>'],
  ['shields', 'Shields', '<path d="M22 4l14 5v10c0 9-6 15-14 19C14 34 8 28 8 19V9z" stroke="currentColor" stroke-width="2.4" fill="none"/>'],
  ['mats', 'Materials', '<path d="M8 24c0-9 7-14 14-14s14 5 14 14zM18 24h8v12h-8z" stroke="currentColor" stroke-width="2.4" fill="none"/>'],
  ['food', 'Food', '<path d="M6 22h32c-1 9-8 14-16 14S7 31 6 22zM14 16c-2-3 2-5 0-8M22 15c-2-3 2-5 0-8M30 16c-2-3 2-5 0-8" stroke="currentColor" stroke-width="2.4" fill="none"/>'],
  ['key', 'Key Items', '<path d="M16 10a7 7 0 100 14 7 7 0 000-14zM22 19h16v5M33 19v6" stroke="currentColor" stroke-width="2.4" fill="none"/>'],
];
const IV = { open: false, tab: 'weapons', sel: 0, renderer: null, scene: null, cam: null, model: null, anim: null, rot: 0, drag: null };
let invPreviewDirty = true;
function invEntries(tab) {
  const I = INV();
  if (tab === 'weapons' || tab === 'bows' || tab === 'shields') return I[tab].map((it, i) => ({ id: it.id, it, idx: i, eq: I.eq[tab] === i, dur: it.dur / ITEMS[it.id].dur }));
  if (tab === 'mats') return Object.keys(I.mats).filter(k => I.mats[k] > 0).map(k => ({ id: k, n: I.mats[k] }));
  if (tab === 'food') return I.food.map(f => ({ id: 'food', food: f }));
  const k = [];
  if (HAS.glider) k.push({ key: 'glider', name: 'Windsail', desc: 'Elder Maren\'s old sailcloth. Press jump in mid-air to glide.' });
  if (G.satchel) k.push({ key: 'satchel', name: "Pip's Satchel", desc: 'Return it to Pip in Meadowrest.' });
  k.push({ key: 'shard', name: `Ember Shards ${G.shards}/4`, desc: 'Pieces of the old light. Gather all four to open the Ember Spire.', off: !G.shards });
  k.push({ key: 'lantern', name: `Festival Lanterns ${lanternCount()}/15`, desc: 'Bring word of them to Elder Maren.', off: !lanternCount() });
  k.push({ key: 'potion', name: `Red Tonic ×${G.potions}`, desc: 'Press 1 to restore 3 hearts.', off: !G.potions });
  k.push({ key: 'quiver', name: `Arrows ${G.arrows}/${G.maxArrows}`, desc: 'Buy more from Pip or find them in chests.' });
  return k;
}
function invCap(tab) { return MAX[tab] || 20; }
function openInventory(tab) {
  if (!G.started || G.dialog || G.cine || P.dead) return;
  IV.open = true; G.paused = true; inp.atk = inp.shield = false; if (P.aim) aimEnd(false);
  if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); }
  if (tab) IV.tab = tab; IV.sel = Math.min(IV.sel, Math.max(0, invEntries(IV.tab).length - 1));
  $('#invs').classList.remove('hidden'); invPreviewDirty = true; renderInv(); SFX.ui();
}
function closeInventory() { if (IV.ate) { IV.ate = false; heroOneShot('Eat', 1.7); } IV.open = false; $('#invs').classList.add('hidden'); G.paused = false; SFX.ui(); tryLock(true); }
function renderInv() {
  $('#invTabs').innerHTML = INV_TABS.map(([id, n, ic]) => `<button data-t="${id}" class="${id === IV.tab ? 'on' : ''}" title="${n}"><svg viewBox="0 0 44 44">${ic}</svg><span>${n}</span></button>`).join('');
  $$('#invTabs button').forEach(b => b.onclick = () => { IV.tab = b.dataset.t; IV.sel = 0; SFX.ui(); renderInv(); });
  const list = invEntries(IV.tab), cap = IV.tab === 'key' ? list.length : Math.max(invCap(IV.tab), Math.ceil((list.length + 1) / 5) * 5, 15);
  let h = '';
  for (let i = 0; i < cap; i++) {
    const e = list[i];
    if (!e) { h += `<div class="slot empty${IV.tab in MAX && i >= MAX[IV.tab] ? ' locked' : ''}"></div>`; continue; }
    const icon = e.key ? ICON[e.key] || '' : itemIcon(e.id, e.food);
    h += `<div class="slot${e.eq ? ' eq' : ''}${i === IV.sel ? ' sel' : ''}${e.off ? ' off' : ''}" data-i="${i}">${icon}${e.n > 1 ? `<b class="cnt">${e.n}</b>` : ''}${e.dur !== undefined ? `<i class="dur"><i style="width:${Math.max(4, e.dur * 100)}%;background:${e.dur < .25 ? '#e0483e' : e.dur < .5 ? '#f0c23a' : '#9be36b'}"></i></i>` : ''}${e.eq ? '<em></em>' : ''}</div>`;
  }
  $('#invGrid').innerHTML = h;
  $$('#invGrid .slot[data-i]').forEach(s => { s.onclick = () => { const i = +s.dataset.i; if (IV.sel === i) invUse(); else { IV.sel = i; SFX.talk(); renderInv(); } }; s.ondblclick = () => { IV.sel = +s.dataset.i; invUse(); }; });
  // info panel
  const e = list[IV.sel], info = $('#invInfo');
  if (!e) info.innerHTML = `<div class="in-empty">${IV.tab === 'food' ? 'Cook meals at a campfire or the hearthstone in Meadowrest.' : IV.tab === 'mats' ? 'Pick apples, herbs and mushrooms in the wild, and collect parts from defeated foes.' : 'Nothing here yet.'}</div>`;
  else {
    const d = e.key ? { name: e.name, desc: e.desc } : e.food ? { name: e.food.name, desc: e.food.desc } : ITEMS[e.id];
    let stats = '';
    if (d.cat === 'weapons') stats = `<div class="st"><span>Attack</span><b>${Math.round(d.p * 10)}</b></div><div class="st"><span>Durability</span><b>${e.it.dur}/${d.dur}</b></div>${d.heavy ? '<div class="tag">Two-handed</div>' : ''}${d.fast ? '<div class="tag">Fast</div>' : ''}`;
    if (d.cat === 'bows') stats = `<div class="st"><span>Attack</span><b>${Math.round(d.p * 10)}</b></div><div class="st"><span>Durability</span><b>${e.it.dur}/${d.dur}</b></div>${d.xbow ? '<div class="tag">Crossbow</div>' : ''}`;
    if (d.cat === 'shields') stats = `<div class="st"><span>Guard</span><b>${d.def * 10}</b></div><div class="st"><span>Durability</span><b>${e.it.dur}/${d.dur}</b></div>`;
    if (d.cat === 'mats') stats = `${d.heal ? `<div class="st"><span>Raw</span><b>+${d.heal / 4} ♥</b></div>` : ''}${d.buff ? `<div class="tag" style="--c:${BUFFS[d.buff].col}">${BUFFS[d.buff].name} ingredient</div>` : ''}${d.sell ? `<div class="st"><span>Sells for</span><b>${d.sell}</b></div>` : ''}`;
    if (e.food) stats = `<div class="st"><span>Hearts</span><b>${e.food.heal >= 999 ? 'Full' : '+' + (e.food.heal / 4)}</b></div>${e.food.buff ? `<div class="tag" style="--c:${BUFFS[e.food.buff].col}">${BUFFS[e.food.buff].name}</div>` : ''}${e.food.extra ? `<div class="tag" style="--c:#ffd23a">+${e.food.extra / 4} extra</div>` : ''}`;
    const acts = [];
    if (['weapons', 'bows', 'shields'].includes(IV.tab)) { acts.push(e.eq ? '<button class="ib" data-a="unequip">Unequip</button>' : '<button class="ib main" data-a="equip"><kbd>E</kbd> Equip</button>'); acts.push('<button class="ib" data-a="drop"><kbd>X</kbd> Drop</button>'); }
    if (IV.tab === 'mats') { if (d.heal) acts.push('<button class="ib main" data-a="eat"><kbd>E</kbd> Eat</button>'); acts.push('<button class="ib" data-a="drop"><kbd>X</kbd> Drop one</button>'); }
    if (IV.tab === 'food') { acts.push('<button class="ib main" data-a="eat"><kbd>E</kbd> Eat</button>'); acts.push('<button class="ib" data-a="drop"><kbd>X</kbd> Drop</button>'); }
    if (IV.tab === 'key' && e.key === 'potion' && G.potions) acts.push('<button class="ib main" data-a="potion"><kbd>E</kbd> Drink</button>');
    info.innerHTML = `<div class="in-ic">${e.key ? ICON[e.key] || '' : itemIcon(e.id, e.food)}</div><h3>${d.name}</h3><div class="stats">${stats}</div><p>${d.desc || ''}</p><div class="acts">${acts.join('')}</div>`;
    $$('#invInfo .ib').forEach(b => b.onclick = () => invAction(b.dataset.a));
  }
  // footer
  const atk = Math.round(weaponPower() * 10), def = eqDef('shields') ? eqDef('shields').def * 10 : 0;
  $('#invStats').innerHTML = `<span><svg viewBox="0 0 44 44"><path d="M30 6l4 4-16 16-4-1-1-4zM9 31l6 6" stroke="#efe6cf" stroke-width="2.4" fill="none"/></svg>${atk}</span><span><svg viewBox="0 0 44 44"><path d="M22 4l14 5v10c0 9-6 15-14 19C14 34 8 28 8 19V9z" stroke="#efe6cf" stroke-width="2.4" fill="none"/></svg>${def}</span><span class="gm">${ICON.gem}${G.gems}</span>`;
  $('#invTitle').textContent = INV_TABS.find(t => t[0] === IV.tab)[1] + (IV.tab in MAX ? ` · ${INV()[IV.tab].length}/${MAX[IV.tab]}` : '');
}
function invUse() { const list = invEntries(IV.tab), e = list[IV.sel]; if (!e) return; if (['weapons', 'bows', 'shields'].includes(IV.tab)) { if (e.eq) SFX.talk(); else invAction('equip'); } else if (IV.tab === 'mats' || IV.tab === 'food') invAction('eat'); else if (e.key === 'potion') invAction('potion'); }
function invAction(a) {
  const list = invEntries(IV.tab), e = list[IV.sel]; if (!e) return; const I = INV();
  if (a === 'equip') { I.eq[IV.tab] = e.idx; refreshEquipVisuals(); SFX.block(); }
  else if (a === 'unequip') { I.eq[IV.tab] = -1; refreshEquipVisuals(); SFX.ui(); }
  else if (a === 'drop') {
    const fx = P.pos.x + Math.sin(P.yaw) * 1.4, fz = P.pos.z + Math.cos(P.yaw) * 1.4;
    if (['weapons', 'bows', 'shields'].includes(IV.tab)) { const was = I.eq[IV.tab]; I[IV.tab].splice(e.idx, 1); if (was === e.idx) I.eq[IV.tab] = -1; else if (was > e.idx) I.eq[IV.tab]--; dropItem(e.id, fx, fz, undefined, e.it.dur); refreshEquipVisuals(); }
    else if (IV.tab === 'mats') { I.mats[e.id]--; if (!I.mats[e.id]) delete I.mats[e.id]; dropItem(e.id, fx, fz); }
    else if (IV.tab === 'food') I.food.splice(I.food.indexOf(e.food), 1);
    SFX.thunk(); IV.sel = Math.max(0, Math.min(IV.sel, invEntries(IV.tab).length - 1));
  }
  else if (a === 'eat') { if (P.hp >= P.maxHp + (G.extraHp || 0) && !(e.food && (e.food.buff || e.food.sta || e.food.extra))) { toast('Already at full health'); return; } eatItem(e.food ? 'food' : 'mat', e.food || e.id); IV.sel = Math.max(0, Math.min(IV.sel, invEntries(IV.tab).length - 1)); }
  else if (a === 'potion') { G.paused = false; drinkPotion(); G.paused = true; }
  renderInv(); hudHP = '';
}
function invKey(code) {
  const list = invEntries(IV.tab), cols = 5, n = Math.max(list.length, 1);
  const tabs = INV_TABS.map(t => t[0]), ti = tabs.indexOf(IV.tab);
  if (code === 'Escape' || code === 'Tab' || code === 'KeyI') { closeInventory(); return; }
  if (code === 'KeyQ' || code === 'PageUp') { IV.tab = tabs[(ti + tabs.length - 1) % tabs.length]; IV.sel = 0; SFX.ui(); }
  else if (code === 'KeyR' || code === 'PageDown') { IV.tab = tabs[(ti + 1) % tabs.length]; IV.sel = 0; SFX.ui(); }
  else if (/^Digit[1-6]$/.test(code)) { IV.tab = tabs[+code.slice(5) - 1]; IV.sel = 0; SFX.ui(); }
  else if (code === 'ArrowRight' || code === 'KeyD') { IV.sel = Math.min(n - 1, IV.sel + 1); SFX.talk(); }
  else if (code === 'ArrowLeft' || code === 'KeyA') { IV.sel = Math.max(0, IV.sel - 1); SFX.talk(); }
  else if (code === 'ArrowDown' || code === 'KeyS') { IV.sel = Math.min(n - 1, IV.sel + cols); SFX.talk(); }
  else if (code === 'ArrowUp' || code === 'KeyW') { IV.sel = Math.max(0, IV.sel - cols); SFX.talk(); }
  else if (code === 'KeyE' || code === 'Enter' || code === 'Space') { invUse(); return; }
  else if (code === 'KeyX' || code === 'Delete') { invAction('drop'); return; }
  else return;
  renderInv();
}
/* 3D hero preview */
function invPreview(dt) {
  if (!IV.open || !HV.on) return;
  const cv = $('#invHero'); const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (!IV.renderer) {
    try { IV.renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { return; }
    IV.scene = new THREE.Scene(); IV.cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
    IV.scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a3040, .9)); const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(2, 4, 3); IV.scene.add(dl); const rl = new THREE.DirectionalLight(0xffb060, .35); rl.position.set(-3, 2, -2); IV.scene.add(rl);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(.75, .85, .12, 32), new THREE.MeshToonMaterial({ color: 0x3a3228, gradientMap: gradTex })); ped.position.y = -.06; IV.scene.add(ped);
    cv.addEventListener('pointerdown', e => IV.drag = e.clientX); addEventListener('pointerup', () => IV.drag = null); cv.addEventListener('pointermove', e => { if (IV.drag !== null) { IV.rot += (e.clientX - IV.drag) * .012; IV.drag = e.clientX; } });
  }
  const cs = IV.renderer.getSize(new THREE.Vector2()); if (cs.x !== w || cs.y !== h) { IV.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); IV.renderer.setSize(w, h, false); IV.cam.aspect = w / h; IV.cam.updateProjectionMatrix(); }
  if (invPreviewDirty) {
    invPreviewDirty = false; if (IV.model) IV.scene.remove(IV.model);
    const hu = ASSET.human, m = hu ? buildHuman(HUMAN.hero) : cloneModel('hero'); if (hu) m.scale.setScalar(HUMAN_SCALE); else { m.scale.setScalar(.8); toonify(m); } IV.model = m; IV.scene.add(m);
    const hr = handBone(m, 'r'), hl = handBone(m, 'l'), wd = eqDef('weapons'), sd = eqDef('shields');
    if (wd && hr) hr.add(seatItem(itemModel(wd.model), 'weapon', m)); IV.shObj = null; if (sd && hl && !heavyWeapon()) { IV.shObj = seatItem(itemModel(sd.model), 'shield', m); hl.add(IV.shObj); }
    IV.anim = new Animator(m, hu ? humanLib() : ASSET.clips); IV.anim.play(heavyWeapon() ? '2H_Melee_Idle' : 'Idle');
  }
  IV.rot += IV.drag === null ? dt * .3 : 0; IV.model.rotation.y = IV.rot; IV.anim.update(dt);
  if (IV.shObj && IV.model.userData.bones) { IV.model.updateMatrixWorld(true); IV.model.getWorldQuaternion(_hvq1); _hvq1.multiply(_hvShQ); IV.shObj.parent.getWorldQuaternion(_hvq2); IV.shObj.quaternion.copy(_hvq2.invert().multiply(_hvq1)); }
  IV.cam.position.set(0, 1.25, 4.6); IV.cam.lookAt(0, .85, 0);
  IV.renderer.render(IV.scene, IV.cam);
}

/* ---------- cooking ---------- */
const CK = { open: false, pot: [] };
function openCooking() {
  if (!G.started || G.dialog) return; CK.open = true; CK.pot = []; G.paused = true;
  if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); }
  $('#cook').classList.remove('hidden'); $('#cookRes').innerHTML = ''; renderCook(); SFX.ui();
}
function closeCooking() { CK.open = false; $('#cook').classList.add('hidden'); G.paused = false; tryLock(true); }
function renderCook() {
  const I = INV(), avail = Object.keys(I.mats).filter(k => I.mats[k] > 0);
  const left = id => I.mats[id] - CK.pot.filter(x => x === id).length;
  $('#cookMats').innerHTML = avail.length ? avail.map(id => `<div class="slot${left(id) <= 0 ? ' off' : ''}" data-id="${id}" title="${ITEMS[id].name}">${itemIcon(id)}<b class="cnt">${left(id)}</b></div>`).join('') : '<div class="in-empty">You have no ingredients. Pick apples, herbs and mushrooms out in the wild.</div>';
  $$('#cookMats .slot').forEach(s => s.onclick = () => { const id = s.dataset.id; if (CK.pot.length >= 5 || left(id) <= 0) return; CK.pot.push(id); SFX.talk(); renderCook(); });
  let pot = ''; for (let i = 0; i < 5; i++) pot += CK.pot[i] ? `<div class="slot" data-k="${i}">${itemIcon(CK.pot[i])}</div>` : '<div class="slot empty"></div>';
  $('#cookPot').innerHTML = pot;
  $$('#cookPot .slot[data-k]').forEach(s => s.onclick = () => { CK.pot.splice(+s.dataset.k, 1); renderCook(); });
  const prev = cookDish(CK.pot);
  $('#cookPrev').textContent = CK.pot.length ? 'Ingredients: ' + CK.pot.map(id => ITEMS[id].name).join(', ') : 'Choose up to five ingredients.';
  $('#cookGo').disabled = !CK.pot.length;
}
async function doCook() {
  if (!CK.pot.length) return; const dish = cookDish(CK.pot); const I = INV();
  CK.pot.forEach(id => { I.mats[id]--; if (!I.mats[id]) delete I.mats[id]; });
  CK.pot = []; $('#cookGo').disabled = true;
  const r = $('#cookRes'); r.innerHTML = '<div class="bubble"></div><div class="cooking">Cooking…</div>';
  for (let i = 0; i < 6; i++) { tone(180 + Math.random() * 80, .2, 'triangle', .05, i * .25); noiseB(.2, .05, 600, 1, 'bandpass', i * .25); }
  await wait(1600);
  I.food.push(dish); SFX.chest(); if (!dish.dubious) SFX.get();
  r.innerHTML = `<div class="dish">${itemIcon('food', dish)}<div><h3>${dish.name}</h3><p>${dish.desc}</p></div></div>`;
  renderCook(); saveGame();
}
