"""把 Magnific／Higgsfield 做的黑底特效影片轉成開場用的透明逐格圖。
用法：python3 heads/tools/pack-cutin.py 影片.mp4 角色id [起始格] [結束格]  → heads/fx/cut/角色id.webp
28 格、每格 320×320、一排 6 格；黑底依亮度去掉並還原顏色，右上角的淡淡浮印一併清掉。"""
import cv2, numpy as np, sys, os
from PIL import Image
N, C, S = 28, 6, 320
def frames(p):
    v = cv2.VideoCapture(p); F = []
    while True:
        ok, f = v.read()
        if not ok: return F
        F.append(cv2.resize(f, (S, S), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32))
def key(f, lo=24):
    m = f.max(2); a = np.clip((m - lo) / 90, 0, 1); a[:34, -44:] *= m[:34, -44:] > 60
    e = np.minimum(1, np.minimum.reduce([np.arange(S)[None, :].repeat(S, 0), np.arange(S)[::-1][None, :].repeat(S, 0), np.arange(S)[:, None].repeat(S, 1), np.arange(S)[::-1][:, None].repeat(S, 1)]) / 14)   # 邊緣淡出，不會看到方框
    rgb = np.clip(f / np.maximum(a, .02)[..., None], 0, 255); return np.dstack([rgb, a * e * 255]).astype(np.uint8)
def pack(p, out, a=None, b=None):
    F = frames(p); lo = max(24, min(60, float(np.percentile(F[-1].max(2), 90)) + 8))   # 有些影片的「黑底」其實偏灰，門檻跟著提高
    cov = [(f.max(2) > 60).mean() for f in F]
    if a is None: a = max(0, next(i for i, c in enumerate(cov) if c > .012) - 1)
    if b is None: b = min(len(F) - 1, a + 84)
    I = Image.new('RGBA', (S * C, S * -(-N // C)))
    for k in range(N):
        im = key(F[round(a + (b - a) * k / (N - 1))], lo); im[..., 3] = (im[..., 3] * min(1, (N - 1 - k) / 5)).astype(np.uint8); I.paste(Image.fromarray(im), (k % C * S, k // C * S))
    os.makedirs(os.path.dirname(out), exist_ok=True); I.save(out, quality=68, alpha_quality=60, method=6); print(out, a, b, os.path.getsize(out) // 1024, 'KB', 'lo', round(lo), 'peak', round(max(cov), 2))
if __name__ == '__main__':
    r = [int(x) for x in sys.argv[3:5]]; pack(sys.argv[1], os.path.join(os.path.dirname(__file__), '../fx/cut', sys.argv[2] + '.webp'), *r)
