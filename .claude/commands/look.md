---
description: Take screenshots of a place, character or feature to check how it looks
---
Make close-up screenshots of: $ARGUMENTS
Use a headless Playwright page on the local build, start a new game, skip the intro, then teleport with `__ev.teleport(x, z)` and fix the camera with `G.cine = true; G.cineCam = () => { camera.position.set(...); camera.lookAt(...); }`. Wait ~1.5 s per shot. Open every screenshot yourself and describe what you see before changing anything.
