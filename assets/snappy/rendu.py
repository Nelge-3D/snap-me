# Transforme le modèle 3D en grilles d'images WebP. Lancer un serveur web local sur ce dossier avant.
import io,os,sys
from playwright.sync_api import sync_playwright
from PIL import Image
from toon import composer
# humeur : (clip du modèle, images, boucle, moment de l'image fixe)
E={'neutral':('IDLE',40,True,0),'greet':('GREETING',32,False,.4),'thinking':('THINKING',40,True,.25),'discovery':('DISCOVERY',24,False,.5),'celebrate':('SUCCESS',32,False,.48),'levelup':('LEVEL_UP',48,False,.12),'encourage':('ENCOURAGE',32,False,.4),'sleep':('SLEEP',40,True,.3)}
O=sys.argv[1];os.makedirs(O,exist_ok=True);F=400;C=8;tot=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page();g.goto('http://127.0.0.1:8123/toon.html');g.evaluate('window.pret')
    im=lambda n,t:composer(g.evaluate(f'image("{n}",{t},1.4)'))
    for k,(n,N,boucle,fixe) in E.items():
        W=Image.new('RGBA',(F*C,F*(N//C)))
        for i in range(N): W.paste(im(n,i/N if boucle else i/(N-1)),(i%C*F,i//C*F))
        t=[]
        for q in (55,70): 
            B=io.BytesIO();W.save(B,'WEBP',quality=q,alpha_quality=85,method=6);t.append(B.tell()//1024)
            if q==70: open(f'{O}/{k}.webp','wb').write(B.getvalue());tot+=B.tell()
        x=im(n,fixe);x.save(f'{O}/{k}-fixe.webp','WEBP',quality=85,method=6);x.save(f'{O}/{k}.png');print(k,N,t,'Ko',flush=True)
print('total',tot//1024,'Ko')
