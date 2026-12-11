#!/usr/bin/env bash
# Concatenates src/ into the single-file game index.html
set -e
cd "$(dirname "$0")/.."
cat src/00_head.html src/10_core.js src/20_world.js src/25_assets.js src/26_human.js src/27_veg.js src/28_props.js src/30_hero.js src/35_heromodel.js src/40_enemies.js src/41_foes.js src/45_fx.js src/48_items.js src/49_invui.js src/50_game.js src/52_starwell.js src/53_travel.js src/54_wonders.js src/55_admin.js src/56_deep.js src/57_cosmos.js src/58_cine.js src/59_extra.js src/99_tail.html > index.html
# syntax check of the script part
python3 - <<'P'
import re,subprocess,sys
s=open('index.html').read()
js=s.split('<script>\n',1)[1].rsplit('</script>',1)[0]
open('/tmp/_ev.js','w').write(js)
r=subprocess.run(['node','--check','/tmp/_ev.js'],capture_output=True,text=True)
if r.returncode: print(r.stderr); sys.exit(1)
print('index.html built,', len(s)//1024, 'KB')
P
