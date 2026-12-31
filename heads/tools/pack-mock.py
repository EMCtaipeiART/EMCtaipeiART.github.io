#!/usr/bin/env python3
"""從核准的設計稿（ChatGPT 生的 mock.png）切出按鈕兩端、叉叉與小圖示 → heads/ui/
用法：python3 heads/tools/pack-mock.py <mock.png>
按鈕輸出成「左端｜中段｜右端」，網頁用 border-image 只延伸中段，圓角永遠是正圓。"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter
M = Image.open(sys.argv[1]).convert('RGB'); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ui')
def cut(b, h): x0, y0, x1, y1 = b; return M.resize((round((x1 - x0) * h / (y1 - y0)), h), Image.LANCZOS, box=b)
def save(i, n): p = os.path.join(OUT, n + '.webp'); i.save(p, quality=92, method=6); print(n, i.size, os.path.getsize(p) // 1024, 'KB')
H = 180; CAP = 144; MID = 12   # 端寬＝高×0.8（含反光），中段取一欄乾淨的漸層
def pill(n, b, col, mirror=False, cap=CAP, white=False):
    a = cut(b, H); r = a.crop((a.width - cap, 0, a.width, H)); l = r.transpose(Image.FLIP_LEFT_RIGHT) if mirror else a.crop((0, 0, cap, H))
    c = a.crop((col, 0, col + 2, H)).resize((MID, H)); o = Image.new('RGB', (cap * 2 + MID, H)); o.paste(l, (0, 0)); o.paste(c, (cap, 0)); o.paste(r, (cap + MID, 0))
    # 接縫 20px 漸層，端與中段顏色才會連續
    g = Image.new('L', (20, H)); [g.paste(int(255 * k / 19), (k, 0, k + 1, H)) for k in range(20)]; f = c.resize((20, H))
    o.paste(f, (cap - 20, 0), g); o.paste(f, (cap + MID, 0), g.transpose(Image.FLIP_LEFT_RIGHT))
    m = Image.new('L', (o.width * 4, H * 4)); ImageDraw.Draw(m).rounded_rectangle((6, 6, o.width * 4 - 7, H * 4 - 7), H * 2 - 6, fill=255)
    if white: o = o.convert('L').point(lambda v: 255 - round((255 - v) * .62)).convert('RGB')   # 白要乾淨，不偏米
    o.putalpha(m.resize(o.size, Image.LANCZOS)); save(o, n)
    if cap == CAP: o.crop((cap + 3, 0, cap + 9, H)).save(os.path.join(OUT, n + '-m.webp'), lossless=True)   # 墊在底下的中段，縮放動畫時不露接縫
pill('k-yellow', (1074, 402.3, 1474.5, 495.3), 170)
pill('k-white', (1074.3, 508.8, 1474.3, 585.4), 210, white=True)
pill('k-coral', (1074, 599, 1474.5, 683.2), 190)
pill('k-green', (27.5, 654.8, 494, 740), 700, True)
pill('k-round', (1074.3, 508.8, 1474.3, 585.4), 210, False, 84, True)
x = cut((935.4, 287.2, 985.6, 337), 160); m = Image.new('L', (640, 640)); ImageDraw.Draw(m).ellipse((10, 8, 630, 630), fill=255); x = x.resize((160, 160)); x.putalpha(m.resize((160, 160), Image.LANCZOS)); save(x, 'k-close')
def icon(n, b, thr=46):
    a = M.crop(b).resize(((b[2] - b[0]) * 2, (b[3] - b[1]) * 2), Image.LANCZOS); f = a.copy(); w, h = f.size
    for x in range(0, w, 3):
        for y in (0, h - 1): ImageDraw.floodfill(f, (x, y), (255, 0, 255), thresh=thr) if f.getpixel((x, y)) != (255, 0, 255) else 0
    for y in range(0, h, 3):
        for x in (0, w - 1): ImageDraw.floodfill(f, (x, y), (255, 0, 255), thresh=thr) if f.getpixel((x, y)) != (255, 0, 255) else 0
    k = Image.new('L', f.size); k.putdata([0 if p == (255, 0, 255) else 255 for p in f.getdata()])
    a.putalpha(k.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))); a = a.crop(a.getbbox()); save(a, n)
icon('i-links', (550, 394, 646, 468)); icon('i-clear', (550, 507, 648, 588)); icon('i-games', (560, 621, 640, 700), 14)
c = M.crop((551, 744, 638, 832)); c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS); k = Image.new('L', c.size)   # 寶箱在綠底上：綠色像素去掉
k.putdata([255 if r > g * .92 else 0 for r, g, b in c.getdata()]); ImageDraw.Draw(k).rectangle((128, 0, c.width, 34), fill=0); c.putalpha(k.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))); save(c.crop(c.getbbox()), 'i-chest')
