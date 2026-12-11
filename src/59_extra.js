
/* =====================================================================
   v1.11: feats (achievements), difficulty, photo mode, Hollow captains.
   Hooks wrap existing global functions, like the admin menu does.
   Save: G.ach and G.captains (new fields only).
   ===================================================================== */
if (!G.ach) G.ach = {}; if (!G.captains) G.captains = {};
if (!cfg.diff) cfg.diff = 'normal';

/* ---------- feats ---------- */
const FEATS = [
  { id: 'kill1', n: 'First Blood', d: 'Defeat your first foe', t: () => G.stats.kills >= 1 },
  { id: 'kill50', n: 'Warden of the Wilds', d: 'Defeat 50 foes', t: () => G.stats.kills >= 50 },
  { id: 'kill150', n: 'Hollow Bane', d: 'Defeat 150 foes', t: () => G.stats.kills >= 150 },
  { id: 'sneak', n: 'Quiet Steps', d: 'Land a sneak attack on a foe that has not seen you' },
  { id: 'parry', n: 'Perfect Guard', d: 'Block a blow at the very last moment' },
  { id: 'flurry', n: 'Flurry Rush', d: 'Dodge an attack at the last moment' },
  { id: 'elite', n: 'Gold Standard', d: 'Defeat an elite foe' },
  { id: 'cap1', n: 'Captain Down', d: 'Defeat one of the Hollow captains' },
  { id: 'cap3', n: 'Broken Ranks', d: 'Defeat all three Hollow captains', t: () => CAPTAINS.every(c => G.captains[c.id]) },
  { id: 'tower1', n: 'A Higher View', d: 'Wake a watchtower', t: () => Object.keys(G.towers).length >= 1 },
  { id: 'towers', n: 'Cartographer', d: 'Wake every watchtower', t: () => TOWERS.every(t => G.towers[t.id]) },
  { id: 'shard1', n: 'Spark of Hope', d: 'Claim an Ember Shard', t: () => G.shards >= 1 },
  { id: 'shards', n: 'Four Lights', d: 'Claim all four Ember Shards', t: () => G.shards >= 4 },
  { id: 'warden', n: 'Ember Rekindled', d: 'Defeat the Hollow Warden', t: () => G.bossDone },
  { id: 'flawless', n: 'Untouchable', d: 'Defeat the Hollow Warden without being hit' },
  { id: 'crash', n: 'Mind the Wall', d: 'Make the Warden crash into the barrier' },
  { id: 'hardwarden', n: 'Ember Forged', d: 'Defeat the Hollow Warden on Hard' },
  { id: 'glider', n: 'Wind Under Wings', d: 'Get the Windsail', t: () => HAS.glider },
  { id: 'chest10', n: 'Treasure Hunter', d: 'Open 10 chests', t: () => Object.keys(G.chests).length >= 10 },
  { id: 'chests', n: 'Nothing Left Behind', d: 'Open every chest', t: () => Object.keys(G.chests).length >= CHESTS.length },
  { id: 'lanterns', n: 'Festival Lights', d: 'Find all 15 festival lanterns', t: () => lanternCount() >= 15 },
  { id: 'rich', n: 'Deep Pockets', d: 'Carry 500 gems at once', t: () => G.gems >= 500 },
  { id: 'pearls', n: 'Pearl Diver', d: 'Find all ten pearls at Coralhollow', t: () => Object.keys(G.pearls || {}).length >= 10 },
  { id: 'orrery', n: 'Among the Stars', d: 'Ride the starlight to the Orrery', t: () => (G.orrery || 0) >= 1 },
  { id: 'photo', n: 'Picture Perfect', d: 'Take a photo in photo mode' },
];
const _achQ = [];
function achv(id) {
  if (!G.started || G.ach[id]) return; const f = FEATS.find(f => f.id === id); if (!f) return;
  G.ach[id] = Date.now(); _achQ.push(f); if (_achQ.length === 1) achShow();
}
async function achShow() {
  while (_achQ.length) {
    const f = _achQ[0], el = $('#achpop'); el.querySelector('b').textContent = f.n; el.querySelector('small').textContent = f.d;
    el.classList.add('on'); SFX.reveal(); await wait(3600); el.classList.remove('on'); await wait(500); _achQ.shift();
  }
}
let _achT = 0;
let _achInit = false;
function achTick(dt) { if (!G.started) return; _achT -= dt; if (_achT > 0) return; _achT = 1;
  // feats already earned in an older save are filled in quietly the first time, without a stack of pop-ups
  for (const f of FEATS) if (f.t && !G.ach[f.id]) { try { if (f.t()) { if (_achInit) achv(f.id); else G.ach[f.id] = Date.now(); } } catch (e) { } }
  _achInit = true; }
