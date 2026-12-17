import subprocess,sys,numpy as np
f,s0,s1=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); sr=22050;hop=128;n=1024;fps=sr/hop
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).copy()
print("length",len(x)/sr)
x=x[int(s0*sr):int(s1*sr)]
S=np.log1p(np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,n)[::hop]*np.hanning(n),axis=1)))
fl=np.maximum(np.diff(S,axis=0),0).sum(1); fl-=fl.mean()
ac=np.correlate(fl,fl,'full')[len(fl)-1:]
lags=np.arange(len(ac))/fps
for lo,hi in[(0.3,0.75),(0.75,1.5),(1.5,3.2)]:
    m=(lags>lo)&(lags<hi); k=np.argmax(ac*m); print(f"{lags[k]:.4f}s  ({60/lags[k]:.1f} bpm)  ac {ac[k]/ac[0]:.3f}")
