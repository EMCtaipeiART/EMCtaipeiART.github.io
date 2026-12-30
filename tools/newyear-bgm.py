#!/usr/bin/env python3
"""年貨大街配樂：把一首曲子做成無縫循環的 AAC（macOS，需要 numpy）。
用法：python3 tools/newyear-bgm.py <輸入.wav（44.1k 16-bit 雙聲道）> <名稱>   [循環至少佔整首的比例，例如 .8]  [速度 BPM]
→ newyear/music/<名稱>.m4a，並印出要填進 newyear/music.js 的 TRACKS 那一列
Suno 網頁錄下來的 .m4a 是 Opus，afconvert 讀不了、iPhone 也不能播，要先用 Chrome 的 decodeAudioData 轉成 WAV。
做法：在曲尾找一個 B、曲頭找一個 A，前後聽起來最像，交叉淡化接上；前奏保留，只播一次。
有固定節拍的曲子（舞曲、電子）要給 BPM：循環長度只挑 4 小節的倍數，接回去才不會跳拍。"""
import sys, wave, subprocess, os, tempfile
import numpy as np
SR, HOP, N = 44100, 1024, 4096

def features(m):
    w = np.hanning(N); f = np.fft.rfftfreq(N, 1 / SR); edges = np.geomspace(60, 9000, 49); idx = [np.where((f >= a) & (f < b))[0] for a, b in zip(edges, edges[1:])]
    out = np.zeros((max(0, (len(m) - N) // HOP), 48))
    for i in range(len(out)):
        p = np.abs(np.fft.rfft(m[i * HOP:i * HOP + N] * w)); out[i] = [np.log(1e-4 + p[j].mean()) if len(j) else 0 for j in idx]
    out -= out.mean(0); flux = np.vstack([np.zeros(48), np.maximum(0, np.diff(out, axis=0))]); return np.hstack([out, flux * 1.5])

def seam(a, least=0):
    m = a.mean(1); F = features(m); fps = SR / HOP; n = len(F)
    e = np.array([np.sqrt((m[i * HOP:i * HOP + N] ** 2).mean()) for i in range(n)]); loud = np.where(e > np.median(e) * .45)[0]; last = loud[-1]
    pre, post = int(2.6 * fps), int(1.2 * fps); best = (-9, 0, 0); U = F / (np.linalg.norm(F, axis=1, keepdims=True) + 1e-9)
    for B in range(max(int(n * .6), last - post - int(16 * fps)), min(last - (int(.4 * fps) if least else post), n - post)):
        wB = U[B - pre:B + post]
        for A in range(max(pre, loud[0]), int(n * .4)):
            if B - A < n * least: break
            s = (U[A - pre:A + post] * wB).sum(1).mean() + (B - A) / n * .06
            if s > best[0]: best = (s, A, B)
    s, A, B = best; A, B = A * HOP, B * HOP
    # 取樣級對齊：B 前後微調，讓波形最貼合
    q = m[A - 6000:A + 6000]; off = max(range(-1100, 1101, 4), key=lambda o: float((q * m[B - 6000 + o:B + 6000 + o]).sum()))
    return s, A, B + off, last * HOP

def onset(m, hop=64, n=512):
    w = np.hanning(n); k = (len(m) - n) // hop; F = np.log1p(50 * np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m, n)[::hop][:k] * w))); return np.maximum(0, np.diff(F, axis=0)).sum(1)

def seam_bars(a, least, bpm):
    m = a.mean(1); F = features(m); fps = SR / HOP; U = F / (np.linalg.norm(F, axis=1, keepdims=True) + 1e-9); n = len(U); bar = 240 / bpm
    e = np.array([np.sqrt((m[i * HOP:i * HOP + N] ** 2).mean()) for i in range(n)]); loud = np.where(e > np.median(e) * .6)[0]; last = loud[-1]; W = int(bar * 2 * fps); best = (-9, 0, 0)
    for bars in range(4, int(n / fps / bar), 4):
        L = round(bars * bar * fps)
        if L < n * least: continue
        for l in range(L - 2, L + 3):
            c = np.cumsum((U[:n - l] * U[l:]).sum(1)); q = (c[2 * W:] - c[:-2 * W]) / (2 * W)
            for i, v in enumerate(q):
                A = i + W; v += l / n * .08
                if A > loud[0] + W // 2 and A + l + W // 2 < last and v > best[0]: best = (v, A, l)
    s, A, l = best; A *= HOP; B = A + l * HOP; w = int(bar * 2 * SR); x, y = onset(m[A - w:A + w]), onset(m[B - w - 4096:B + w + 4096]); x = x - x.mean(); y = y - y.mean()
    # 鼓點對齊到 1.5 毫秒，再微調波形
    k = int(np.argmax([float((x * y[o:o + len(x)]).sum()) for o in range(129)])); B += (k - 64) * 64; q = m[A - 6000:A + 6000]; B += max(range(-90, 91), key=lambda o: float((q * m[B - 6000 + o:B + 6000 + o]).sum()))
    print(f'  {name_}: {(B - A) / SR / bar:.3f} 小節', flush=True); return s, A, B, last * HOP

name_ = ''
def main(src, name, least=0, bpm=0):
    global name_; name_ = name
    w = wave.open(src); assert w.getframerate() == SR and w.getnchannels() == 2
    a = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(float) / 32768
    s, A, B, last = seam_bars(a, float(least), float(bpm)) if float(bpm) else seam(a, float(least)); X, K = int(.09 * SR), int(.12 * SR); t0 = max(0, int(np.where(np.abs(a).max(1) > .01)[0][0]) - 400)
    q = np.linspace(0, np.pi / 2, X)[:, None]; mix = a[B - K - X:B - K] * np.cos(q) + a[A - K - X:A - K] * np.sin(q)
    out = np.vstack([a[t0:B - K - X], mix, a[A - K:A + int(.3 * SR)]])
    body = out[A - t0:B - t0]; out *= 10 ** (-18.5 / 20) / np.sqrt((body.mean(1) ** 2).mean()); peak = np.abs(out).max()
    if peak > .97: out = np.where(np.abs(out) > .8, np.sign(out) * (.8 + .17 * np.tanh((np.abs(out) - .8) / .17)), out)
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'newyear', 'music'); os.makedirs(here, exist_ok=True); tmp = tempfile.mktemp('.wav')
    with wave.open(tmp, 'wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((out.clip(-1, 1) * 32767).astype('<i2').tobytes())
    dst = os.path.join(here, name + '.m4a'); subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '112000', '-q', '127', '-s', '2', tmp, dst], check=True); os.remove(tmp)
    print(f'{name}: [{(A - t0) / SR:.4f}, {(B - t0) / SR:.4f}],   // 相似度 {s:.2f}，循環 {(B - A) / SR:.1f} 秒，丟掉尾巴 {(len(a) - B) / SR:.1f} 秒，{os.path.getsize(dst) // 1024} KB')
main(*sys.argv[1:5])