function renderFeats(B) {
  const n = FEATS.filter(f => G.ach[f.id]).length;
  B.innerHTML = `<p style="text-align:center;margin:4px 0 14px;font:700 18px 'Alegreya SC'">${n} / ${FEATS.length} feats</p><div class="feats">${FEATS.map(f => `<div class="feat ${G.ach[f.id] ? 'on' : ''}"><i>${G.ach[f.id] ? '&#10022;' : '&#10023;'}</i><div><b>${f.n}</b><small>${f.d}</small></div></div>`).join('')}</div>`;
}

/* ---------- difficulty ---------- */
const DIFF = { story: { hurt: .5, hp: .75, boss: .7, n: 'Story' }, normal: { hurt: 1, hp: 1, boss: 1, n: 'Normal' }, hard: { hurt: 1.5, hp: 1.4, boss: 1.35, n: 'Hard' } };
const diffK = () => DIFF[cfg.diff] || DIFF.normal;

/* ---------- hooks ---------- */
{
  const _hurt = hurtHero; hurtHero = function (q, sx, sz, o = {}) {
    const k = diffK().hurt; if (k !== 1) q = Math.max(1, k < 1 ? Math.floor(q * k) : Math.ceil(q * k));
    const r = _hurt(q, sx, sz, o);
    if (r === 'parry') achv('parry');
    if (r === true || (r && r !== 'parry' && r !== 'block')) { if (BOSS && BOSS.alive) G.wardenHit = true; }
    return r;
  };
  const _hit = hitEnemy; hitEnemy = function (e, dmg, nx, nz, kind) {
    const sneak = e && e.alive && !e.boss && e.state === 'idle' && kind !== 'reflect', hp0 = e && e.hp;
    const r = _hit(e, dmg, nx, nz, kind); if (sneak && e.hp < hp0) achv('sneak'); return r;
  };
  const _pd = perfectDodge; perfectDodge = function (e) { const was = G.flurry; _pd(e); if (G.flurry > 0 && !(was > 0)) achv('flurry'); };
  const _kill = killEnemy; killEnemy = function (e, silent) {
    _kill(e, silent); if (silent) return;
    if (e.elite) achv('elite');
    if (e.captain) { G.captains[e.captain.id] = 1; e.respawnT = -1; achv('cap1'); captainDown(e); saveGame(); }
  };
  const _sp = spawnEnemy; spawnEnemy = function (type, x, z, o = {}) {
    const e = _sp(type, x, z, o), k = diffK().hp; if (k !== 1 && !o.captain) { e.maxHp = e.hp = Math.max(1, Math.round(e.maxHp * k * 2) / 2); } return e;
  };
  const _sb = spawnBoss; spawnBoss = function () { const e = _sb(); const k = diffK().boss; e.maxHp = e.hp = Math.round(e.maxHp * k); G.wardenHit = false; updateBossBar(); return e; };
  const _bs = bossStagger; bossStagger = function (e, msg) { _bs(e, msg); if (e.state === 'stunned' && /crashed/.test(msg || '') || e.crashes > 0) achv('crash'); };
  const _bd = onBossDefeated; onBossDefeated = async function () { if (!G.wardenHit) achv('flawless'); if (cfg.diff === 'hard') achv('hardwarden'); return _bd(); };
  const _aws = applyWorldState; applyWorldState = function () { _aws(); captainsApply(); };
}

