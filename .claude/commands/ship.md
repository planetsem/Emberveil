---
description: Build, test, add patch notes, commit and push (and publish if the artifact tools are available)
---
Ship the current changes of Emberveil:
1. `git pull --rebase` first (a daily agent also pushes to main).
2. `bash tools/build.sh`, then `python3 tests/smoke.py`. Stop and fix if it reports any page error. Look at the screenshots in `tests/out/` yourself.
3. Add an entry at the top of `PATCH_NOTES` in `src/50_game.js` (bump the version by 0.1, today's date, 1 to 3 short player-facing lines in English) and rebuild.
4. Commit with a clear message and push to `main`.
5. If the claude.ai artifact tools are available, publish `index.html` (plus changed `models/`/`music/` files) to artifact `b3a352c6-a667-465d-9cbf-dccb4be9d1b3` with publish_files in patch mode, base_version = the live version.
6. Tell Sem in Dutch, short, what changed for the player.
$ARGUMENTS
