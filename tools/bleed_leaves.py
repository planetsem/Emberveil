# Fill the colour of fully transparent texels in the nature kit's cut-out textures with the nearest opaque colour,
# so mipmaps of leaves stay leaf-coloured instead of fading into the grey-teal the exporter left there.
# Alpha is untouched. Usage: python3 tools/bleed_leaves.py models/n_kit.json
import json, base64, io, sys
import numpy as np
from PIL import Image
from scipy import ndimage
path = sys.argv[1]; d = json.load(open(path)); n = 0
for im in d['images']:
    if im.get('mimeType') != 'image/png': continue
    I = Image.open(io.BytesIO(base64.b64decode(im['uri'].split(',', 1)[1]))).convert('RGBA'); a = np.array(I)
    hole = a[..., 3] < 128
    if not hole.any() or hole.all(): continue
    _, (iy, ix) = ndimage.distance_transform_edt(hole, return_indices=True)
    rgb = a[..., :3][iy, ix]
    # a soft blur in the filled area so far-off mip levels do not get hard Voronoi seams
    blur = np.stack([ndimage.uniform_filter(rgb[..., c].astype(np.float32), 9) for c in range(3)], -1)
    out = a.copy(); out[..., :3] = np.where(hole[..., None], blur.round().astype(np.uint8), a[..., :3])
    buf = io.BytesIO(); Image.fromarray(out, 'RGBA').save(buf, 'PNG', optimize=True)
    im['uri'] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode(); n += 1
    print(im['name'], 'filled', int(hole.sum()), 'texels')
json.dump(d, open(path, 'w'), separators=(',', ':'))
print(n, 'textures')