/* ---------- Hollow captains: three named elites roaming the wilds ---------- */
const CAPTAINS = [
  { id: 'morrow', type: 'brute', n: 'Morrow the Gravecleaver', t: 'Hollow captain of Thornwood', at: [-300, 150], hp: 70, loot: 'axe_great' },
  { id: 'sable', type: 'archer', n: 'Sable, the Hollow Eye', t: 'Hollow captain of the Windward Hills', at: [-250, -180], hp: 26, loot: 'xbow_light' },
  { id: 'brannoc', type: 'grub', n: 'Brannoc of the Iron Oath', t: 'Hollow captain of the Sunken Ruins', at: [300, 300], hp: 42, loot: 'shield_barb' },
];
function capSpot(x0, z0) { // nearest dry, fairly flat ground, away from shrines
  for (let r = 0; r < 120; r += 6) for (let a = 0; a < TAU; a += .5) {
    const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, h = groundH(x, z);
    if (h < 2 || Math.abs(groundH(x + 3, z) - h) + Math.abs(groundH(x, z + 3) - h) > 2.2) continue;
    if (SHRINES.some(s => Math.hypot(s.x - x, s.z - z) < 45) || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 120) continue;
    return [x, z];
  }
  return [x0, z0];
}
CAPTAINS.forEach(c => {
  const [x, z] = capSpot(...c.at); c.x = x; c.z = z;
  const e = spawnEnemy(c.type, x, z, { noElite: true, captain: c });
  makeElite(e); e.maxHp = e.hp = Math.round(c.hp * diffK().hp); e.bs *= 1.25; e.g.scale.setScalar(e.bs); e.r *= 1.2; e.alertBoost = 1.25; c.e = e;
});
function captainsApply() { for (const c of CAPTAINS) if (G.captains[c.id] && c.e && c.e.alive) { killEnemy(c.e, true); c.e.respawnT = -1; } }
function captainDown(e) {
  const c = e.captain; banner(c.n + ' falls', 'Hollow captain defeated', 3);
  for (let i = 0; i < 3; i++) dropPickup(e.x, e.y + 1, e.z, 'gem', 20);
  if (ITEMS[c.loot]) dropItem(c.loot, e.x + 1, e.z + 1);
  $('#bossbar').classList.add('hidden'); CAPHUD.cur = null;
}
const CAPHUD = { cur: null };
function captainTick() {
  if (BOSS && BOSS.alive) return;
  let show = null;
  for (const c of CAPTAINS) { const e = c.e; if (!e || !e.alive || G.captains[c.id]) continue;
    const d = Math.hypot(P.pos.x - e.x, P.pos.z - e.z); if (d < 38 && !['idle', 'return'].includes(e.state)) { show = c; if (!c.seen) { c.seen = true; banner(c.n, c.t, 3); } } }
  const bb = $('#bossbar');
  if (show) { if (CAPHUD.cur !== show) { CAPHUD.cur = show; bb.querySelector('.n').textContent = show.n; bb.classList.add('cap'); bb.classList.remove('hidden'); }
    const w = (show.e.hp / show.e.maxHp * 100) + '%'; bb.querySelector('.b i').style.width = w; bb.querySelector('.b em').style.width = w; }
  else if (CAPHUD.cur) { CAPHUD.cur = null; bb.classList.add('hidden'); bb.classList.remove('cap'); bb.querySelector('.n').textContent = 'The Hollow Warden'; }
}

