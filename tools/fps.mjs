// 실제 시간으로 돌려 프레임 재기(헤드리스 GPU)
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();1`);
 for(const [lv,x,z,yaw] of [['F4',6,12.5,-1.5708],['F4',36,6,3.14],['B1',23.5,12,3.14159],['B1',38,13.5,0]]){
  await ev(`(()=>{const G=BW.G;if(G.lvName!=='${lv}')G.setLevel('${lv}');G.P.pos.set(${x},0,${z});G.P.yaw=${yaw};G.P.hasTorch=true;G.P.torch=true;BW.q=1;return 1})()`);
  await ev(`(()=>{const G=BW.G;const c=G.C.long;c.obj.visible=true;c.obj.position.set(${x}+Math.sin(${yaw}+Math.PI)*4,0,${z}+Math.cos(${yaw}+Math.PI)*4);c.play('Walk_Loop');return 1})()`);
  await wait(4000); console.log(lv,x,z,await ev(`JSON.stringify({fps:BW.fps&&+BW.fps.toFixed(1),q:BW.q,calls:BW.R.info.render.calls,tris:BW.R.info.render.triangles,px:innerWidth+'x'+innerHeight})`));
 }
 await shot('fps_last');
}
