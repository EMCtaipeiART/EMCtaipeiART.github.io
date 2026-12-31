#!/usr/bin/env python3
"""闖關失敗的標題、烏雲、雨滴（ChatGPT 生的 lose.png，洋紅底）去背 → heads/ui/
用法：python3 heads/tools/pack-lose.py <lose.png>"""
import sys, os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ui')
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
al = 1 - np.clip((np.minimum(r, b) - g - 12) / 190, 0, 1)
c = np.clip((a - (1 - al)[..., None] * np.array([253, 0, 253.])) / np.maximum(al, .05)[..., None], 0, 255); al[al < .06] = 0
im = Image.fromarray(np.dstack([c, al * 255]).astype('uint8'))
def save(box, n, w):
    i = im.crop(box); i = i.crop(i.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    p = os.path.join(OUT, n + '.webp'); i.save(p, quality=88, method=6); print(n, i.size, os.path.getsize(p) // 1024, 'KB')
save((0, 0, 1536, 490), 't-lose', 620); save((0, 490, 1536, 812), 'cloud', 300); save((710, 812, 820, 960), 'drop', 40)
