# 走春牧羊特效：raw/ 裡的黑底影片 → newyear/fx/*.webp 逐格圖，並印出 herd-fx.js 的 CLIP 數字。用法：在放 raw/ 的資料夾執行 python3 herd-fx-sheets.py fire water …

import cv2,sys,json,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
OUT=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','newyear','fx','')
# 名稱: 起、迄、爆開(原影片格)、格數、小格寬、每秒格數
C={'fire':(4,84,13,36,320,21),'water':(5,94,15,36,320,21),'earth':(10,92,30,36,320,21),'metal':(3,88,12,36,320,21),'wood':(6,88,20,36,320,21),
 'rare':(4,90,37,36,360,21),'item':(4,96,14,36,320,20),'star':(2,92,18,36,256,20),'hit':(6,82,17,24,200,24),'fuse':(27,100,60,36,320,21),'rise':(3,92,26,30,270,20),'bloom':(3,94,20,36,320,20),'legend':(8,82,33,42,324,21)}
SRC={'item':'item2'}
def read(n):
    v=cv2.VideoCapture(f'raw/{SRC.get(n,n)}.mp4'); L=[]
    while True:
        ok,i=v.read()
        if not ok: return L
        L.append(i)
def cut(im,w,h): # 縮小後去黑底：亮度變透明度，顏色還原
    f=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)[:,:,::-1]
    m=f.max(2); a=np.clip((m-12)/195,0,1)**.92; return f,a
def rgba(f,a,mask=1):
    k=np.maximum(f.max(2,keepdims=True)/255,1e-3); c=np.where(a[...,None]>0,np.clip(f/np.maximum(a[...,None],f.max(2,keepdims=True)/255+1e-3),0,255),0)
    return np.dstack([c,a*255*mask]).astype(np.uint8)
def fade(w,h):
    y,x=np.mgrid[0:h,0:w]; u=(x+.5)/w*2-1; v=(y+.5)/h*2-1
    if w==h: r=np.hypot(u,v); return np.clip((1-r)/.2,0,1)**.8
    return np.clip((1-abs(u))/.22,0,1)*np.clip((1-abs(v))/.1,0,1)
def one(n): # 黑底原圖，播放時才去背：光暈不會有色階，檔案也小
    s,e,hit,N,w,fps=C[n]; L=read(n); h=round(w*L[0].shape[0]/L[0].shape[1]); m=fade(w,h)[...,None]; cols=6; rows=-(-N//cols); S=np.zeros((rows*h,cols*w,3),np.uint8); e=min(e,len(L)-1)
    for i in range(N):
        f=cv2.resize(L[round(s+(e-s)*i/(N-1))],(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)[:,:,::-1]; r,c=divmod(i,cols); S[r*h:r*h+h,c*w:c*w+w]=np.clip((f-4)*m*1.016,0,255)
    Image.fromarray(S).save(OUT+n+'.webp',quality=66,method=6)
    return n,dict(n=N,cols=cols,w=w,h=h,hit=round((hit-s)/(e-s)*(N-1)),fps=fps)
def loop(n,box,w,N,rows,fps):
    L=[x[int(box[1]*x.shape[0]):int(box[3]*x.shape[0]),int(box[0]*x.shape[1]):int(box[2]*x.shape[1])] for x in read(n)]; T=[cv2.resize(x,(80,60)).astype(int) for x in L]
    d,i,j=min((np.abs(T[i]-T[j]).mean(),i,j) for i in range(4,60) for j in range(i+24,min(i+64,len(L)-6))); print(n,'接點',i,j,round(d,2)); h=round(w*L[0].shape[0]/L[0].shape[1]); S=np.zeros((h*len(rows),w*N,4),np.uint8); m=np.minimum(1,np.clip(1-abs(np.mgrid[0:h,0:w][1]/w*2-1),0,1)/.15)
    for k in range(N):
        p=i+(j-i)*k/N; f,a=cut(L[round(p)],w,h)
        if k>N-4: q=(k-(N-4))/4; f2,a2=cut(L[max(0,round(p-(j-i)))],w,h); f=f*(1-q)+f2*q; a=a*(1-q)+a2*q
        for r,col in enumerate(rows):
            g=f
            if col: v=np.clip(f.max(2)/215,0,1)[...,None]; dark,mid,hot=[np.array([int(z[o:o+2],16) for o in (1,3,5)],float) for z in col]; g=np.where(v<.78,dark+(mid-dark)*(v/.78)**1.5,mid+(hot-mid)*((v-.78)/.22)**1.6); S[r*h:r*h+h,k*w:k*w+w]=np.dstack([g,np.clip(a*1.7,0,1)*255*m]).astype(np.uint8)
            else: S[r*h:r*h+h,k*w:k*w+w]=rgba(f,a,m)
    Image.fromarray(S).save(OUT+n+'.webp',quality=62,alpha_quality=100,method=6); return n,dict(n=N,cols=N,w=w,h=h,fps=fps,small=1)
if __name__=='__main__':
    import os; os.makedirs(OUT,exist_ok=True); w=sys.argv[1:]; R=json.load(open('clips.json')) if os.path.exists('clips.json') else {}
    with ProcessPoolExecutor(5) as p: R.update(dict(p.map(one,[x for x in w if x in C])))
    if 'aura' in w: k,v=loop('aura',(.02,.16,.98,.86),160,16,[('#0f6b12','#4fd01e','#e6ff9a'),('#b01204','#ff5a0a','#ffe27a'),('#0538b0','#1592ff','#c4f0ff'),('#b85400','#ffae00','#fff3a0'),('#8a2f04','#ff7f1c','#ffdf9a'),('#4a10b8','#a43dff','#efd0ff')],14); v['foot']=.56; R[k]=v
    if 'beam' in w: k,v=loop('beam',(.15,0,.85,1),128,16,[('#d06a00','#ffb300','#fffbd8')],16); v['foot']=.885; R[k]=v
    json.dump(R,open('clips.json','w')); print(R)
