# 音效打包：Higgsfield（mirelo）生成的 wav → sfx/*.m4a。用法：python3 tools/pack-sfx.py <放 wav 的資料夾>
# 先轉成 44.1k 單聲道 16 位元 wav（afconvert -f WAVE -d LEI16@44100 -c 1）。CUT：名稱 = (檔號, 起秒, 迄秒)
import sys, os, wave, subprocess, numpy as np
SR = 44100; src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sfx')
CUT = dict(palready=(11, .04, 1.3), palduo=(61, 0, 1.75), meow=(21, 0, .33), slap=(101, 1.08, 1.55), stretch=(30, .3, 1.12), bark=(41, 0, .98), cloud=(50, .03, 1.1),
  bondup=(71, 0, 1.3), enter=(81, .22, 1.5), tell=(91, 0, .8), hitme=(80, 0, .85), brk=(110, 0, .6), down=(120, .03, 1.15), popn=(130, .44, .6), big=(141, 0, 1.25),
  pop=(151, 0, .35), fever=(161, .28, 1.6), coin=(171, 0, .2), win=(181, 0, 1.6), lose=(190, 0, 1.55), reveal=(201, .38, 1.8))
for n, (k, a, b) in CUT.items():
    w = wave.open(f'{src}/{k}.wav'); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.; x = x[int(a * SR):int(b * SR)].copy()
    X = np.fft.rfft(x); X[:int(45 * len(x) / SR)] = 0; x = np.fft.irfft(X, len(x))   # 去掉手機放不出來的超低頻
    i, o = int(.003 * SR), int(min(.25, (b - a) * .3) * SR); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5
    H = int(.05 * SR); loud = max(np.sqrt((x[j:j + H] ** 2).mean()) for j in range(0, max(1, len(x) - H), H // 2)); x *= min(.2 / loud, .92 / abs(x).max())
    pk = np.argmax(np.abs(x)) / SR; t = f'/tmp/_sfx_{n}.wav'; q = wave.open(t, 'wb'); q.setnchannels(1); q.setsampwidth(2); q.setframerate(SR); q.writeframes((x * 32767).astype('<i2').tobytes()); q.close()
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '72000', t, f'{out}/{n}.m4a'], check=True); os.remove(t); print(n, '最響 %.2f 秒' % pk, os.path.getsize(f'{out}/{n}.m4a'))
