// 셋이서: 늦게 들어온 친구가 진행을 이어받는지, 한 명이 나가면 사라지는지, 방장이 나가면 혼자 이어서 하는지
export default async({p,wait})=>{
 const [A,B,C]=p; let bad=0; const ok=(n,v,x='')=>{console.log(v?'  ok ':'FAIL ',n,x);if(!v)bad++};
 for(const [i,q] of p.entries())await q.ev(`document.getElementById('warnOk').click();document.getElementById('coopBtn').click();document.getElementById('cName').value='선수${i+1}';BW.hold=true;1`);
 await A.ev(`document.getElementById('cMake').click()`);let code='';for(let i=0;i<60&&!/^\d{4}$/.test(code);i++){await wait(300);code=await A.ev(`document.getElementById('cCode').textContent`)}
 const join=async(q,n)=>{await q.ev(`document.getElementById('cNum').value='${code}';document.getElementById('cJoin').click()`);const t=Date.now();for(let i=0;i<130;i++){await wait(200);if(await A.ev(`Object.keys(BW.G.coop.names).length`)===n)break}console.log('들어옴',Date.now()-t,'ms')};
 await join(B,2);await A.ev(`document.getElementById('cGo').click()`);await wait(process.env.Q?2500:1200);
 const run=async(sec,qs=p)=>{for(let i=0;i<sec*10;i++){const t=Date.now();await Promise.all(qs.map(q=>q.ev(`for(let i=0;i<3;i++)BW.step(1/30);1`)));const d=100-(Date.now()-t);if(d>0)await wait(d)}};
 await run(1.5);console.log('쪽지함으로?',await B.ev(`BW.G.coop.link.relay`));
 for(const q of [A,B])await q.ev(`BW.G.story.evT=1e9;BW.G.grace=99;1`);
 await A.ev(`Object.assign(BW.G.flags,{knowChart:1,chart:1,patient:1,office:1,key:1});BW.G.story.gotFlag('key',1,true);BW.G.story.descend();1`);await run(6);
 ok('둘이 지하로',await B.ev(`BW.G.lvName`)==='B1');await A.ev(`BW.G.story.items.find(i=>i.key==='f_boiler').inter.use();1`);await run(.5);
 await join(C,3);await wait(process.env.Q?2500:900);await run(2);ok('늦게 온 친구: 지하·퓨즈 1개',await C.ev(`BW.G.lvName+BW.G.inv.fuse+BW.G.state+BW.G.coop.playing`)==='B11playtrue',await C.ev(`BW.G.lvName+BW.G.inv.fuse+BW.G.state`));
 ok('셋이 서로 보임',await B.ev(`[...BW.G.coop.pl.values()].filter(p=>p.seen).length`)===2&&await C.ev(`[...BW.G.coop.pl.values()].filter(p=>p.seen).length`)===2);
 await C.ev(`BW.G.coop.link.close();BW.G.coop.on=false;1`);await run(1.5,[A,B]);ok('나간 친구가 사라짐',await B.ev(`BW.G.coop.pl.size`)===1&&await A.ev(`BW.G.coop.pl.size`)===1);
 await A.ev(`BW.G.coop.link.close();1`);await wait(1200);await run(2,[B]);ok('방장이 나가면 혼자 이어서',await B.ev(`!BW.G.coop.on&&BW.G.state==='play'&&!BW.G.story.guest&&BW.G.story.nurse.on&&BW.G.inv.fuse===1`));
 await run(1,[B]);console.log('안내:',await B.ev(`document.getElementById('sub').textContent`));console.log(bad?`실패 ${bad}개`:'모두 통과');
}
