#!/usr/bin/env python3
"""把 ChatGPT 生的介面零件圖（純色底）去背、切開、縮小，輸出到 heads/ui/*.webp
用法：python3 heads/tools/pack-ui.py <來源資料夾>（內含 qa/ qb/）"""
import sys, os, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ui')
os.makedirs(OUT, exist_ok=True)
def key(p, k):
    a = np.asarray(Image.open(os.path.join(SRC, p)).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = g - np.maximum(r, b) if k == 'g' else np.minimum(r, b) - g
    al = 1 - np.clip((d - 12) / 190, 0, 1); K = np.array([0, 252, 0] if k == 'g' else [253, 0, 253.])
    c = (a - (1 - al)[..., None] * K) / np.maximum(al, .05)[..., None]; al[al < .06] = 0
    return np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8')
def runs(m, gap):
    ix = np.where(m)[0]; o = [[ix[0], ix[0]]]
    for i in ix[1:]:
        if i - o[-1][1] > gap: o.append([i, i])
        else: o[-1][1] = i
    return [(a, b + 1) for a, b in o if b - a > 20]
def trim(a):
    m = a[..., 3] > 40; y = np.where(m.any(1))[0]; x = np.where(m.any(0))[0]; return a[y[0]:y[-1] + 1, x[0]:x[-1] + 1]
def rows(a, gap=18): return [trim(a[s:e]) for s, e in runs((a[..., 3] > 40).sum(1) > 2, gap)]
def cols(a, gap=30): return [trim(a[:, s:e]) for s, e in runs((a[..., 3] > 40).sum(0) > 2, gap)]
def save(a, n, w):
    i = Image.fromarray(a); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); p = os.path.join(OUT, n + '.webp'); i.save(p, quality=88, method=6); print(n, i.size, os.path.getsize(p) // 1024, 'KB')
for a, n in zip(rows(key('qa/titles.png', 'm')), ('t-win', 't-off', 't-time', 't-fever')): save(a, n, 620)
save(trim(key('qa/card.png', 'm')), 'card', 760)
for a, n, w in zip(cols(key('qa/coin.png', 'm')), ('coin', 'p-gold', 'new'), (140, 500, 300)): save(a, n, w)
for a, n in zip(rows(key('qb/greens.png', 'm')), ('p-score', 'b-green', 'b-yellow', 'b-long')): save(a, n, 640 if n in ('p-score', 'b-long') else 400)
save(trim(key('qb/banner.png', 'm')), 'fv-banner', 860)
save(trim(key('qb/frame.png', 'm')), 'fv-frame', 760)
