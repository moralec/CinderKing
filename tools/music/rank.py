import subprocess, glob, numpy as np, sys
sr=22050; hop=256; n=2048; fps=sr/hop
files=sys.argv[1:] or sorted(glob.glob('src/*.mp3'))
out=[]
for f in files:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).copy()
    x=x/ (np.sqrt((x**2).mean())+1e-9)*0.1   # same overall level for all
    fr=np.lib.stride_tricks.sliding_window_view(x,n)[::hop]*np.hanning(n)
    L=np.log1p(np.abs(np.fft.rfft(fr,axis=1))[:,:600]); flux=np.maximum(np.diff(L,axis=0),0).sum(1)
    w=int(50*fps); c=np.convolve(flux,np.ones(w)/w,'valid'); i=int(c.argmax())
    low=np.abs(np.fft.rfft(fr[i:i+w:4],axis=1)); cen=(low*np.fft.rfftfreq(n,1/sr)).sum(1)/(low.sum(1)+1e-9)
    out.append((c.max(), f.split('/')[-1][:-4], i/fps, np.median(cen)))
for m,nm,t,cen in sorted(out,reverse=True): print(f"{nm:28s} busiest 50s from {int(t//60)}:{int(t%60):02d}  movement {m:5.1f}  brightness {cen:5.0f} Hz")
