// 게임 부팅 + 장면 몇 개 촬영
export default async({ev,shot,wait})=>{
 console.log(await ev(`JSON.stringify({err:BW.err&&String(BW.err.stack||BW.err)})`));
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 await run(200); await shot('g_start');
 const spots=JSON.parse(process.env.SPOTS||'[]');
 for(const [name,lv,x,z,yaw,pitch,torch] of spots){
  await ev(`(()=>{const G=BW.G;if(G.lvName!=='${lv}')G.setLevel('${lv}');G.P.pos.set(${x},0,${z});G.P.yaw=${yaw};G.P.pitch=${pitch||0};G.P.hasTorch=true;G.P.torch=${torch?'true':'false'};return 1})()`);
  await run(10); await shot(name);
 }
 console.log(await ev(`JSON.stringify({st:BW.G.state,fps:BW.fps,obj:BW.G.curObj,pos:BW.G.P.pos})`));
}
