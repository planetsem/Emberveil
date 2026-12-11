/* =====================================================================
   Admin menu: Menu -> System -> Admin. Needs a password (only its hash
   lives here). Cheats, give items, time, weather and teleports.
   Unlocking lasts until the page reloads; nothing extra is saved.
   ===================================================================== */
const ADMIN = { ok: false, god: false, sta: false, onehit: false, fly: false, H: '13fuwhnhn3r' };
function adminHash(s, seed = 1510) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

// hooks: wrap the existing global functions (all one script, so reassigning works everywhere)
{
  const _hurt = hurtHero; hurtHero = function (...a) { if (ADMIN.god) return false; return _hurt(...a); };
  const _hit = hitEnemy; hitEnemy = function (e, dmg, ...r) { return _hit(e, ADMIN.onehit && !e.boss ? 999 : ADMIN.onehit ? dmg * 4 : dmg, ...r); };
  const _uh = updateHero; updateHero = function (dt) {
    _uh(dt);
    if (ADMIN.god && !P.dead) P.hp = P.maxHp;
    if (ADMIN.sta) { P.sta = P.maxSta; P.exhausted = false; }
    if (ADMIN.fly && keys.Space && !G.cine && !G.paused && !P.planet && !P.dead) { P.vel.y = 14; P.onGround = false; P.gliding = false; P.swim = false; }
  };
}

function adminPanel(B) {
  if (!ADMIN.ok) {
    B.innerHTML = `<div class="qcard" style="max-width:360px;margin:40px auto;text-align:center"><h3>Admin</h3><p style="opacity:.75">Enter the password</p>
      <input id="admPw" type="password" autocomplete="off" style="width:90%;padding:10px;margin:8px 0 12px;font:600 16px 'Alegreya Sans',sans-serif;border-radius:8px;border:1px solid #c9b78a;background:#1d1a14;color:#efe6cf;text-align:center">
      <div style="display:flex;gap:10px;justify-content:center"><button class="mbtn main" id="admGo">Unlock</button><button class="mbtn" id="admBack">Back</button></div><p id="admMsg" style="color:#e76f51;min-height:1.2em"></p></div>`;
    const pw = $('#admPw'), go = () => {
      if (adminHash(pw.value) === ADMIN.H) { ADMIN.ok = true; SFX.reveal(); adminPanel(B); }
      else { $('#admMsg').textContent = 'Wrong password'; pw.value = ''; SFX.hurt(); }
    };
    pw.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') pw.blur(); };
    pw.onkeyup = e => e.stopPropagation();
    $('#admGo').onclick = go; $('#admBack').onclick = () => renderMenu();
    setTimeout(() => pw.focus(), 50);
    return;
  }
  const tg = (id, label) => `<button class="mbtn adm${ADMIN[id] ? ' on' : ''}" data-t="${id}">${label}: ${ADMIN[id] ? 'ON' : 'off'}</button>`;
  const bt = (id, label) => `<button class="mbtn adm" data-a="${id}">${label}</button>`;
  const places = adminPlaces();
  B.innerHTML = `<div class="admp">
    <div class="sh">Cheats</div><div class="admg">${tg('god', 'God mode')}${tg('sta', 'Endless stamina')}${tg('onehit', 'One-hit kills')}${tg('fly', 'Fly (hold Space)')}</div>
    <div class="sh">Give</div><div class="admg">${bt('heal', 'Full health')}${bt('gems', '+1000 gems')}${bt('arrows', 'Full arrows')}${bt('potions', '+5 potions')}${bt('repair', 'Repair all gear')}${bt('heart', '+1 heart')}${bt('unlock', 'Unlock everything')}${bt('map', 'Reveal the map')}</div>
    <div class="sh">World</div><div class="admg">${bt('morning', 'Morning')}${bt('noon', 'Noon')}${bt('evening', 'Evening')}${bt('night', 'Night')}${bt('rain', 'Rain')}${bt('clear', 'Clear sky')}${bt('kill', 'Defeat foes nearby')}</div>
    <div class="sh">Cutscenes</div><div class="admg">${CINE_LIST.map((c, i) => `<button class="mbtn adm" data-c="${i}">${c.n}</button>`).join('')}</div>
    <div class="sh">Teleport</div><div class="admg">${places.map((p, i) => `<button class="mbtn adm" data-p="${i}">${p.n}</button>`).join('')}</div>
    <div style="text-align:center;margin:14px 0"><button class="mbtn" id="admLock">Lock admin</button></div></div>`;
  B.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; ADMIN[k] = !ADMIN[k]; SFX.ui(); adminPanel(B); });
  B.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { adminAct(b.dataset.a); SFX.ui(); });
  B.querySelectorAll('[data-p]').forEach(b => b.onclick = () => places[+b.dataset.p].go());
  B.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { SFX.ui(); cineTest(+b.dataset.c); });
  $('#admLock').onclick = () => { ADMIN.ok = false; Object.assign(ADMIN, { god: false, sta: false, onehit: false, fly: false }); renderMenu(); };
}

