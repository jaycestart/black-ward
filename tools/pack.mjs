// 받은 모델에서 필요한 몸·동작만 뽑아 assets/*.glb 로 만든다. node tools/pack.mjs
import fs from 'fs';import path from 'path';
const D='../neon-ninja/downloads/',find=(d,n)=>fs.readdirSync(d,{recursive:true}).map(f=>path.join(d,f)).find(f=>f.endsWith(n));
const SZ={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function load(p){const b=fs.readFileSync(p);if(p.endsWith('.gltf')){const g=JSON.parse(b);return{g,bin:fs.readFileSync(path.join(path.dirname(p),decodeURIComponent(g.buffers[0].uri)))}}
 const n=b.readUInt32LE(12);return{g:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
function writer(){const acc=[],views=[],parts=[];let off=0;return{acc,add({g,bin},i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],es=SZ[a.componentType]*NC[a.type],st=v.byteStride||es,s=(v.byteOffset||0)+(a.byteOffset||0);
  const o=Buffer.alloc(Math.ceil(es*a.count/4)*4);for(let k=0;k<a.count;k++)bin.copy(o,k*es,s+k*st,s+k*st+es);
  views.push({buffer:0,byteOffset:off,byteLength:o.length});parts.push(o);off+=o.length;const{bufferView,byteOffset,...r}=a;acc.push({...r,bufferView:views.length-1});return acc.length-1},
 save(file,g){g.asset={version:'2.0'};g.accessors=acc;g.bufferViews=views;g.buffers=[{byteLength:off}];let j=Buffer.from(JSON.stringify(g));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);
  const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+off,8);h.writeUInt32LE(j.length,12);h.write('JSON',16);const c=Buffer.alloc(8);c.writeUInt32LE(off,0);c.write('BIN\0',4);
  fs.mkdirSync('assets',{recursive:true});fs.writeFileSync(file,Buffer.concat([h,j,c,...parts]));console.log(file,((28+j.length+off)/1024|0)+'KB')}}}
function body(src,out){const m=load(src),w=writer(),{g}=m;
 const meshes=g.meshes.map(M=>({name:M.name,primitives:M.primitives.map(p=>({indices:w.add(m,p.indices),material:p.material,attributes:Object.fromEntries(Object.entries(p.attributes).filter(([k])=>/POSITION|NORMAL|TEXCOORD_0|JOINTS_0|WEIGHTS_0/.test(k)).map(([k,i])=>[k,w.add(m,i)]))}))}));
 w.save(out,{scene:0,scenes:g.scenes,nodes:g.nodes,meshes,skins:g.skins.map(s=>({...s,inverseBindMatrices:w.add(m,s.inverseBindMatrices)})),materials:g.materials.map(x=>({name:x.name}))})}
const KEEP='Idle_Loop Walk_Loop Sprint_Loop Jog_Fwd_Loop Crouch_Fwd_Loop Crouch_Idle_Loop Zombie_Idle_Loop Zombie_Scratch Zombie_Walk_Fwd_Loop Sitting_Idle_Loop LayToIdle Hit_Chest Death01 Idle_Torch_Loop Push_Loop Punch_Cross Interact Idle_No_Loop'.split(' ');
{const w=writer(),animations=[];let nodes,names;for(const p of [find(D+'ual1','UAL1_Standard.glb'),find(D+'ual2','UAL2_Standard.glb')]){const m=load(p),{g}=m;if(!nodes){nodes=g.nodes.map(({mesh,skin,...n})=>n);names=nodes.map(n=>n.name)}
  for(const a of g.animations){if(!KEEP.includes(a.name)||animations.some(x=>x.name==a.name))continue;const samplers=[],channels=[],T={};
   for(const c of a.channels){const nm=g.nodes[c.target.node].name;if(c.target.path=='scale'||(c.target.path=='translation'&&!['pelvis','root'].includes(nm)))continue;const s=a.samplers[c.sampler];
    T[s.input]??=w.add(m,s.input);samplers.push({...s,input:T[s.input],output:w.add(m,s.output)});channels.push({sampler:samplers.length-1,target:{node:names.indexOf(nm),path:c.target.path}})}
   animations.push({name:a.name,samplers,channels})}}
 console.log('missing',KEEP.filter(k=>!animations.some(a=>a.name==k)).join()||'none');w.save('assets/anims.glb',{scene:0,scenes:[{nodes:nodes.map((_,i)=>i).filter(i=>!nodes.some(n=>n.children?.includes(i)))}],nodes,animations})}
body(find(D+'ual1','UAL1_Standard.glb'),'assets/male.glb');
body(find(D+'ual2','Mannequin_F.glb'),'assets/female.glb');
