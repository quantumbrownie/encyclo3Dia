import numpy as np
ico=np.array([[0,1,1.618],[0,-1,1.618],[0,1,-1.618],[0,-1,-1.618],[1,1.618,0],[-1,1.618,0],[1,-1.618,0],[-1,-1.618,0],[1.618,0,1],[-1.618,0,1],[1.618,0,-1],[-1.618,0,-1]])/1.902
from scipy.spatial import ConvexHull
IF=ConvexHull(ico).simplices;IF=np.array([f if np.dot(np.cross(ico[f[1]]-ico[f[0]],ico[f[2]]-ico[f[0]]),ico[f[0]])>0 else f[::-1] for f in IF])
