#!/usr/bin/env python3
"""走春牧羊的音效：把生成的 wav 修剪、去低頻隆隆聲、統一音量，轉成 m4a。
在放著 raw/（名稱-版本.wav）的資料夾執行；macOS 內建 afconvert，不需要 ffmpeg。
CUT：名稱＝（檔名, 從幾秒開始, 幾秒爆開, 留幾秒, 音量, 雙聲道）。爆開的時間會印成 herd-sfx.js 要填的 at。"""
import os, struct, subprocess, sys, wave
import numpy as np

CUT = {
    'legend': ('legend-2', .72, 1.50, 3.2, -12, 1), 'rare': ('rare-0', .35, 1.08, 2.9, -14, 1),
    'fanl': ('fanL-2', 0, .05, 4.6, -14, 1), 'fanr': ('fanR-1', 1.10, 1.16, 3.4, -16, 1),
    'wood': ('wood-2', 0, .21, 2.0, -18, 0), 'fire': ('fire-0', 0, .08, 2.2, -17, 0), 'water': ('water-1', 0, .07, 2.3, -17, 0),
    'earth': ('earth-2', 0, .10, 2.2, -17, 0), 'metal': ('metal2-2', 0, .18, 2.2, -18, 0),
    'hit': ('hit2-2', 0, .01, 1.1, -18, 0), 'pot': ('pot2-0', 0, 1.24, 1.28, -22, 0), 'leap': ('leap-2', 0, .01, .7, -20, 0),
    'item': ('item-2', .55, 1.23, 1.9, -18, 1), 'star': ('star-0', 0, .05, 1.8, -18, 0), 'fuse': ('fuse-1', 0, .83, 2.7, -15, 1),
    'rise': ('rise-1', 0, .71, 2.7, -14, 1), 'bloom': ('bloom-1', 0, .38, 2.3, -17, 1),
    'grab': ('grab-0', 0, .01, .8, -21, 0), 'loot': ('loot-2', 0, .13, 1.9, -15, 0),
    'sow': ('sow-1', 0, .01, .6, -20, 0), 'feed': ('feed2-0', 0, .01, .9, -20, 0), 'greet': ('greet-2', 0, .02, 1.1, -21, 0),
}
ALT = {
    'legend': ('legend-0', 0, .15, 3.6), 'rare': ('rare-2', 0, .50, 3.0), 'fanl': ('fanL-1', .42, .52, 5.2), 'fanr': ('fanR-0', 0, .05, 4.6),
    'wood': ('wood-1', .35, .82, 2.0), 'fire': ('fire-2', 0, .10, 2.3), 'water': ('water-2', 0, .28, 2.3), 'earth': ('earth-0', 0, .15, 2.0), 'metal': ('metal2-0', 0, .19, 2.2),
    'hit': ('hit-1', 0, .01, 1.1), 'pot': ('pot2-2', 0, 1.26, 1.28), 'leap': ('leap-1', .44, .48, .34), 'item': ('item-0', 0, .22, 2.3), 'star': ('star-1', 0, .10, 1.9),
    'fuse': ('fuse-0', .55, 1.50, 2.4), 'rise': ('rise-0', 0, .32, 2.8), 'bloom': ('bloom-0', .3, 1.11, 2.1), 'grab': ('grab-2', 0, .01, .8), 'loot': ('loot-0', 0, .03, 1.9),
    'sow': ('sow-2', 0, .01, .6), 'feed': ('feed2-2', 0, .26, .95), 'greet': ('greet-0', 0, .01, 1.1),
}


def read(p):
    b = open(p, 'rb').read(); i = 12
    while i < len(b) - 8:
        k, n = b[i:i + 4], struct.unpack('<I', b[i + 4:i + 8])[0]; q = b[i + 8:i + 8 + n]
        if k == b'fmt ':
            tag, ch, sr, _, _, bits = struct.unpack('<HHIIHH', q[:16]); tag = struct.unpack('<H', q[24:26])[0] if tag == 65534 else tag
        if k == b'data': break
        i += 8 + n + (n & 1)
    if tag == 3: x = np.frombuffer(q[:len(q) // 4 * 4], np.float32).astype(float)
    elif bits == 24:
        a = np.frombuffer(q[:len(q) // 3 * 3], np.uint8).reshape(-1, 3).astype(np.int32); x = (((a[:, 0] | a[:, 1] << 8 | a[:, 2] << 16) ^ 0x800000) - 0x800000) / 8388608
    else: x = np.frombuffer(q[:len(q) // (bits // 8) * (bits // 8)], {16: np.int16, 32: np.int32}[bits]) / 2. ** (bits - 1)
    return sr, x[:len(x) // ch * ch].reshape(-1, ch)


def high(x, sr, f):  # 高通：整段在頻域做，沒有相位延遲
    q = np.fft.rfftfreq(len(x) * 2, 1 / sr)[:, None]; return np.fft.irfft(np.fft.rfft(x, len(x) * 2, axis=0) * (q ** 4 / (q ** 4 + f ** 4)), axis=0)[:len(x)]


def loud(x, sr):  # 手機喇叭聽得到的部分（200Hz 以上），最大聲的 0.3 秒
    m = high(x, sr, 200).mean(1) ** 2; h = min(len(m), int(.3 * sr)); c = np.concatenate([[0], np.cumsum(m)]); return 10 * np.log10((c[h:] - c[:-h]).max() / h + 1e-12)


def cut(name, src, a, hit, keep, vol, stereo, out):
    sr, x = read(f'raw/{src}.wav'); x = x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, 1)
    x = x[int(a * sr):int((a + keep) * sr)]; x = x if stereo else x.mean(1, keepdims=True); x = high(x, sr, 45)
    x = x * 10 ** ((vol - loud(x, sr)) / 20); over = np.abs(x) > .7; x[over] = np.sign(x[over]) * (.7 + .25 * np.tanh((np.abs(x[over]) - .7) / .25))  # 太尖的地方壓圓，不會爆音
    i, o = int(.004 * sr), int(min(.5, keep * .35) * sr); x[:i] *= np.linspace(0, 1, i)[:, None]; x[-o:] *= (np.cos(np.linspace(0, np.pi, o)) * .5 + .5)[:, None]
    t = f'{out}/{name}.wav'; w = wave.open(t, 'wb'); w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '112000' if stereo else '72000', '-q', '127', t, f'{out}/{name}.m4a'], check=True); os.remove(t)
    print(f'{name}: at {hit - a:.2f}  {len(x) / sr:.2f}s  loud {loud(x, sr):.1f}  peak {np.abs(x).max():.2f}  {os.path.getsize(f"{out}/{name}.m4a") // 1024}KB')


if __name__ == '__main__':
    os.makedirs('out', exist_ok=True); os.makedirs('alt', exist_ok=True)
    for n, (s, a, h, k, v, st) in CUT.items(): cut(n, s, a, h, k, v, st, 'out')
    if '--alt' in sys.argv:
        for n, (s, a, h, k) in ALT.items(): cut(n, s, a, h, k, CUT[n][4], CUT[n][5], 'alt')
