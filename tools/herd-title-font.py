#!/usr/bin/env python3
"""走春牧羊的標題字：從思源黑體 Black（OFL 授權）只留遊戲用到的字，輸出 newyear/art/herd/title.woff。
介面多了新的字就重跑一次，並把 herd.html 裡 title.woff 的 ?v= 加一。
用法：python3 tools/herd-title-font.py [NotoSansTC-Black.ttf 的路徑]"""
import glob, os, re, struct, sys, zlib
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'newyear')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Library/Fonts/NotoSansTC-Black.ttf')
text = ''
for f in ['herd.html', 'herd-ui.js', 'herd-rules.js', 'herd-breeds.js', 'herd-chat.js', 'herd-sky.js', 'herd-walk.js', 'herd-atlas.js', 'herd-news.js', 'who.js']:
    t = open(os.path.join(ROOT, f), encoding='utf8').read(); t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); text += re.sub(r'(^|\s)//.*', '', t)
want = {ord(c) for c in text if ord(c) > 0x2000} | set(range(0x20, 0x7f)) | {0xb7, 0xd7, 0xb0}
d = open(SRC, 'rb').read(); n = struct.unpack('>H', d[4:6])[0]; T = {}
for i in range(n):
    tag, _, o, l = struct.unpack('>4sIII', d[12 + i * 16:28 + i * 16]); T[tag.decode()] = d[o:o + l]
assert 'glyf' in T, '要用 TrueType 版本的字型'
# 字碼 → 字形
cm, cmap = T['cmap'], {}
for i in range(struct.unpack('>H', cm[2:4])[0]):
    p, e, o = struct.unpack('>HHI', cm[4 + i * 8:12 + i * 8]); f = struct.unpack('>H', cm[o:o + 2])[0]
    if f == 12:
        for g in range(struct.unpack('>I', cm[o + 12:o + 16])[0]):
            a, b, s = struct.unpack('>III', cm[o + 16 + g * 12:o + 28 + g * 12])
            for c in range(a, b + 1): cmap[c] = s + c - a
    elif f == 4:
        sc = struct.unpack('>H', cm[o + 6:o + 8])[0] // 2; g = lambda k: struct.unpack(f'>{sc}H', cm[o + 14 + k:o + 14 + k + sc * 2])
        E, S, D, R = g(0), g(sc * 2 + 2), g(sc * 4 + 2), g(sc * 6 + 2)
        for k in range(sc):
            for c in range(S[k], min(E[k], 0xfffe) + 1):
                if R[k]: q = o + 16 + sc * 6 + k * 2 + R[k] + (c - S[k]) * 2; v = struct.unpack('>H', cm[q:q + 2])[0]; v = (v + D[k]) & 0xffff if v else 0
                else: v = (c + D[k]) & 0xffff
                if v: cmap.setdefault(c, v)
long = struct.unpack('>h', T['head'][50:52])[0]; ng = struct.unpack('>H', T['maxp'][4:6])[0]
loca = struct.unpack(f'>{ng + 1}I', T['loca'][:(ng + 1) * 4]) if long else [v * 2 for v in struct.unpack(f'>{ng + 1}H', T['loca'][:(ng + 1) * 2])]
glyph = lambda g: T['glyf'][loca[g]:loca[g + 1]]
def parts(b):
    if len(b) < 10 or struct.unpack('>h', b[:2])[0] >= 0: return
    p = 10
    while True:
        fl, g = struct.unpack('>HH', b[p:p + 4]); yield p + 2, g; p += 4 + (4 if fl & 1 else 2) + (2 if fl & 8 else 4 if fl & 64 else 8 if fl & 128 else 0)
        if not fl & 32: return
chars = sorted(c for c in want if c in cmap); keep = [0]; seen = {0}
for c in chars:
    if cmap[c] not in seen: seen.add(cmap[c]); keep.append(cmap[c])
for g in keep:
    for _, q in parts(glyph(g)):
        if q not in seen: seen.add(q); keep.append(q)
