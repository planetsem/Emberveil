# Rules for the daily improvement agent (Emberveil)

Goal: every day make Emberveil a bit better without ever breaking it.

0. Start with `git pull --rebase` so you build on the latest `main` (Sem and Claude Code also push here). Read `CLAUDE.md` for the source map and known pitfalls.
1. Work in `src/`. Never hand-edit `index.html`; always run `bash tools/build.sh`.
2. Pick 1 to 3 focused improvements per run. Priority: bugs and glitches > performance (FPS, draw calls) > game feel and UI polish > small new content (an enemy behaviour, a side quest, a new prop, a puzzle, weather). Never rewrite whole files.
3. Keep it an original game. No Nintendo names, characters, logos, music or assets (no Link, Zelda, Hyrule, Triforce, Master Sword, Korok, etc.).
4. Keep the art direction: semi-realistic 3D (since v0.5, at the player's request: less cartoonish). PBR MeshStandardMaterial via `TOON()`/`toonify()` with `REAL = true`, no ink outlines, ACES tone mapping in the grade pass, natural slightly muted colours. Characters are Quaternius Universal Base Characters + Fantasy outfits on the UAL rig (`src/26_human.js`), vegetation is the Stylized Nature MegaKit (`src/27_veg.js`). Alegreya SC / Alegreya Sans UI with dark panels and cream text. No emoji icons.
5. Keep save compatibility: the save key is `emberveil_save_v1`; only add fields, never rename or remove them.
6. Run `bash tools/setup.sh && python3 tests/smoke.py`. Only publish when it passes with zero page errors and you have looked at the screenshots.
7. Add an entry at the top of `PATCH_NOTES` in `src/50_game.js` (bump the version by 0.1, today's date, 1 to 3 short player-facing lines). It shows in Menu → System → Updates.
8. Publish to the artifact with publish_files in the default patch mode: send `index.html`, plus any file you changed in `models/` (self-contained glTF saved as `.json`, because the host does not serve `.glb`) or `music/` (`.mp3`). Unchanged files stay live. Commit with a clear message and push to `main` BEFORE you publish: a published change that is not on `main` gets overwritten by the next session. If the push fails, pull --rebase, rebuild, retest and push again; never publish a build that is not on `main`.
9. If something cannot be fixed safely, do not publish. Explain in the run summary.
