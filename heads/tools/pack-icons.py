#!/usr/bin/env python3
"""把 ChatGPT 生的藍底圖示總表（3×3）去背切成 heads/ui/i-*.webp
用法：python3 heads/tools/pack-icons.py <icons.png 3×3> <link.png 單張，i-big> <heads3.png 橫排三格：i-clear、i-links、i-bubble>"""
import sys, os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ui')
NAMES = ['i-games', 'i-score', 'i-clear', 'i-big', 'i-fever', 'i-skill', 'i-bubble', 'i-links', 'i-chest']
def key(im):
    a = np.asarray(im.convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    ex = np.clip(b - np.maximum(r, g), 0, 255)                      # 藍色超出量＝背景比例
    al = np.clip(1 - (ex - 6) / 235, 0, 1); al[al < .04] = 0
    k = np.maximum(al, .05)[..., None]; c = np.clip((a - (1 - al[..., None]) * np.array([0, 0, 255.])) / k, 0, 255)
    c[..., 2] = np.minimum(c[..., 2], np.maximum(c[..., 0], c[..., 1]) + 4)   # 邊緣不留藍
    return Image.fromarray(np.dstack([c, al * 255]).round().astype('uint8'))
def save(im, n):
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); im.thumbnail((200, 200), Image.LANCZOS)
    p = os.path.join(OUT, n + '.webp'); im.save(p, quality=90, method=6); print(n, im.size, os.path.getsize(p) // 1024, 'KB')
def cell(path, cols, rows, i):
    im = Image.open(path); w, h = im.width / cols, im.height / rows; x, y = i % cols, i // cols
    return key(im.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h))))
sheet, link, heads = sys.argv[1:4]; own = {'i-clear': (0, .295), 'i-links': (.295, .705), 'i-bubble': (.705, 1)}   # 三格不等寬
def part(path, a, b): im = Image.open(path); return key(im.crop((round(a * im.width), 0, round(b * im.width), im.height)))
for i, n in enumerate(NAMES):
    save(cell(link, 1, 1, 0) if n == 'i-big' else part(heads, *own[n]) if n in own else cell(sheet, 3, 3, i), n)
