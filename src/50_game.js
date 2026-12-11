/* =========================================================
   GAME: state, world objects, quests, trials, UI, save, loop
   ========================================================= */
const SAVE = 'emberveil_save_v1';
const PATCH_NOTES = [
  { v: '1.11', d: '2026-12-11', n: ['Feats: 25 achievements to earn, from your first sneak attack to beating the Warden without being hit or on Hard. A banner pops up when you earn one, and a new Feats tab in the menu shows them all. Feats you already earned in an older save are filled in quietly', 'Three Hollow captains now roam the wilds: Morrow the Gravecleaver in Thornwood, Sable the Hollow Eye in the Windward Hills (who fires three bolts at once) and Brannoc of the Iron Oath in the Sunken Ruins. Each is a huge elite with its own health bar, drops 60 gems and a prize weapon or shield, and stays defeated. Track them in the Quests tab', 'Difficulty setting under Settings, Gameplay: Story (half damage, weaker foes), Normal or Hard (more damage, tougher foes and Warden)', 'Damage numbers can be switched off under Settings, Gameplay', 'Photo mode: press F2 or use Menu, System. Fly the camera freely, change the field of view and the time of day, pick a filter (warm, cold, vivid, noir, dream), hide the hero, and save a picture with Enter'] },
  { v: '1.10', d: '2026-12-11', n: ['Smarter foes: they take turns, so when two are already swinging the rest circle you and wait for an opening', 'Hollow with shields raise their guard against blows from the front and answer with a quick counter. Hit them from the side, after their swing, or break the guard with a spin attack or a flurry rush', 'Sword Hollow sometimes follow up with a second, faster swing; brutes charge at you from a distance (a lane on the ground warns you) and are dazed if they hit a wall; archers jump back when you get close and keep moving while they reload; wisps spit fire', 'Elite foes: about one in nine camp foes is an elite with a golden glow and a gold health bar. They are tougher, faster and hit harder, but drop 20 gems, arrows and often a weapon', 'Damage numbers above every hit, in red on yourself. Hitting a foe that has not noticed you is a sneak attack for double damage, and a foe reeling from your parry takes 1.5x', 'Glowing warnings on the ground before every heavy attack', 'The Hollow Warden fight is rebuilt in three phases (marked on its health bar) with a stagger meter below the bar. New moves: a leap onto where you are heading, a charge across the arena that makes it crash into the barrier if you dodge it (and leaves it stunned), sweep combos, a wider fire fan and, in the last phase, a rain of embers. Each phase begins with a roar that pushes you back, and in phase three its blade burns', 'More cutscenes: the opening, a tower waking up, each Ember Shard flying to the Spire, the barrier faltering once you hold all four shards, the Warden waking, its phase changes and the Ember burning again after the fight. Press Esc or Enter to skip, hold Space to speed up', 'Admin menu: a new Cutscenes section plays any cutscene again so you can test it, and takes you back to where you stood'] },
  { v: '1.9', d: '2026-12-11', n: ['Smoother: trees now switch between the detailed and the light model one by one by distance instead of per 100 m block, so forests and villages draw up to 70% fewer triangles and about a third fewer draw calls', 'Bare dead trees and distant boulders use their light model sooner; you will not see the difference, your graphics card will', 'Shadows update every other frame on Low, Medium and High (Ultra keeps every frame), and the shadow area now moves in whole texels, so shadow edges no longer crawl while you walk', 'Villagers far away are no longer drawn', 'New atmosphere: the haze glows warm toward the sun, morning mist settles in the low ground and over water, and cloud shadows drift across the land on clear days', 'High and Ultra render in HDR before the colour grade, so bright sunlit surfaces and the sky keep their detail instead of clipping to white', 'Leaves look much better: the cut-out edges are soft with anti-aliasing on, and the leaf textures no longer fade to grey-black at a distance (no more black speckles on the red and autumn trees)'] },
  { v: '1.8', d: '2026-12-08', n: ['You can dive now: while swimming, hold F (or the roll button) to swim down and hold Space (or jump) to swim up. Watch the new breath meter, and surface before it runs out', 'Coralhollow, a coral reef off the east coast: clear lagoon water, swaying kelp forests, schools of fish that scatter when you swim close, and mantas gliding overhead', 'A sunken temple on the edge of the reef\'s drop-off, lit by a glowing orb, with a chest waiting inside', 'Ten giant clams hide pearls around the reef. Each pearl is worth gems, and finding all ten earns the Tidecaller Charm: twice the breath and faster swimming', 'The underwater look: blue-green haze, dancing light on the seabed, light shafts from the surface, drifting motes, rising bubbles and muffled music', 'Around the Orrery: an asteroid belt with glowing crystals, comets with dust and ion tails, and a star whale with her calf, swimming slow circles and singing', 'Northern lights on clear nights over the valley'] },
  { v: '1.7', d: '2026-12-07', n: ['A brand-new soundtrack: nine pieces composed for Emberveil around one shared theme, now played by real recorded orchestra players (strings, horns, trumpet, trombone, tuba, flute, oboe, clarinet, harp, timpani and percussion) instead of synth sounds', 'New music for the title screen and for the Starwell Orrery and the worlds in space', 'Battle and boss music rebuilt with a driving string ostinato, brass and orchestral drums', 'A new night theme on harp and solo violin, and a new, more mysterious shrine theme', 'Music no longer gets an extra layer of echo in game, so it sounds clearer, and the old synth tune no longer plays while a track is still loading', 'Escape now closes the inventory and the cooking screen'] },
  { v: '1.6', d: '2026-12-07', n: ['New admin menu under Menu, System, Admin, behind a password: god mode, endless stamina, one-hit kills, flying, give gems, arrows, potions and hearts, repair gear, reveal the map, set the time and weather, and teleport anywhere including the Drifting Isles and the Orrery', 'The old Unlock everything button now lives inside the admin menu'] },
  { v: '1.5', d: '2026-12-07', n: ['New wonders in the world: four Drifting Isles float high above the land, each with a waterfall, a chest and an updraft that lifts your Windsail up to them', 'The Fallen Warden, a giant stone colossus half-buried in the hills, can be climbed for its treasure, and a shipwreck lies on the beach at Gull\'s Rest', 'Wildlife: flocks of birds wheel overhead, fish leap from the water and deer herds graze and bolt when you come too close', 'Quality of life: hold Space (or touch the screen) to fast-forward cutscenes; click anywhere on the map to set your own marker, shown as a beam of light and on the minimap; new field-of-view setting', 'Swimming: faster, smoother strokes, you float higher in the water, stamina only drains when you sprint, and you step or climb straight out onto the shore', 'Bow: arrows now fly exactly to the crosshair, with left click to fire while aiming', 'Fixed: the Heartlight cutscene after returning with a Star Shard could stop the game'] },
  { v: '1.4', d: '2026-12-07', n: ['Launch stars: get pulled in, charge up and blast across the sky in a new cinematic, with speed lines and a shockwave', 'Three small worlds to visit from the Orrery, each one walkable all the way around; find their Star Shards and meet Sela, the Star-Keeper', 'Starfall Isle is now on the map and you can fast travel there; the Orrery is no longer visible from the ground'] },
  { v: '1.3', d: '2026-12-04', n: ['Starfall Isle rises far out to the east: cross the Starbridge and touch the great fallen star to ride it up to the Starwell Orrery, a star-keepers\' station in space', 'From the Orrery you can see the whole world below as a planet, with clouds and glowing air', 'Fall off the edge and you plunge all the way back down, burning through the sky to Starfall Isle'] },
  { v: '1.2', d: '2026-12-04', n: ['Sunlight now streams in warm shafts through trees and over hills, with a softer, film-like colour grade', 'Grass parts around you as you walk through it', 'Livelier characters: the hero glances at people, foes and things you can use and leans into turns; villagers turn their heads to watch you pass'] },
  { v: '1.1', d: '2026-12-04', n: ['Meadowrest rebuilt: timber-framed cottages with pitched tiled roofs, shutters, flower boxes, barrels and hanging lanterns; windows and lanterns glow warmly at night', 'Lusher land: finer grass that now also grows in the village, small wildflowers and a mottled meadow floor', 'Warmer sunlight, a deeper blue sky and less haze in the distance'] },
  { v: '1.0', d: '2026-12-04', n: ['Richer, more vibrant colours and less haze; sharper image with real edge smoothing instead of a blurry filter, and auto resolution no longer drops to a pixelated 50%', 'Weapons, shields and dropped items are now a realistic size', 'Closing the inventory no longer leaves the camera stuck, and the minimap view cone points where you look'] },
  { v: '0.9', d: '2026-12-04', n: ['Every villager can be talked to: trade with Hollis and Wren, get axes from Bram, repairs from Garrick, tales and treasure rumours from Ysolde and Mira, a dance buff from Lira, deliver Dov\'s parcel', 'New challenges: Tobin\'s foot race, Vela\'s archery range and the training mannequin, each with a first-time reward', 'Villagers hold real tools, all shields are newly crafted, the Windsail is a proper canopy you grip with both hands, and the map is repainted with hills, contours and woods'] },
  { v: '0.8', d: '2026-12-04', n: ['Opening the inventory from the menu no longer grabs your mouse cursor, so you can click your items right away', 'Smoother menus and inventory: the paused world behind them is no longer redrawn every frame'] },
  { v: '0.7', d: '2026-12-03', n: ['Equipped gear now shows bottom-right with durability; switch weapon, shield and bow on the fly with Z, X and C (tap the icons on touch)', 'Attacks lock onto the nearest foe in front of you and step in, and button presses during a swing are remembered so combos always chain', 'Picking up gear with a full pouch swaps it for what you hold; dropped gear keeps its wear; selecting equipped gear no longer unequips it; new bag button on touch'] },
  { v: '0.6', d: '2026-12-03', n: ['Meadowrest comes alive: farmers, a woodcutter, a dancer by the hearth, a porter and a night watch, plus a training mannequin you can spar with', 'Ancient twisted trees, dead woods in the gloomy south, mushrooms, clover, wild flowers, petals and stones along the roads', 'More animations: knockback on heavy hits, a shield flourish on perfect guards, eating, Hollows resting at camp and rising from the ground, archers reloading'] },
  { v: '0.5', d: '2026-12-03', n: ['A more realistic look: new human hero, villagers and Hollow enemies with real animations, natural lighting and no more cartoon outlines', 'Forests rebuilt with detailed trees, ferns, flowers and rocks', 'Your hero now grips swords and shields properly, raises the shield to block and rides it when shield surfing'] },
  { v: '0.4', d: '2026-12-03', n: ['New inventory: weapons, bows, shields, materials, food and key items, with a 3D view of your hero', 'Weapons, bows and shields wear out and break; skeletons drop their gear', 'Gather apples, herbs and mushrooms and cook meals with buffs; perfect dodge for a flurry rush; shield surfing'] },
  { v: '0.3', d: '2026-12-03', n: ['Living water with shallows, foam and sun glints; painted trees that sway in the wind; drifting clouds', 'Light-beam effect when you fast travel or respawn; smoother movement and camera', 'Redesigned HUD, compass map, menus, dialogue and title screen'] },
  { v: '0.2', d: '2026-12-03', n: ['New animated hero, villagers and skeleton enemies with real weapons and shields', 'Hit sparks, dust, falling leaves, fireflies at night and rain showers with sound', 'Tab or I opens the inventory; birdsong by day and crickets at night', 'New orchestral soundtrack: themes for the village, open fields, forest, night, shrines, battles and the final boss'] },
  { v: '0.1', d: '2026-12-03', n: ['First release: open world, sword, shield and bow combat, four shrine trials, watchtowers, the Hollow Warden'] },
];
const G = {
  started: false, paused: false, dialog: false, cine: false, getOpen: false, time0: 0, clock: 8.5, day: 1,
  gems: 0, arrows: 10, maxArrows: 30, potions: 1, shards: 0, hitstop: 0, slow: 0, warm: 0, satchel: false,
  stats: { kills: 0, deaths: 0, play: 0, chests: 0 }, quest: { main: 0, pip: 0, lant: 0 },
  shrines: {}, towers: {}, chests: {}, lanterns: {}, rewards: {}, known: { blade: false }, checkpoint: 'village',
  barrier: { down: false }, arenaLock: false, bossDone: false, trial: null,
};
const isNight = () => G.clock % 24 < 5.5 || G.clock % 24 > 19.6;
const INTER = [], PROPS = [];
function addInter(o) { INTER.push(o); return o; }
const glowMat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

/* ---------- icons ---------- */
const ICON = {
  shard: '<svg viewBox="0 0 40 40"><path d="M20 2l12 18-12 18L8 20z" fill="#ff8a3d" stroke="#fff3d6" stroke-width="2"/><path d="M20 2l-5 18 5 18" fill="#ffc47a" opacity=".6"/></svg>',
  glider: '<svg viewBox="0 0 40 40"><path d="M3 16Q20 2 37 16L20 20z" fill="#f1e4c4" stroke="#14110d" stroke-width="1.6"/><path d="M8 13Q20 6 32 13" stroke="#b9442f" stroke-width="3" fill="none"/><path d="M14 18l6 16 6-16" stroke="#8a5a35" stroke-width="2" fill="none"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21.6C5 16.6 1.5 13 1.5 8.6 1.5 5.4 4 3 7 3c2 0 3.8 1 5 2.8C13.2 4 15 3 17 3c3 0 5.5 2.4 5.5 5.6 0 4.4-3.5 8-10.5 13z" fill="#e8424a" stroke="#fff" stroke-width="1.2"/></svg>',
  stamina: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="#9be36b" stroke-width="6"/><circle cx="20" cy="20" r="6" fill="#d8ffb8"/></svg>',
  quiver: '<svg viewBox="0 0 40 40"><rect x="13" y="12" width="14" height="25" rx="3" fill="#8a5a35" stroke="#14110d" stroke-width="1.5"/><path d="M16 12V3M20 12V2M24 12V4" stroke="#efe6cf" stroke-width="2"/></svg>',
  satchel: '<svg viewBox="0 0 40 40"><path d="M8 15h24v18H8z" fill="#9a6a3e" stroke="#14110d" stroke-width="1.6"/><path d="M8 15l12 9 12-9M14 15q6-12 12 0" stroke="#14110d" stroke-width="1.6" fill="none"/></svg>',
  potion: '<svg viewBox="0 0 40 40"><path d="M16 4h8v8l8 10a10 10 0 01-8 14h-8A10 10 0 018 22l8-10z" fill="#e0483e" stroke="#14110d" stroke-width="1.6"/></svg>',
  gem: '<svg viewBox="0 0 40 40"><path d="M20 3l13 12-13 22L7 15z" fill="#5fe08f" stroke="#14110d" stroke-width="1.6"/></svg>',
  arrows: '<svg viewBox="0 0 40 40"><path d="M6 34L32 8M32 8l-9 1M32 8l-1 9" stroke="#efe6cf" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  lantern: '<svg viewBox="0 0 40 40"><path d="M14 10h12l3 18H11z" fill="#ffcf6a" stroke="#14110d" stroke-width="1.6"/><path d="M17 10V6h6v4M12 28h16v4H12z" fill="#5a3a22" stroke="#14110d" stroke-width="1.4"/></svg>',
  sword: '<svg viewBox="0 0 40 40"><path d="M8 32L30 6l3 1-1 3L10 34M12 26l4 4M6 34l3-3" stroke="#dfe6ee" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  shield: '<svg viewBox="0 0 40 40"><path d="M20 4l13 5v10c0 8-6 14-13 17C13 33 7 27 7 19V9z" fill="#8a5a35" stroke="#dfe6ee" stroke-width="2"/><path d="M20 13l5 6-5 6-5-6z" fill="#c8433a"/></svg>',
  bow: '<svg viewBox="0 0 40 40"><path d="M10 4c14 6 14 26 0 32M10 4v32" stroke="#c59a62" stroke-width="2.5" fill="none"/></svg>',
};

/* ---------- small UI helpers ---------- */
function toast(t) { const el = document.createElement('div'); el.className = 'toast txt-o'; el.textContent = t; const box = $('#toasts'); box.appendChild(el); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 2600); }
let bannerT = 0;
function banner(title, sub = '', dur = 3.2) { const b = $('#banner'); b.querySelector('.l').textContent = title; b.querySelector('.s').textContent = sub; b.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), dur * 1000); }
function bumpGems() { const g = $('#gems'); g.style.transform = 'scale(1.3)'; setTimeout(() => g.style.transform = '', 120); }
function fade(on) { $('#fade').classList.toggle('on', on); return new Promise(r => setTimeout(r, 720)); }
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- dialogue ---------- */
let DLG = null;
function say(who, lines, opts) {
  return new Promise(res => {
    G.dialog = true; if (P.aim) aimEnd(false); inp.atk = inp.shield = false;
    const box = $('#dlg'); box.classList.remove('hidden'); box.querySelector('.who').textContent = who;
    DLG = { lines: Array.isArray(lines) ? lines : [lines], i: -1, opts, res, typing: false };
    dlgNext();
  });
}
function dlgNext() {
  const D = DLG; if (!D) return;
  const box = $('#dlg'), t = box.querySelector('.t'), o = box.querySelector('.opts');
  if (D.typing) { D.typing = false; t.innerHTML = D.lines[D.i]; showOpts(); return; }
  if (D.opts && D.i === D.lines.length - 1) return;
  D.i++;
  if (D.i >= D.lines.length) { closeDlg(-1); return; }
  o.innerHTML = ''; box.querySelector('.nx').style.display = 'none';
  const full = D.lines[D.i]; let n = 0; D.typing = true; t.innerHTML = '';
  const plain = full.replace(/<[^>]+>/g, '');
  const step = () => { if (!D.typing || DLG !== D) return; n += 2; if (n % 6 === 0) SFX.talk(); if (n >= plain.length) { D.typing = false; t.innerHTML = full; showOpts(); return; } t.textContent = plain.slice(0, n); setTimeout(step, 22); };
  step();
  function showOpts() {
    box.querySelector('.nx').style.display = D.opts && D.i === D.lines.length - 1 ? 'none' : 'block';
    if (D.opts && D.i === D.lines.length - 1) {
      if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); }
      o.innerHTML = ''; D.opts.forEach((txt, k) => { const b = document.createElement('button'); b.innerHTML = `<span class="kb" style="margin-right:8px;min-width:20px;height:20px;font-size:12px">${k + 1}</span>${txt}`; b.onclick = e => { e.stopPropagation(); closeDlg(k); }; o.appendChild(b); });
    }
  }
}
function closeDlg(k) { const D = DLG; DLG = null; $('#dlg').classList.add('hidden'); setTimeout(() => { if (!DLG && !G.getOpen) G.dialog = false; }, 60); if (D) D.res(k); }
$('#dlg').addEventListener('click', () => { if (DLG && !(DLG.opts && DLG.i === DLG.lines.length - 1 && !DLG.typing)) dlgNext(); });

