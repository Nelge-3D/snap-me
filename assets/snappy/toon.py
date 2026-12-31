import base64,io
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def dec(u): return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
def composer(paire,ext=15,inte=9,encre=(32,25,39)):
    """ext et inte : épaisseur du trait extérieur et des traits intérieurs, sur 1200 pixels."""
    c,i=(np.array(dec(u)) for u in paire)
    plein=i[...,3]>127; code=(i[...,0].astype(int)//64)*16+(i[...,1].astype(int)//64)*4+(i[...,2].astype(int)//64); code[~plein]=-1
    b=np.zeros(code.shape,bool)
    for ax in(0,1):
        d=np.diff(code,axis=ax)!=0; s=[slice(None)]*2; s[ax]=slice(0,-1); b[tuple(s)]|=d
    # la bouche est déjà noire : pas de trait autour
    bouche=nd.binary_dilation(code==(2*16+2*4+2),iterations=3); b&=~bouche
    dehors,ix=nd.distance_transform_edt(~plein,return_indices=True); fx=code[ix[0],ix[1]]==3*16+3*4+3; interne=nd.distance_transform_edt(~b)
    trait=((~plein)&(dehors<=np.where(fx,9,ext)))|(plein&(interne<=np.where(code==63,1,inte/2)))
    out=c[...,:3].copy(); out[~plein]=encre; out[trait]=encre
    a=np.where(plein|trait,255,0).astype(np.uint8)
    im=Image.fromarray(np.dstack([out,a]).astype(np.uint8)); 
    p=np.array(im).astype(float); p[...,:3]*=p[...,3:]/255; f=4; h=p.reshape(300,f,300,f,4).mean((1,3)); al=h[...,3:]; h[...,:3]=np.where(al>0,h[...,:3]*255/np.maximum(al,1e-6),0)
    return Image.fromarray(h.round().clip(0,255).astype(np.uint8))
