import base64,io,os,json
from playwright.sync_api import sync_playwright
from PIL import Image
# nom: clip, images, boucle, image fixe (0-1)
E={'neutral':('IDLE',30,True,0),'greet':('GREETING',20,False,.4),'thinking':('THINKING',26,True,.25),'discovery':('DISCOVERY',15,False,.5),'celebrate':('SUCCESS',20,False,.48),'levelup':('LEVEL_UP',28,False,.12),'encourage':('ENCOURAGE',18,False,.4),'sleep':('SLEEP',24,True,.3)}
O='/tmp/r3/out';os.makedirs(O,exist_ok=True);F=300
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page();g.goto('http://127.0.0.1:8123/index.html');g.evaluate('window.pret')
    im=lambda n,t:Image.open(io.BytesIO(base64.b64decode(g.evaluate(f'image("{n}",{t},1.4)').split(',')[1]))).convert('RGBA')
    tot=0
    for k,(n,N,boucle,fixe) in E.items():
        W=Image.new('RGBA',(F*N,F));bords=0
        for i in range(N):
            x=im(n,i/N if boucle else i/(N-1)).resize((F,F),Image.LANCZOS);bb=x.getbbox();bords+=bb[0]<=0 or bb[1]<=0 or bb[2]>=F or bb[3]>=F;W.paste(x,(i*F,0))
        W.save(f'{O}/{k}.webp','WEBP',quality=72,alpha_quality=80,method=6);im(n,fixe).resize((420,420),Image.LANCZOS).save(f'{O}/{k}-fixe.webp','WEBP',quality=86,method=6)
        s=os.path.getsize(f'{O}/{k}.webp');tot+=s;print(k,N,'images',s//1024,'Ko, fixe',os.path.getsize(f'{O}/{k}-fixe.webp')//1024,'Ko, coupées:',bords)
    print('total',tot//1024)