new = {g: i for i, g in enumerate(keep)}; nh = struct.unpack('>H', T['hhea'][34:36])[0]
adv = lambda g: struct.unpack('>H', T['hmtx'][min(g, nh - 1) * 4:min(g, nh - 1) * 4 + 2])[0]
lsb = lambda g: struct.unpack('>h', T['hmtx'][g * 4 + 2:g * 4 + 4] if g < nh else T['hmtx'][nh * 4 + (g - nh) * 2:nh * 4 + (g - nh) * 2 + 2])[0]
gl, lo = b'', [0]
for g in keep:
    b = bytearray(glyph(g))
    for p, q in parts(bytes(b)): b[p:p + 2] = struct.pack('>H', new[q])
    gl += bytes(b) + b'\0' * (-len(b) % 4); lo.append(len(gl))
runs = []
for c in chars:
    g = new[cmap[c]]
    if runs and runs[-1][1] == c - 1 and runs[-1][2] + c - runs[-1][0] == g: runs[-1][1] = c
    else: runs.append([c, c, g])
sub = struct.pack('>HHIII', 12, 0, 16 + 12 * len(runs), 0, len(runs)) + b''.join(struct.pack('>III', *r) for r in runs)
name = b''; rec = b''; L = [(1, 'Herd Title'), (2, 'Regular'), (4, 'Herd Title'), (6, 'HerdTitle'), (13, 'Subset of Noto Sans TC Black. SIL Open Font License 1.1')]
for i, v in L: v = v.encode('utf-16-be'); rec += struct.pack('>6H', 3, 1, 0x409, i, len(v), len(name)); name += v
out = {k: T[k] for k in ['OS/2'] if k in T}
out.update({'cmap': struct.pack('>HHHHI', 0, 1, 3, 10, 12) + sub, 'glyf': gl, 'loca': struct.pack(f'>{len(lo)}I', *lo), 'hmtx': b''.join(struct.pack('>Hh', adv(g), lsb(g)) for g in keep),
  'head': T['head'][:8] + b'\0' * 4 + T['head'][12:50] + struct.pack('>hh', 1, 0), 'hhea': T['hhea'][:34] + struct.pack('>H', len(keep)), 'maxp': T['maxp'][:4] + struct.pack('>H', len(keep)) + T['maxp'][6:],
  'name': struct.pack('>HHH', 0, len(L), 6 + len(rec)) + rec + name, 'post': struct.pack('>I', 0x30000) + T['post'][4:32]})
pad = lambda b: b + b'\0' * (-len(b) % 4); csum = lambda b: sum(struct.unpack(f'>{len(pad(b)) // 4}I', pad(b))) & 0xffffffff
tags = sorted(out); k = len(tags); e = 1
while e * 2 <= k: e *= 2
head = struct.pack('>IHHHH', 0x10000, k, e * 16, len(bin(e)) - 3, k * 16 - e * 16); off = 12 + 16 * k; dirs = b''; body = b''
for t in tags: dirs += struct.pack('>4sIII', t.encode(), csum(out[t]), off + len(body), len(out[t])); body += pad(out[t])
adj = (0xB1B0AFBA - csum(head + dirs + body)) & 0xffffffff; sums = {t: csum(out[t]) for t in tags}; out['head'] = out['head'][:8] + struct.pack('>I', adj) + out['head'][12:]
off = 44 + 20 * k; dirs = b''; body = b''
for t in tags:
    z = zlib.compress(out[t], 9); z = z if len(z) < len(out[t]) else out[t]; dirs += struct.pack('>4sIIII', t.encode(), off + len(body), len(z), len(out[t]), sums[t]); body += pad(z)
size = 12 + 16 * k + sum(len(pad(out[t])) for t in tags); woff = struct.pack('>4sIIHHIHHIIIII', b'wOFF', 0x10000, off + len(body), k, 0, size, 1, 0, 0, 0, 0, 0, 0) + dirs + body
p = os.path.join(ROOT, 'art/herd/title.woff'); open(p, 'wb').write(woff); print(len(chars), '字', len(woff) // 1024, 'KB', '沒有的字：', ''.join(chr(c) for c in sorted(want) if c not in cmap and c > 0x2e00))
