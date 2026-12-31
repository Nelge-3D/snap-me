import * as T from "three";import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
const S=576;const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(S,S);r.setClearColor(0,0);r.toneMapping=T.NoToneMapping;document.body.append(r.domElement);
const sc=new T.Scene();sc.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.42;
const L=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);sc.add(l)};L(0xfff1e4,1.35,-3.5,5,6);L(0xffe9dc,.25,4,2,5);L(0xffd9bd,.7,1,5,-4);sc.add(new T.AmbientLight(0xffe6d8,.18));
const H=2.2;const cam=new T.OrthographicCamera(-H,H,H,-H,.1,50);cam.position.set(1.0,2.7,9);cam.lookAt(0,1.98,0);
let mx,ac={},bouche;
window.pret=new Promise(ok=>new GLTFLoader().load("/snappy_v2.glb",g=>{sc.add(g.scene);mx=new T.AnimationMixer(g.scene);for(const a of g.animations)ac[a.name]=a;{const d=new T.Mesh(new T.CircleGeometry(.47,64),new T.MeshBasicMaterial({color:0x16181e}));d.position.set(0,0,.05);g.scene.getObjectByName("Lens_Pivot").add(d)}
g.scene.traverse(o=>{if(o.material?.name==="Effects | warm white"){o.material=o.material.clone();o.material.color.set("#ffd27a");o.material.emissive.set("#5a3a00")}if(o.material?.name==="Effects | honey gold")o.material.color.set("#ffb02e")});bouche=g.scene.getObjectByName("Mouth_Pivot");ok(Object.keys(ac))}));
window.image=(n,t,b)=>{mx.stopAllAction();const a=mx.clipAction(ac[n]);a.reset().play();mx.setTime(Math.min(t*ac[n].duration,ac[n].duration-1e-4));bouche.scale.multiplyScalar(b);r.render(sc,cam);bouche.scale.set(1,1,1);return r.domElement.toDataURL("image/png")};
