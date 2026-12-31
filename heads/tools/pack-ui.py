#!/usr/bin/env python3
"""把 ChatGPT 生的介面零件圖（純色底）去背、切開、縮小，輸出到 heads/ui/*.webp
用法：python3 heads/tools/pack-ui.py <來源資料夾>（內含 qa/ qb/ ra/ rb/）"""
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
KEEP = {'t-win', 't-off', 't-time', 't-fever', 'coin', 'new', 'fv-banner', 'fv-frame'}   # 其餘毛氈零件已停用（按鈕改由 pack-mock.py 產生）
def bright(a):
    # 使用者不要墨綠：把綠色區域調回明亮翠綠（只動綠色像素，米白與黃不變）
    f = a[..., :3].astype(float); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    w = np.clip((g - np.maximum(r, b * .98) - 4) / 22, 0, 1)[..., None]
    lum = (f.mean(2) / 62)[..., None]
    t = np.clip(np.array([47, 168, 102.]) * np.clip(lum, .45, 1.5) ** .75, 0, 255)
    o = a.copy(); o[..., :3] = (f * (1 - w) + t * w).astype('uint8'); return o
def short(a, keep):
    # 卡片抽掉中段變矮（圓角不變形），接縫用 40px 漸層疊合
    h = a.shape[0]; n = int(a.shape[1] * keep); t, m = n // 2, 40; top, bot = a[:t + m].astype(float), a[h - (n - t):].astype(float)
    k = np.linspace(1, 0, m)[:, None, None]; top[t:t + m] = top[t:t + m] * k + a[h - (n - t):h - (n - t) + m] * (1 - k)
    return np.vstack([top, bot[m:]]).astype('uint8')
def save(a, n, w, raw=False):
    if n not in KEEP: return
    if not raw: a = bright(a)
    i = Image.fromarray(a); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); p = os.path.join(OUT, n + '.webp'); i.save(p, quality=88, method=6); print(n, i.size, os.path.getsize(p) // 1024, 'KB')
for a, n in zip(rows(key('qa/titles.png', 'm')), ('t-win', 't-off', 't-time', 't-fever')): save(a, n, 620)
card = trim(key('qa/card.png', 'm')); save(card, 'card', 760); save(short(card, .86), 'card-s', 760); save(short(card, .25), 'pl-mid', 760)
for a, n, w in zip(cols(key('qa/coin.png', 'm')), ('coin', 'p-gold', 'new'), (140, 500, 300)): save(a, n, w)
for a, n in zip(rows(key('qb/greens.png', 'm')), ('p-score', 'b-green', 'b-yellow', 'b-long')): save(a, n, 640 if n in ('p-score', 'b-long') else 400)
save(trim(key('rb/banner.png', 'm')), 'fv-banner', 860)
save(trim(key('qb/frame.png', 'm')), 'fv-frame', 760)
for a, n in zip(rows(key('ra/wide.png', 'm')), ('w-green', 'w-cream', 'w-coral', 'w-yellow', 'w-track')): save(a, n, 640, True)
r1, r2 = rows(key('rb/small.png', 'm'))
for a, n, w in zip(cols(r1)[:2] + cols(r2), ('s-cream', 's-yellow', 'r-cream', 'c-cream', 'c-yellow'), (220, 220, 160, 260, 340)): save(a, n, w, True)
