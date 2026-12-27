import netCDF4 as N,numpy as np
from PIL import Image
from scipy.ndimage import median_filter,gaussian_filter,zoom
d=N.Dataset('z/ice_reconstruction/global_grid/reconstruction_0.25_degree.nc');print({k:(v.shape,v.dimensions) for k,v in d.variables.items()})
v=d.variables;la=v['lat'][:] if 'lat' in v else v['latitude'][:];lo=v['lon'][:] if 'lon' in v else v['longitude'][:]
tn=[k for k in v if 'time' in k.lower()][0];t=np.array(v[tn][:]);print(tn,t[:4],t[-3:],la[:2],la[-1],lo[:2],lo[-1])
ik=[k for k in v if 'thick' in k.lower()][0];bk=[k for k in v if 'topo' in k.lower()];print(ik,bk)
np.savez_compressed('g.npz',t=t,la=np.array(la),lo=np.array(lo),ice=np.array(v[ik][:],'f4'),**{k:np.array(v[k][:],'f4') for k in bk})