/* ---------- item get ---------- */
let GETRES = null;
function showGet(icon, title, desc) {
  return new Promise(res => {
    G.getOpen = true; G.dialog = true; inp.atk = inp.shield = false; SFX.get();
    const g = $('#get'); g.querySelector('.ic').innerHTML = icon && icon.startsWith('<svg') ? icon : ICON[icon] || ''; g.querySelector('h2').textContent = title; g.querySelector('p').textContent = desc; g.classList.remove('hidden');
    const t0 = performance.now(); GETRES = () => { if (performance.now() - t0 < 700) return; GETRES = null; g.classList.add('hidden'); G.getOpen = false; setTimeout(() => { if (!DLG && !G.getOpen) G.dialog = false; }, 60); res(); };
  });
}
$('#get').addEventListener('click', () => GETRES && GETRES());

/* ---------- NPCs ---------- */
function makeNPC(o) {
  const g = new THREE.Group(), OL = .022;
  M(new THREE.CylinderGeometry(.28 * (o.wide || 1), .5 * (o.wide || 1), 1.25, 14), TOON(o.robe), 0, .62, 0, g, OL);
  M(new THREE.CylinderGeometry(.3 * (o.wide || 1), .3 * (o.wide || 1), .1, 14), TOON(o.belt || 0x5a3a22), 0, .95, 0, g);
  const head = new THREE.Group(); head.position.set(0, 1.5, 0); g.add(head);
  M(new THREE.SphereGeometry(.25, 16, 12), TOON(o.skin || 0xe9bf98), 0, 0, 0, head, OL);
  for (const s of [-1, 1]) M(new THREE.SphereGeometry(.03, 6, 5), new THREE.MeshBasicMaterial({ color: 0x1b1512 }), s * .085, .02, .23, head);
  if (o.hair) M(new THREE.SphereGeometry(.27, 14, 10, 0, TAU, 0, Math.PI * .5), TOON(o.hair), 0, .03, -.03, head, OL).rotation.x = -.3;
  if (o.bun) M(new THREE.SphereGeometry(.13, 10, 8), TOON(o.hair), 0, .2, -.2, head);
  if (o.cap) { M(new THREE.CylinderGeometry(.27, .27, .12, 14), TOON(o.cap), 0, .17, 0, head); M(new THREE.BoxGeometry(.3, .03, .18), TOON(o.cap), 0, .13, .25, head); }
  if (o.stache) M(new THREE.BoxGeometry(.2, .05, .05), TOON(o.hair || 0x5a3a22), 0, -.08, .24, head);
  for (const s of [-1, 1]) { const a = M(new THREE.CylinderGeometry(.07, .06, .6, 8), TOON(o.robe), s * .34 * (o.wide || 1), 1.0, .05, g, OL); a.rotation.z = s * .25; a.rotation.x = -.3; }
  if (o.staff) { const st = M(new THREE.CylinderGeometry(.03, .035, 1.8, 6), TOON(0x6b4329), .5, .9, .2, g); M(new THREE.SphereGeometry(.09, 8, 6), glowMat(0xffb060), .5, 1.82, .2, g); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { g, head };
}
const NPCS = {};
function placeNPC(id, o, spot) { const n = makeNPC(o); n.g.position.set(spot.x, groundH(spot.x, spot.z), spot.z); n.g.rotation.y = spot.yaw; n.baseYaw = spot.yaw; scene.add(n.g); addCol(spot.x, spot.z, .5); NPCS[id] = n; return n; }
placeNPC('maren', { robe: 0x6d5a7a, hair: 0xe8e4dc, bun: 1, staff: 1, skin: 0xe0b48c }, NPCSPOTS.maren);
placeNPC('pip', { robe: 0xd9893a, wide: 1.25, cap: 0x6b4329, stache: 1, hair: 0x6b4329, belt: 0x3a2a20 }, NPCSPOTS.pip);
placeNPC('guard', { robe: 0x8a8f98, cap: 0x6a6f78, skin: 0xe9bf98 }, { x: VILLAGE.x + 7, z: VILLAGE.z - 48, yaw: Math.PI });
function upgradeNPCs() {
  if (!ASSET.ready) return;
  for (const [id, key, s, idle] of [['maren', 'elder', .78, 'Idle'], ['pip', 'merchant', .84, 'Idle'], ['guard', 'knight', .9, '2H_Melee_Idle']]) {
    const n = NPCS[id]; if (!n) continue;
    if (ASSET.human) {
      const m = buildHuman(HUMAN[id]); if (!m) continue;
      n.g.children.forEach(c => c.visible = false); m.scale.setScalar(id === 'maren' ? .92 : id === 'guard' ? 1.02 : .97); n.g.add(m);
      n.anim = new Animator(m, humanLib()); n.anim.play({ maren: 'Idle', pip: 'Talk', guard: 'FoldArms' }[id], { at: Math.random() * 2 }); n.headBone = m.userData.bones.Head; n.model = m;
      continue;
    }
    const m = cloneModel(key); if (!m) continue;
    n.g.children.forEach(c => c.visible = false); m.scale.setScalar(s); n.g.add(m); toonify(m);
    if (id === 'guard') hideParts(m, ['Knight_Cape']);
    n.anim = new Animator(m, ASSET.clips); n.anim.play(idle, { at: Math.random() * 2 }); n.headBone = findBone(m, 'head'); n.model = m;
  }
}
/* ambient villagers: each holds a tool, can be talked to and has something to do with you */
const VILLAGERS = [];
function villagerSpot(x, z) { for (let r = 0; r < 12; r += .8) for (let a = 0; a < TAU; a += .7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.abs(getFloor(px, pz, groundH(px, pz) + 3) - groundH(px, pz)) < .15 && !BOXES.some(b => px > b.x0 - .8 && px < b.x1 + .8 && pz > b.z0 - .8 && pz < b.z1 + .8)) return { x: px, z: pz }; } return { x, z }; }
const VQ = () => (G.quest.v = G.quest.v || {});
/* hold a tool: fist tools along the fist axis, hanging ones dangle, carried crates sit in front of the chest */
function holdTool(m, kind, side = 'r') {
  const B = m.userData.bones; if (!B) return null; const t = toolModel(kind);
  if (kind === 'crate') { B.spine_03.add(t); t.position.set(0, .05, .38); t.scale.setScalar(.9); t.userData.carry = true; }
  else if (kind === 'lantern' || kind === 'can' || kind === 'basket') { B['hand_' + side].add(t); t.position.set(0, .09, .02); t.userData.hang = true; }
  else if (kind === 'book' || kind === 'mug') { B['hand_' + side].add(t); t.position.set(.03, .09, .04); t.rotation.set(Math.PI / 2, 0, 0); }
  else { B['hand_' + side].add(t); t.position.set(0, .08, 0); t.rotation.set(Math.PI / 2, 0, 0); }
  return t;
}
const _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion();
function hangUpright(t) { t.parent.getWorldQuaternion(_hq2); t.quaternion.copy(_hq2.invert()); }
const VDEF = [
  { id: 'hollis', name: 'Hollis', title: 'farmer', spec: 'farmer', at: [41, -37], clip: 'Harvest', yaw: 0, tool: 'sickle', talk: talkHollis },
  { id: 'wren', name: 'Wren', title: 'gardener', spec: 'gardener', at: [47, -33], clip: 'Water', yaw: 1.2, tool: 'can', talk: talkWren },
  { id: 'tobin', name: 'Tobin', title: 'runner', spec: 'farmer', at: [44, -28], clip: 'Plant', yaw: 2.4, tool: 'basket', toolSide: 'l', talk: talkTobin },
  { id: 'bram', name: 'Bram', title: 'woodcutter', spec: 'woodcutter', at: [-18, 4], clip: 'Chop', yaw: -1.6, tool: 'axe', talk: talkBram },
  { id: 'ysolde', name: 'Old Ysolde', title: 'storyteller', spec: 'teller', at: [-6, 13], clip: 'SitTalk', yaw: 2.8, tool: 'book', toolSide: 'l', talk: talkYsolde },
  { id: 'lira', name: 'Lira', title: 'dancer', spec: 'dancer', at: [-2.5, 14], clip: 'Dance', yaw: 3.6, talk: talkLira },
  { id: 'vela', name: 'Sentry Vela', title: 'night watch', spec: 'watch', at: [4, -20], clip: 'Torch', yaw: 3.1, tool: 'torch', talk: talkVela },
  { id: 'dov', name: 'Dov', title: 'porter', spec: 'porter', at: [8, 6], to: [-8, 6], clip: 'Carry', yaw: 0, tool: 'crate', talk: talkDov },
  { id: 'garrick', name: 'Garrick', title: 'smith', spec: 'woodcutter', at: [10, 16], clip: 'Fix', yaw: -.6, tool: 'hammer', talk: talkGarrick },
  { id: 'mira', name: 'Mira', title: 'innkeeper', spec: 'teller', at: [20, 2], clip: 'Lean', yaw: 1.4, tool: 'mug', talk: talkMira },
];
function addVillagers() {
  if (!ASSET.human || VILLAGERS.length) return;
  const V = VILLAGE;
  for (const d of VDEF) {
    const m = buildHuman(HUMAN[d.spec]); if (!m) continue; const sp = villagerSpot(V.x + d.at[0], V.z + d.at[1]);
    const g = new THREE.Group(); g.add(m); m.scale.setScalar(.95); g.position.set(sp.x, groundH(sp.x, sp.z), sp.z); g.rotation.y = d.yaw; scene.add(g); PROPS.push(g);
    const A = new Animator(m, humanLib()); A.play(d.clip, { at: Math.random() * 3 });
    const v = { d, g, m, A, clip: d.clip, from: { x: sp.x, z: sp.z }, to: d.to ? villagerSpot(V.x + d.to[0], V.z + d.to[1]) : null, k: 0, dir: 1, tool: d.tool ? holdTool(m, d.tool, d.toolSide) : null, yaw0: d.yaw };
    if (!v.to) addCol(sp.x, sp.z, .45, g.position.y + 1.8);
    if (d.clip === 'SitTalk') { const st = pm(new THREE.CylinderGeometry(.24, .27, .42, 12), 'oak', 0, .21, -.12, g); st.receiveShadow = true; }
    v.inter = addInter({ x: sp.x, z: sp.z, y: g.position.y + 1, r: 2.6, label: () => `Talk to ${d.name}`, act: () => talkVillager(v) });
    VILLAGERS.push(v);
  }
  // Pip and Maren hold things too
  if (NPCS.pip && NPCS.pip.model && NPCS.pip.model.userData.bones) holdTool(NPCS.pip.model, 'lantern', 'l');
  if (NPCS.maren && NPCS.maren.model && NPCS.maren.model.userData.bones) { const t = holdTool(NPCS.maren.model, 'hoe'); if (t) { t.children.forEach(c => { if (c.geometry && c.geometry.type === 'BoxGeometry') c.visible = false; }); } }
  if (ASSET.gltf.h_mannequin) {
    const sp = villagerSpot(V.x + 9, V.z - 15), m = THREE.SkeletonUtils.clone(ASSET.gltf.h_mannequin.scene); toonify(m).forEach(mt => { mt.map = null; mt.color.set(0xb89468); mt.roughness = .7; mt.needsUpdate = true; });
    let sk = null; m.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; }); const bones = {}; if (sk) sk.skeleton.bones.forEach(b => bones[b.name] = b); m.userData.bones = bones;
    const g = new THREE.Group(); g.add(m); g.position.set(sp.x, groundH(sp.x, sp.z), sp.z); g.rotation.y = Math.PI; scene.add(g); PROPS.push(g); addCol(sp.x, sp.z, .45, g.position.y + 1.8);
    const A = new Animator(m, humanLib()); A.play('Sword_Block', { at: .3 });
    const sh = itemModel('s_round'); seatItem(sh, 'shield', m); if (bones.hand_l) bones.hand_l.add(sh);
    const v = { g, m, A, clip: 'Sword_Block', dummy: true, hitN: 0, lastHit: 0 }; VILLAGERS.push(v);
    v.inter = addInter({ x: sp.x, z: sp.z, y: g.position.y + 1, r: 2.4, label: () => G.challenge ? 'Training…' : 'Training: 10 hits in 8 s', act: () => startDummyTrial(v) });
  }
}
async function talkVillager(v) {
  const p = v.g.position; v.talking = true; v.g.rotation.y = Math.atan2(P.pos.x - p.x, P.pos.z - p.z); P.yaw = Math.atan2(p.x - P.pos.x, p.z - P.pos.z);
  v.A.play(v.d.clip === 'SitTalk' ? 'SitTalk' : 'Talk', { fade: .3 }); if (v.tool && v.tool.userData.carry) v.tool.visible = true;
  try { await v.d.talk(v); } finally { v.talking = false; v.g.rotation.y = v.yaw0; v.A.play(v.clip, { fade: .4 }); saveGame(); }
}
const pay = n => { G.gems += n; bumpGems(); SFX.chest(); toast(`+${n} gems`); };
const spend = n => { if (G.gems < n) { toast('Not enough gems'); return false; } G.gems -= n; bumpGems(); SFX.gem(); return true; };
const has = (id, n) => (G.inv.mats[id] || 0) >= n;
const take = (id, n) => { G.inv.mats[id] -= n; if (G.inv.mats[id] <= 0) delete G.inv.mats[id]; };
async function talkHollis() {
  const q = VQ();
  if (!q.hollis) { const k = await say('Hollis', ['Crows, traveler. Crows and Hollows. Between them they\'ve stripped my orchard bare.', 'Bring me <em>5 apples</em> from the wild trees and I\'ll trade you something from my cellar.'], ['I\'ll find some', 'Not now']); if (k === 0) { q.hollis = 1; toast('New task: Apples for Hollis'); } return; }
  if (q.hollis === 1) { if (!has('apple', 5)) { await say('Hollis', [`Five apples, friend. You have <em>${G.inv.mats.apple || 0}</em>. They grow under the oaks east of the river.`]); return; }
    take('apple', 5); q.hollis = 2; await say('Hollis', ['Ha! Fine, round ones. Take these: hearty mushrooms from the cellar, good for a long road.']); addItem('mushroom', 3); addItem('pepper', 2); pay(40); return; }
  const k = await say('Hollis', ['The soil\'s good this year. Want to swap? <em>3 herbs</em> for a <em>hearty mushroom</em>.'], ['Swap 3 herbs', 'Goodbye']);
  if (k === 0) { if (!has('herb', 3)) toast('You need 3 herbs'); else { take('herb', 3); addItem('mushroom', 1); SFX.gem(); } }
}
async function talkWren() {
  const k = await say('Wren', ['Everything here grows better with a song and a watering can.', 'I sell seeds of flavour. And I know a recipe or two.'], ['Buy Swift Herb · 12 gems', 'Buy Mighty Pepper · 18 gems', 'Recipes?', 'Goodbye']);
  if (k === 0 && spend(12)) addItem('herb', 1); else if (k === 1 && spend(18)) addItem('pepper', 1);
  else if (k === 2) await say('Wren', ['Cook at a fire with <em>Tab</em> closed and walk up to the pot.', 'Same ingredients make a stronger meal: <em>peppers</em> for might, <em>herbs</em> for speed, <em>ironcaps</em> for toughness, <em>hearty mushrooms</em> for extra hearts.', 'Mix two kinds and you get Dubious Food. Trust me, I\'ve tried.']);
}
/* foot race to the old windmill post and back (Tobin) */
async function talkTobin() {
  const q = VQ(), best = q.raceBest;
  const k = await say('Tobin', ['You look quick. I run to the <em>marker stone by the river bridge</em> and back every morning.', best ? `Your best time is <em>${best.toFixed(1)} s</em>. Beat 40 seconds for a prize.` : 'Beat me there and back in under <em>40 seconds</em> and I\'ll pay you.'], ['Race!', 'Maybe later']);
  if (k !== 0) return; startRace();
}
function startRace() {
  const s = { x: P.pos.x, z: P.pos.z }, far = { x: VILLAGE.x + 62, z: VILLAGE.z + 8 };
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  beacon.position.set(far.x, groundH(far.x, far.z) + 15, far.z); scene.add(beacon);
  G.challenge = { kind: 'race', t: 0, leg: 0, from: s, far, beacon, title: 'Tobin\'s Race', text: () => `${G.challenge.leg ? 'Back to Tobin' : 'Touch the light'} · ${G.challenge.t.toFixed(1)} s`, x: far.x, z: far.z };
  SFX.reveal(); toast('Go!');
}
async function talkBram() {
  const q = VQ();
  const k = await say('Bram', ['Oak, ash, pine. Each one sings different when the axe bites.', q.bram ? 'Need another axe? Same deal.' : 'Bring me <em>3 monster bones</em> and I\'ll fit them to an axe head for you. Or buy a plain one.'], ['Trade 3 bones for a Bone Axe', 'Buy Woodcutter\'s Axe · 60 gems', 'Goodbye']);
  if (k === 0) { if (!has('bone', 3)) toast('You need 3 monster bones'); else { take('bone', 3); q.bram = 1; addItem('bone_axe'); SFX.chest(); } }
  else if (k === 1 && spend(60)) addItem('axe_wood');
}
async function talkYsolde() {
  const lines = ['Sit, child. Before the Veil, the Ember burned on the Spire and every hearth in the valley was lit from it.', 'Then the Warden came, and the light went into the four shrines to hide.'];
  let hint = null, bd = 1e9; for (const s of SHRINES) { if (G.shrines[s.id]) continue; const d = Math.hypot(s.x - P.pos.x, s.z - P.pos.z); if (d < bd) { bd = d; hint = s; } }
  if (!hint) for (const L of LANTERNS) { if (G.lanterns[L.id]) continue; const d = Math.hypot(L.x - P.pos.x, L.z - P.pos.z); if (d < bd) { bd = d; hint = { x: L.x, z: L.z, name: 'a lost lantern' }; } }
  if (hint) { lines.push(`The old songs speak of <em>${hint.name}</em>, ${bearing(hint.x, hint.z)} of here. I've marked it for you.`); G.hint = { x: hint.x, z: hint.z, title: 'Ysolde\'s tale', text: `Seek ${hint.name}` }; }
  else lines.push('You have found every light there is to find. The valley owes you a song.');
  await say('Old Ysolde', lines);
}
function bearing(x, z) { const a = Math.atan2(x - P.pos.x, -(z - P.pos.z)); const n = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']; return n[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; }
async function talkLira() {
  const q = VQ(), day = Math.floor((G.day || 1));
  const k = await say('Lira', ['The hearth keeps the music going. Dance with me? It puts wind in your heels.'], ['Dance!', 'Not today']);
  if (k !== 0) return;
  if (q.liraDay === day) { await say('Lira', ['Again? Your feet need a rest. Come back tomorrow.']); return; }
  q.liraDay = day; heroOneShot('Dance', 3.5); SFX.reveal(); G.buff = { type: 'swift', t: 240 }; toast(`${BUFFS.swift.name} for 240s`);
}
/* archery range: 5 targets in 30 seconds (Vela) */
async function talkVela() {
  const q = VQ();
  const k = await say('Sentry Vela', ['I keep the watch fire. And my aim sharp.', q.velaBest ? `Your record: <em>${q.velaBest}/5</em> targets.` : 'Hit all <em>5 targets</em> on the range within 30 seconds and the guard will reward you.'], ['Try the range', 'Goodbye']);
  if (k !== 0) return; if (!equipped('bows')) { toast('Equip a bow first'); return; } if (G.arrows < 5) { G.arrows = Math.max(G.arrows, 5); toast('Vela lends you arrows'); }
  startArchery();
}
function startArchery() {
  const base = { x: P.pos.x, z: P.pos.z }, yaw = P.yaw, tg = [];
  for (let i = 0; i < 5; i++) { const a = yaw + (i - 2) * .32, d = 14 + (i % 3) * 5, x = base.x + Math.sin(a) * d, z = base.z + Math.cos(a) * d, y = groundH(x, z) + 1.4 + (i % 2) * .8;
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(base.x - x, base.z - z); scene.add(g);
    [[.55, 0xefe6cf], [.4, 0xb8432f], [.25, 0xefe6cf], [.11, 0xb8432f]].forEach(([r, c], j) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: c, roughness: .8 })); m.position.z = j * .01; g.add(m); });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, y - groundH(x, z), 6), pmat('handle')); post.position.y = -(y - groundH(x, z)) / 2; g.add(post);
    const h = { x, y, z, r: .6, g, onHit() { if (h.dead) return; h.dead = true; SFX.chime ? SFX.chime() : SFX.gem(); spawnBurst(x, y, z, 0xffd27a, 16, 5, .14); scene.remove(g); G.challenge.n++; } }; HITTABLES.push(h); tg.push(h);
  }
  G.challenge = { kind: 'archery', t: 30, n: 0, tg, title: 'Vela\'s Range', text: () => `Targets ${G.challenge.n}/5 · ${Math.max(0, G.challenge.t).toFixed(1)} s` };
  toast('Draw your bow! (R)');
}
async function talkDov() {
  const q = VQ();
  if (!q.dov) { const k = await say('Dov', ['Crates, crates, crates. My back is a crate.', 'Could you carry this <em>parcel to Pip</em> at the market? He pays the courier.'], ['Deliver it', 'No time']); if (k === 0) { q.dov = 1; toast('New task: Dov\'s Parcel'); } return; }
  if (q.dov === 1) { await say('Dov', ['Pip\'s stall is by the well. Don\'t shake it, it\'s eggs.']); return; }
  await say('Dov', ['Pip says you didn\'t crack a single egg. You\'re hired, any time.']);
}
async function talkGarrick() {
  const w = equipped('weapons'), s = equipped('shields');
  const cost = it => it ? Math.ceil((ITEMS[it.id].dur - it.dur) * 2.5) : 0; const cw = cost(w), cs = cost(s);
  const k = await say('Garrick', ['Bring me your battered steel. Hammer, heat, a little swearing, good as new.'], [w ? (cw ? `Repair ${ITEMS[w.id].name} · ${cw} gems` : `${ITEMS[w.id].name} is in good shape`) : 'No weapon equipped', s ? (cs ? `Repair ${ITEMS[s.id].name} · ${cs} gems` : `${ITEMS[s.id].name} is in good shape`) : 'No shield equipped', 'Goodbye']);
  if (k === 0 && w && cw && spend(cw)) { w.dur = ITEMS[w.id].dur; SFX.parry(); toast('Weapon repaired'); }
  if (k === 1 && s && cs && spend(cs)) { s.dur = ITEMS[s.id].dur; SFX.parry(); toast('Shield repaired'); }
}
async function talkMira() {
  let best = null, bd = 1e9; for (const c of CHESTS) { if (c.opened || G.chests[c.id]) continue; const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < bd) { bd = d; best = c; } }
  const k = await say('Mira', ['Ale\'s warm, gossip\'s warmer. For <em>15 gems</em> I\'ll tell you where a treasure chest is hiding.'], [best ? 'Pay for a rumour · 15 gems' : 'No rumours left', 'A glass of milk · 10 gems', 'Goodbye']);
  if (k === 0 && best && spend(15)) { G.hint = { x: best.x, z: best.z, title: 'Mira\'s rumour', text: 'A chest is hidden here' }; await say('Mira', [`A traveller swore there's a chest ${bearing(best.x, best.z)} of here, about ${Math.round(bd)} paces. It's on your compass now.`]); }
  if (k === 1 && spend(10)) { P.hp = Math.min(P.maxHp, P.hp + 8); SFX.heart(); heroOneShot('Eat', 1.6); toast('Refreshing!'); }
}
function startDummyTrial(v) { if (G.challenge) return; G.challenge = { kind: 'dummy', t: 8, n: 0, v, title: 'Training', text: () => `Hits ${G.challenge.n}/10 · ${Math.max(0, G.challenge.t).toFixed(1)} s` }; toast('Strike!'); }
function endChallenge(win, msg) {
  const C = G.challenge; if (!C) return; G.challenge = null; const q = VQ();
  if (C.beacon) scene.remove(C.beacon); if (C.tg) C.tg.forEach(h => { if (!h.dead) { h.dead = true; scene.remove(h.g); } });
  toast(msg);
  if (C.kind === 'race' && win) { const first = !q.raceWon; q.raceWon = 1; q.raceBest = Math.min(q.raceBest || 999, C.t); pay(first ? 100 : 20); if (first) { P.maxSta = Math.min(400, P.maxSta + 20); toast('Max stamina up!'); } }
  if (C.kind === 'archery') { q.velaBest = Math.max(q.velaBest || 0, C.n); if (win) { const first = !q.velaWon; q.velaWon = 1; pay(first ? 80 : 15); if (first) { G.maxArrows += 10; G.arrows = G.maxArrows; toast('Quiver holds 10 more arrows!'); } } }
  if (C.kind === 'dummy' && win) { const first = !q.dummyWon; q.dummyWon = 1; pay(first ? 50 : 5); }
  saveGame();
}
function updateChallenge(dt) {
  const C = G.challenge; if (!C) return;
  if (C.kind === 'race') { C.t += dt; C.beacon.material.opacity = .25 + Math.sin(G.time0 * 6) * .1;
    if (!C.leg && Math.hypot(P.pos.x - C.far.x, P.pos.z - C.far.z) < 3) { C.leg = 1; SFX.gem(); C.beacon.position.set(C.from.x, groundH(C.from.x, C.from.z) + 15, C.from.z); C.x = C.from.x; C.z = C.from.z; toast('Now back!'); }
    else if (C.leg && Math.hypot(P.pos.x - C.from.x, P.pos.z - C.from.z) < 3.5) endChallenge(C.t < 40, `Finished in ${C.t.toFixed(1)} s${C.t < 40 ? '!' : ' · too slow'}`);
    else if (C.t > 120) endChallenge(false, 'Race abandoned'); }
  else if (C.kind === 'archery') { C.t -= dt; if (C.n >= 5) endChallenge(true, 'All targets hit!'); else if (C.t <= 0) endChallenge(false, `Time! ${C.n}/5 targets`); }
  else if (C.kind === 'dummy') { C.t -= dt; if (C.n >= 10) endChallenge(true, '10 hits! Well struck'); else if (C.t <= 0) endChallenge(false, `Time! ${C.n}/10 hits`); }
}
function updateVillagers(dt) {
  updateChallenge(dt);
  for (const v of VILLAGERS) {
    const d = Math.hypot(P.pos.x - v.g.position.x, P.pos.z - v.g.position.z); v.g.visible = d < 150 || G.cine; if (d > 110) continue;
    if (v.to && !v.talking) { const L = Math.hypot(v.to.x - v.from.x, v.to.z - v.from.z) || 1; v.k += v.dir * dt * 1.2 / L; if (v.k > 1 || v.k < 0) { v.k = clamp(v.k, 0, 1); v.dir *= -1; }
      const x = lerp(v.from.x, v.to.x, v.k), z = lerp(v.from.z, v.to.z, v.k); v.g.position.set(x, groundH(x, z), z); v.yaw0 = v.g.rotation.y = Math.atan2((v.to.x - v.from.x) * v.dir, (v.to.z - v.from.z) * v.dir); v.inter.x = x; v.inter.z = z; }
    if (v.dummy) { if (P.atk > 0 && d < 2.6 && G.time0 - v.lastHit > .35 && Math.abs(angDiff(P.yaw, Math.atan2(v.g.position.x - P.pos.x, v.g.position.z - P.pos.z))) < 1.1) { v.lastHit = G.time0; v.hitN++; v.A.play('Hit_A', { once: true, id: v.hitN, fade: .05 }); SFX.hit(); hitSpark(v.g.position.x, v.g.position.y + 1.3, v.g.position.z, 0xffe0b0, 1.4); v.backT = G.time0 + .7; if (G.challenge && G.challenge.kind === 'dummy') G.challenge.n++; }
      else if (v.backT && G.time0 > v.backT) { v.backT = 0; v.A.play('Sword_Block', { fade: .3 }); } }
    v.A.update(dt);
    if (v.m && v.m.userData && v.m.userData.bones && d < 30) headLook(v.m, v.m.userData.bones.Head, P.pos.x, P.pos.y + 1.5, P.pos.z, d < 7 && !v.dummy, dt);
    if (v.tool) { if (v.tool.userData.hang) hangUpright(v.tool); v.tool.traverse(o => { if (o.userData.flame) o.scale.set(1 + Math.sin(G.time0 * 13) * .12, 1 + Math.sin(G.time0 * 17) * .2, 1); }); }
  }
  for (const id of ['pip']) { const n = NPCS[id]; if (n && n.model) n.model.traverse(o => { if (o.name === 'tool_lantern') hangUpright(o); }); }
}
const questMark = new THREE.Sprite(alertMat); questMark.scale.set(.8, .8, 1); scene.add(questMark);

