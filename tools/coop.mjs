// 둘이서 처음부터 끝까지: 방 만들기 → 종이·문·열쇠 함께 쓰기 → 쓰러짐·일으키기 → 엘리베이터
export default async({p,wait})=>{
 const [A,B]=p; let bad=0; const ok=(n,v,x='')=>{console.log(v?'  ok ':'FAIL ',n,x);if(!v)bad++};
 for(const [i,q] of p.entries())await q.ev(`document.getElementById('warnOk').click();document.getElementById('coopBtn').click();document.getElementById('cName').value='선수${i+1}';BW.hold=true;1`);
 await A.ev(`document.getElementById('cMake').click()`);let code='';for(let i=0;i<60&&!/^\d{4}$/.test(code);i++){await wait(300);code=await A.ev(`document.getElementById('cCode').textContent`)}console.log('방',code);
 const t0=Date.now();for(const q of p.slice(1))await q.ev(`document.getElementById('cNum').value='${code}';document.getElementById('cJoin').click()`);
 for(let i=0;i<100;i++){await wait(300);if(await A.ev(`Object.keys(BW.G.coop.names).length`)===p.length)break}console.log('들어옴',Date.now()-t0,'ms');await wait(400);await A.shot('c_room');await B.shot('c_room2');
 await A.ev(`document.getElementById('cGo').click()`);await wait(1500);
 // 진짜 시간에 맞춰 같이 돌린다
 const run=async(sec)=>{const n=Math.ceil(sec*10);for(let i=0;i<n;i++){const t=Date.now();await Promise.all(p.map(q=>q.ev(`for(let i=0;i<3;i++)BW.step(1/30);1`)));const d=100-(Date.now()-t);if(d>0)await wait(d)}};
 const st=q=>q.ev(`(()=>{const G=BW.G,S=G.story,c=G.coop;return JSON.stringify({s:G.state,lv:G.lvName,on:c.on,code:S.code,fl:Object.keys(G.flags).join(),inv:G.inv,hunt:S.hunt.on&&S.hunt.st,ang:S.angel.on,nur:S.nurse.on&&S.nurse.st,down:G.P.down,dead:G.P.dead,pos:[+G.P.pos.x.toFixed(1),+G.P.pos.z.toFixed(1)],m:[...c.pl.values()].map(p=>[p.id,+p.pos.x.toFixed(1),+p.pos.z.toFixed(1),p.dead,p.lv])})})()`).then(JSON.parse);
 const go=(q,x,z,yaw)=>q.ev(`BW.G.P.pos.set(${x},0,${z});${yaw!==undefined?`BW.G.P.yaw=${yaw};`:''}1`);
 const use=(q,key,lab)=>q.ev(`(()=>{const G=BW.G,o=G.inter.filter(i=>(i.lv===G.lvName||i.lv==='any')&&(!i.on||i.on())&&i.label().includes(${JSON.stringify(lab)}));if(!o.length)return 'none';o[0].use();return 'ok'})()`);
 const close=q=>q.ev(`if(BW.G.modal==='note')BW.G.closeModal();1`);
 await p.reduce((a,q)=>a.then(()=>q.ev(`BW.G.story.evT=1e9;1`)),Promise.resolve());
 await run(1.5);let a=await st(A),b=await st(B);ok('둘 다 시작',a.on&&b.on&&a.s==='play'&&b.s==='play');ok('비밀번호 같음',a.code===b.code);ok('서로 보임',a.m[0]?.[1]===b.pos[0]&&b.m[0]?.[1]===a.pos[0],JSON.stringify([a.pos,b.m]));
 if(process.env.PART!=='2'){
 // 친구 모습
 await go(A,12,12.5,-1.57);await go(B,15,12.6,1.57);await run(1);for(const q of p)await q.ev(`document.getElementById('fade').style.display='none';1`);await A.shot('c_friend');await B.ev(`BW.G.P.yaw=-1.57;1`);await run(.6);await A.shot('c_back');
 // 손님이 일지·차트를 읽는다
 await use(B,'n','간호 일지');await close(B);await run(.5);a=await st(A);ok('일지 진행이 방장에게',a.fl.includes('knowChart'));
 await go(B,18.6,4.4,0);await use(B,'c','환자 차트');await close(B);await run(.4);await B.ev(`BW.G.P.yaw+=Math.PI;1`);await run(2.6);a=await st(A);b=await st(B);ok('환자가 깨어나 둘에게',a.ang&&b.ang,JSON.stringify([a.ang,b.ang]));
 const pp=async()=>[await A.ev(`BW.G.C.patient.obj.position.toArray().map(v=>+v.toFixed(1)).join()`),await B.ev(`BW.G.C.patient.obj.position.toArray().map(v=>+v.toFixed(1)).join()`)];await run(.6);console.log('환자 자리',await pp());
 // 방장이 번호 자물쇠를 연다
 await A.ev(`BW.G.story.hold={};1`);await A.ev(`(async()=>{const d=BW.G.LV.F4.doors.find(d=>d.lock==='code');d.unlocked=1;BW.G.flags.office=1;BW.G.story.openDoor(d)})()`);await run(.8);ok('문이 친구에게도 열림',await B.ev(`BW.G.LV.F4.doors.find(d=>d.lock==='code').ang>.9`));
 // 손님이 잡힌다 → 방장이 일으킨다
 await go(A,26,12.5,1.57);await go(B,24,12.5,-1.57);await run(.4);await A.ev(`(()=>{const s=BW.G.story,b=BW.G.coop.pl.get(1);b.busy=false;s.hit(b,'patient')})()`);await run(1);await B.shot('c_caught');await run(2);b=await st(B);a=await st(A);ok('손님 쓰러짐',b.down&&a.m[0][3]);await B.shot('c_down');
 await A.ev(`BW.G.P.pitch=-.5;1`);await run(.3);await A.shot('c_rescue');ok('일으키기 가능',await use(A,'r','일으키기')==='ok');await run(2.8);b=await st(B);a=await st(A);ok('손님 일어남',!b.down&&!b.dead&&!a.m[0][3]);
 // 열쇠 → 추격
 await go(A,29,18,0);await use(B,'k','열쇠');await run(2.6);a=await st(A);b=await st(B);ok('열쇠를 함께',a.inv.key&&b.inv.key);ok('추격이 둘에게',a.hunt&&b.hunt,JSON.stringify([a.hunt,b.hunt]));
 await go(B,30,12.5,1.57);await A.ev(`BW.G.story.hunt.on&&(BW.G.C.long.obj.position.set(24,0,12.5));1`);await run(.5);await B.shot('c_long');
 const lp=[await A.ev(`BW.G.C.long.obj.position.x`),await B.ev(`BW.G.C.long.obj.position.x`)];ok('키다리 자리 같음',Math.abs(lp[0]-lp[1])<1.2,JSON.stringify(lp));
 // 둘 다 쓰러지면 다시
 await A.ev(`BW.G.grace=0;BW.G.kill('long');const q=BW.G.coop.pl.get(1);BW.G.story.hit(q,'long');1`);await run(3);a=await st(A);b=await st(B);ok('둘 다 쓰러짐',a.down&&b.down,JSON.stringify([a.s,b.s]));await run(3);a=await st(A);b=await st(B);ok('함께 다시 시작',!a.down&&!b.down&&a.s==='play'&&b.s==='play',JSON.stringify([a.pos,b.pos]));
 }else{await A.ev(`Object.assign(BW.G.flags,{knowChart:1,chart:1,patient:1,office:1,key:1});BW.G.story.gotFlag('key',1,true);1`);await run(.6);ok('깃발 전달',(await st(B)).inv.key===1);}
 if(process.env.PART!=='1'){
 // 계단: 한 명만 가도 함께
 await go(B,38.5,17.5);await run(6);a=await st(A);b=await st(B);ok('함께 지하로',a.lv==='B1'&&b.lv==='B1',JSON.stringify([a.pos,b.pos]));ok('간호사가 둘에게',!!a.nur&&!!b.nur);
 // 퓨즈 나눠 줍기
 for(const q of p)await q.ev(`BW.G.grace=90;1`);await go(A,37,6);await use(A,'f','퓨즈 줍기');await run(.4);await use(B,'d','3번 서랍');await run(.5);ok('서랍이 방장에게',await A.ev(`!!BW.G.story.drawerOpen`));
 await go(B,8,3.5,0);await B.ev(`BW.G.story.items.find(i=>i.key==='f_morgue').inter.use();1`);await run(8);a=await st(A);b=await st(B);ok('시체가 둘에게 일어남',a.fl.includes('rise')&&a.hunt&&b.hunt,JSON.stringify([a.hunt,b.hunt]));
 await A.ev(`BW.G.story.hunt.on=false;BW.G.C.long.obj.visible=false;BW.G.story.nurse.on=false;BW.G.C.nurse.obj.visible=false;1`);
 await A.ev(`BW.G.story.items.find(i=>i.key==='f_laundry').inter.use();1`);await run(.5);a=await st(A);b=await st(B);ok('퓨즈 셋을 함께',a.inv.fuse===3&&b.inv.fuse===3,JSON.stringify([a.inv,b.inv]));
 await use(A,'s','퓨즈 끼우기');await run(.4);ok('끼운 퓨즈가 친구에게',await B.ev(`BW.G.story.slotsOn`)===3);await use(B,'l','레버');await run(2.5);ok('전기가 둘 다',await A.ev(`!!BW.G.powerOn`)&&await B.ev(`!!BW.G.powerOn`));
 await A.ev(`BW.G.story.hunt.on=false;BW.G.C.long.obj.visible=false;1`);await go(A,23,31.4);await go(B,20,29);await run(1.5);ok('다 타야 함',await A.ev(`!BW.G.story.cab()`));await go(B,24,31.4);await run(.6);ok('다 탔다',await A.ev(`BW.G.story.cab()`),JSON.stringify([await st(A),await st(B)]));await use(B,'1','1층 버튼');
 await run(23);ok('둘 다 수술 병동으로',await A.ev(`BW.G.lvName+BW.G.state`)==='ORplay'&&await B.ev(`BW.G.lvName+BW.G.state`)==='ORplay');await B.shot('c_or');}
 console.log(bad?`실패 ${bad}개`:'모두 통과');
}
