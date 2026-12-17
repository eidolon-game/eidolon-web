# Synthesise periodic material height fields from noise and bevel functions.
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
r=np.random.default_rng(115)
n=512
y,x=np.indices((n,n),dtype=float)/n
def noise(rx,ry=None):
 ry=ry or rx
 return map_coordinates(r.standard_normal((ry,rx)),(y*ry,x*rx),order=3,mode='grid-wrap')
def emit(name,h):
 np.clip(h,0,255).astype('u1').tofile('ultra/'+name+'.bin')
fine=noise(123)*6+noise(222)*4+noise(53)*7+r.standard_normal((n,n))*4
rock=fine+noise(26)*9+noise(8)*10+noise(4)*4
def brick(name,nx,ny):
 u=x*nx+.045*noise(12)+.015*noise(52)+.006*noise(150)
 v=y*ny+.03*noise(9)+.016*noise(41)+.009*noise(200)
 u+=np.floor(v)*.5
 field=r.standard_normal((ny,nx))[np.floor(v).astype(int)%ny,np.floor(u).astype(int)%nx]
 a,b=abs(u%1-.5),abs(v%1-.5)
 d=.5-np.power(a**7+b**7,1/7)
 slope=np.clip((d-.018)*10,0,1)
 wear=np.minimum(0,noise(57)+noise(20)-1)
 h=47+fine*.62+(109+field*11+rock*.75+wear*6)*np.sqrt(slope)+d*25
 emit(name,h)
brick('cobbles',10,16)
brick('ashlar',5,8)
emit('basalt',151+rock*1.2+noise(16)*12)
emit('oak',149+noise(200,9)*12+noise(68,6)*23+noise(25,3)*19+noise(101,4)*12+fine*.75)
