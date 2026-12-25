// 간호사 모형 가까이서 촬영
export default async({ev,shot})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 await run(60);
 for (const [nm,d,yaw,py] of [['n_front',1.7,-Math.PI/2,0.15],['n_face',1.0,-Math.PI/2,0.05],['n_side',1.7,-Math.PI/2+1.2,0.15]]) {
  await ev(`(()=>{const G=BW.G,S=G.story;S.evT=99;S.scene=null;G.P.pos.set(12,0,12.5);G.P.yaw=-Math.PI/2;G.P.pitch=${py};G.P.torch=true;const c=S.showAt('nurse',new G.THREE.Vector3(12+${d},0,12.5),-Math.PI/2);c.obj.rotation.y=${yaw};c.lookW=0;})();1`);
  await run(8); await shot(nm); }
 await ev(`(()=>{const c=BW.G.C.nurse;c.obj.rotation.y=-Math.PI/2;c.play('Zombie_Walk_Fwd_Loop',0,.75);BW.G.P.pitch=0.1;})();1`); await run(20); await shot('n_walk');
};