/* ---------- chests ---------- */
const CHESTS = [];
const chestMat = { wood: TOON(0x8a5631), band: TOON(0xd9a441), dark: TOON(0x3a2a20) };
function addChest(id, x, z, y, content, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.yaw ?? rand(0, TAU);
  M(new THREE.BoxGeometry(1.2, .62, .8), chestMat.wood, 0, .31, 0, g); for (const s of [-.42, .42]) M(new THREE.BoxGeometry(.1, .64, .82), chestMat.band, s, .31, 0, g);
  const lid = new THREE.Group(); lid.position.set(0, .62, -.4); g.add(lid);
  M(new THREE.CylinderGeometry(.4, .4, 1.2, 10, 1, false, 0, Math.PI), chestMat.wood, 0, 0, .4, lid).rotation.z = Math.PI / 2;
  for (const s of [-.42, .42]) M(new THREE.CylinderGeometry(.41, .41, .1, 10, 1, false, 0, Math.PI), chestMat.band, s, 0, .4, lid).rotation.z = Math.PI / 2;
  M(new THREE.BoxGeometry(.16, .2, .06), chestMat.band, 0, -.02, .82, lid);
  scene.add(g); PROPS.push(g);
  const c = { id, x, z, y, g, lid, content, opened: !!G.chests[id], locked: !!o.camp, camp: o.camp };
  if (c.opened) lid.rotation.x = -1.9;
  addCol(x, z, .7, y + .9);
  CHESTS.push(c);
  addInter({ x, z, y, r: 2.2, label: () => c.opened ? null : c.locked ? 'Locked · defeat the camp' : 'Open', act: () => { if (!c.locked) openChest(c); else SFX.block(); } });
  return c;
}
async function openChest(c) {
  if (c.opened) return; c.opened = true; G.chests[c.id] = 1; G.stats.chests++; heroOneShot('Interact', 1);
  SFX.open(); let t = 0; const an = () => { t += .05; c.lid.rotation.x = -Math.min(1.9, t * 3); if (t < .7) requestAnimationFrame(an); }; an();
  spawnBurst(c.x, c.y + 1, c.z, 0xffe7a0, 18, 4, .08, { grav: -1 });
  await wait(450); const k = c.content;
  if (k.kind === 'gems') { G.gems += k.val; SFX.chest(); toast(`Found ${k.val} gems`); bumpGems(); }
  else if (k.kind === 'arrows') { G.arrows = Math.min(G.maxArrows, G.arrows + k.val); SFX.chest(); toast(`Found ${k.val} arrows`); }
  else if (k.kind === 'potion') { G.potions = Math.min(5, G.potions + 1); SFX.chest(); toast('Found a Red Tonic'); }
  else if (k.kind === 'stamina') { P.maxSta += 25; P.sta = P.maxSta; await showGet('stamina', 'Stamina Vessel', 'Your stamina wheel grows. You can sprint, climb and glide for longer.'); }
  else if (k.kind === 'item') { const d = ITEMS[k.id]; if (!addItem(k.id, 1, true)) { dropItem(k.id, c.x + 1.2, c.z + 1.2, c.y); toast(`No room. The ${d.name} was left on the ground.`); } await showGet(itemIcon(k.id), d.name, d.desc); }
  else if (k.kind === 'satchel') { G.satchel = true; await showGet('satchel', "Pip's Satchel", G.quest.pip ? 'Bring it back to Pip in Meadowrest.' : 'A merchant\'s satchel. Someone in Meadowrest must be missing it.'); if (G.quest.pip < 2) G.quest.pip = 2; }
  saveGame();
}

/* ---------- lanterns ---------- */
const LANTERNS = [];
(function placeLanterns() {
  seedN = 9090;
  for (let i = 0; i < 15; i++) {
    let best = null, bs = -1e9;
    for (let k = 0; k < 40; k++) {
      const a = (i + sr(0, 1)) / 15 * TAU, r = sr(110, 500), x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundH(x, z), t = typeAt(x, z);
      if (h < 2 || t === 5 || t === 7 || t === 1 || groundN(x, z).y < .75) continue;
      const sc = h * .6 + sr(0, 25) + (t === 6 ? 15 : 0); if (sc > bs) { bs = sc; best = { x, z, h }; }
    }
    if (!best) continue;
    const id = 'l' + i, g = new THREE.Group(); g.position.set(best.x, best.h, best.z);
    M(new THREE.CylinderGeometry(.06, .08, 1.6, 6), TOON(0x6b4329), 0, .8, 0, g); M(new THREE.BoxGeometry(.5, .06, .06), TOON(0x6b4329), .2, 1.58, 0, g);
    const lan = new THREE.Group(); lan.position.set(.42, 1.32, 0); g.add(lan);
    M(new THREE.CylinderGeometry(.16, .2, .36, 6), glowMat(0xffc86a), 0, 0, 0, lan); M(new THREE.ConeGeometry(.22, .16, 6), TOON(0x3a2a20), 0, .25, 0, lan); M(new THREE.CylinderGeometry(.2, .2, .05, 6), TOON(0x3a2a20), 0, -.2, 0, lan);
    scene.add(g); PROPS.push(g); const L = { id, x: best.x, z: best.z, y: best.h, g, lan, got: !!G.lanterns[id] }; g.visible = !L.got; g.userData.gone = L.got; LANTERNS.push(L);
    addInter({ x: best.x + .4, z: best.z, y: best.h + 1, r: 2.4, label: () => L.got ? null : 'Take lantern', act: () => { L.got = true; G.lanterns[id] = 1; g.visible = false; g.userData.gone = true; heroOneShot('PickUp', .9); SFX.chest(); spawnBurst(L.x, L.y + 1.3, L.z, 0xffd27a, 20, 3, .08, { grav: -2 }); const n = lanternCount(); toast(`Festival lantern ${n}/15`); if (n === 1 && !G.quest.lant) toast('Elder Maren might like to hear about these'); saveGame(); } });
  }
})();
const lanternCount = () => Object.keys(G.lanterns).length;

/* ---------- towers ---------- */
TOWERS.forEach(t => {
  const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.4, 0), glowMat(0x6a7a8a)); cr.position.set(t.x + 2, t.top + 2.4, t.z - 1.4); M(new THREE.CylinderGeometry(.25, .4, 1.6, 6), TOON(0x5b5560), t.x + 2, t.top + .8, t.z - 1.4, scene); addCol(t.x + 2, t.z - 1.4, .45, t.top + 1.6); scene.add(cr); t.crystal = cr;
  t.onTop = () => { if (!G.towers[t.id]) activateTower(t); };
  addInter({ x: t.x, z: t.z + 3.9, y: t.y0 + 1, r: 2.6, label: () => P.pos.y < t.top - 3 ? 'Climb' : null, act: () => startLadder(t) });
  addChest('tower_' + t.id, t.x - 2.2, t.z - 1.8, t.top, [{ kind: 'item', id: 'shield_soldier' }, { kind: 'item', id: 'bow_ranger' }, { kind: 'stamina' }, { kind: 'item', id: 'claymore' }][TOWERS.indexOf(t)], { yaw: .6 });
});
const WPt = { x: WP.x, z: WP.z, y0: WP.y0, top: WP.top, name: 'Wind Pillar' };
addInter({ x: WP.x, z: WP.z + 3.9, y: WP.y0 + 1, r: 2.6, label: () => P.pos.y < WP.top - 3 ? 'Climb' : null, act: () => startLadder(WPt) });
async function activateTower(t) {
  G.towers[t.id] = 1; t.crystal.material.color.setHex(0x6fe8ff); SFX.reveal(); revealFog(t.x, t.z, 330, true);
  SHRINES.forEach(s => { if (Math.hypot(s.x - t.x, s.z - t.z) < 340) G.known[s.id] = true; });
  spawnBurst(t.x, t.top + 2, t.z, 0x9ff0ff, 40, 8, .12, { grav: -2 });
  saveGame(); await cineTower(t);
  banner(t.name, 'Map updated · fast travel unlocked', 3.5);
}

