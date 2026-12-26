"""Rebuild public/assets/planets/ from its sources. Needs Python 3 with numpy and Pillow.

    python scripts/build-planet-maps.py <source-cache-dir> <output-dir> [earth] [clouds] [mars] [venus]

Sources, downloaded into the cache on first use:
- NASA GIBS (NASA imagery, free to reuse): Blue Marble shaded relief and bathymetry, VIIRS city lights 2012,
  and VIIRS SNPP + NOAA-20 true colour of 2023-09-22, from which the cloud cover is separated.
- NASA Mars Trek / USGS (public domain): Viking MDIM 2.1 colour mosaic and MOLA elevation.
- Venus is procedural: no visible-light global map of its cloud tops exists, so this is an illustration of the
  streaked, poleward-swept deck seen in ultraviolet, not an observation.
Mars colours are regraded because the Viking filter mosaic exaggerates blue.
"""
import concurrent.futures, io, os, sys, urllib.request
import numpy as np
from PIL import Image

S, O = sys.argv[1] + '/', sys.argv[2] + '/'
PARTS = sys.argv[3:] or ['earth', 'clouds', 'mars', 'venus']
os.makedirs(S, exist_ok=True)
os.makedirs(O, exist_ok=True)

def fetch(url):
    for attempt in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except OSError as error:
            failure = error
    raise failure

