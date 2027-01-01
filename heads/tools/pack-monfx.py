#!/usr/bin/env python3
"""怪物招式道具（ChatGPT 生的毛氈小物 a.png 藍底、b.png 綠底，各 3×3）→ heads/fx/mon.webp（6×3 圖集，每格 144px，順序見 mon.js 的 SPR）
用法：python3 heads/tools/pack-monfx.py <a.png> <b.png>"""
import sys, os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'mon.webp'); C = 144
def key(p, ch):
    a = np.asarray(Image.open(p).convert('RGB')).astype(float); o = [i for i in range(3) if i != ch]
    ex = a[..., ch] - np.maximum(a[..., o[0]], a[..., o[1]]); al = 1 - np.clip((ex - 40) / 170, 0, 1); al[al < .05] = 0
    K = np.zeros(3); K[ch] = 255; c = np.clip((a - (1 - al)[..., None] * K) / np.maximum(al, .05)[..., None], 0, 255)
    if ch == 2 or ch == 1: m = np.maximum(c[..., o[0]], c[..., o[1]]); e = al < .98; c[..., ch] = np.where(e, np.minimum(c[..., ch], m), c[..., ch])
    return Image.fromarray(np.dstack([c, al * 255]).round().astype('uint8'))
sheet = Image.new('RGBA', (C * 6, C * 3))
for k, (p, ch) in enumerate(((sys.argv[1], 2), (sys.argv[2], 1))):
    im = key(p, ch); w, h = im.width / 3, im.height / 3
    for i in range(9):
        x, y = i % 3, i // 3; c = im.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h)))
        c = c.crop(c.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); s = (C - 6) / max(c.size); c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
        n = k * 9 + i; sheet.paste(c, (n % 6 * C + (C - c.width) // 2, n // 6 * C + (C - c.height) // 2))
sheet.save(OUT, quality=88, method=6); print(sheet.size, os.path.getsize(OUT) // 1024, 'KB')