/* ---------- shrines ---------- */
const orbGeo = new THREE.SphereGeometry(.55, 18, 14);
SHRINES.forEach(s => {
  s.rune = new THREE.Mesh(new THREE.TorusGeometry(5.2, .08, 6, 64), glowMat(0xff8a3d)); s.rune.rotation.x = Math.PI / 2; s.rune.position.set(s.x, s.y + .03, s.z); scene.add(s.rune);
  s.gem = new THREE.Mesh(new THREE.OctahedronGeometry(.4, 0), glowMat(0xff8a3d)); s.gem.position.set(s.x, s.y + 2.1, s.z); scene.add(s.gem);
  s.orb = new THREE.Mesh(orbGeo, glowMat(0xffb060)); s.orb.position.set(s.x, s.y + 2.4, s.z); s.orb.visible = false; scene.add(s.orb);
  addInter({ x: s.x, z: s.z, y: s.y + 1, r: 2.8, label: () => shrineLabel(s), act: () => shrineAct(s) });
});
function shrineLabel(s) {
  if (G.shrines[s.id]) return 'Rest at the shrine';
  if (s.solved) return 'Take the Ember Shard';
  if (G.trial && G.trial.s === s) return null;
  if (s.id === 'weight') return s.cageOpen ? 'Touch the pedestal' : 'Read the inscription';
  return 'Begin: ' + s.name;
}
async function shrineAct(s) {
  if (G.shrines[s.id]) { P.hp = P.maxHp; P.sta = P.maxSta; G.checkpoint = s.id; SFX.heart(); toast('Health restored · checkpoint set'); saveGame(); return; }
  if (s.solved) return claimShard(s);
  if (s.id === 'weight') { if (s.cageOpen) { solveShrine(s); return; } await say('Inscription', ['"The light rests behind iron. Only true weight may lift the bars."', 'A worn stone plate sits nearby. Something heavy must press it down.']); G.known.weight = true; return; }
  G.known[s.id] = true;
  startTrial(s);
}
function solveShrine(s) { if (s.solved) return; s.solved = true; if (G.trial && G.trial.s === s) endTrial(); s.orb.visible = true; SFX.shrine(); banner('Trial complete', s.name, 3); spawnBurst(s.x, s.y + 2.4, s.z, 0xffc070, 40, 7, .12, { grav: -1 }); }
async function claimShard(s) {
  s.solved = false; s.orb.visible = false; G.shrines[s.id] = 1; G.shards++; P.maxHp += 4; P.hp = P.maxHp; G.checkpoint = s.id;
  s.rune.material.color.setHex(0x6fd0ff); s.gem.material.color.setHex(0x6fd0ff); saveGame();
  await cineShard(s);
  await showGet('shard', `Ember Shard ${G.shards}/4`, G.shards < 4 ? 'A piece of the old light. Your heart grows stronger: +1 heart container.' : 'All four shards burn together. The barrier around the Ember Spire is weakening.');
  if (G.shards >= 4 && G.quest.main < 2) { G.quest.main = 2; await cineBarrier(); banner('The Spire awaits', 'Enter the Ember Spire', 3.5); }
  saveGame();
}

/* ---- trial objects ---- */
// sight crystals
SH.sight.crystals.forEach((c, i) => {
  c.mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.8, 0), new THREE.MeshToonMaterial({ color: 0x7a8aa8, gradientMap: gradTex, emissive: 0x223344 })); c.mesh.position.set(c.x, c.y, c.z); scene.add(c.mesh);
  c.lit = false;
  HITTABLES.push({ x: c.x, y: c.y, z: c.z, r: 1, onHit(dmg, kind) { const T = G.trial; if (!T || T.s.id !== 'sight') { if (!G.shrines.sight && !SH.sight.solved) toast('The crystal hums... begin the trial at the shrine'); return; } if (c.lit) return; c.lit = true; SFX.crystal(); c.mesh.material.color.setHex(0xffa040); c.mesh.material.emissive.setHex(0xff6a10); spawnBurst(c.x, c.y, c.z, 0xffc070, 20, 6, .1); if (SH.sight.crystals.every(q => q.lit)) solveShrine(SH.sight); } });
});
// weight: block, plate, cage
(function () {
  const s = SH.weight, b = s.block;
  b.mesh = new THREE.Mesh(new THREE.BoxGeometry(b.s, b.s, b.s), TOON(0x9a92a2)); b.mesh.castShadow = b.mesh.receiveShadow = true; scene.add(b.mesh);
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(b.s * .7, b.s * .7), glowMat(0xff8a3d)); for (let i = 0; i < 4; i++) { const r = rune.clone(); r.rotation.y = i * Math.PI / 2; r.position.set(Math.sin(i * Math.PI / 2) * (b.s / 2 + .01), 0, Math.cos(i * Math.PI / 2) * (b.s / 2 + .01)); b.mesh.add(r); }
  b.box = addBox(0, 0, 0, 0, 0);
  s.plateMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, .25, 16), TOON(0x6f6a7a)); s.plateMesh.position.set(s.plate.x, groundH(s.plate.x, s.plate.z) + .1, s.plate.z); scene.add(s.plateMesh);
  const pr = new THREE.Mesh(new THREE.TorusGeometry(1.1, .05, 4, 32), glowMat(0xff8a3d)); pr.rotation.x = Math.PI / 2; pr.position.y = .14; s.plateMesh.add(pr);
  s.cage = new THREE.Group(); s.cage.position.set(s.x, s.y, s.z); scene.add(s.cage); s.cageCols = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M(new THREE.CylinderGeometry(.08, .08, 3.4, 6), TOON(0x3a3640), Math.cos(a) * 2.2, 1.7, Math.sin(a) * 2.2, s.cage); s.cageCols.push(addCol(s.x + Math.cos(a) * 2.2, s.z + Math.sin(a) * 2.2, .3)); }
  M(new THREE.TorusGeometry(2.2, .1, 5, 24), TOON(0x3a3640), 0, 3.4, 0, s.cage).rotation.x = Math.PI / 2;
  s.cageK = 0; s.cageOpen = false;
  function place() { const y = groundH(b.x, b.z); b.y = y; b.mesh.position.set(b.x, y + b.s / 2 - .05, b.z); const h = b.s / 2; Object.assign(b.box, { x0: b.x - h, x1: b.x + h, z0: b.z - h, z1: b.z + h, top: y + b.s }); }
  b.place = place; place();
  PLATS.push(b.plat = { type: 'b', x0: 0, x1: 0, z0: 0, z1: 0, y: 0 });
})();
function updateBlock(dt) {
  const s = SH.weight, b = s.block; if (s.cageOpen && !G.trial) { /* keep */ }
  const h = b.s / 2, dx = P.pos.x - b.x, dz = P.pos.z - b.z;
  const mv = moveInput();
  if (P.onGround && Math.abs(P.pos.y - b.y) < 1 && mv.lengthSq() > .3 && Math.max(Math.abs(dx), Math.abs(dz)) < h + .75) {
    let ax = 0, az = 0; if (Math.abs(dx) > Math.abs(dz)) ax = -Math.sign(dx); else az = -Math.sign(dz);
    const dot = mv.x * ax + mv.z * az;
    if (dot > .6) {
      const sp = 1.7 * dt, nx = b.x + ax * sp, nz = b.z + az * sp, ng = groundH(nx, nz);
      if (Math.hypot(nx - s.x, nz - s.z) < 13 && Math.hypot(nx - s.x, nz - s.z) > 4.6 && Math.abs(ng - b.y) < .8) { b.x = nx; b.z = nz; b.place(); P.pushing = true; if (Math.random() < .1) spawnBurst(b.x - ax * h, b.y + .1, b.z - az * h, 0xc8b89a, 2, 1.5, .08); }
    }
  }
  Object.assign(b.plat, { x0: b.x - h, x1: b.x + h, z0: b.z - h, z1: b.z + h, y: b.y + b.s });
  const onPlate = Math.hypot(b.x - s.plate.x, b.z - s.plate.z) < 1.3;
  const heroOn = Math.hypot(P.pos.x - s.plate.x, P.pos.z - s.plate.z) < 1.4 && P.onGround;
  s.plateMesh.position.y = groundH(s.plate.x, s.plate.z) + (onPlate ? -.05 : heroOn ? .04 : .1);
  if (heroOn && !onPlate && !s.cageOpen && !s.plateHint) { s.plateHint = true; toast('The plate barely moves. You are not heavy enough.'); }
  if (onPlate && !s.cageOpen) { s.cageOpen = true; SFX.reveal(); toast('The iron bars sink into the ground'); s.cageCols.forEach(c => c.off = true); G.known.weight = true; }
  s.cageK = lerp(s.cageK, s.cageOpen ? 1 : 0, 1 - Math.exp(-1.5 * dt)); s.cage.position.y = s.y - s.cageK * 3.5;
}
// wind rings
const RINGS = [];
(function () {
  const s = SH.wind, cx = WP.x, cz = (WP.z + s.z) / 2, R = 36;
  for (let i = 1; i <= 6; i++) {
    const ph = i / 6 * Math.PI * 1.05, x = cx + Math.sin(ph) * R, z = cz - Math.cos(ph) * R;
    const y = Math.max(lerp(WP.top - 3, s.y + 6, i / 6), groundH(x, z) + 6);
    const m = new THREE.Mesh(new THREE.TorusGeometry(2.8, .2, 8, 32), glowMat(0x9ff0ff)); m.position.set(x, y, z);
    const nx = Math.cos(ph), nz = Math.sin(ph); m.lookAt(x + nx, y, z + nz); m.visible = false; scene.add(m);
    RINGS.push({ x, y, z, m, got: false });
  }
})();

/* ---------- trials ---------- */
const BLADE_WAVES = [['blob', 'blob', 'blob', 'blob'], ['grub', 'grub', 'archer'], ['brute', 'grub', 'grub']];
function startTrial(s) {
  if (G.trial) return;
  G.trial = { s, t: 0, wave: 0, left: s.id === 'sight' ? 50 : s.id === 'wind' ? 70 : 0, list: [] };
  SFX.reveal(); banner(s.name, s.desc, 3);
  if (s.id === 'blade') spawnWave();
  if (s.id === 'sight') { s.crystals.forEach(c => { c.lit = false; c.mesh.material.color.setHex(0xa8d8ff); c.mesh.material.emissive.setHex(0x3a6aa0); }); toast('Use your bow (hold R) or reach them however you can'); }
  if (s.id === 'wind') { RINGS.forEach(r => { r.got = false; r.m.visible = true; r.m.material.color.setHex(0x9ff0ff); }); toast('Climb the Wind Pillar and glide through every ring'); }
}
function spawnWave() {
  const T = G.trial, s = T.s, list = BLADE_WAVES[T.wave];
  T.list = list.map((ty, i) => { const a = i / list.length * TAU + T.wave; const e = spawnEnemy(ty, s.x + Math.cos(a) * 13, s.z + Math.sin(a) * 13, { trial: true, alertBoost: 4 }); e.state = 'alert'; e.alert.visible = true; return e; });
  toast(`Wave ${T.wave + 1} of ${BLADE_WAVES.length}`);
}
function endTrial(fail) {
  const T = G.trial; if (!T) return; G.trial = null; $('#trialbar').classList.add('hidden');
  if (T.s.id === 'blade') T.list.forEach(e => { if (e.alive) killEnemy(e, true); });
  if (T.s.id === 'wind') RINGS.forEach(r => r.m.visible = false);
  if (T.s.id === 'sight' && fail) T.s.crystals.forEach(c => { c.lit = false; c.mesh.material.color.setHex(0x7a8aa8); c.mesh.material.emissive.setHex(0x223344); });
  if (fail) { toast('The trial fades. Try again at the shrine.'); SFX.die(); }
}
function updateTrial(dt) {
  const T = G.trial; if (!T) return; const s = T.s; T.t += dt;
  const bar = $('#trialbar'); bar.classList.remove('hidden');
  const dist = Math.hypot(P.pos.x - s.x, P.pos.z - s.z);
  if (s.id === 'blade') {
    bar.textContent = `${s.name} · Wave ${T.wave + 1}/${BLADE_WAVES.length}`;
    if (dist > 48 || P.dead) return endTrial(true);
    if (T.list.every(e => !e.alive)) { T.wave++; if (T.wave >= BLADE_WAVES.length) solveShrine(s); else spawnWave(); }
  } else {
    T.left -= dt; const n = s.id === 'sight' ? s.crystals.filter(c => c.lit).length + '/3 crystals' : RINGS.filter(r => r.got).length + '/6 rings';
    bar.textContent = `${s.name} · ${n} · ${Math.ceil(T.left)}s`;
    if (T.left <= 0 || P.dead) return endTrial(true);
    if (s.id === 'wind') {
      RINGS.forEach(r => { r.m.rotation.z += dt; if (!r.got && Math.hypot(P.pos.x - r.x, P.pos.y + 1 - r.y, P.pos.z - r.z) < 3) { r.got = true; r.m.material.color.setHex(0xffb060); SFX.ring(); P.sta = Math.min(P.maxSta, P.sta + 30); P.exhausted = false; spawnBurst(r.x, r.y, r.z, 0x9ff0ff, 24, 6, .1); } });
      if (RINGS.every(r => r.got)) { RINGS.forEach(r => r.m.visible = false); solveShrine(s); }
    }
  }
}

/* ---------- camps: enemies, chests, crates ---------- */
CAMPS.forEach((c, i) => {
  c.enemies = [];
  const n = c.brute ? 1 : 2 + (i % 2);
  for (let k = 0; k < n; k++) { const a = k / n * TAU + i; c.enemies.push(spawnEnemy(k === 0 && i % 3 === 0 && !c.brute ? 'archer' : 'grub', c.x + Math.cos(a) * 4.5, c.z + Math.sin(a) * 4.5, { camp: c })); }
  if (c.brute) c.enemies.push(spawnEnemy('brute', c.x + 3, c.z - 3, { camp: c }));
  const content = c.satchel ? { kind: 'satchel' } : c.brute && i === 1 ? { kind: 'stamina' } : [{ kind: 'gems', val: 30 }, { kind: 'arrows', val: 12 }, { kind: 'gems', val: 50 }, { kind: 'potion' }][i % 4];
  const a = i * 1.7 + 2.2, cx = c.x + Math.cos(a) * 7.5, cz = c.z + Math.sin(a) * 7.5;
  c.chest = addChest('camp' + i, cx, cz, groundH(cx, cz), content, { camp: c });
  if (G.chests['camp' + i]) c.cleared = true;
  for (let k = 0; k < 2; k++) { const b = i * 2.3 + k * 2.5 + 1; addCrate(c.x + Math.cos(b) * 8.5, c.z + Math.sin(b) * 8.5); }
  // campfire
  const f = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.1, 7), glowMat(0xff8a30)); f.position.set(c.x, c.y + .55, c.z); scene.add(f); c.fire = f;
});
RUINS.forEach((r, i) => { if (i % 2 === 0) { const a = i * 2.1, x = r.x + Math.cos(a) * 4, z = r.z + Math.sin(a) * 4; addChest('ruin' + i, x, z, groundH(x, z), [{ kind: 'item', id: 'axe_wood' }, { kind: 'arrows', val: 8 }, { kind: 'item', id: 'dagger' }, { kind: 'item', id: 'shield_spiked' }, { kind: 'item', id: 'xbow_light' }, { kind: 'gems', val: 40 }, { kind: 'item', id: 'shield_barb' }, { kind: 'item', id: 'royal_blade' }][(i / 2) % 8]); } else addCrate(r.x + 3, r.z - 3); });
// roaming blobs
seedN = 31337;
for (let i = 0, tries = 0; i < 52 && tries < 2000; tries++) {
  const a = sr(0, TAU), r = sr(70, 520), x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundH(x, z), t = typeAt(x, z);
  if (h < 2 || t === 5 || t === 7 || t === 3 || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 95 || Math.hypot(x - ARENA.x, z - ARENA.z) < 45) continue;
  spawnEnemy('blob', x, z); if (srand() < .4) spawnEnemy('blob', x + 2.5, z + 1.5); i++;
}

