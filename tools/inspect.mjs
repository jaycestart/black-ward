import fs from 'fs';
for (const f of ['assets/male.glb','assets/female.glb']){const b=fs.readFileSync(f),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));
 console.log(f, 'scenes',JSON.stringify(g.scenes), 'skins joints',g.skins[0].joints.length,'skel',g.skins[0].skeleton);
 const show=['Armature','root','pelvis','spine_01','spine_03','neck_01','Head','upperarm_l','lowerarm_l','hand_l','middle_01_l','thigh_l','calf_l','foot_l','Mannequin','Mannequin_F'];
 g.nodes.forEach((nd,i)=>{if(show.includes(nd.name))console.log(i,nd.name,JSON.stringify({t:nd.translation,r:nd.rotation,s:nd.scale,c:nd.children?.length,mesh:nd.mesh,skin:nd.skin}))});
 for(const m of g.meshes)for(const p of m.primitives){const a=g.accessors[p.attributes.POSITION];console.log('prim',p.material,a.count,a.min,a.max)}}
