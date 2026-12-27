import numpy as np
from PIL import Image
from scipy.ndimage import median_filter,gaussian_filter
import os
g=np.load('gx/ice/g.npz');print(g.files,g['t'][0],g['t'][-1]);ice=np.nan_to_num(g['ice'])[:,::-1,:-1];pt=np.nan_to_num(g['paleo_topography'])[:,::-1,:-1];bed=pt-ice   # north first
nowbed=bed[-1];d=bed-nowbed
def shrink(a,k): # cell-centred average k x k (from 0.25 deg nodes)
    n=720//k;return a[:720].reshape(n,k,1440//k,k).mean((1,3))
# newest first: frame i = i*2500 years ago
I=[shrink(ice[32-i],2) for i in range(33)];D=[shrink(gaussian_filter(d[32-i],2,mode=('nearest','wrap')),4) for i in range(33)]
print('ice max km',[round(float(x.max())/1000,1) for x in I[::4]]);print('delta at open ocean (0N,-150)',[round(float(x[90,30])) for x in D]);print('Hudson Bay',[round(float(x[30,95])) for x in D[::3]])
C=6
A=np.zeros((6*360,C*720),'u1');B=np.zeros((6*180,C*360),'u1')
for i in range(33):
    r,c=divmod(i,C);A[r*360:r*360+360,c*720:c*720+720]=np.clip(np.sqrt(np.clip(I[i],0,4500)/4500)*255,0,255);B[r*180:r*180+180,c*360:c*360+360]=np.clip((D[i]+0)/3+110,0,255)   # 3 m a step, 110 = no change
Image.fromarray(A).save('enc/img/earth/ice_thick.png');Image.fromarray(B).save('enc/img/earth/ground_shift.png')
E=median_filter(np.load('gx/ice/elev.npy'),5);L=np.asarray(Image.open('enc/img/earth/land.png'))>127
E=np.where(L,np.maximum(E,1.5),np.minimum(E,-1.5));Q=np.clip((E+170),0,255);Image.fromarray(Q.astype('u1')).save('enc/img/earth/depth.png')
import json
sea=[round(float(np.median(x[80:100]))) for x in D];print('sea',[-s for s in sea]);
for f in('ice_thick','ground_shift','depth'):print(f,os.path.getsize(f'enc/img/earth/{f}.png'))
