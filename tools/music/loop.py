# Cut a seamless bar-line loop; see README.md.
import subprocess,sys, numpy as np
src,name,s0,s1,bars,beat=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),int(sys.argv[5]),float(sys.argv[6])
sr=44100
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).copy()
hop=256;n=2048;fps=sr/hop
S=np.log1p(np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,n)[::hop]*np.hanning(n),axis=1))[:,:400])
L0=bars*4*beat; best=None; w=int(2*fps)
for L in np.linspace(L0*0.99,L0*1.01,21):
  for s in np.arange(s0,s1,0.02):
    i,j=int(round(s*fps)),int(round((s+L)*fps))
    if j+w>len(S): break
    d=np.abs(S[i:i+w]-S[j:j+w]).mean()
    if best is None or d<best[0]: best=(d,s,L)
d,s,L=best
i0=int(s*sr); j0=int((s+L)*sr); win=int(0.05*sr)
j0+=max(range(-440,441),key=lambda k:np.dot(x[i0:i0+win],x[j0+k:j0+k+win]))
xf=int(0.08*sr); body=x[i0:j0].copy(); r=np.linspace(0,1,xf); body[:xf]=body[:xf]*r+x[j0:j0+xf]*(1-r)
body=body/np.abs(body).max()*0.84
open(name+'.f32','wb').write(body.astype(np.float32).tobytes())
y=np.concatenate([body,body]); dd=np.abs(np.diff(y))
print(f"{name}: from {int(s//60)}:{s%60:05.2f}, len {L:.3f} ({bars} bars nominal), {len(body)/sr:.1f} s, joint mismatch {d:.3f}, click {dd[len(body)-2:len(body)+2].max():.4f} vs typical {np.percentile(dd,99.9):.4f}")
