// 잡혔을 때 장면(가장 가까이서 보는 순간) 촬영
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 await run(30); await shot('_warm');
 for(const [who,lv,x,z,yaw] of [['long','B1',23.5,14,3.14159],['patient','F4',20,6.5,0],['long','F4',30,12.5,1.5708]]){
  await ev(`(()=>{const G=BW.G;document.getElementById('dead').classList.add('hidden');document.getElementById('fade').style.transition='none';document.getElementById('fade').style.opacity=0;G.state='play';G.P.dead=false;G.story.scene=null;G.story.hunt.on=false;G.story.angel.on=false;for(const k in G.C)G.C[k].obj.visible=false;if(G.lvName!=='${lv}')G.setLevel('${lv}');G.P.pos.set(${x},0,${z});G.P.yaw=${yaw};G.P.pitch=0;G.P.hasTorch=true;G.P.torch=true;G.story.evT=999;G.story.fired={glimpse:1,crawl:1};G.kill('${who}');return 1})()`);
  for(const t of [8,10]){ await run(t); await ev(`document.getElementById('fade').style.transition='none';document.getElementById('fade').style.opacity=0;document.getElementById('flash').style.opacity=0;1`); await shot(`j_${who}_${lv}_${t}`);}
  await run(60);
 }
}
