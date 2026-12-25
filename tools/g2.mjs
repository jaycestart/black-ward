// 괴물을 게임 조명 아래 세워 놓고 촬영: CR=[[이름,괴물,층,px,pz,yaw,mx,mz,myaw,anim,pitch]]
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 await run(30);
 for(const [name,who,lv,px,pz,yaw,mx,mz,myaw,anim,pitch,extra] of JSON.parse(process.env.CR)){
  await ev(`(()=>{const G=BW.G;G.story.scene=null;G.story.hunt.on=false;G.story.angel.on=false;for(const k in G.C)G.C[k].obj.visible=false;if(G.lvName!=='${lv}')G.setLevel('${lv}');G.P.pos.set(${px},0,${pz});G.P.yaw=${yaw};G.P.pitch=${pitch||0};G.P.hasTorch=true;G.P.torch=true;G.story.evT=999;G.story.fired={glimpse:1,crawl:1};
   const c=G.C['${who}'];c.obj.visible=true;c.obj.position.set(${mx},c.obj.position.y,${mz});c.obj.rotation.y=${myaw};${anim?`c.play('${anim}',0,1);`:''}c.look=G.cam.position;c.lookW=1;${extra||''};return 1})()`);
  await run(45); await shot(name);
 }
}
