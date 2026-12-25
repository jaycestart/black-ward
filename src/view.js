// 괴물 가까이 보기: view.html?c=long&a=Zombie_Idle_Loop
import * as THREE from 'three';
import {loadLib, makeCreature} from './creatures.js';
const q=new URLSearchParams(location.search),BW=window.BW={};
const r=new THREE.WebGLRenderer({canvas:cv,antialias:true});r.setSize(innerWidth,innerHeight,false);r.shadowMap.enabled=true;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=+(q.get('x')||1);
const s=new THREE.Scene();s.background=new THREE.Color(0x050505);const cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.05,50);
s.add(new THREE.HemisphereLight(0x8899aa,0x221a14,+(q.get('h')||.25)));
const sp=new THREE.SpotLight(0xfff1dd,40,20,.5,.5,1.6);sp.castShadow=true;s.add(sp,sp.target);
const fl=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:0x555550,roughness:.9}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;s.add(fl);
await loadLib();const c=makeCreature(q.get('c')||'raw');s.add(c.obj);c.attachHair(s);if(q.get('a'))c.play(q.get('a'));
const cl=0;
BW.set=(az,el,dist,ty,t)=>{const T=new THREE.Vector3(0,ty,0);cam.position.set(Math.sin(az)*dist,ty+el,Math.cos(az)*dist);cam.lookAt(T);sp.position.copy(cam.position).add(new THREE.Vector3(.3,.2,0));sp.target.position.copy(T);if(t!==undefined){for(let i=0;i<Math.round(t*60);i++)c.update(1/60,cam.position)}r.render(s,cam)};
BW.c=c;BW.ready=true;BW.set(0,.2,3,1,0.01);
