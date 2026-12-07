# Emberveil

An original open-world action-adventure for the browser, inspired by classic Zelda-style games. Explore a large hand-shaped island, climb watchtowers to reveal the map, glide from high places, fight with sword, shield and bow, solve four shrine trials and face the Hollow Warden at the Ember Spire.

## Features
- Open world of about 1.4 × 1.4 km: village, forest, lake, mountains, hills, marsh, ruins, river with bridges
- Sword combos, charged spin attack, shield with perfect guard, dodge roll, lock-on, bow with mid-air slow motion
- Stamina for sprinting, climbing any slope, gliding and swimming
- Four shrine trials (combat, archery, block puzzle, gliding rings) that each grant an Ember Shard and a heart container
- Four watchtowers that reveal the map and unlock fast travel
- Enemy camps, roaming creatures, night wisps, a three-phase boss
- Day/night cycle, quests, merchant, 15 hidden lanterns, chests, cuttable grass
- Settings with graphics presets, auto resolution, FPS counter; touch controls on phones
- Saved automatically in the browser (localStorage)

## Project layout
- `src/` — the source, split into parts (`00_head.html` markup + CSS, then JS: core, world, hero, enemies, game)
- `tools/build.sh` — concatenates `src/` into the playable single file `index.html` and syntax-checks it
- `index.html` — the built game (commit it after every build)
- `models/` — repacked as self-contained glTF JSON:
  - `h_*`, `hair_*`: human characters (Universal Base Characters + Modular Character Outfits – Fantasy) and animations (Universal Animation Library 1 & 2) by Quaternius, CC0
  - `n_kit.json`: the whole Stylized Nature MegaKit by Quaternius (CC0) in one file with shared textures (simplified + quantized)
  - `h_mannequin.json`: the UAL2 mannequin (training dummy), Quaternius CC0
  - the rest: items, weapons and fallback characters from KayKit (CC0, by Kay Lousberg)
- `music/` — soundtrack (mp3): title, field, village, forest, night, shrine, combat, boss and space. Composed note by note in `tools/music/songs.py` (one leitmotif runs through all of them) and performed by `tools/music/compose.py` with real orchestral recordings from the VS Chamber Orchestra Community Edition (VSCO-2 CE by Versilian Studios, CC0) through a small sampler in `tools/music/vsco.py`; parts it has no recording for come from the MuseScore General soundfont. Setup: `apt install fluidsynth musescore-general-soundfont-lossless ffmpeg`, `pip install mido numpy scipy`, clone https://github.com/sgossner/VSCO-2-CE and set `VSCO=/path/to/it`, then `cd tools/music && python3 compose.py` and copy `out/*.mp3` to `music/`
- `tests/smoke.py` — headless Playwright test (desktop + phone), fails on any page error, saves screenshots to `tests/out/`

## Develop
```bash
bash tools/build.sh                 # build index.html
bash tools/setup.sh                 # one time: fetch three.js r128 for offline tests
pip install playwright && python -m playwright install chromium
python3 tests/smoke.py              # full test, or add --quick
```
Play locally with `bash tools/serve.sh` and open http://localhost:8000 (models are fetched over http, so double-clicking `index.html` will not load them). It loads three.js r128 from cdnjs/jsdelivr.

Working with Claude Code: open this folder and read `CLAUDE.md`; slash commands `/ship`, `/bughunt` and `/look` live in `.claude/commands/`.

## Live version
Play: https://claude.ai/artifact/PBaotDxo1m8tDTuod62x7c (Claude artifact, slug `b3a352c6-a667-465d-9cbf-dccb4be9d1b3`). See `AGENTS.md` for how the daily improvement agent works.