/* ---------- Ember Spire barrier ---------- */
const barrierMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 1 } },
  vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'uniform float t,a;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float f=pow(1.-abs(dot(vN,vV)),2.5);float hx=step(.92,fract(vP.y*.35+t*.15))*.5+step(.96,fract(atan(vP.z,vP.x)*6.+t*.1))*.4;gl_FragColor=vec4(vec3(1.,.5,.18)*(f*.9+hx*.25+.04),1.)*a;}'
});
const barrier = new THREE.Mesh(new THREE.SphereGeometry(32, 48, 24, 0, TAU, 0, Math.PI / 2), barrierMat); barrier.position.set(ARENA.x, ARENA.y - 2, ARENA.z); scene.add(barrier);
const emberFlame = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), glowMat(0x5a3a2a)); emberFlame.position.set(0, groundH(0, -112) + 64, -112); scene.add(emberFlame);
G.barrier = { down: false, k: 1 };
async function bossIntro() {
  G.barrier.down = true; G.cine = true; document.body.classList.add('cine'); if (P.lock) setLock(null); if (P.aim) aimEnd(false);
  P.vel.set(0, 0, 0); P.gliding = false;
  await cineWarden({ hold: true });
  G.cine = false; G.cineCam = null; document.body.classList.remove('cine'); G.arenaLock = true;
  const d = Math.hypot(P.pos.x - ARENA.x, P.pos.z - ARENA.z); if (d > 26) { P.pos.x = ARENA.x + (P.pos.x - ARENA.x) / d * 24; P.pos.z = ARENA.z + (P.pos.z - ARENA.z) / d * 24; P.pos.y = getFloor(P.pos.x, P.pos.z); }
}
async function onBossDefeated() {
  G.bossDone = true; G.quest.main = 3; G.arenaLock = false; G.warm = 1; G.checkpoint = 'village';
  ENEMIES.filter(e => e.trial && e.alive).forEach(e => killEnemy(e, true));
  saveGame(); await cineVictory(BOSS ? BOSS.x : ARENA.x, BOSS ? BOSS.z : ARENA.z - 14); emberFlame.material.color.setHex(0xffa040); await wait(600);
  const s = G.stats; $('#wstats').innerHTML = `<div><b>${fmtTime(s.play)}</b>played</div><div><b>${s.kills}</b>foes defeated</div><div><b>${s.deaths}</b>falls</div><div><b>${lanternCount()}/15</b>lanterns</div>`;
  $('#win').classList.remove('hidden'); G.paused = true; if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); }
}
$('#wcont').onclick = () => { $('#win').classList.add('hidden'); G.paused = false; tryLock(true); };
const fmtTime = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}h ${m}m` : `${m}m`; };

/* ---------- NPC talk ---------- */
addInter({ x: NPCSPOTS.maren.x, z: NPCSPOTS.maren.z, y: VY + 1, r: 3, label: () => 'Talk to Elder Maren', act: talkMaren });
addInter({ x: NPCSPOTS.pip.x, z: NPCSPOTS.pip.z, y: VY + 1, r: 3, label: () => 'Talk to Pip', act: talkPip });
addInter({ x: VILLAGE.x + 7, z: VILLAGE.z - 48, y: groundH(VILLAGE.x + 7, VILLAGE.z - 48) + 1, r: 3, label: () => 'Talk to Captain Orrin', act: () => say('Captain Orrin', G.bossDone ? ['The skeletons have gone quiet since the Spire lit up again. Whatever you did, thank you.'] : isNight() ? ['Stay close to the lanterns after dark. The wisps don\'t like the light.', 'Out in the wilds they come for anyone alone.'] : ['Halt! ...Oh, it\'s you. Good to see you on your feet.', 'Skeleton warbands roam closer every week. If you head out, keep your shield up and <em>block just as they swing</em>. It throws them off balance.']) });
addInter({ x: VILLAGE.x - 4, z: VILLAGE.z + 12, y: VY + 1, r: 2.6, label: () => 'Rest at the hearthstone', act: () => { P.hp = P.maxHp; P.sta = P.maxSta; G.checkpoint = 'village'; SFX.heart(); toast('Health restored · checkpoint set'); saveGame(); } });
async function talkMaren() {
  const q = G.quest;
  if (q.main === 0) {
    await say('Elder Maren', [
      'Ah, you\'re awake. The fever finally broke.',
      'Look around you, child. The grass greys at the edges and the nights grow longer. <em>The Ember is fading.</em>',
      'For a thousand years it burned atop the Spire and kept these wilds alive. Now something hollow sits there, drinking its light.',
      'Four shrines still hold <em>shards of the Ember</em>. Gather all four, and the barrier around the Spire will let you pass.',
      'You\'ll need a way to cross this land. Here, take my old sailcloth.'
    ]);
    HAS.glider = true; await showGet('glider', 'Windsail', 'Jump, then press Jump again in the air to glide. Gliding uses stamina.');
    await say('Elder Maren', [
      'Climb the <em>watchtowers</em> to see the land from above. The nearest shrine lies west, in <em>Thornwood</em>.',
      'And if you happen upon any old <em>festival lanterns</em> out there, take them. I\'d love to see them lit again.',
      'Go carefully. The hollow creatures are bolder at night.'
    ]);
    q.main = 1; q.lant = 1; G.known.blade = true; saveGame(); return;
  }
  if (q.main === 3) {
    await say('Elder Maren', ['You did it... I can feel warmth in these old bones again.', 'Listen. Birdsong. I had forgotten what it sounded like.', 'Take this. It\'s not much, but you earned every gem of it.']);
    G.gems += 500; bumpGems(); toast('+500 gems'); q.main = 4; saveGame(); return;
  }
  const n = lanternCount(), lines = [];
  const R = G.rewards;
  if (n >= 5 && !R.l5) { R.l5 = 1; lines.push(`Five lanterns already! Here, for your trouble.`); G.gems += 100; toast('+100 gems'); }
  if (n >= 10 && !R.l10) { R.l10 = 1; lines.push('Ten! My late husband made quivers. Take his best one.'); await say('Elder Maren', lines.splice(0)); G.maxArrows = 50; G.arrows = 50; await showGet('quiver', 'Great Quiver', 'You can now carry 50 arrows.'); }
  if (n >= 15 && !R.l15) { R.l15 = 1; await say('Elder Maren', ['Every last lantern... the festival square will glow again. Hold still, child.']); P.maxHp += 4; P.hp = P.maxHp; await showGet('heart', 'Heart Container', 'Maren\'s blessing. You gain one more heart.'); }
  if (lines.length) await say('Elder Maren', lines);
  const tips = q.main === 2 ? ['The barrier answers to the shards now. Go to the <em>Ember Spire</em>, north of here. Be ready.'] :
    [`You carry <em>${G.shards} of 4</em> shards. ${G.shards === 0 ? 'Thornwood lies to the west.' : 'The watchtowers will show you where the others rest.'}`,
     n < 15 ? `Lanterns found: <em>${n}/15</em>. I have something for you at five, ten and fifteen.` : 'Thank you for the lanterns, truly.'];
  await say('Elder Maren', tips);
}
async function talkPip() {
  const q = G.quest;
  if (q.v && q.v.dov === 1) { await say('Pip', ['A parcel from Dov? Eggs! Not one cracked. Here, courier\'s fee.']); q.v.dov = 2; pay(40); saveGame(); }
  if (!q.pipMet) { q.pipMet = 1; await say('Pip', ['Welcome to <em>Pip\'s Provisions</em>! Arrows, tonics, the finest goods in Meadowrest.', '...Also the only goods in Meadowrest. Times are hard.']); }
  if (q.pip === 0) {
    const k = await say('Pip', ['Say, you look handy with a blade. A band of rattling skeletons raided my cart and ran off with my <em>satchel</em>.', 'They camp in Thornwood, just north of the old watchtower. Get it back and I\'ll pay you well.'], ['I\'ll get it back', 'Maybe later']);
    if (k === 0) { q.pip = G.satchel ? 2 : 1; toast('New quest: Pip\'s Satchel'); saveGame(); }
  }
  if (q.pip === 2 && G.satchel) {
    await say('Pip', ['My satchel! And my lucky spoon is still in it! Here, take this, friend.']);
    G.satchel = false; q.pip = 3; G.gems += 150; G.arrows = Math.min(G.maxArrows, G.arrows + 10); bumpGems(); toast('+150 gems · +10 arrows'); SFX.chest(); saveGame();
  }
  for (;;) {
    const junk = ['jelly', 'bone', 'essence'].reduce((s, id) => s + (G.inv && G.inv.mats[id] || 0) * ITEMS[id].sell, 0);
    const k = await say('Pip', [`What'll it be? You have <em>${G.gems} gems</em>.`], ['10 arrows · 20 gems', 'Red Tonic · 40 gems', junk ? `Sell monster parts · ${junk} gems` : 'Nothing to sell', 'Nothing, thanks']);
    if (k === 2) { if (junk) { ['jelly', 'bone', 'essence'].forEach(id => delete G.inv.mats[id]); G.gems += junk; bumpGems(); SFX.chest(); toast(`Sold for ${junk} gems`); } continue; }
    if (k === 3) break;
    if (k === 0) { if (G.arrows >= G.maxArrows) toast('Your quiver is full'); else if (G.gems < 20) toast('Not enough gems'); else { G.gems -= 20; G.arrows = Math.min(G.maxArrows, G.arrows + 10); SFX.gem(); toast('+10 arrows'); } }
    else if (k === 1) { if (G.potions >= 5) toast('You can carry 5 tonics'); else if (G.gems < 40) toast('Not enough gems'); else { G.gems -= 40; G.potions++; SFX.gem(); toast('+1 Red Tonic'); } }
    else break;
  }
  saveGame();
}
function drinkPotion() { if (!canAct() || G.potions <= 0) { if (G.potions <= 0) toast('No tonics left'); return; } if (P.hp >= P.maxHp) { toast('Already at full health'); return; } G.potions--; P.hp = Math.min(P.maxHp, P.hp + 12); SFX.heart(); spawnBurst(P.pos.x, P.pos.y + 1, P.pos.z, 0xff8090, 16, 3, .08, { grav: -3 }); }

/* ---------- objectives ---------- */
function objective() {
  const q = G.quest;
  if (G.challenge) return { title: G.challenge.title, text: G.challenge.text(), x: G.challenge.x, z: G.challenge.z };
  if (G.hint) { if (Math.hypot(G.hint.x - P.pos.x, G.hint.z - P.pos.z) < 8) G.hint = null; else return G.hint; }
  if (q.v && q.v.dov === 1 && q.main !== 0) return { title: 'Dov\'s Parcel', text: 'Bring the parcel to Pip', x: NPCSPOTS.pip.x, z: NPCSPOTS.pip.z };
  if (q.main === 0) return { title: 'The Fading Ember', text: 'Speak with Elder Maren', x: NPCSPOTS.maren.x, z: NPCSPOTS.maren.z };
  if (q.main === 1) {
    if (G.trial) return { title: G.trial.s.name, text: G.trial.s.desc, x: G.trial.s.x, z: G.trial.s.z };
    let best = null, bd = 1e9;
    for (const s of SHRINES) { if (G.shrines[s.id] || !G.known[s.id]) continue; const d = Math.hypot(s.x - P.pos.x, s.z - P.pos.z); if (d < bd) { bd = d; best = s; } }
    if (best) return { title: 'The Fading Ember', text: `${best.solved ? 'Claim the shard at' : 'Visit'} the ${best.name} · ${G.shards}/4`, x: best.x, z: best.z };
    let bt = null; bd = 1e9; for (const t of TOWERS) { if (G.towers[t.id]) continue; const d = Math.hypot(t.x - P.pos.x, t.z - P.pos.z); if (d < bd) { bd = d; bt = t; } }
    if (bt) return { title: 'The Fading Ember', text: `Climb ${bt.name} to find more shrines · ${G.shards}/4`, x: bt.x, z: bt.z };
    return { title: 'The Fading Ember', text: `Explore to find the remaining shrines · ${G.shards}/4` };
  }
  if (q.main === 2) return { title: 'The Ember Spire', text: 'Defeat the Hollow Warden', x: ARENA.x, z: ARENA.z };
  if (q.main === 3) return { title: 'Homecoming', text: 'Return to Elder Maren', x: NPCSPOTS.maren.x, z: NPCSPOTS.maren.z };
  if (q.pip === 1) return { title: 'Pip\'s Satchel', text: 'Raid the skeleton camp in Thornwood', x: CAMPS[2].x, z: CAMPS[2].z };
  if (q.pip === 2) return { title: 'Pip\'s Satchel', text: 'Return the satchel to Pip', x: NPCSPOTS.pip.x, z: NPCSPOTS.pip.z };
  return { title: 'Free roam', text: `Lanterns ${lanternCount()}/15 · chests ${Object.keys(G.chests).length}/${CHESTS.length}` };
}

/* ---------- fog of war ---------- */
const FOGN = 96, FOG = new Uint8Array(FOGN * FOGN);
const fogCanvas = document.createElement('canvas'); fogCanvas.width = fogCanvas.height = MAPN;
const fctx = fogCanvas.getContext('2d');
function resetFog() { fctx.globalCompositeOperation = 'source-over'; fctx.fillStyle = '#d8cdb0'; fctx.fillRect(0, 0, MAPN, MAPN); fctx.globalAlpha = .1; for (let i = 0; i < 1800; i++) { fctx.fillStyle = Math.random() < .5 ? '#b9ab8a' : '#efe6cf'; fctx.fillRect(Math.random() * MAPN, Math.random() * MAPN, 2, 2); } fctx.globalAlpha = 1; }
resetFog();
function fogHole(x, z, r) { const [mx, my] = w2m(x, z); const mr = r / WS * MAPN; fctx.globalCompositeOperation = 'destination-out'; const g = fctx.createRadialGradient(mx, my, mr * .55, mx, my, mr); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); fctx.fillStyle = g; fctx.beginPath(); fctx.arc(mx, my, mr, 0, TAU); fctx.fill(); fctx.globalCompositeOperation = 'source-over'; }
function revealFog(x, z, r, big) {
  const c = WS / FOGN; let changed = false;
  for (let j = Math.floor((z - r + HALF) / c); j <= Math.floor((z + r + HALF) / c); j++) for (let i = Math.floor((x - r + HALF) / c); i <= Math.floor((x + r + HALF) / c); i++) {
    if (i < 0 || j < 0 || i >= FOGN || j >= FOGN) continue; const cx = -HALF + (i + .5) * c, cz = -HALF + (j + .5) * c;
    if (Math.hypot(cx - x, cz - z) < r && !FOG[j * FOGN + i]) { FOG[j * FOGN + i] = 1; changed = true; }
  }
  if (changed || big) fogHole(x, z, r);
}
function fogFromStr(s) { resetFog(); FOG.fill(0); if (!s) return; const b = atob(s); const c = WS / FOGN; for (let i = 0; i < FOG.length; i++) { if ((b.charCodeAt(i >> 3) >> (i & 7)) & 1) { FOG[i] = 1; fogHole(-HALF + ((i % FOGN) + .5) * c, -HALF + (Math.floor(i / FOGN) + .5) * c, c * 1.15); } } }
function fogToStr() { const bytes = new Uint8Array(Math.ceil(FOG.length / 8)); for (let i = 0; i < FOG.length; i++) if (FOG[i]) bytes[i >> 3] |= 1 << (i & 7); let s = ''; bytes.forEach(b => s += String.fromCharCode(b)); return btoa(s); }

/* ---------- save / load ---------- */
/* TEMP testing helper: unlock all progress, gear and upgrades, then reload into the save */
function unlockAll() {
  TOWERS.forEach(t => G.towers[t.id] = 1); SHRINES.forEach(s => { G.known[s.id] = true; G.shrines[s.id] = 1; });
  G.known.blade = true; G.shards = SHRINES.length; G.barrier.down = true;
  G.gems = Math.max(G.gems, 9999); G.maxArrows = 50; G.arrows = 50; G.potions = 5; G.satchel = false;
  P.maxHp = Math.max(P.maxHp, 12 + SHRINES.length * 4 + 4); P.hp = P.maxHp; P.maxSta = Math.max(P.maxSta, 250); P.sta = P.maxSta;
  LANTERNS.forEach(L => G.lanterns[L.id] = 1); G.quest.lant = Math.max(G.quest.lant || 0, 1); Object.assign(G.rewards, { l5: 1, l10: 1, l15: 1 });
  const I = G.inv || (G.inv = newInventory());
  for (const [id, d] of Object.entries(ITEMS)) {
    if (d.cat === 'weapons' || d.cat === 'shields' || d.cat === 'bows') { if (!I[d.cat].some(x => x.id === id) && I[d.cat].length < MAX[d.cat]) I[d.cat].push({ id, dur: d.dur }); else { const x = I[d.cat].find(x => x.id === id); if (x) x.dur = d.dur; } }
    else if (d.cat === 'mats') I.mats[id] = 20;
  }
  revealFog(0, 0, 2000, true); saveGame(); SFX.reveal(); toast('Everything unlocked · reloading');
  setTimeout(() => location.reload(), 900);
}
function saveGame() {
  if (!G.started) return;
  store.set(SAVE, { v: 1, inv: G.inv, pos: [P.pos.x, P.pos.y, P.pos.z], yaw: P.yaw, hp: P.hp, maxHp: P.maxHp, maxSta: P.maxSta, gems: G.gems, arrows: G.arrows, maxArrows: G.maxArrows, potions: G.potions, shards: G.shards, glider: HAS.glider, satchel: G.satchel,
    quest: G.quest, shrines: G.shrines, towers: G.towers, chests: G.chests, lanterns: G.lanterns, rewards: G.rewards, known: G.known, checkpoint: G.checkpoint, clock: G.clock, day: G.day, stats: G.stats, fog: fogToStr(), bossDone: G.bossDone, warm: G.warm, cuts: null, stars: G.stars, orrery: G.orrery || 0, pin: G.pin || null, pearls: G.pearls || {}, ach: G.ach || {}, captains: G.captains || {} });
}
function loadGame(d) {
  P.pos.set(...d.pos); P.yaw = d.yaw; P.maxHp = d.maxHp; P.hp = Math.max(4, d.hp); P.maxSta = d.maxSta; P.sta = P.maxSta;
  Object.assign(G, { gems: d.gems, arrows: d.arrows, maxArrows: d.maxArrows, potions: d.potions, shards: d.shards, satchel: d.satchel, quest: d.quest, shrines: d.shrines, towers: d.towers, chests: d.chests, lanterns: d.lanterns, rewards: d.rewards || {}, known: d.known || {}, checkpoint: d.checkpoint, clock: d.clock, day: d.day, stats: d.stats, bossDone: d.bossDone, warm: d.warm || 0, stars: d.stars || {}, orrery: d.orrery || 0, pin: d.pin || null, pearls: d.pearls || {}, ach: d.ach || {}, captains: d.captains || {} });
  HAS.glider = !!d.glider; fogFromStr(d.fog); G.inv = d.inv || newInventory();
  applyWorldState();
}
function applyWorldState() {
  CHESTS.forEach(c => { c.opened = !!G.chests[c.id]; c.lid.rotation.x = c.opened ? -1.9 : 0; if (c.camp && c.opened) c.locked = false; });
  LANTERNS.forEach(L => { L.got = !!G.lanterns[L.id]; L.g.visible = !L.got; L.g.userData.gone = L.got; });
  TOWERS.forEach(t => t.crystal.material.color.setHex(G.towers[t.id] ? 0x6fe8ff : 0x6a7a8a));
  SHRINES.forEach(s => { const d = !!G.shrines[s.id]; s.rune.material.color.setHex(d ? 0x6fd0ff : 0xff8a3d); s.gem.material.color.setHex(d ? 0x6fd0ff : 0xff8a3d); s.solved = false; s.orb.visible = false; });
  if (G.shrines.weight) { SH.weight.cageOpen = true; SH.weight.cageCols.forEach(c => c.off = true); }
  if (G.bossDone) { G.barrier.down = true; emberFlame.material.color.setHex(0xffa040); }
}
function checkpointPos() {
  const id = G.checkpoint;
  if (id === 'village' || !id) return { x: VILLAGE.x - 4, z: VILLAGE.z + 15 };
  const s = SH[id]; if (s) return { x: s.x + 4, z: s.z + 4 };
  const t = TOWERS.find(t => t.id === id); if (t) return { x: t.x, z: t.z + 6 };
  return { x: VILLAGE.x, z: VILLAGE.z + 15 };
}
function teleport(x, z) { P.pos.set(x, getFloor(x, z, groundH(x, z) + 1) + .1, z); P.vel.set(0, 0, 0); P.lastSafe.copy(P.pos); CAM.tgt.set(x, P.pos.y + 1.5, z); grassC.x = 1e9; rebuildGrass(true); vegLodFlush(x, z); }

/* ---------- death / respawn ---------- */
function showOver() { $('#over').classList.remove('hidden'); if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); } }
$('#revive').onclick = async () => {
  $('#over').classList.add('hidden'); await fade(true);
  if (G.trial) endTrial(true);
  if (BOSS) { scene.remove(BOSS.g); ENEMIES.splice(ENEMIES.indexOf(BOSS), 1); BOSS = null; $('#bossbar').classList.add('hidden'); G.barrier.down = false; G.arenaLock = false; waveMesh.visible = false; clearTele(); ENEMIES.filter(e => e.trial && e.alive).forEach(e => killEnemy(e, true)); }
  for (const p of PROJ) scene.remove(p.mesh); PROJ.length = 0;
  ENEMIES.forEach(e => { if (e.alive && e.state !== 'idle') { e.state = 'return'; e.st = 0; } });
  P.dead = false; P.hp = P.maxHp; P.sta = P.maxSta; P.exhausted = false; P.iframe = 2; cur.rootX = 0; POSE.rootX = 0;
  const c = checkpointPos(); teleport(c.x, c.z); saveGame();
  warpFx('in', P.pos.x, P.pos.y, P.pos.z, 0xffd08a); HV.warpK = -1; await fade(false); tryLock(true);
};

