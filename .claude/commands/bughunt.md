---
description: Scripted playthrough that hunts for bugs and fixes them
---
Hunt for bugs in Emberveil and fix them:
1. Build and start a headless Playwright session like `tests/smoke.py` does (local http server, three.js from `.cache/three`).
2. Play with real key presses: walk, sprint, jump, glide, climb, swim, roll, attack combos, bow (R), shield (K), lock-on, inventory (Tab, 1-6, E, X), quick switch (Z/X/C), cooking at the hearth, talk to every villager in `VDEF`, each challenge, chests, a tower, a shrine trial, fast travel, save + reload (Continue).
3. After every step log state (`P`, `G.inv`, `G.quest`, `G.challenge`) and collect page errors and console errors.
4. Fix what is wrong in `src/`, rebuild, re-run the failing step. Then run `/ship`.
Focus area (optional): $ARGUMENTS
