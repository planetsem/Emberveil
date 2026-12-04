# Emberveil — Unity version

This folder is a complete Unity project with Emberveil rebuilt in C#. The browser version (`src/` → `index.html`)
stays the live game; this is a second version of the same game.

## Opening it
1. Install **Unity 2022.3 LTS** (any 2022.3.x works; Unity 6 should also work, Unity then upgrades the project).
2. Unity Hub → *Add project from disk* → choose this `unity/` folder.
3. On first open the menu **Emberveil → Setup Project** runs by itself: it makes the material templates
   (`Assets/Resources/EVMats`), the scene `Assets/Emberveil/Emberveil.unity` and adds it to Build Settings.
   If anything looks pink or missing, run that menu again.
4. Open the scene `Emberveil` and press **Play**. (Pressing Play in any empty scene also works: the game starts itself.)
5. To build: *File → Build Settings → Build* (Windows, Mac, Linux or WebGL).

Default is the Built-in render pipeline. URP also works: assign a URP asset under *Project Settings → Graphics*,
then run **Emberveil → Setup Project** again.

## What is in it
Everything from the browser game, same coordinates and numbers: the generated world (terrain, rivers, roads,
village, ruins, camps, trees, grass), sky and day/night, weather, the hero (sword combos, spin, shield and parry,
bow with slow-motion aiming, roll, climbing, swimming, gliding, shield surfing, flurry rush), Hollow enemies and
the Hollow Warden, the four shrine trials, watchtowers with fast travel, chests, lanterns, gathering, cooking,
inventory with durability, Maren, Pip, Captain Orrin and all ten villagers with their trades and challenges,
quests, map with fog of war, saving, music and synthesized sound effects, settings and controls.

The save is stored in PlayerPrefs under the same key and the same JSON fields as the browser version
(`emberveil_save_v1`).

## Known limits
- Built without a Unity Editor (compile-checked only against the Unity 2021.3 engine API). Expect to fix small
  things the first time it runs in the Editor; the Console will point to them.
- Characters (hero, villagers, enemies) are built from simple shapes with code-driven animation. The detailed
  Quaternius models of the browser version (`models/*.json`) are not imported yet.
- The UI is drawn with IMGUI (no extra packages needed). Touch controls are not ported.

## Code map (`Assets/Emberveil/Scripts`)
| file | what |
|---|---|
| Core/EV.cs | math helpers, seeded random, colours, JS↔Unity coordinates, small JSON reader/writer |
| Core/MeshKit.cs, Core/Mats.cs, Core/Fx.cs | procedural meshes, materials, particles/weather/warp effects |
| Core/GameInput.cs | keyboard/mouse for the old Input Manager or the Input System |
| Core/Boot.cs | starts the game in any scene |
| World/WorldGen.cs, World/WorldView.cs | terrain generation, colliders, places; terrain, water, sky, trees, grass, map |
| Audio/Sfx.cs | synthesized sound effects, ambience, music with crossfades (`Resources/Music`) |
| Game/Hero.cs | player physics, combat, camera |
| Game/Enemies.cs | enemies, boss, projectiles, pickups, crates |
| Game/Items.cs, Game/Props.cs | items, inventory, cooking, buffs; weapon/shield/bow/glider models |
| Game/Game.cs | game state, shrines, trials, towers, chests, lanterns, camps, barrier, save/load, fog, main loop |
| Game/Npcs.cs | dialogue, NPCs, villagers, challenges |
| UI/Hud.cs | HUD, menus, map, inventory, cooking, title, settings |
| Editor/EmberveilSetup.cs | the *Emberveil → Setup Project* menu |

The whole simulation runs in the browser version's coordinates under a mirrored root object
(`World (JS space)`, scale x = -1), so numbers can be copied 1:1 from `src/`. `EV.ToWorld`/`EV.ToJS` convert.
