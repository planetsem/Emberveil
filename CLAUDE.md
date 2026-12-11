# Emberveil — guide for Claude Code

Emberveil is Sem's original open-world action-adventure for the browser (Zelda-like, but no Nintendo names or assets). Three.js r128, one HTML file built from `src/`, realistic Quaternius characters and nature, everything in English in-game. Sem talks Dutch: answer him in Dutch.

Read `AGENTS.md` too: those are the house rules (art direction, save compatibility, patch notes). They apply to you as well.

## Commands
```bash
bash tools/build.sh                     # src/ -> index.html, then node --check. ALWAYS rebuild, never edit index.html
bash tools/serve.sh                     # play locally on http://localhost:8000 (models need http, file:// will not load them)
bash tools/setup.sh                     # once: three.js r128 into .cache/ for offline tests
pip install playwright && python -m playwright install chromium   # once
python3 tests/smoke.py --quick          # desktop only, ~2 min
python3 tests/smoke.py                  # desktop + phone, fails on any page error, screenshots in tests/out/
```
Slash commands in `.claude/commands/`: `/ship` (build, test, patch notes, commit, push), `/bughunt` (scripted playthrough), `/look` (screenshots of a place or feature).

## Source map (`src/`, concatenated in this order by tools/build.sh)
| file | what lives there |
|---|---|
| 00_head.html | all CSS and HUD/menu/inventory/cooking markup |
| 10_core.js | renderer, post-processing (bloom, ACES + grade pass), `TOON()` material factory (`REAL = true` → PBR), input (`onAction`), SFX synth, settings/presets |
| 20_world.js | terrain (`groundH`, `typeAt`, `groundColor`, roads), water, sky, grass, low-poly vegetation chunks (`VEG_CHUNKS`, `cullVeg`), buildings, colliders (`addCol`, `BOXES`, `getFloor`), the painted map (`drawMap`, `buildBigMap`) |
| 25_assets.js | `MODEL_FILES`, `loadAssets` (fetch JSON, decode textures with createImageBitmap, 3 at a time, retries), `toonify`, `itemModel`, `Animator` |
| 26_human.js | `buildHuman(spec)` (outfit + head + hair re-bound on one UAL skeleton), `HUMAN` specs, `HUMAN_ALIAS` (KayKit clip names → UAL clips), `humanLib`, `seatItem`, `alignHeld` |
| 27_veg.js | detailed MegaKit vegetation per 100 m chunk (`VEG_DET`), swaps with the low-poly chunks near the player |
| 28_props.js | procedural shields (`shieldModel`, `SHIELD_STYLE`), Windsail glider (`gliderModel`), villager tools (`toolModel`), canvas textures |
| 30_hero.js | player physics, combat (`startAttack`, `softTarget`, combos), bow, shield, climbing, swimming, gliding, `hurtHero` |
| 35_heromodel.js | hero model + animation state machine (`heroAnimModel`), two-bone arm IK for the glider (`solveArm`, `gliderGrip`) |
| 40_enemies.js | enemy types, AI, skins (Hollow humans), boss, projectiles (`fireArrow`, `updateProjectiles`, `HITTABLES`), pickups |
| 41_foes.js | ground warnings (`tele`, `teleLane`), damage numbers (`dmgNum`), elite foes (`makeElite`, `eDmg`) |
| 45_fx.js | particles, hit sparks, weather, ambience, music player, warp effect |
| 48_items.js | `ITEMS`, inventory data, durability (`wear`), drops, gathering, cooking logic, buffs, flurry rush, shield surf, gear HUD + Z/X/C quick switch |
| 49_invui.js | inventory screen + 3D preview, cooking screen |
| 50_game.js | game state `G`, `PATCH_NOTES`, dialogue (`say`), NPCs, villagers + side activities (`VDEF`, `talk*`, challenges), chests, towers, shrines, quests (`objective`), save/load, HUD, menus, main loop, `boot` |
| 58_cine.js | cutscene player (`cinePlay`, shots of `{ d, cam, text, start, end, tick }`), every story cutscene, `CINE_LIST` + `cineTest` for the admin menu |
| 59_extra.js | feats (`FEATS`, `achv`), difficulty (`DIFF`, `cfg.diff`), Hollow captains (`CAPTAINS`), photo mode (`PHOTO`, F2). Save fields `G.ach`, `G.captains` |

## Things that bite (learned the hard way)
- **Hosting**: the live game is a Claude artifact. The host does not serve `.glb`, blocks images from `data:` URLs, and throttles bursts of requests. So models are self-contained glTF saved as `.json`, textures are decoded by hand in `loadAssets`, and models load 3 at a time. The title screen footer reports `N/53 models loaded`; if Sem sends a screenshot with red text there, start from it.
- **Save**: key `emberveil_save_v1`. Only add fields. Villager side-quest state lives in `G.quest.v`.
- three.js is **r128**: no CapsuleGeometry, `getX` does not denormalize quantized attributes, `ImageBitmap` textures need `flipY = false`.
- `function` names are global across all files (one script). Check with grep before adding a helper (e.g. `segDist` already existed in the world file).
- Playwright: `page.evaluate("...")` calls the result if it is a function. End snippets with `; 0`.
- Headless swiftshader runs the game slowly (game time crawls). Step systems by hand (e.g. call `updateProjectiles(.05)` in a loop) instead of waiting.
- Test hooks: `window.__ev.teleport(x, z)`, `G.cine = true` + `G.cineCam = () => {...}` for a fixed camera, `revealFog(0,0,2000,true)`, Menu → System → Admin (password from Sem) → "Unlock everything"; or call `unlockAll()`.

## Desktop version (`desktop/`)
`bash tools/desktop.sh` (default `win32`, or `linux`) wraps the built `index.html`, `models/` and `music/` in Electron with three.js and the fonts bundled (offline), and writes `desktop/dist/Emberveil-win64.zip` (contains `Emberveil.exe`). The game is served from `app://emberveil`, so the save in localStorage persists. Too big for git: hand it out as a GitHub release asset.

## Unity version (`unity/`)
A full C# port lives in `unity/` (Unity 2022.3 project, see `unity/README.md`). It is a second version, not the live game; browser changes are not mirrored there automatically. No Unity Editor in the cloud: compile-check the scripts with dotnet against UnityEngine reference DLLs. Same save key and fields.

## Assets pipeline (only needed for new models)
`tools/human.mjs` (characters + animations) and `tools/kit.mjs` (nature kit) convert the Quaternius packs with gltf-transform + sharp into `models/*.json`. They expect the unpacked packs in `/home/claude/q`; change the paths at the top if you run them elsewhere. Credits: Quaternius (CC0), KayKit by Kay Lousberg (CC0).

## Publishing
The live build is the artifact `b3a352c6-a667-465d-9cbf-dccb4be9d1b3` (https://claude.ai/artifact/PBaotDxo1m8tDTuod62x7c). Publishing needs the claude.ai artifacts tools (`publish_files`, patch mode, `index.html` + any changed `models/` or `music/` files, `base_version` = live version). If this session has no such tool, commit and push to `main` and tell Sem the live page updates on the next run that can publish (the daily agent, 03:17 Amsterdam, publishes from `main`). A daily scheduled agent also edits this repo: always `git pull --rebase` before you start.