function adminAct(a) {
  const setH = h => { G.clock = h; toast('Time set'); };
  switch (a) {
    case 'heal': P.hp = P.maxHp; P.sta = P.maxSta; P.exhausted = false; toast('Fully healed'); break;
    case 'gems': G.gems += 1000; toast('+1000 gems'); break;
    case 'arrows': G.arrows = G.maxArrows; toast('Quiver filled'); break;
    case 'potions': G.potions = (G.potions || 0) + 5; toast('+5 potions'); break;
    case 'heart': P.maxHp += 4; P.hp = P.maxHp; toast('+1 heart'); break;
    case 'repair': if (G.inv) ['weapons', 'shields', 'bows'].forEach(c => (G.inv[c] || []).forEach(x => { if (ITEMS[x.id]) x.dur = ITEMS[x.id].dur; })); toast('All gear repaired'); break;
    case 'unlock': unlockAll(); break;
    case 'map': revealFog(0, 0, 2000, true); G.known.isle = true; toast('Map revealed'); break;
    case 'morning': setH(7); break; case 'noon': setH(12); break; case 'evening': setH(18.6); break; case 'night': setH(23); break;
    case 'rain': WX.target = 1; WX.rain = 1; WX.next = 600; toast('Rain'); break;
    case 'clear': WX.target = 0; WX.rain = 0; WX.next = 900; toast('Clear sky'); break;
    case 'kill': { let n = 0; for (const e of ENEMIES) if (e.alive && !e.boss && Math.hypot(e.x - P.pos.x, e.z - P.pos.z) < 45) { killEnemy(e); n++; } toast(n ? `${n} foes defeated` : 'No foes nearby'); break; }
  }
}

function adminPlaces() {
  const ft = (n, x, z) => ({ n, go: () => fastTravel({ x, z, n }) });
  const L = [{ n: 'Meadowrest', go: () => fastTravel({ x: VILLAGE.x, z: VILLAGE.z, n: 'Meadowrest', id: 'village' }) }];
  TOWERS.forEach(t => L.push(ft(t.name, t.x, t.z)));
  SHRINES.forEach(s => L.push({ n: s.name, go: () => fastTravel({ x: s.x, z: s.z, n: s.name, id: s.id }) }));
  L.push(ft('The Fallen Warden', COLOSSUS.x - 14, COLOSSUS.z));
  L.push(ft('Gull\'s Rest (wreck)', WRECK.x, WRECK.z));
  SKY_ISLES.forEach((s, i) => L.push({ n: 'Drifting Isle ' + (i + 1), go: () => { closeMenu(); leavePlanet(); teleport(s.x, s.z); P.pos.y = s.top + 1.5; P.vel.set(0, 0, 0); banner('Drifting Isle', '', 2); } }));
  L.push({ n: 'Starfall Isle', go: () => fastTravel({ x: ISLE.x - 8, z: ISLE.z, n: 'Starfall Isle', id: 'isle' }) });
  L.push({ n: 'Starwell Orrery', go: async () => { await fastTravel({ x: ISLE.x - 8, z: ISLE.z, n: 'Starfall Isle', id: 'isle' }); rideStar(true); } });
  return L;
}