/* ---------- world animation ---------- */
let wispT = 0;
function updateWorld(dt) {
  const t = G.time0;
  SHRINES.forEach(s => { s.gem.rotation.y += dt; s.gem.position.y = s.y + 2.1 + Math.sin(t * 2) * .1; if (s.orb.visible) { s.orb.position.y = s.y + 2.6 + Math.sin(t * 2.5) * .15; s.orb.scale.setScalar(1 + Math.sin(t * 6) * .06); if (Math.random() < .3) PART.spawn({ x: s.x + rand(-1, 1), y: s.y + 2, z: s.z + rand(-1, 1), vx: 0, vy: 1.5, vz: 0, life: 1, size: .07, col: 0xffc070, grav: 0 }); } s.rune.material.opacity = 1; });
  TOWERS.forEach(tw => { tw.crystal.rotation.y += dt * .8; tw.crystal.position.y = tw.top + 2.4 + Math.sin(t * 1.5 + tw.x) * .12; });
  LANTERNS.forEach(L => { if (!L.got) L.lan.rotation.z = Math.sin(t * 1.4 + L.x) * .12; });
  CAMPS.forEach(c => { if (!c.fire) return; c.fire.scale.set(1 + Math.sin(t * 13 + c.x) * .12, 1 + Math.sin(t * 17 + c.z) * .2, 1 + Math.cos(t * 11) * .12); if (Math.random() < dt * 8 && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 60) PART.spawn({ x: c.x + rand(-.3, .3), y: c.y + 1, z: c.z + rand(-.3, .3), vx: rand(-.3, .3), vy: rand(1.5, 3), vz: rand(-.3, .3), life: rand(.5, 1), size: .07, col: 0xffb050, grav: 0 }); });
  updateVillagers(dt);
  for (const id in NPCS) { const n = NPCS[id]; const d = Math.hypot(P.pos.x - n.g.position.x, P.pos.z - n.g.position.z); const want = d < 8 ? angDiff(n.g.rotation.y, Math.atan2(P.pos.x - n.g.position.x, P.pos.z - n.g.position.z)) : 0; n.look = lerp(n.look || 0, clamp(want, -1, 1), 1 - Math.exp(-4 * dt)); if (n.anim) { if (d < 90) n.anim.update(dt); if (n.headBone) { if (n.model && n.model.userData.bones) headLook(n.model, n.headBone, P.pos.x, P.pos.y + 1.5, P.pos.z, d < 8, dt); else n.headBone.rotation.y += n.look * .8; } } else { n.head.rotation.y = n.look; n.g.children[0].scale.y = 1 + Math.sin(t * 2 + n.g.position.x) * .015; } }
  const showQ = G.quest.main === 0 || G.quest.main === 3 ? NPCS.maren : (G.quest.pip === 2 ? NPCS.pip : null);
  questMark.visible = !!showQ; if (showQ) questMark.position.set(showQ.g.position.x, showQ.g.position.y + 2.5 + Math.sin(t * 3) * .1, showQ.g.position.z);
  updateBlock(dt);
  // barrier
  if (!G.barrier.down) { barrierMat.uniforms.a.value = lerp(barrierMat.uniforms.a.value, G.shards >= 4 ? 1.3 : .8, .05); if (G.shards >= 4 && !G.bossDone && Math.hypot(P.pos.x - ARENA.x, P.pos.z - ARENA.z) < 36 && !BOSS) bossIntro(); }
  else barrierMat.uniforms.a.value = Math.max(0, barrierMat.uniforms.a.value - dt * .6);
  barrier.visible = barrierMat.uniforms.a.value > .01; barrierMat.uniforms.t.value = t;
  emberFlame.scale.setScalar(1 + Math.sin(t * 3) * .05);
  // fog reveal + region
  if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) {
    cullVeg(camera.position.x, camera.position.z);
    const pr = gfx.view > 500 ? 150 : 110; for (const g of PROPS) g.visible = Math.hypot(g.position.x - P.pos.x, g.position.z - P.pos.z) < pr && !g.userData.gone;
    revealFog(P.pos.x, P.pos.z, 55);
    SHRINES.forEach(s => { if (!G.known[s.id] && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 70) { G.known[s.id] = true; toast(`Discovered: ${s.name}`); } });
    const r = regionAt(P.pos.x, P.pos.z);
    if (r !== G.region) { const last = G.regionSeen && G.regionSeen[r.id]; G.regionSeen = G.regionSeen || {}; if (G.region && (!last || t - last > 60) && !G.cine) banner(r.name, r.sub); G.regionSeen[r.id] = t; G.region = r; }
  }
  // night wisps
  wispT -= dt;
  if (wispT < 0) {
    wispT = 4; const wisps = ENEMIES.filter(e => e.type === 'wisp' && e.alive && !e.trial);
    if (isNight() && wisps.length < 3 && Math.random() < .4 && Math.hypot(P.pos.x - VILLAGE.x, P.pos.z - VILLAGE.z) > 110 && !G.trial) { const a = rand(0, TAU), x = P.pos.x + Math.cos(a) * 34, z = P.pos.z + Math.sin(a) * 34; if (groundH(x, z) > 1) spawnEnemy('wisp', x, z); }
    if (!isNight()) wisps.forEach(e => { spawnBurst(e.x, e.y + 1, e.z, 0xb07cff, 10, 2, .1); killEnemy(e, true); });
  }
}

/* ---------- sky / day-night ---------- */
const SKYC = { dayTop: C(0x2f78d8), dayHor: C(0xaed0ea), setTop: C(0x4b5fa8), setHor: C(0xffa774), nTop: C(0x060b22), nHor: C(0x1b2846) };
const _sd = new V3(), _md = new V3(), _sunS = new V3(), _shX = new V3(), _shU = new V3(), _shV = new V3(), _shC = new V3(); let shFrame = 0;
function updateSky(dt) {
  const h = G.clock % 24, a = (h - 6) / 12 * Math.PI;
  _sd.set(Math.cos(a) * .85, Math.sin(a), .35).normalize(); _md.copy(_sd).negate(); _md.y = Math.abs(_md.y) * .9 + .15; _md.normalize();
  const el = _sd.y, dayK = smooth(-.08, .22, el), dusk = clamp(1 - Math.abs(el - .02) / .22, 0, 1);
  const top = _c.copy(SKYC.nTop).lerp(SKYC.dayTop, dayK).lerp(SKYC.setTop, dusk * .55);
  const hor = _c2.copy(SKYC.nHor).lerp(SKYC.dayHor, dayK).lerp(SKYC.setHor, dusk * .75);
  if (G.warm) { top.offsetHSL(0, .05, 0); hor.lerp(C(0xffe6c8), .12 * dayK); }
  const wr = typeof WX !== 'undefined' ? WX.rain : 0; if (wr > .01) { const gr = C(0x8d969e); top.lerp(gr.clone().multiplyScalar(dayK * .8 + .2), wr * .7); hor.lerp(gr.clone().multiplyScalar(dayK * .9 + .15), wr * .65); }
  skyU.top.value.copy(top); skyU.hor.value.copy(hor); skyU.uT.value = G.time0; skyU.dk.value = dayK;
  waterMat.uniforms.sunDir.value.copy(dayK > .02 ? _sd : _md); waterMat.uniforms.skyC.value.copy(hor).lerp(top, .35); waterMat.uniforms.dayK.value = .3 + dayK * .7; skyU.sunDir.value.copy(_sd); skyU.moonDir.value.copy(_md);
  skyU.sunCol.value.setRGB(1, .75 + dayK * .2, .45 + dayK * .4).multiplyScalar(smooth(-.1, .05, el));
  waterMat.uniforms.sunCol.value.copy(skyU.sunCol.value).addScalar(dayK > .02 ? 0 : .25);
  scene.fog.color.copy(hor); renderer.setClearColor(hor);
  const ldir = dayK > .02 ? _sd : _md;
  // the shadow box follows the hero in whole shadow-map texels (light space), so shadow edges stop crawling while walking
  { const ts = 84 / (gfx.shadows || 512), up = Math.abs(ldir.y) > .99 ? _shX.set(1, 0, 0) : _shX.set(0, 1, 0);
    _shU.crossVectors(up, ldir).normalize(); _shV.crossVectors(ldir, _shU);
    const a = Math.round(P.pos.dot(_shU) / ts) * ts, b = Math.round(P.pos.dot(_shV) / ts) * ts, c = P.pos.dot(ldir);
    _shC.copy(_shU).multiplyScalar(a).addScaledVector(_shV, b).addScaledVector(ldir, c);
    sun.position.copy(_shC).addScaledVector(ldir, 120); sun.target.position.copy(_shC); }
  // shadow map: every frame on ultra, every other frame below (the stale map keeps its own matrix, so it stays aligned)
  shFrame++; renderer.shadowMap.autoUpdate = gfx.shadows >= 4096 || ORB.on || (shFrame & 1) === 0;
  sun.intensity = (dayK * 1.05 + (1 - dayK) * .34) * (1 - wr * .55); sun.color.setRGB(1, .8 + dayK * .12 - dusk * .1, .62 + dayK * .22 - dusk * .2).lerp(C(0x9fb8ff), 1 - dayK);
  hemi.intensity = .3 + dayK * .22; hemi.color.setRGB(.72 + .1 * dayK, .82 + .06 * dayK, 1); hemi.groundColor.setHex(dayK > .5 ? 0x5d6b3a : 0x2a3040);
  amb.intensity = .03 + (1 - dayK) * .1; amb.color.setHex(dayK > .5 ? 0xffffff : 0x8aa0ff);
  stars.material.opacity = clamp(1 - dayK * 1.6, 0, 1) * .9;
  if (glowMesh) { const gk = clamp(1 - dayK * 1.4, 0, 1); nightGlowMat.opacity = gk * .95; glowMesh.visible = gk > .02; }
  scene.fog.near = (isNight() ? 30 : 120) * (1 - wr * .5); scene.fog.far = gfx.view * (isNight() ? .7 : 1.12) * (1 - wr * .45);
  { // atmosphere: sun glow in the haze, morning mist in the low ground, cloud shadows drifting over the land
    const off = DEEP.under || ORB.on || SPACE.k > .02 || !!P.planet, morn = Math.exp(-Math.pow((h - 6.6) / 1.5, 2)), eve = Math.exp(-Math.pow((h - 19.6) / 1.2, 2));
    ATMO.sun[0] = _sd.x; ATMO.sun[1] = _sd.y; ATMO.sun[2] = _sd.z;
    const g = off ? 0 : (.2 + dusk * .6) * smooth(-.06, .08, el) * (1 - wr * .8), sc = skyU.sunCol.value;
    ATMO.sunCol[0] = sc.r * g; ATMO.sunCol[1] = sc.g * g * .92; ATMO.sunCol[2] = sc.b * g * .8;
    ATMO.mist[0] = off ? 0 : .0005 + .0042 * morn + .0012 * eve + .0016 * wr + (dayK < .3 ? .0008 : 0); ATMO.mist[1] = SEA + 2; ATMO.mist[2] = .075;
    const t = (G.time0 % 4000) * .045; ATMO.cloud[0] = off ? 0 : .24 * dayK * (1 - wr * .85); ATMO.cloud[1] = t; ATMO.cloud[2] = t * .37; }
  if (bloomPass) { bloomPass.strength = .26 + (1 - dayK) * .3; bloomPass.threshold = .9 - (1 - dayK) * .25; }
  if (shaftPass) { // light shafts from the sun when it is on screen
    _sunS.copy(_sd).multiplyScalar(800).add(camera.position).project(camera); const on = _sunS.z < 1 && dayK > .05, edge = on ? 1 - smooth(.55, 1.25, Math.max(Math.abs(_sunS.x), Math.abs(_sunS.y))) : 0;
    shaftPass.uniforms.sunUV.value.set(_sunS.x * .5 + .5, _sunS.y * .5 + .5); shaftPass.uniforms.asp.value = camera.aspect;
    shaftPass.uniforms.str.value = edge * (.55 + dusk * .6) * (1 - wr * .8); shaftPass.uniforms.tint.value.setRGB(1, .8 - dusk * .15, .55 - dusk * .2); }
  if (gradePass) gradePass.uniforms.gt.value = (G.time0 * 7.3) % 100;
  if (gradePass) { gradePass.uniforms.sat.value = 1.22 + G.warm * .06; gradePass.uniforms.warm.value = G.warm + dusk * .5; }
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  if (typeof starwellSky === 'function') starwellSky(dayK);
  return dayK;
}

/* ---------- HUD ---------- */
const heartSVG = (fill, shine) => `<svg viewBox="0 0 24 24"><path d="M12 21.6C5 16.6 1.5 13 1.5 8.6 1.5 5.4 4 3 7 3c2 0 3.8 1 5 2.8C13.2 4 15 3 17 3c3 0 5.5 2.4 5.5 5.6 0 4.4-3.5 8-10.5 13z" fill="${fill}" stroke="#14110d" stroke-width="1.6"/>${shine ? '<path d="M12 21.6C7 18 4 15 3.2 11.5c3 2.5 6 3.6 8.8 3.6s5.8-1.1 8.8-3.6C20 15 17 18 12 21.6z" fill="rgba(90,0,10,.35)"/><ellipse cx="7" cy="7.2" rx="2.2" ry="1.4" transform="rotate(-30 7 7.2)" fill="rgba(255,255,255,.75)"/>' : ''}</svg>`;
let lastHP = null;
let hudHP = '';
const miniCtx = $('#mini').getContext('2d');
let miniT = 0;
function updateHUD(dt) {
  if (!G.started) return;
  const xh = G.extraHp || 0, key = P.hp + '/' + P.maxHp + '/' + xh;
  if (key !== hudHP) {
    hudHP = key; const n = (P.maxHp + xh) / 4; let h = '';
    const hitIdx = lastHP !== null && P.hp < lastHP ? Math.floor((P.hp) / 4) : -1;
    for (let i = 0; i < n; i++) { const f = clamp(P.hp - i * 4, 0, 4) / 4; h += `<div class="hrt${P.hp <= 4 && f > 0 ? ' pulse' : ''}${i === hitIdx ? ' hit' : ''}">${heartSVG('#3a1c1a')}<div class="f" style="width:${f * 100}%">${heartSVG(i >= P.maxHp / 4 ? '#ffd23a' : '#e8424a', true)}</div></div>`; }
    $('#hearts').innerHTML = h; lastHP = P.hp;
  }
  updateGearHUD();
  $('#gems').textContent = G.gems; $('#arrows').textContent = G.arrows + '/' + G.maxArrows; $('#pots').textContent = G.potions;
  $$('#shardsHud i').forEach((el, i) => el.classList.toggle('on', i < G.shards));
  // stamina wheel
  const st = $('#stam'), show = (P.sta < P.maxSta - .5 || P.exhausted) && !P.dead;
  st.style.opacity = show ? 1 : 0;
  if (show) {
    const v = new V3(P.pos.x, P.pos.y + 1.7, P.pos.z).project(camera); const R = 18 * Math.min(1.6, P.maxSta / 100);
    st.style.left = ((v.x + 1) / 2 * innerWidth + 46) + 'px'; st.style.top = ((1 - v.y) / 2 * innerHeight - 10) + 'px';
    const c = $('#stamC'), circ = 2 * Math.PI * 18; c.setAttribute('stroke-dasharray', circ); c.setAttribute('stroke-dashoffset', circ * (1 - P.sta / P.maxSta));
    c.setAttribute('stroke', P.exhausted ? '#e0483e' : P.sta < P.maxSta * .25 ? '#f0c23a' : '#9be36b');
    st.style.width = st.style.height = (46 * Math.min(1.5, P.maxSta / 100)) + 'px';
  }
  // lock reticle
  if (P.lock && P.lock.alive) { const v = P.lock.pos.clone().project(camera); const r = $('#lockret'); r.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; r.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; }
  $('#cross').classList.toggle('hidden', !P.aim);
  // clock
  const h = G.clock % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
  const night = isNight();
  $('#clock').innerHTML = `${night ? '<svg viewBox="0 0 20 20"><path d="M14 3a8 8 0 100 14A7 7 0 0114 3z" fill="#dfe6ff"/></svg>' : '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.5" fill="#ffd36a"/><g stroke="#ffd36a" stroke-width="2"><path d="M10 1v3M10 16v3M1 10h3M16 10h3M3.6 3.6l2 2M14.4 14.4l2 2M3.6 16.4l2-2M14.4 5.6l2-2"/></g></svg>'} Day ${G.day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  // objective
  const o = objective(); const oh = `<b>${o.title}</b><span class="d">${o.text}</span>`; if ($('#obj').innerHTML !== oh) $('#obj').innerHTML = oh;
  // prompt
  const it = nearestInter(); G.inter = it;
  const pr = $('#prompt'), tu = $('#tUse');
  if (it && canAct()) { const txt = it.label(); pr.innerHTML = `<kbd>E</kbd>${txt}`; pr.classList.remove('hidden'); tu.style.display = 'grid'; tu.textContent = txt.length > 9 ? 'Use' : txt; }
  else { pr.classList.add('hidden'); tu.style.display = 'none'; }
  // minimap
  miniT -= dt; if (miniT < 0) { miniT = .08; drawMini(o); }
}
function nearestInter() {
  if (!canAct() || !P.onGround && !P.swim) return null;
  let best = null, bd = 1e9;
  for (const it of INTER) { const d = it.p3 ? P.pos.distanceTo(it.p3) : Math.hypot(P.pos.x - it.x, P.pos.z - it.z); if (d > it.r || !it.p3 && Math.abs(P.pos.y + 1 - it.y) > 3) continue; const l = it.label(); if (!l) continue; if (d < bd) { bd = d; best = it; } }
  return best;
}
async function interact() { if (G.dialog) { if (GETRES) GETRES(); else dlgNext(); return; } const it = G.inter; if (!it || !canAct() || G.script) return; G.script = true; try { await it.act(); } finally { G.script = false; } }
function drawIcon(ctx, kind, x, y, s, done) {
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 1.6; ctx.strokeStyle = '#14110d';
  if (kind === 'shrine') { ctx.fillStyle = done ? '#6fd0ff' : '#ff8a3d'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .7, 0); ctx.lineTo(0, s); ctx.lineTo(-s * .7, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'tower') { ctx.fillStyle = done ? '#6fe8ff' : '#efe6cf'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .7, s * .8); ctx.lineTo(-s * .7, s * .8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'village') { ctx.fillStyle = '#efe6cf'; ctx.beginPath(); ctx.moveTo(-s * .8, 0); ctx.lineTo(0, -s * .8); ctx.lineTo(s * .8, 0); ctx.lineTo(s * .6, 0); ctx.lineTo(s * .6, s * .7); ctx.lineTo(-s * .6, s * .7); ctx.lineTo(-s * .6, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'spire') { ctx.fillStyle = G.bossDone ? '#ffd080' : '#c4361f'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? s * .45 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'goal') { ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(0, 0, s * .55, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#14110d'; ctx.fillRect(-1, -s * .35, 2, s * .4); ctx.fillRect(-1, s * .15, 2, 2); }
  else if (kind === 'camp') { ctx.strokeStyle = '#a3302a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-s * .5, -s * .5); ctx.lineTo(s * .5, s * .5); ctx.moveTo(s * .5, -s * .5); ctx.lineTo(-s * .5, s * .5); ctx.stroke(); }
  ctx.restore();
}
function mapMarkers(ctx, toXY, s, inView) {
  CAMPS.forEach(c => { if (c.cleared || !FOG[Math.floor((c.z + HALF) / (WS / FOGN)) * FOGN + Math.floor((c.x + HALF) / (WS / FOGN))]) return; const [x, y] = toXY(c.x, c.z); if (inView(x, y)) drawIcon(ctx, 'camp', x, y, s * .8); });
  const [vx, vy] = toXY(VILLAGE.x, VILLAGE.z); if (inView(vx, vy)) drawIcon(ctx, 'village', vx, vy, s);
  const [ax, ay] = toXY(0, -100); if (inView(ax, ay)) drawIcon(ctx, 'spire', ax, ay, s * 1.2);
  TOWERS.forEach(t => { const [x, y] = toXY(t.x, t.z); if (inView(x, y)) drawIcon(ctx, 'tower', x, y, s, G.towers[t.id]); });
  SHRINES.forEach(sh => { if (!G.known[sh.id]) return; const [x, y] = toXY(sh.x, sh.z); if (inView(x, y)) drawIcon(ctx, 'shrine', x, y, s, G.shrines[sh.id]); });
}
function drawMini(o) {
  const ctx = miniCtx, W = 200, sc = 1.0; // px per meter
  ctx.save(); ctx.clearRect(0, 0, W, W); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2, 0, TAU); ctx.clip();
  const span = W / sc, k = MAPN / WS, sx = (P.pos.x + HALF - span / 2) * k, sy = (P.pos.z + HALF - span / 2) * k;
  const toXY = (x, z) => [W / 2 + (x - P.pos.x) * sc, W / 2 + (z - P.pos.z) * sc], inV = (x, y) => Math.hypot(x - W / 2, y - W / 2) < W / 2 - 4;
  if (ORB.on) { ctx.fillStyle = '#0b0d26'; ctx.fillRect(0, 0, W, W); for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,245,220,${.3 + (i * 37 % 7) / 10})`; ctx.fillRect((i * 73.3 - P.pos.x * .2) % W + (i * 73.3 - P.pos.x * .2 < 0 ? W : 0), (i * 41.7 - P.pos.z * .2) % W + (i * 41.7 - P.pos.z * .2 < 0 ? W : 0), 1.6, 1.6); } }
  else { ctx.fillStyle = '#8fb8c4'; ctx.fillRect(0, 0, W, W);
  ctx.drawImage(mapCanvas, sx, sy, span * k, span * k, 0, 0, W, W);
  drawIsleMini(ctx, W, sc);
  ctx.drawImage(fogCanvas, sx, sy, span * k, span * k, 0, 0, W, W);
  mapMarkers(ctx, toXY, 9, inV); if (G.pin) { let [x, y] = toXY(G.pin.x, G.pin.z); const dx = x - W / 2, dy = y - W / 2, d = Math.hypot(dx, dy); if (d > W / 2 - 12) { x = W / 2 + dx / d * (W / 2 - 12); y = W / 2 + dy / d * (W / 2 - 12); } drawPin(ctx, x, y, 11); } }
  ENEMIES.forEach(e => { if (!e.alive || !['chase', 'windup', 'attack', 'alert'].includes(e.state)) return; const [x, y] = toXY(e.x, e.z); if (inV(x, y)) { ctx.fillStyle = '#e0483e'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); } });
  if (o.x !== undefined) { let [x, y] = toXY(o.x, o.z); const dx = x - W / 2, dy = y - W / 2, d = Math.hypot(dx, dy); if (d > W / 2 - 12) { x = W / 2 + dx / d * (W / 2 - 12); y = W / 2 + dy / d * (W / 2 - 12); } drawIcon(ctx, 'goal', x, y, 13); }
  // camera cone + player
  ctx.translate(W / 2, W / 2);
  ctx.save(); ctx.rotate(-CAM.yaw); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 46, -Math.PI / 2 - .5, -Math.PI / 2 + .5); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.rotate(-P.yaw + Math.PI); ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#14110d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6.5, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/* ---------- pause menu ---------- */