GIBS = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=%d&HEIGHT=%d&FORMAT=image/jpeg&LAYERS=%s&TIME=%s'
def gibs(name, layer, width, time=''):
    if not os.path.exists(S + name):
        data = fetch(GIBS % (width, width // 2, layer, time))
        with open(S + name, 'wb') as file:
            file.write(data)

def trek(name, layer, extension, z=3):
    if os.path.exists(S + name):
        return
    rows, image = 2 ** z, Image.new('RGB', (2 ** z * 512, 2 ** z * 256))
    tiles = [(y, x) for y in range(rows) for x in range(rows * 2)]
    url = 'https://trek.nasa.gov/tiles/Mars/EQ/%s/1.0.0/default/default028mm/%d/%d/%d.%s'
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        for (y, x), data in zip(tiles, pool.map(lambda tile: fetch(url % (layer, z, *tile, extension)), tiles)):
            image.paste(Image.open(io.BytesIO(data)).convert('RGB'), (x * 256, y * 256))
    image.save(S + name)

if 'earth' in PARTS or 'clouds' in PARTS:
    gibs('day_relief.jpg', 'BlueMarble_ShadedRelief_Bathymetry', 4096)
if 'earth' in PARTS:
    gibs('night.jpg', 'VIIRS_CityLights_2012', 2048)
if 'clouds' in PARTS:
    gibs('viirs.jpg', 'VIIRS_SNPP_CorrectedReflectance_TrueColor', 4096, '2023-09-22')
    gibs('viirs20.jpg', 'VIIRS_NOAA20_CorrectedReflectance_TrueColor', 4096, '2023-09-22')
if 'mars' in PARTS:
    trek('mars_color.png', 'Mars_Viking_MDIM21_ClrMosaic_global_232m', 'jpg')
    trek('mars_dem.png', 'Mars_MGS_MOLA_DEM_mosaic_global_463m_8', 'png')

load=lambda f: np.asarray(Image.open(S+f).convert('RGB'),np.float32)/255
def blur(a,s):
    # wrap in longitude so the seam stays invisible
    p=int(s*4)+1; b=np.concatenate([a[:,-p:],a,a[:,:p]],1)
    if b.ndim==3: r=np.stack([gauss(b[...,i],s) for i in range(b.shape[2])],-1)
    else: r=gauss(b,s)
    return r[:,p:-p]
def gauss(a,s):
    r=int(s*3)+1; k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum()
    a=np.pad(a,((r,r),(r,r)),'edge'); n=[a.shape[0],a.shape[1]]
    F=np.fft.rfft(a,axis=0); K=np.fft.rfft(np.roll(np.pad(k,(0,n[0]-len(k))),-r)); a=np.fft.irfft(F*K[:,None],n[0],axis=0)
    F=np.fft.rfft(a,axis=1); K=np.fft.rfft(np.roll(np.pad(k,(0,n[1]-len(k))),-r)); a=np.fft.irfft(F*K[None],n[1],axis=1)
    return a[r:-r,r:-r].astype(np.float32)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def save(a,name,sizes,q):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    for w in sizes:
        f=f'{O}{name}-{w}.webp'; im.resize((w,w//2),Image.LANCZOS).save(f,quality=q,method=6)
        print(f.split('/')[-1],os.path.getsize(f)//1024,'KB')
if 'earth' in PARTS:
    d=load('day_relief.jpg'); r,g,b=d[...,0],d[...,1],d[...,2]
    water=ss(.015,.07,b-np.maximum(r,g*.96))
    lum=d.mean(-1,keepdims=True)
    ocean=np.array([.010,.045,.115])+ (d*np.array([.55,.75,.72]))*.62
    land=lum+(d-lum)*1.08; land=np.clip(land,0,1)**.92
    c=land*(1-water[...,None])+ocean*water[...,None]
    save(c,'earth-surface',[4096,2048,1024],82)
    n=load('night.jpg'); l=ss(.22,.85,n[...,0])*ss(.02,.2,n[...,0]-n[...,2]*.7)
    save(l,'earth-lights',[2048,1024],80)
if 'clouds' in PARTS:
    a,b=load('viirs.jpg'),load('viirs20.jpg'); day=load('day_relief.jpg')
    def cl(v):
        lo=v.min(-1); hi=v.max(-1); sat=(hi-lo)/(hi+.02)
        land=day.min(-1); w=np.clip(lo-land*.75,0,1)*(1-ss(.25,.55,sat))
        return w, (hi>.02)
    A,ma=cl(a); B,mb=cl(b)
    # sun glint is broad and differs between the two orbits: remove the smooth excess of one pass over the other
    ea=np.clip(blur(A-B,14),0,1); eb=np.clip(blur(B-A,14),0,1)
    A2=np.where(ma,A-ea*1.0,B); B2=np.where(mb,B-eb*1.0,A)
    m=np.maximum(np.minimum(A2,B2)*.45+np.maximum(A2,B2)*.55,0)
    m=np.where(ma&mb,m,np.where(ma,A2,B2))
    lat=np.linspace(90,-90,2048)[:,None]
    m=np.clip((m-.13)/.80,0,1)**1.35
    ice=ss(.55,.9,day.min(-1)); m=m*(1-.75*ice)
    fade=ss(62,74,np.abs(lat)); near=blur(m,5)
    m=m*(1-fade)+fade*near*.35
    save(m,'earth-clouds',[4096],60); save(m,'earth-clouds',[2048,1024],72)
if 'mars' in PARTS:
    c=load('mars_color.png'); r,g,b=c[...,0],c[...,1],c[...,2]
    c=blur(c,.9); r,g,b=c[...,0],c[...,1],c[...,2]
    lum=(c*np.array([.35,.45,.2])).sum(-1); L=np.clip((lum-.16)/.62,0,1)
    # Viking filter mosaic exaggerates blue: rebuild a rust ramp from luminance, keep part of the original hue, keep frost white
    stops=np.array([0,.25,.45,.65,.85,1.]); ramp=np.array([[.11,.06,.045],[.30,.15,.095],[.55,.29,.16],[.74,.44,.26],[.87,.66,.47],[.95,.88,.80]])
    q=np.stack([np.interp(L,stops,ramp[:,i]) for i in range(3)],-1)
    hue=np.clip((r-b)/.35,0,1)[...,None]; q=q*(.80+.24*hue)
    frost=ss(.62,.80,b)[...,None]; q=q*(1-frost)+np.array([.93,.90,.87])*frost*(.75+.25*L[...,None])+0
    save(q,'mars-surface',[4096],72); save(q,'mars-surface',[2048,1024],78)
    h=blur(np.asarray(Image.open(S+'mars_dem.png').convert('L'),np.float32)/255,2.2)
    coslat=np.maximum(np.cos(np.linspace(np.pi/2,-np.pi/2,2048)),.15)[:,None]
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/coslat; dy=np.gradient(h,axis=0)*2
    k=17; n=np.stack([-dx*k,dy*k,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    save(n*.5+.5,'mars-normal',[2048,1024],84)
if 'venus' in PARTS:
    W,H=4096,2048; rng=np.random.default_rng(7)
    lon=(np.arange(W)+.5)/W*2*np.pi; lat=np.pi/2-(np.arange(H)+.5)/H*np.pi; lo,la=np.meshgrid(lon,lat)
    G=rng.random((64,64,64)).astype(np.float32)
    def noise(x,y,z):
        i=[np.floor(v).astype(int) for v in (x,y,z)]; f=[(v-j) for v,j in zip((x,y,z),i)]; f=[t*t*t*(t*(t*6-15)+10) for t in f]; o=0
        for a in (0,1):
            for b in (0,1):
                for c in (0,1):
                    o=o+G[(i[0]+a)&63,(i[1]+b)&63,(i[2]+c)&63]*(f[0] if a else 1-f[0])*(f[1] if b else 1-f[1])*(f[2] if c else 1-f[2])
        return o
    def fbm(lo,la,s,n,st=1.):
        x,y,z=np.cos(la)*np.cos(lo),np.sin(la)*st,np.cos(la)*np.sin(lo); t=0;a=.5;tot=0
        for k in range(n): t=t+a*noise(x*s+17*k+40,y*s+11*k+40,z*s+5*k+40); tot+=a; s*=2.03; a*=.54
        return t/tot
    # superrotating deck: streaks shear poleward into the chevron pattern seen in UV by Mariner 10 and Akatsuki
    shear=lo+1.55*np.abs(np.sin(la))**1.4
    w1=fbm(shear,la,2.2,5)-.5; w2=fbm(shear+2.1,la,2.6,5)-.5
    a=fbm(shear+w1*.9,la+w2*.20,1.5,9,5.5); b=fbm(shear+w2*.7,la+w1*.14,4.2,8,7.5)
    y=.5+.5*np.cos(2*(shear-.7)+w1*3); 
    t=.46*a+.34*b+.07*y+.13*fbm(shear+w1*.5,la+w2*.10,13,7,6.)
    t=(t-t.mean())/t.std()*.17+.52; t=t+ .14*ss(.85,1.25,np.abs(la))
    t=np.clip(t,0,1); stops=[0,.3,.55,.8,1]; ramp=np.array([[.56,.41,.25],[.72,.57,.38],[.84,.72,.53],[.92,.85,.70],[.97,.94,.86]])
    c=np.stack([np.interp(t,stops,ramp[:,i]) for i in range(3)],-1)
    save(c,'venus-surface',[4096,2048,1024],84)
