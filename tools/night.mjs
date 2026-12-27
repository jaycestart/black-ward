// 새벽까지 버티기: 밤마다 도장을 찍으며 6시까지, 그리고 안 찍으면 하나가 더 깨어나는지
export default async({ev,shot,wait})=>{
 let bad=0;const N0=+(process.env.N0||1),N1=+(process.env.N1||7);// 나눠 돌리기: N0=1 N1=4 / N0=5 N1=7
 const ok=(n,v,x='')=>{console.log(v?'  ok ':'FAIL ',n,x);if(!v)bad++};
 await ev(`window.__pv=[];setInterval(()=>{if(window.PV)PV.play=o=>__pv.push(o);else window.PV={play:o=>__pv.push(o)}},50);document.getElementById('warnOk').click();BW.hold=true;1`);ok('깨기 전에는 잠겨 있다',await ev(`document.getElementById('nightBtn').click();document.getElementById('nightP').classList.contains('hidden')`));
 const run=async s=>{for(let k=0;k<s;k++)await ev(`for(let i=0;i<30;i++)BW.step(1/30);1`)};
 await ev(`BW.G.setRun(1);BW.G.book.d.night=0;BW.G.state='play';document.getElementById('title').classList.add('hidden');BW.G.night.start(${N0});1`);
 for(let n=N0;n<=N1;n++){
  await run(2);let got=0;for(let h=0;h<6;h++){await ev(`BW.G.grace=99;1`);
   const r=await ev(`(()=>{const G=BW.G,N=G.night,[x,z]=N.at;const L=G.lv,p=G.story.bfs(G.P.pos,{x,z});if(!p)return 'nopath';for(const [a,b] of [[.8,0],[-.8,0],[0,.8],[0,-.8],[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]])if(G.free(x+a,z+b)){G.P.pos.set(x+a,0,z+b);G.P.yaw=Math.atan2(a,b);G.P.pitch=-.25;G.P.vel.set(0,0,0);return 'ok '+p.length}return 'nospot'})()`);
   await ev(`BW.step(.03);BW.step(.03);1`);if(n<=5&&h===1){await ev(`document.getElementById('fade').style.display='none';BW.draw();1`);await shot('n_'+n)}await ev(`BW.inp.press.add('use');BW.step(.03);1`);if(await ev(`!!BW.G.night.done`))got++;else console.log('   못 찍음',n,h,r,await ev(`document.getElementById('prompt').textContent`));
   for(let k=0;k<30;k++){await ev(`BW.G.grace=99;for(let i=0;i<30;i++)BW.step(1/30);1`);if(await ev(`BW.G.night.h`)>h||await ev(`BW.G.night.over`))break}}
  await run(6);ok(n+'번째 밤 '+await ev(`BW.G.lvName`),got===6&&await ev(`BW.G.night.over`)===1&&await ev(`BW.G.state`)==='end',`도장 ${got}/6 괴물 ${await ev(`Object.entries(BW.G.night.p.mon).map(e=>e[1]).join()`)}`);if(n===5){await shot('n_win')}
  if(n<N1)await ev(`document.getElementById('nwNext').click();1`)}
 ok('점수는 w 만',await ev(`__pv.length===${N1-N0+1}&&__pv.every(o=>o.w===1&&!('v' in o))`),await ev(`JSON.stringify(__pv)`));ok('기록과 도전',await ev(`BW.G.book.d.night===${N1}&&!!BW.G.book.d.a.night===${N1>=5}`));
 await ev(`BW.G.night.again(1);1`);for(let i=0;i<54;i++){await ev(`BW.G.grace=99;for(let i=0;i<30;i++)BW.step(1/30);1`)}ok('안 찍으면 더 깨어난다',await ev(`Object.values(BW.G.story.mons()).filter(m=>m.on).length`)>=2,await ev(`BW.G.night.miss`));
 await ev(`BW.G.grace=0;BW.G.kill('long');1`);await run(4);ok('쓰러지면 같은 밤 다시',await ev(`!document.getElementById('dead').classList.contains('hidden')`));await ev(`document.getElementById('retry').click();1`);await run(2);ok('다시 시작됨',await ev(`BW.G.state==='play'&&BW.G.night.n===1&&BW.G.night.h===0`));
 console.log(bad?`실패 ${bad}개`:'모두 통과');
}