const TABS = [['map', 'Map'], ['quests', 'Quests'], ['inv', 'Inventory'], ['feats', 'Feats'], ['settings', 'Settings'], ['controls', 'Controls'], ['system', 'System']];
let menuTab = 'map';
function openMenu(tab) {
  if (!G.started || G.dialog || G.cine || P.dead) return;
  G.paused = true; menuTab = tab || menuTab; inp.atk = inp.shield = false; if (P.aim) aimEnd(false);
  if (pointerLocked) { G.expectUnlock = true; document.exitPointerLock(); }
  $('#menu').classList.remove('hidden'); renderMenu();
}
function closeMenu() { $('#menu').classList.add('hidden'); G.paused = false; SFX.ui(); tryLock(true); }
$('#mclose').onclick = closeMenu;
function renderMenu() {
  $('#mtabs').innerHTML = TABS.map(([id, n]) => `<button data-t="${id}" class="${id === menuTab ? 'on' : ''}">${n}</button>`).join('');
  $$('#mtabs button').forEach(b => b.onclick = () => { menuTab = b.dataset.t; SFX.ui(); renderMenu(); });
  const B = $('#mbody');
  if (menuTab === 'map') {
    B.innerHTML = `<canvas id="bigmap" width="900" height="900"></canvas><div class="maplegend"><span><i style="background:#ff8a3d"></i>Shrine</span><span><i style="background:#6fd0ff"></i>Shrine complete</span><span><i style="background:#efe6cf"></i>Watchtower / village</span><span><i style="background:#ffd23a"></i>Objective</span><span>Click a lit tower, finished shrine or the village to fast travel · click anywhere else to place or remove your own marker</span></div>`;
    drawBigMap();
    $('#bigmap').oncontextmenu = e => { e.preventDefault(); const r = e.target.getBoundingClientRect(); togglePin((e.clientX - r.left) / r.width * WS - HALF, (e.clientY - r.top) / r.height * WS - HALF); };
    $('#bigmap').onclick = e => {
      const r = e.target.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width * e.target.width, cy = (e.clientY - r.top) / r.height * e.target.height;
      if (isleInsetHit(cx, cy)) { if (!G.known.isle) { toast('You have not been to Starfall Isle yet'); return; } if (G.arenaLock || G.trial) { toast('You cannot travel right now'); return; } fastTravel({ x: ISLE.x - 8, z: ISLE.z, id: 'isle', n: 'Starfall Isle' }); return; }
      const mx = (e.clientX - r.left) / r.width * WS - HALF, mz = (e.clientY - r.top) / r.height * WS - HALF;
      const pts = [{ x: VILLAGE.x, z: VILLAGE.z, id: 'village', n: 'Meadowrest' }, ...TOWERS.filter(t => G.towers[t.id]).map(t => ({ x: t.x, z: t.z, id: t.id, n: t.name })), ...SHRINES.filter(s => G.shrines[s.id]).map(s => ({ x: s.x, z: s.z, id: s.id, n: s.name }))];
      const p = pts.find(p => Math.hypot(p.x - mx, p.z - mz) < 30); if (!p) { togglePin(mx, mz); return; }
      if (G.arenaLock || G.trial) { toast('You cannot travel right now'); return; }
      fastTravel(p);
    };
  } else if (menuTab === 'quests') {
    const q = G.quest, o = objective(), cards = [];
    const mainSteps = [['Speak with Elder Maren', q.main > 0], ['Gather the four Ember Shards (' + G.shards + '/4)', G.shards >= 4], ['Defeat the Hollow Warden', G.bossDone], ['Return to Elder Maren', q.main >= 4]];
    cards.push(`<div class="qcard ${q.main >= 4 ? 'done' : ''}"><h3>The Fading Ember</h3><p>The Ember that keeps the wilds alive is fading. Something hollow has taken the Spire.</p><ul>${mainSteps.map(([t, d]) => `<li class="${d ? 'ok' : ''}">${t}</li>`).join('')}</ul></div>`);
    if (q.pip) cards.push(`<div class="qcard ${q.pip >= 3 ? 'done' : ''}"><h3>Pip's Satchel</h3><p>Skeletons stole Pip's satchel and took it to their camp in Thornwood.</p><ul><li class="${q.pip >= 2 ? 'ok' : ''}">Find the satchel</li><li class="${q.pip >= 3 ? 'ok' : ''}">Return it to Pip</li></ul></div>`);
    if (q.lant) cards.push(`<div class="qcard ${lanternCount() >= 15 && G.rewards.l15 ? 'done' : ''}"><h3>Festival Lanterns</h3><p>Old festival lanterns are scattered across the wilds, often on high ground. Maren rewards you at 5, 10 and 15.</p><ul><li class="${lanternCount() >= 15 ? 'ok' : ''}">Lanterns found: ${lanternCount()}/15</li></ul></div>`);
    cards.push(`<div class="qcard"><h3>Shrines</h3><ul>${SHRINES.map(s => `<li class="${G.shrines[s.id] ? 'ok' : ''}">${G.known[s.id] ? s.name + ' · ' + regionAt(s.x, s.z).name : 'Undiscovered shrine'}</li>`).join('')}</ul></div>`);
    if (typeof CAPTAINS !== 'undefined') cards.push(`<div class="qcard ${CAPTAINS.every(c => G.captains[c.id]) ? 'done' : ''}"><h3>Hollow Captains</h3><p>Travelers speak of three Hollow captains, tougher than any camp guard, each with a prize worth taking.</p><ul>${CAPTAINS.map(c => `<li class="${G.captains[c.id] ? 'ok' : ''}">${c.seen || G.captains[c.id] ? c.n : 'A captain'} · ${regionAt(c.x, c.z).name}</li>`).join('')}</ul></div>`);
    B.innerHTML = cards.join('');
  } else if (menuTab === 'inv' && G.inv) { setTimeout(() => { $('#menu').classList.add('hidden'); G.paused = false; openInventory(); }, 0); return;
  } else if (menuTab === 'inv') {
    const it = (ic, n, d, on = true) => `<div class="it ${on ? '' : 'off'}">${ICON[ic]}<div><b>${n}</b><small>${d}</small></div></div>`;
    B.innerHTML = `<div class="inv">${[
      it('sword', 'Traveler\'s Sword', 'Click to attack, up to 3 hits. Hold, then release for a spin attack.'),
      it('shield', 'Wooden Shield', 'Hold right mouse to block. Block just as a hit lands for a perfect guard.'),
      it('bow', 'Hunting Bow', `Hold R to aim; release or left click to fire. Aiming in mid-air slows time. ${G.arrows}/${G.maxArrows} arrows.`),
      it('glider', 'Windsail', 'Press jump in mid-air to glide.', HAS.glider),
      it('potion', `Red Tonic ×${G.potions}`, 'Press 1 to restore 3 hearts.', G.potions > 0),
      it('shard', `Ember Shards ${G.shards}/4`, 'Pieces of the old light.', G.shards > 0),
      it('lantern', `Festival Lanterns ${lanternCount()}/15`, 'Bring word of them to Elder Maren.', lanternCount() > 0),
      it('stamina', `Stamina ${Math.round(P.maxSta)}`, 'Find Stamina Vessels in chests to grow it.'),
      it('gem', `${G.gems} gems`, 'Spend them at Pip\'s stall in Meadowrest.'),
      it('satchel', 'Pip\'s Satchel', 'Return it to Pip.', G.satchel),
    ].join('')}</div><p style="margin-top:16px;opacity:.7">Played ${fmtTime(G.stats.play)} · ${G.stats.kills} foes defeated · ${Object.keys(G.chests).length}/${CHESTS.length} chests</p>`;
  } else if (menuTab === 'feats') renderFeats(B);
  else if (menuTab === 'settings') renderSettings(B);
  else if (menuTab === 'controls') {
    const rows = isTouch ? [['Move', 'Left stick'], ['Camera', 'Drag the right side'], ['Attack', 'Sword button (hold to charge)'], ['Jump / glide', 'Jump, again in mid-air'], ['Roll', 'Roll'], ['Shield', 'Hold shield'], ['Bow', 'Bow to aim, tap again to fire'], ['Lock on', 'Lock'], ['Interact', 'Use button']] :
      [['Move', 'W A S D'], ['Camera', 'Mouse (click the game first)'], ['Sprint', 'Shift'], ['Jump / glide', 'Space, again in mid-air'], ['Attack', 'Left click or J'], ['Switch weapon / shield / bow', 'Z / X / C'], ['Inventory', 'Tab or I'], ['Spin attack', 'Hold attack, release'], ['Shield / parry', 'Right click or K'], ['Roll', 'F or L'], ['Dive / swim up', 'Hold F or L / hold Space while swimming'], ['Aim bow', 'Hold R; release or left click to fire'], ['Lock on', 'Q'], ['Inventory', 'Tab or I'], ['Perfect dodge', 'Roll just before a hit, then attack'], ['Shield surf', 'Hold shield + jump while running'], ['Cook', 'E at a campfire or the hearthstone'], ['Interact / talk', 'E'], ['Red Tonic', '1'], ['Map', 'M'], ['Menu', 'Esc or P'], ['Zoom', 'Mouse wheel'], ['Camera (keys)', 'Arrow keys']];
    B.innerHTML = `<div class="ctl">${rows.map(([a, b]) => `<div><span>${a}</span><span class="kb">${b}</span></div>`).join('')}</div><p style="margin-top:16px;opacity:.75;line-height:1.5">Tip: climbing steep slopes, gliding and sprinting all use stamina. When the wheel turns red you are exhausted and must rest until it refills.</p>`;
  } else if (menuTab === 'system') {
    B.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px;max-width:320px;margin:20px auto"><button class="mbtn main" id="sysResume">Resume</button><button class="mbtn" id="sysPhoto">Photo mode (F2)</button><button class="mbtn" id="sysSave">Save game</button><button class="mbtn" id="sysTitle">Save and return to title</button><button class="mbtn" id="sysAdmin" style="border-color:#e9c46a;color:#e9c46a">Admin</button></div><div class="sh" style="text-align:center">Updates</div>${PATCH_NOTES.map(p => `<div class="qcard" style="max-width:560px;margin:10px auto"><h3>Version ${p.v} <small style="font:500 14px Alegreya Sans;color:#efe6cf;opacity:.6">${p.d}</small></h3><ul>${p.n.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}`;
    $('#sysResume').onclick = closeMenu; $('#sysSave').onclick = () => { saveGame(); toast('Game saved'); SFX.ui(); };
    $('#sysTitle').onclick = () => { saveGame(); location.reload(); };
    $('#sysAdmin').onclick = () => adminPanel(B); $('#sysPhoto').onclick = () => { SFX.ui(); photoStart(); };
  }
}
async function fastTravel(p) {
  $('#menu').classList.add('hidden'); G.paused = false; G.cine = true; document.body.classList.add('cine');
  warpFx('out', P.pos.x, P.pos.y, P.pos.z); HV.warpK = 1; await wait(650); $('#fade').classList.add('white'); await fade(true); const c = p.id === 'village' ? { x: VILLAGE.x - 4, z: VILLAGE.z + 15 } : SH[p.id] ? { x: p.x + 4, z: p.z + 4 } : { x: p.x, z: p.z + 6 };
  leavePlanet(); teleport(c.x, c.z); CAM.yaw = P.yaw + Math.PI; await wait(250); warpFx('in', P.pos.x, P.pos.y, P.pos.z); HV.warpK = -1; await fade(false); $('#fade').classList.remove('white'); await wait(700); G.cine = false; document.body.classList.remove('cine'); banner(p.n, '', 2); tryLock(true);
}
function drawCompassRose(c, x, y, r) {
  c.save(); c.translate(x, y); c.fillStyle = 'rgba(246,238,216,.75)'; c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.fill(); c.strokeStyle = 'rgba(60,40,20,.7)'; c.lineWidth = 1.5; c.stroke();
  for (let i = 0; i < 8; i++) { const L = i % 2 ? r * .55 : r, a = i * Math.PI / 4; c.save(); c.rotate(a); c.fillStyle = i === 0 ? '#b8432f' : i % 2 ? '#8a7a5a' : '#3a2a1a'; c.beginPath(); c.moveTo(0, -L); c.lineTo(r * .14, 0); c.lineTo(-r * .14, 0); c.closePath(); c.fill(); c.restore(); }
  c.font = '800 15px "Alegreya SC",serif'; c.textAlign = 'center'; c.fillStyle = '#3a2a1a'; c.fillText('N', 0, -r - 5); c.restore();
}
function drawBigMap() {
  const cv = $('#bigmap'); if (!cv) return; const ctx = cv.getContext('2d'), W = cv.width;
  ctx.fillStyle = '#7fa8b4'; ctx.fillRect(0, 0, W, W); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(buildBigMap(), 0, 0, W, W); ctx.drawImage(fogCanvas, 0, 0, W, W);
  ctx.strokeStyle = 'rgba(60,40,20,.85)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, W - 6); ctx.strokeStyle = 'rgba(233,196,106,.8)'; ctx.lineWidth = 1.5; ctx.strokeRect(10, 10, W - 20, W - 20);
  drawCompassRose(ctx, W - 70, W - 78, 44);
  const toXY = (x, z) => w2m(x, z, W);
  ctx.font = '800 21px "Alegreya SC",serif'; ctx.textAlign = 'center'; if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  REGIONS.forEach(r => { const fi = Math.floor((r.z + HALF) / (WS / FOGN)) * FOGN + Math.floor((r.x + HALF) / (WS / FOGN)); if (!FOG[fi]) return; const [x, y] = toXY(r.x, r.z); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(246,238,216,.85)'; ctx.lineWidth = 5; ctx.strokeText(r.name.toUpperCase(), x, y - 18); ctx.fillStyle = 'rgba(52,36,22,.9)'; ctx.fillText(r.name.toUpperCase(), x, y - 18); });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  mapMarkers(ctx, toXY, 13, () => true); drawIsleInset(ctx, W); if (G.pin) { const [x, y] = toXY(G.pin.x, G.pin.z); drawPin(ctx, x, y, 15); }
  const o = objective(); if (o.x !== undefined) { const [x, y] = toXY(o.x, o.z); drawIcon(ctx, 'goal', x, y + 22, 16); }
  const [px, py] = toXY(P.pos.x, P.pos.z); ctx.save(); ctx.translate(px, py); ctx.rotate(-P.yaw + Math.PI); ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#14110d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
function renderSettings(B) {
  const seg = (id, opts, val) => `<div class="seg" data-s="${id}">${opts.map(([v, n]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const rng = (id, min, max, step, val, fmt) => `<div style="display:flex;gap:10px;align-items:center"><input type="range" data-r="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><span style="min-width:60px;font-weight:700" data-rv="${id}">${fmt(val)}</span></div>`;
  const F = { scale: v => Math.round(v * 100) + '%', grass: v => v == 0 ? 'Off' : Math.round(v / 1000) + 'k', view: v => v + ' m', music: v => Math.round(v * 100) + '%', sfx: v => Math.round(v * 100) + '%', sens: v => (+v).toFixed(1) + '×', fov: v => Math.round(v) + '°' };
  B.innerHTML = `<div class="sh">Graphics</div>
  <div class="setrow"><label>Preset</label>${seg('preset', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], cfg.preset)}</div>
  <div class="setrow"><label>Resolution</label>${rng('scale', .4, 1.5, .05, gfx.scale, F.scale)}</div>
  <div class="setrow"><label>Auto resolution</label>${seg('auto', [[true, 'On'], [false, 'Off']], cfg.auto)}</div>
  <div class="setrow"><label>Shadows</label>${seg('shadows', [[0, 'Off'], [1024, 'Low'], [2048, 'High'], [4096, 'Ultra']], gfx.shadows)}</div>
  <div class="setrow"><label>Grass</label>${rng('grass', 0, 22000, 500, gfx.grass, F.grass)}</div>
  <div class="setrow"><label>View distance</label>${rng('view', 250, 900, 10, gfx.view, F.view)}</div>
  <div class="setrow"><label>Glow (bloom)</label>${seg('bloom', [[true, 'On'], [false, 'Off']], gfx.bloom)}</div>
  <div class="setrow"><label>Smooth edges</label>${seg('aa', [[true, 'On'], [false, 'Off']], gfx.aa)}</div>
  <div class="setrow"><label>Show FPS</label>${seg('fps', [[true, 'On'], [false, 'Off']], cfg.fps)}</div>
  <div class="sh">Gameplay</div>
  <div class="setrow"><label>Difficulty</label>${seg('diff', [['story', 'Story'], ['normal', 'Normal'], ['hard', 'Hard']], cfg.diff)}</div>
  <div class="setrow"><label>Damage numbers</label>${seg('dmgNums', [[true, 'On'], [false, 'Off']], cfg.dmgNums !== false)}</div>
  <div class="sh">Sound</div>
  <div class="setrow"><label>Music</label>${rng('music', 0, 1, .05, cfg.music, F.music)}</div>
  <div class="setrow"><label>Effects</label>${rng('sfx', 0, 1, .05, cfg.sfx, F.sfx)}</div>
  <div class="sh">Controls</div>
  <div class="setrow"><label>Field of view</label>${rng('fov', 50, 85, 1, cfg.fov || 60, F.fov)}</div>
  <div class="setrow"><label>Camera speed</label>${rng('sens', .3, 2.5, .1, cfg.sens, F.sens)}</div>
  <div class="setrow"><label>Invert camera Y</label>${seg('invertY', [[true, 'On'], [false, 'Off']], cfg.invertY)}</div>
  <div class="sh">Save data</div>
  <div class="setrow"><label>Start over</label><div><button class="danger" id="delSave">Delete save and restart</button></div></div>`;
  $$('#mbody .seg').forEach(s => s.querySelectorAll('button').forEach(b => b.onclick = () => {
    const id = s.dataset.s; let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v)) v = +v;
    if (id === 'preset') { cfg.preset = v; Object.assign(gfx, PRESETS[v]); autoScale = 1; applyGfx(); }
    else if (['auto', 'fps', 'invertY', 'diff', 'dmgNums'].includes(id)) { cfg[id] = v; if (id === 'auto' && !v) { autoScale = 1; applyRes(); } }
    else { gfx[id] = v; applyGfx(); }
    saveCfg(); SFX.ui(); renderSettings(B);
  }));
  $$('#mbody input[type=range]').forEach(r => { r.oninput = () => { const id = r.dataset.r, v = +r.value; B.querySelector(`[data-rv="${id}"]`).textContent = F[id](v); if (['music', 'sfx', 'sens', 'fov'].includes(id)) { cfg[id] = v; setVolumes(); } else { gfx[id] = v; } }; r.onchange = () => { if (!['music', 'sfx', 'sens', 'fov'].includes(r.dataset.r)) applyGfx(); saveCfg(); }; });
  $('#delSave').onclick = e => { if (e.target.dataset.sure) { store.del(SAVE); location.reload(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Click again to delete everything'; } };
}

/* ---------- input bindings ---------- */
onAction('key', (code, down, e) => {
  if (!G.started) return;
  if (down && (G.dialog)) { if (['KeyE', 'Space', 'Enter'].includes(code)) { if (GETRES) GETRES(); else if (DLG && !(DLG.opts && DLG.i === DLG.lines.length - 1 && !DLG.typing)) dlgNext(); } if (DLG && DLG.opts && /^Digit[1-4]$/.test(code) && DLG.i === DLG.lines.length - 1 && !DLG.typing) { const k = +code.slice(5) - 1; if (k < DLG.opts.length) closeDlg(k); } return; }
  if (down && IV.open) { invKey(code); return; }
  if (down && CK.open) { if (code === 'Escape' || code === 'Tab') closeCooking(); return; }
  if (down && (code === 'Escape' || code === 'KeyP')) { if (G.paused && !$('#menu').classList.contains('hidden')) closeMenu(); else if (!G.paused) openMenu(); return; }
  if (down && (code === 'Tab' || code === 'KeyI')) { if (!G.paused) openInventory(); return; }
  if (down && code === 'KeyM') { if (G.paused && menuTab === 'map' && !$('#menu').classList.contains('hidden')) closeMenu(); else if (!G.paused) openMenu('map'); return; }
  if (G.paused) return;
  if (code === 'KeyR') { down ? aimStart() : aimEnd(true); return; }
  if (code === 'KeyK') { inp.shield = down; if (down) inp.shieldT = G.time0; return; }
  if (code === 'KeyJ') { inp.atk = down; if (down) { inp.atkHeld = 0; startAttack(); } return; }
  if (!down) return;
  if (code === 'Space') doJump();
  else if (code === 'KeyF' || code === 'KeyL') doRoll();
  else if (code === 'KeyE') interact();
  else if (code === 'KeyQ') toggleLock();
  else if (code === 'Digit1' || code === 'KeyH') drinkPotion();
  else if (code === 'KeyZ') cycleGear('weapons');
  else if (code === 'KeyX') cycleGear('shields');
  else if (code === 'KeyC') cycleGear('bows');
});
onAction('mouse', (btn, down, e) => {
  if (!G.started) return;
  if (G.dialog) { if (down && btn === 0) { if (GETRES) GETRES(); else if (DLG && !(DLG.opts && DLG.i === DLG.lines.length - 1 && !DLG.typing)) dlgNext(); } return; }
  if (G.paused || G.cine) return;
  if (down && !pointerLocked && !lockFailed) { tryLock(); return; }
  if (!pointerLocked) {
    if (btn === 0) { if (down) { mdown = { x: e.clientX, y: e.clientY, drag: false }; } else { if (mdown && !mdown.drag) { inp.atkHeld = 0; startAttack(); } mdown = null; } }
    if (btn === 2) { inp.shield = down; if (down) inp.shieldT = G.time0; }
    return;
  }
  if (btn === 0 && P.aim) { if (down) shootArrow(); return; }
  if (btn === 0) { inp.atk = down; if (down) { inp.atkHeld = 0; startAttack(); } }
  if (btn === 2) { inp.shield = down; if (down) inp.shieldT = G.time0; }
});
onAction('lockchange', locked => {
  if (!locked && G.started && !G.paused && !G.dialog && !G.cine && !P.dead && !G.expectUnlock) openMenu();
  G.expectUnlock = false;
});

/* ---------- touch controls ---------- */
(function touchSetup() {
  if (!isTouch) return;
  const joy = $('#joy'), knob = joy.querySelector('i'); let jid = null, jc = null;
  joy.addEventListener('touchstart', e => { audioInit(); const t = e.changedTouches[0]; jid = t.identifier; const r = joy.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; move(t); e.preventDefault(); }, { passive: false });
  const move = t => { let dx = t.clientX - jc.x, dy = t.clientY - jc.y; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx = dx / d * m; dy = dy / d * m; } inp.joyX = dx / m; inp.joyY = dy / m; inp.sprint = d > m * 1.15; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === jid) move(t); else if (camT && t.identifier === camT.id) { inp.camDX += (t.clientX - camT.x) * 1.5; inp.camDY += (t.clientY - camT.y) * 1.5; camT.x = t.clientX; camT.y = t.clientY; } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; inp.joyX = inp.joyY = 0; inp.sprint = false; knob.style.transform = ''; } if (camT && t.identifier === camT.id) { camT = null; inp.camTouch = false; } } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  let camT = null;
  canvas.addEventListener('touchstart', e => { audioInit(); if (G.dialog) { if (GETRES) GETRES(); else if (DLG && !(DLG.opts && DLG.i === DLG.lines.length - 1 && !DLG.typing)) dlgNext(); return; } const t = e.changedTouches[0]; camT = { id: t.identifier, x: t.clientX, y: t.clientY }; inp.camTouch = true; e.preventDefault(); }, { passive: false });
  const btn = (id, down, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); audioInit(); b.classList.add('on'); down && down(); }, { passive: false }); b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('on'); up && up(); }, { passive: false }); };
  btn('#tAtk', () => { if (P.aim) { aimEnd(true); return; } inp.atk = true; inp.atkHeld = 0; startAttack(); }, () => inp.atk = false);
  btn('#tJump', () => { inp.rise = true; doJump(); }, () => inp.rise = false); btn('#tRoll', () => { inp.dive = true; doRoll(); }, () => inp.dive = false);
  btn('#tShield', () => { inp.shield = true; inp.shieldT = G.time0; }, () => inp.shield = false);
  btn('#tBow', () => { if (P.aim) aimEnd(true); else aimStart(); });
  btn('#tLock', toggleLock); btn('#tUse', interact); btn('#tPause', () => openMenu()); btn('#tBag', () => openInventory());
})();

