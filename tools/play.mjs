// 처음부터 끝까지 이야기 순서대로 진행해 본다(순간이동 + E 누르기). 사진도 찍는다.
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 const st=async()=>ev(`JSON.stringify({obj:BW.G.curObj,state:BW.G.state,lv:BW.G.lvName,inv:BW.G.inv,modal:BW.G.modal,hunt:BW.G.story.hunt.st,hon:BW.G.story.hunt.on,angel:BW.G.story.angel.on,p:[+BW.G.P.pos.x.toFixed(1),+BW.G.P.pos.z.toFixed(1)],scene:BW.G.story.scene&&BW.G.story.scene.k,fps:BW.fps})`);
 const use=async(lab,shotName)=>{
  const r=await ev(`(()=>{const G=BW.G;const o=G.inter.filter(i=>i.lv===G.lvName&&(!i.on||i.on())&&i.label().includes(${JSON.stringify(lab)})).sort((a,b)=>a.p.distanceTo(G.P.pos)-b.p.distanceTo(G.P.pos))[0]||G.inter.find(i=>i.lv===G.lvName&&(!i.on||i.on())&&i.label().includes(${JSON.stringify(lab)}));if(!o)return 'NOINTER '+${JSON.stringify(lab)};
   // 앞에 서서 바라본다
   let best=null;for(const a of [0,1.57,3.14,4.71,.78,2.35,3.92,5.5]){const x=o.p.x+Math.sin(a)*.9,z=o.p.z+Math.cos(a)*.9;if(G.free(x,z)&&G.lv.los({x,y:1.5,z},o.p.clone().lerp(new BW.G.THREE.Vector3(x,1.5,z),.6))){best=[x,z];break}}
   if(!best)return 'NOSPOT '+${JSON.stringify(lab)};G.P.pos.set(best[0],0,best[1]);G.P.yaw=Math.atan2(-(o.p.x-best[0]),-(o.p.z-best[1]));const dy=o.p.y-(1.62-G.P.crouchK*.58);G.P.pitch=Math.atan2(dy,.9);return 'ok'})()`);
  if(r!=='ok'){console.log(r);return false}
  await run(3); const pr=await ev(`document.getElementById('prompt').textContent`);
  await ev(`BW.inp.press.add('use');1`); await run(2);
  if(shotName) await shot(shotName);
  console.log('USE',lab,'| prompt:',pr,'|',await st()); return true;
 };
 const closeNote=async()=>{ for(let i=0;i<3;i++){ if(await ev(`BW.G.modal`)==='note'){await ev(`BW.G.closeModal();1`);await run(2);} } };
 await run(120);
 await use('손전등'); await run(30);
 await use('쪽지'); await closeNote();
 await use('계단'); await run(10);
 await use('간호 일지'); await closeNote(); await run(5);
 // 복도 장면(먼 끝의 그것)
 await ev(`BW.G.P.pos.set(26,0,12.5);BW.G.P.yaw=-1.5708;BW.G.P.pitch=0.05;1`); await run(20); await shot('p_glimpse'); console.log('glimpse',await st()); await run(80);
 await use('환자 차트'); await closeNote(); await run(10); console.log('after chart',await st());
 // 뒤돌아보기
 await ev(`BW.G.P.yaw+=Math.PI;1`); await run(6); await shot('p_behind'); await run(60); console.log('after behind',await st());
 const code=await ev(`BW.G.story.code`);
 await use('번호 자물쇠'); await run(2); for(const d of code){await ev(`BW.G.padKey('n${d}');1`);} await wait(600); await run(20); console.log('keypad',await st());
 await use('열쇠'); await run(60); await shot('p_chase'); console.log('chase',await st());
 // 계단으로 달려간다
 await ev(`BW.G.P.pos.set(38.5,0,13);BW.G.P.yaw=Math.PI;1`); await run(10); await ev(`BW.G.P.pos.set(38.5,0,17.5);1`); await run(150); console.log('descend',await st()); await shot('p_b1');
 await use('쪽지'); await closeNote();
 // 세로 복도: 천장
 await ev(`BW.G.P.pos.set(23.5,0,9.5);BW.G.P.yaw=Math.PI;1`); await run(5); await ev(`BW.G.P.pos.set(23.5,0,12);1`); await run(40); await shot('p_crawl'); console.log('crawl',await st()); await run(200);
 await use('3번 서랍'); await run(40); await use('퓨즈 줍기'); await run(60); await ev(`BW.G.P.yaw+=Math.PI;1`); await run(10); await shot('p_rise'); await run(70); console.log('rise',await st());
 await use('사물함'); await run(120); console.log('hidden',await st()); await shot('p_hide'); await ev(`BW.inp.press.add('use');1`); await run(5);
 await use('퓨즈 줍기'); await run(20); console.log('fuse2',await st());
 await use('퓨즈 줍기'); await run(30); await shot('p_drop'); await run(90); console.log('fuse3',await st());
 await ev(`BW.G.story.hunt.on=false;1`);
 for(let i=0;i<3;i++){ await use('퓨즈 끼우기'); await run(5);} 
 await use('레버'); await run(120); console.log('power',await st()); await shot('p_power');
 await ev(`BW.G.story.hunt.on=false;BW.G.P.pos.set(23.5,0,30.5);1`); await run(60);
 await use('1층 버튼'); await run(30); await shot('p_elev'); for(let k=0;k<6;k++){await run(100); console.log('ride',k,await ev(`JSON.stringify({ev:BW.G.events.map(e=>+(e.t-BW.G.t).toFixed(1)),t:+BW.G.t.toFixed(1),st:BW.G.state})`));} console.log('end',await st(),await ev(`JSON.stringify({ev:BW.G.events.length,riding:BW.G.story.riding,t:BW.G.t})`), await ev(`document.getElementById('end').classList.contains('hidden')?'no-end':'END SHOWN: '+document.getElementById('endT').textContent`));
}