/* ---------- photo mode ---------- */
const PHOTO = { on: false, x: 0, y: 0, z: 0, d: 5, fov: 60, filt: 'none', ui: true, keepClock: 0, fov0: 60 };
const PFILT = { none: null, warm: { sat: 1.3, warm: 1.1, vig: .45 }, cold: { sat: .95, warm: -1.1, vig: .4 }, vivid: { sat: 1.6, warm: .2, vig: .3 }, noir: { sat: 0, warm: 0, vig: .7 }, dream: { sat: .9, warm: .5, vig: .2 } };
function photoStart() {
  if (!G.started || P.dead || G.cine || CINE.on) return;
  $('#menu').classList.add('hidden'); G.paused = true; PHOTO.on = true; PHOTO.ui = true;
  PHOTO.x = P.pos.x; PHOTO.y = P.pos.y + 1.4; PHOTO.z = P.pos.z; PHOTO.d = CAM.d; PHOTO.fov0 = camera.fov; PHOTO.fov = camera.fov;
  if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); }
  G.cine = true; document.body.classList.add('photo'); $('#photo').classList.remove('hidden'); photoUI();
  G.cineCam = dt => {
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 16 : 6) * dt, fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw);
    if (keys.KeyW) { PHOTO.x += fx * sp; PHOTO.z += fz * sp; } if (keys.KeyS) { PHOTO.x -= fx * sp; PHOTO.z -= fz * sp; }
    if (keys.KeyA) { PHOTO.x += fz * sp; PHOTO.z -= fx * sp; } if (keys.KeyD) { PHOTO.x -= fz * sp; PHOTO.z += fx * sp; }
    if (keys.KeyE) PHOTO.y += sp; if (keys.KeyQ) PHOTO.y -= sp;
    const dh = Math.hypot(PHOTO.x - P.pos.x, PHOTO.z - P.pos.z); if (dh > 60) { PHOTO.x = P.pos.x + (PHOTO.x - P.pos.x) / dh * 60; PHOTO.z = P.pos.z + (PHOTO.z - P.pos.z) / dh * 60; }
    PHOTO.y = clamp(PHOTO.y, getFloor(PHOTO.x, PHOTO.z) + .3, P.pos.y + 40);
    const cp = Math.cos(CAM.pitch), d = CAM.d;
    let cx = PHOTO.x + Math.sin(CAM.yaw) * cp * d, cy = PHOTO.y + Math.sin(CAM.pitch) * d, cz = PHOTO.z + Math.cos(CAM.yaw) * cp * d;
    cy = Math.max(cy, getFloor(cx, cz) + .25);
    camera.position.set(cx, cy, cz); camera.lookAt(PHOTO.x, PHOTO.y, PHOTO.z);
    if (Math.abs(camera.fov - PHOTO.fov) > .01) { camera.fov = PHOTO.fov; camera.updateProjectionMatrix(); }
  };
}
{ // the sky update sets the colour grade every frame, so the photo filter goes on after it
  const _us = updateSky; updateSky = function (dt) { const r = _us(dt); const f = PHOTO.on && PFILT[PHOTO.filt]; if (f && gradePass) { gradePass.uniforms.sat.value = f.sat; gradePass.uniforms.warm.value = f.warm; gradePass.uniforms.vig.value = f.vig; } return r; };
}
function photoEnd() {
  if (!PHOTO.on) return; PHOTO.on = false; G.cine = false; G.cineCam = null; G.paused = false;
  camera.fov = PHOTO.fov0; camera.updateProjectionMatrix(); if (gradePass) gradePass.uniforms.vig.value = .38;
  document.body.classList.remove('photo'); $('#photo').classList.add('hidden'); tryLock(true);
}
function photoUI() {
  const p = $('#photo'), fl = Object.keys(PFILT);
  p.innerHTML = `<div class="ph"><b>Photo mode</b><small>Drag to look · WASD move · Q/E down/up · wheel zoom · H hide · Enter snap · Esc leave</small>
    <label>Field of view <input type="range" id="phFov" min="20" max="100" step="1" value="${Math.round(PHOTO.fov)}"></label>
    <label>Time of day <input type="range" id="phTime" min="0" max="23.9" step=".1" value="${G.clock.toFixed(1)}"></label>
    <div class="phf">${fl.map(f => `<button data-f="${f}" class="${PHOTO.filt === f ? 'on' : ''}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
    <div class="phf"><button id="phSnap" class="main">Take photo</button><button id="phHide">Hide hero: ${hero.visible ? 'off' : 'on'}</button><button id="phExit">Leave</button></div></div>`;
  const stop = e => e.stopPropagation();
  p.querySelectorAll('input').forEach(i => { i.onkeydown = stop; });
  $('#phFov').oninput = e => PHOTO.fov = +e.target.value;
  $('#phTime').oninput = e => { G.clock = +e.target.value; };
  p.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { PHOTO.filt = b.dataset.f; if (gradePass && PHOTO.filt === 'none') gradePass.uniforms.vig.value = .38; photoUI(); });
  $('#phSnap').onclick = photoSnap; $('#phExit').onclick = photoEnd;
  $('#phHide').onclick = () => { hero.visible = !hero.visible; photoUI(); };
}
async function photoSnap() {
  const p = $('#photo'); p.classList.add('hidden'); await wait(60);
  if (G.cineCam) G.cineCam(0); if (composer) composer.render(); else renderer.render(scene, camera);
  renderer.domElement.toBlob(b => {
    if (b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `emberveil-${Date.now()}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    SFX.reveal(); toast('Photo saved'); achv('photo'); if (PHOTO.ui) p.classList.remove('hidden');
  }, 'image/png');
  const fl = $('#fade'); fl.style.background = '#fff'; fl.classList.add('on'); setTimeout(() => { fl.classList.remove('on'); setTimeout(() => fl.style.background = '', 400); }, 90);
}
addEventListener('keydown', e => {
  if (!PHOTO.on) { if (e.code === 'F2' && G.started && !G.paused && !G.dialog) { e.preventDefault(); photoStart(); } return; }
  if (e.code === 'Escape' || e.code === 'F2') { e.preventDefault(); e.stopImmediatePropagation(); if (!hero.visible) hero.visible = true; photoEnd(); }
  else if (e.code === 'KeyH') { PHOTO.ui = !PHOTO.ui; $('#photo').classList.toggle('hidden', !PHOTO.ui); }
  else if (e.code === 'Enter') { e.preventDefault(); photoSnap(); }
}, true);