/* ---------- title, intro ---------- */
function titleMenu() {
  const has = !!store.get(SAVE, null), m = $('#tmenu');
  m.innerHTML = (has ? '<button class="mbtn main" id="bCont">Continue</button>' : '') + `<button class="mbtn ${has ? '' : 'main'}" id="bNew">New Game</button><button class="mbtn" id="bSet">Settings</button><button class="mbtn" id="bCtl">Controls</button>`;
  if (has) $('#bCont').onclick = () => startGame(false);
  $('#bNew').onclick = e => { if (has && !e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Click again to overwrite your save'; return; } startGame(true); };
  $('#bSet').onclick = () => { titleSub('settings'); }; $('#bCtl').onclick = () => titleSub('controls');
}
function titleSub(tab) { menuTab = tab; $('#menu').classList.remove('hidden'); renderMenu(); $('#mtabs').innerHTML = ''; $('#mclose').onclick = () => { $('#menu').classList.add('hidden'); $('#mclose').onclick = closeMenu; }; }
async function startGame(fresh) {
  audioInit(); SFX.ui();
  $('#title').classList.add('hidden');
  if (fresh) {
    store.del(SAVE); G.inv = newInventory(); G.clock = 8.5;
    await cineOpening({ hold: true });
    await fade(true); G.cine = false; G.cineCam = null; document.body.classList.remove('cine');
    teleport(VILLAGE.x + 1, VILLAGE.z + 20); P.yaw = Math.PI; CAM.yaw = 0; CAM.pitch = .3;
    G.started = true; saveGame();
    await fade(false);
    banner('Meadowrest', 'Last village of the warm valley', 3.5);
    setTimeout(() => toast(isTouch ? 'Tap the Use button near people to talk' : 'Click the game to control the camera · E to talk'), 1500);
  } else {
    const d = store.get(SAVE, null); await fade(true); if (d) loadGame(d); teleport(P.pos.x, P.pos.z); CAM.yaw = P.yaw + Math.PI; G.started = true; await fade(false);
    banner(regionAt(P.pos.x, P.pos.z).name, 'Welcome back', 2.5);
  }
  if (!G.inv) G.inv = newInventory(); refreshEquipVisuals();
  document.body.classList.add('playing'); G.region = regionAt(P.pos.x, P.pos.z); G.regionSeen = { [G.region.id]: G.time0 };
  revealFog(P.pos.x, P.pos.z, 80, true);
}

/* ---------- decorative UI built once ---------- */
(function decorate() {
  let r = '<circle cx="91" cy="91" r="88" fill="none" stroke="rgba(233,196,106,.85)" stroke-width="1.5"/><circle cx="91" cy="91" r="84" fill="none" stroke="rgba(20,16,12,.9)" stroke-width="3"/>';
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 18 === 0 ? 0 : i % 6 === 0 ? 5 : 2.5; if (!l) continue; r += `<line x1="${91 + Math.sin(a) * 88}" y1="${91 - Math.cos(a) * 88}" x2="${91 + Math.sin(a) * (88 - l)}" y2="${91 - Math.cos(a) * (88 - l)}" stroke="rgba(239,230,207,.8)" stroke-width="1.2"/>`; }
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, d]) => { const a = d / 180 * Math.PI, x = 91 + Math.sin(a) * 88, y = 91 - Math.cos(a) * 88; r += `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="3" fill="${t === 'N' ? '#e9c46a' : '#14110d'}" stroke="rgba(239,230,207,.8)"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" font-family="Alegreya SC,serif" font-weight="800" font-size="12" fill="${t === 'N' ? '#14110d' : '#efe6cf'}">${t}</text>`; });
  $('#miniRing').innerHTML = r;
  const em = $('#embers'); for (let i = 0; i < 26; i++) { const e = document.createElement('i'); e.style.left = rand(0, 100) + '%'; e.style.setProperty('--dx', rand(-80, 80) + 'px'); e.style.animationDuration = rand(7, 15) + 's'; e.style.animationDelay = rand(0, 12) + 's'; const s = rand(2, 5); e.style.width = e.style.height = s + 'px'; em.appendChild(e); }
})();

/* ---------- main loop ---------- */
let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsShown = 60, saveT = 15, autoT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const rdt = Math.min(.05, (now - last) / 1000); last = now;
  fpsAcc += rdt; fpsN++; if (fpsAcc > .5) { fpsShown = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; const f = $('#fps'); f.classList.toggle('hidden', !cfg.fps); if (cfg.fps) f.textContent = `${Math.round(fpsShown)} fps · ${Math.round(gfx.scale * autoScale * 100)}%`;
    if (cfg.auto && G.started && !G.paused) { autoT++; if (autoT > 3) { if (fpsShown < 34 && autoScale > .75) { autoScale = Math.max(.75, autoScale - .05); applyRes(); autoT = 0; } else if (fpsShown > 57 && autoScale < 1) { autoScale = Math.min(1, autoScale + .05); applyRes(); autoT = 0; } } } }
  G.ff = G.cine && !G.dialog && !G.paused && (keys.Space || G.ffTouch); G.time0 += rdt * (G.ff ? 6 : 1); if (inp.atk) inp.atkHeld = (inp.atkHeld || 0) + rdt;
  let dt = rdt;
  if (G.hitstop > 0) { G.hitstop -= rdt; dt *= .06; }
  if (G.slow > 0) { G.slow -= rdt; dt *= .3; }
  if (P.aim) { P.aimT += rdt; if (!P.onGround && !P.swim && !P.climb) { dt *= .3; useSta(rdt * 12); if (P.sta <= 0) aimEnd(false); } }
  if (G.started && !G.paused) {
    if (!G.dialog) {
      updateHero(dt);
      const edt = G.flurry > 0 ? dt * .1 : dt; updateFlurry(rdt); updateBuffs(dt); updateGather(dt);
      if (!G.cine) { updateEnemies(edt); updateProjectiles(edt); updatePickups(dt); updateTrial(dt); }
      G.clock += dt / 40; if (G.clock >= 24) { G.clock -= 24; G.day++; }
      G.stats.play += rdt;
    }
    updateWorld(dt); updateStarwell(dt); if (VEG_DET_ON) vegLodTick(3); achTick(rdt); captainTick();
    saveT -= rdt; if (saveT < 0) { saveT = 15; if (!P.dead && !G.arenaLock) saveGame(); }
  } else if (!G.started && !G.cine) {
    const t = G.time0 * .04; camera.position.set(Math.sin(t) * 120, 70, -80 + Math.cos(t) * 120); camera.lookAt(0, 30, -80);
  }
  PART.update(dt); clouds.userData.update(dt);
  grassU.uTime.value = G.time0; waterU.uTime.value = G.time0; grassU.uP.value.set(P.pos.x, 0, P.onGround || P.swim ? P.pos.z : 1e5);
  if (G.started) rebuildGrass();
  if (G.started || G.cine) updateCamera(rdt);
  const dayK = updateSky(dt);
  updateDeepView(rdt, dayK);
  updateSparks(rdt); updateWarp(rdt); if (G.started) { updateAmbientFx(dt, dayK); updateWeather(dt); updateAmbience(rdt, dayK); }
  updateHUD(rdt); if (IV.open) invPreview(rdt);
  const combat = G.started && ENEMIES.some(e => e.alive && ['chase', 'windup', 'attack'].includes(e.state) && Math.hypot(e.x - P.pos.x, e.z - P.pos.z) < 30) || !!BOSS && BOSS.alive;
  if (!updateMusic(rdt, combat)) musicTick(rdt, combat, isNight());
  // behind the near-opaque menu / inventory the frozen world only needs a slow refresh
  const covered = G.started && G.paused && (IV.open || !$('#menu').classList.contains('hidden'));
  bgRenderT -= rdt; if (covered && bgRenderT > 0) return; bgRenderT = covered ? .25 : 0;
  ATMO.cam[0] = camera.position.x; ATMO.cam[1] = camera.position.y; ATMO.cam[2] = camera.position.z;
  if (composer) composer.render(); else renderer.render(scene, camera);
}
let bgRenderT = 0;

/* ---------- boot ---------- */
async function boot() {
  await loadAssets(k => { $('#lbar').style.width = Math.round(k * 100) + '%'; });
  const safe = (n, f) => { try { f(); } catch (e) { console.error(n, e); (ASSET.errs = ASSET.errs || []).push(n + ': ' + e.message); } };
  safe('hero', heroUseModel); safe('enemies', () => ENEMIES.forEach(skinEnemy)); safe('npcs', upgradeNPCs); safe('villagers', addVillagers); safe('nature', upgradeVeg); safe('gather', spawnGatherables);
  { const n = Object.keys(MODEL_FILES).length, ok = n - ASSET.failed.length, f = $('#title .foot');
    if (f) f.innerHTML = `Version ${PATCH_NOTES[0].v} · ${ok}/${n} models loaded · ${ASSET.human ? 'realistic characters' : '<b style="color:#ff9a7a">realistic characters failed to load</b>'} · ${VEG_DET_ON ? 'detailed nature' : '<b style="color:#ff9a7a">detailed nature failed</b>'}`
      + (ASSET.failed.length ? `<br><span style="color:#ff9a7a">Missing: ${ASSET.failed.join(', ')} (${ASSET.failMsg})</span>` : '') + (ASSET.errs ? `<br><span style="color:#ff9a7a">${ASSET.errs.join(' · ')}</span>` : ''); }
  $('#invClose').onclick = closeInventory; $('#cookClose').onclick = closeCooking; $('#cookGo').onclick = doCook;
  addInter({ x: VILLAGE.x - 4, z: VILLAGE.z + 9.5, y: VY + 1, r: 1.8, label: () => 'Cook', act: openCooking });
  CAMPS.forEach(c => addInter({ x: c.x, z: c.z, y: c.y + 1, r: 2.6, label: () => c.cleared || c.enemies.every(e => !e.alive) ? 'Cook' : null, act: openCooking }));
  applyGfx(); rebuildGrass(true);
  if (!store.get(SAVE, null)) G.clock = 17.2; else { const d = store.get(SAVE, null); G.clock = d.clock || 17; }
  $('#lbar').style.width = '100%';
  setTimeout(() => { $('#loading').style.opacity = 0; setTimeout(() => $('#loading').remove(), 800); }, 200);
  $('#title').classList.remove('hidden'); titleMenu();
  requestAnimationFrame(loop);
  window.__ev = { renderer, scene, G, P, CAM, teleport, ENEMIES, SHRINES, TOWERS, startTrial, solveShrine, claimShard, openMenu, closeMenu, spawnBoss, HAS, startGame, activateTower, CHESTS };
}
boot();
