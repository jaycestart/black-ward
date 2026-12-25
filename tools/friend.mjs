// 친구 모형 촬영
export default async({ev,shot})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 await run(60);
 await ev(`(async()=>{const m=await import('./src/creatures.js');const c=window.F=m.makeCreature('friend',0x3a6ea8);BW.scene.add(c.obj);c.obj.position.set(13.8,0,12.5);c.obj.rotation.y=-Math.PI/2;c.play('Idle_Torch_Loop',0,1);BW.G.story.evT=99;BW.G.P.pos.set(12,0,12.5);BW.G.P.yaw=-Math.PI/2;BW.G.P.pitch=-.2;const T=BW.G.THREE,l=new T.PointLight(0xffffff,14,12);l.position.set(12,2.2,12.2);BW.scene.add(l)})()`);
 const f=async(n,an)=>{await ev(`F.play(${JSON.stringify(an)},0,1);for(let i=0;i<25;i++)F.update(1/30,BW.cam.position);1`);await run(1);await shot(n)};
 await f('f_idle','Idle_Torch_Loop');await f('f_walk','Walk_Loop');await f('f_crouch','Crouch_Fwd_Loop');
 for(const [n,a] of [['f_side',0],['f_back',Math.PI/2],['f_34',-Math.PI/2+.7]]){await ev(`F.obj.rotation.y=${a};F.obj.position.x=13.3;1`);await f(n,'Idle_Torch_Loop')}
 await ev(`F.obj.rotation.y=-Math.PI/2;F.obj.position.x=13.8;1`);
 await ev(`F.play('Death01',0,1);F.act.setLoop(2200,1);F.act.clampWhenFinished=true;for(let i=0;i<120;i++)F.update(1/30,BW.cam.position);BW.G.P.pitch=-.6;1`);await run(1);await shot('f_dead');
 await ev(`F.obj.position.x=12.75;F.obj.rotation.y=-Math.PI/2+.35;BW.G.P.pitch=0;1`);await f('f_face','Idle_Torch_Loop');
};
