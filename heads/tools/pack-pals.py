#!/usr/bin/env python3
"""寵物夥伴動作圖（ChatGPT 生圖，綠底 2x2：跑A、跑B、出招、開心）-> heads/fx/pals.webp（4 欄動作 x 4 列寵物，每格 264x196，腳貼底、水平置中）
小圖示（愛心、肉球、雲、擊掌徽章）-> ui/pal-heart.webp 等；選寵物用的開心圖 -> ui/pal-1..4.webp
usage: python3 heads/tools/pack-pals.py <folder with p1..p5.png>"""
import sys, os, numpy as np
from PIL import Image
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CW, CH = 264, 196
def key(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(float)
    ex = a[..., 1] - np.maximum(a[..., 0], a[..., 2]); al = 1 - np.clip((ex - 30) / 170, 0, 1); al[al < .06] = 0
    c = np.clip((a - (1 - al)[..., None] * np.array([0, 255, 0])) / np.maximum(al, .06)[..., None], 0, 255)
    m = np.maximum(c[..., 0], c[..., 2]); c[..., 1] = np.where(al < .99, np.minimum(c[..., 1], m), c[..., 1])
    return Image.fromarray(np.dstack([c, al * 255]).round().astype('uint8'))
def cells(im):
    h = im.height // 2; o = []
    for i in range(4):   # 伸懶腰會超過一半：每一列從中間找最近的空白直線切開
        row = im.crop((0, i // 2 * h, im.width, (i // 2 + 1) * h)); al = np.asarray(row.getchannel('A')); e = np.where((al > 40).sum(0) == 0)[0]; w = int(e[np.abs(e - im.width // 2).argmin()])
        c = row.crop((0, 0, w, h) if i % 2 == 0 else (w, 0, im.width, h))
        o.append(c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()))
    return o
D = sys.argv[1]; sheet = Image.new('RGBA', (CW * 4, CH * 4))
for r in range(4):
    cs = cells(key(f'{D}/p{r + 1}.png')); s = min((CW - 6) / max(c.width for c in cs), (CH - 6) / max(c.height for c in cs))
    for k, c in enumerate(cs):
        q = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS); sheet.paste(q, (k * CW + (CW - q.width) // 2, r * CH + CH - 3 - q.height))
    q = cs[3].copy(); q.thumbnail((170, 170), Image.LANCZOS); t = Image.new('RGBA', (170, 170)); t.paste(q, ((170 - q.width) // 2, 170 - q.height)); t.save(f'{H}/ui/pal-{r + 1}.webp', quality=88, method=6)
sheet.save(f'{H}/fx/pals.webp', quality=88, method=6); print(sheet.size, os.path.getsize(f'{H}/fx/pals.webp') // 1024, 'KB')
if os.path.exists(f'{D}/p5.png'):
    for n, c, z in zip(('heart', 'paw', 'cloud', 'five'), cells(key(f'{D}/p5.png')), (60, 96, 190, 120)):
        c.thumbnail((z, z), Image.LANCZOS); c.save(f'{H}/ui/pal-{n}.webp', quality=88, method=6)
