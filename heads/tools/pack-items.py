#!/usr/bin/env python3
"""開局道具圖示（ChatGPT 生的藍底 2×2）→ heads/ui/it-*.webp。用法：python3 heads/tools/pack-items.py <a.png>"""
import sys, os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ui')
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); ex = a[..., 2] - np.maximum(a[..., 0], a[..., 1])
al = 1 - np.clip((ex - 30) / 190, 0, 1); al[al < .05] = 0
c = np.clip((a - (1 - al)[..., None] * np.array([0, 0, 255.])) / np.maximum(al, .05)[..., None], 0, 255); e = al < .98
c[..., 2] = np.where(e, np.minimum(c[..., 2], np.maximum(c[..., 0], c[..., 1])), c[..., 2])
im = Image.fromarray(np.dstack([c, al * 255]).round().astype('uint8')); w, h = im.width // 2, im.height // 2
for i, n in enumerate(['time', 'score', 'bubble', 'four']):
    q = im.crop((i % 2 * w, i // 2 * h, (i % 2 + 1) * w, (i // 2 + 1) * h)); q = q.crop(q.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); q.thumbnail((176, 176), Image.LANCZOS)
    o = Image.new('RGBA', (180, 180)); o.paste(q, ((180 - q.width) // 2, (180 - q.height) // 2)); p = os.path.join(OUT, f'it-{n}.webp'); o.save(p, quality=90, method=6); print(n, os.path.getsize(p) // 1024, 'KB')
