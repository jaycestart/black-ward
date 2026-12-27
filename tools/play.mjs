// 처음부터 결말까지 이야기 순서대로 진행한다(순간이동 + 실제 '쓰기' 누르기). 사진도 찍는다.
// END=a|b|c 결말 고르기, FROM=F4|OR|CH|CR 장 고르기로 시작(점수가 v 없이 가는지도 본다), DARK=1 손전등 없이, PIC=1 사진
export default async({ev,shot,wait})=>{
 const END=process.env.END||'a',FROM=process.env.FROM||'F4',PIC=process.env.PIC;let bad=0;
 const ok=(n,v,x='')=>{console.log(v?'  ok ':'FAIL ',n,v?'':x);if(!v)bad++;return v};
 await ev(`window.__pv=[];const pv=()=>{if(window.PV)PV.play=o=>__pv.push(o);else window.PV={play:o=>__pv.push(o)}};pv();window.__pvi=setInterval(pv,50);document.getElementById('warnOk').click();BW.hold=true;1`);
 await ev(`for(const k of ['F4','B1','OR','CH','CR'])BW.G.book.d.c[k]=1;1`);if(process.env.DARK)await ev(`BW.G.book.d.dark=true;1`);
 if(FROM==='F4')await ev(`document.getElementById('start').click();1`);else await ev(`document.getElementById('chapBtn').click();document.querySelectorAll('#chapB button')[{B1:1,OR:2,CH:3,CR:4}['${FROM}']].click();1`);
 const run=async n=>{for(let k=0;k<n;k+=30)await ev(`for(let i=0;i<${Math.min(30,n-k)};i++)BW.step(1/30);1`)};
 const pic=async n=>{if(!PIC)return;await ev(`document.getElementById('fade').style.transition='none';BW.draw();1`);await shot(n)};
 const st=()=>ev(`JSON.stringify({obj:BW.G.curObj,s:BW.G.state,lv:BW.G.lvName,m:BW.G.modal,t:+BW.G.playT.toFixed(0),p:[+BW.G.P.pos.x.toFixed(1),+BW.G.P.pos.z.toFixed(1)],sub:document.getElementById('sub').textContent})`);
 const calm=()=>ev(`{const s=BW.G.story;BW.G.grace=99;s.evT=1e9;1}`);
 const note=async()=>{if(await ev(`BW.G.modal`)==='note'){await ev(`BW.G.closeModal();1`);await run(2)}};
 // 가까운 것부터, 앞에 서서 바라보고 진짜로 쓴다. 지금 자리에서 걸어갈 수 있는지도 확인한다
 const use=async(lab,name,o={})=>{
  await calm();const r=await ev(`(()=>{const G=BW.G,T=G.THREE,L=G.lv;const c=G.inter.filter(i=>i.lv===G.lvName&&(!i.on||i.on())&&i.label().includes(${JSON.stringify(lab)})).sort((a,b)=>a.p.distanceTo(G.P.pos)-b.p.distanceTo(G.P.pos));if(!c.length)return 'NOINTER';let why='NOSPOT';
   for(const o of c)for(const d of [.9,.6,1.2,1.5])for(const a of [0,1.57,3.14,4.71,.78,2.35,3.92,5.5]){const x=o.p.x+Math.sin(a)*d,z=o.p.z+Math.cos(a)*d;if(!G.free(x,z)||!L.los({x,y:1.5,z},o.p.clone().lerp(new T.Vector3(x,1.5,z),.6)))continue;
    // 문을 열며 걸어서 닿는가
    const W=L.GW,s=Math.floor(G.P.pos.z)*W+Math.floor(G.P.pos.x),t=Math.floor(z)*W+Math.floor(x),seen=new Set([s]),q=[s];for(let h=0;h<q.length;h++){const cx=q[h]%W,cz=(q[h]/W)|0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(cz+dz)*W+cx+dx;if(seen.has(n)||!L.passable(cx+dx,cz+dz,true))continue;seen.add(n);q.push(n)}}
    if(!seen.has(t)){why='UNREACH';continue}
    G.P.pos.set(x,0,z);G.P.vel.set(0,0,0);G.P.crouchK=0;G.P.yaw=Math.atan2(-(o.p.x-x),-(o.p.z-z));G.P.pitch=Math.atan2(o.p.y-1.62,Math.hypot(o.p.x-x,o.p.z-z));return 'ok'}
   return why})()`);
  if(r!=='ok')return ok('쓰기 '+lab,false,r+' '+await st());
  await run(3);const pr=await ev(`document.getElementById('prompt').textContent`);await ev(`BW.inp.press.add('use');1`);await run(2);if(name)await pic(name);if(!o.keep)await note();
  return ok('쓰기 '+lab,pr.includes(lab),pr+' '+await st());
 };
 const go=(x,z,yaw=0)=>ev(`BW.G.P.pos.set(${x},0,${z});BW.G.P.vel.set(0,0,0);BW.G.P.yaw=${yaw};BW.G.P.pitch=0;1`);
 const pickAsk=async t=>{await wait(270);await ev(`[...document.querySelectorAll('#askB button')].find(b=>b.textContent.includes(${JSON.stringify(t)})).click();1`);await run(2)};
 const F=k=>ev(`BW.G.flags['${k}']`);
 // 저장을 읽어 되살아나도 진행이 이어지는가
 const reload=async(n)=>{await ev(`BW.G.respawn();1`);await run(20);const a=await ev(`(()=>{const G=BW.G,s=G.story,g=s.goals(),L=G.lv,W=L.GW,seen=new Set(),q0=[Math.floor(G.P.pos.z)*W+Math.floor(G.P.pos.x)];for(let h=0;h<q0.length;h++){const cx=q0[h]%W,cz=(q0[h]/W)|0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(cz+dz)*W+cx+dx;if(seen.has(n)||!(L.passable(cx+dx,cz+dz,true)||L.cell(cx+dx+.5,cz+dz+.5)==='D'))continue;seen.add(n);q0.push(n)}}const far=(x,z)=>seen.has(Math.floor(z)*W+Math.floor(x));if(!G.free(G.P.pos.x,G.P.pos.z))return '끼임 '+G.P.pos.x+','+G.P.pos.z;return g.every(q=>{const p={x:q.x,z:q.z};for(let r=0;r<2.6;r+=.5)for(let a=0;a<6.3;a+=.5){const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(G.free(x,z)&&far(x,z))return true}return false})?'ok':'목표에 못 감 '+JSON.stringify(g)})()`);ok('되살아남 '+n,a==='ok'&&await ev(`BW.G.state`)==='play',a)};
 await run(120);
 if(FROM==='F4'){
  await use('쪽지');await use('면회 기록');await use('이름표');await use('이름표');await use('계단');await run(6);await use('간호 일지');await run(6);
  await go(26,12.5,-1.5708);await run(30);await pic('p_glimpse');await run(90);
  await use('환자 차트');await run(12);await ev(`BW.G.P.yaw+=Math.PI;1`);await run(8);await pic('p_behind');await run(80);
  const code=await ev(`BW.G.story.code`);await use('번호 자물쇠',null,{keep:1});for(const d of code)await ev(`BW.G.padKey('n${d}');1`);await wait(600);await run(20);ok('원장실 열림',await F('office'));await reload('원장실');
  await use('열쇠');await run(80);await reload('추격');await run(60);await go(38.5,13,Math.PI);await run(10);await go(38.5,17.5,Math.PI);await run(120);ok('지하로',await ev(`BW.G.lvName`)==='B1');await run(120);
 }
 if(FROM==='F4'||FROM==='B1'){
  await use('쪽지');await use('경비 일지');await use('이름표');await use('이름표');await use('원장 일기');await go(23.5,9.5,Math.PI);await run(5);await go(23.5,12,Math.PI);await run(200);
  await use('3번 서랍');await run(40);await use('퓨즈 줍기');await run(60);await ev(`BW.G.P.yaw+=Math.PI;1`);await run(90);await reload('시신');
  await use('사물함');await run(90);await ev(`BW.inp.press.add('use');1`);await run(5);await use('퓨즈 줍기');await run(20);await use('퓨즈 줍기');await run(120);await reload('퓨즈');await use('퓨즈 끼우기');await run(5);await use('레버');await run(120);await reload('전기');await go(23.5,29.5);await run(60);
  await ev(`BW.G.story.hunt.on=false;1`);await use('1층 버튼');for(let k=0;k<8;k++)await run(90);ok('수술 병동으로',await ev(`BW.G.lvName`)==='OR',await st());await run(60);
 }
 const lvDone=async()=>console.log('--',await st());
 if(await ev(`BW.G.lvName`)==='OR'){
  await run(200);await pic('p_or');await reload('3장 시작');for(const k of ['쪽지 읽기','안내문 읽기','이름표','수술 기록 읽기','이름표','수술 기록 읽기','수술 기록 읽기'])await use(k);
 await use('잠긴 문 (냉장');await use('소독실 열쇠');await use('잠긴 문 (소독실');await run(40);ok('소독실 열림',await F('o_ster'));await use('냉각기');await reload('냉각기');await use('냉장 보관실');await run(40);
  for(let i=0;i<4;i++)await use('표본 병 줍기',i===3&&'p_jar');await run(220);await reload('병');
  // 일부러 틀린다 → 다시 바르게
  const N=['심장','눈','폐','손'],ans=JSON.parse(await ev(`JSON.stringify([0,1,2].map(i=>BW.G.story.organIdx(i)))`)),bad1=[ans[1],ans[0],ans[2]];
  const lay=async a=>{for(let i=0;i<3;i++){await use(`${i+1}번 쟁반`,i===1&&'p_ask',{keep:1});await pickAsk(N[a[i]])}await run(60)};
  await lay(bad1);ok('틀리면 병이 돌아온다',!(await F('o_lamp'))&&!(await F('o_t0')));await lay(ans);ok('무영등 켜짐',await F('o_lamp'));await run(60);await pic('p_lamp');await reload('무영등');await use('철문 열쇠');await run(70);await pic('p_surg');await reload('철문 열쇠');
  await use('잠긴 문 (구름다리');await run(40);await go(50,33,-1.57);await run(10);await pic('p_bridge');await go(53.2,33,-1.57);await run(130);ok('안뜰로',await ev(`BW.G.lvName`)==='CH',await st());await lvDone();
 }
 if(await ev(`BW.G.lvName`)==='CH'){
  await run(120);await go(9,24,-2);await run(20);await pic('p_yard');await reload('4장 시작');await use('젖은 메모');await use('이름표');await use('정문');await use('잠긴 문 (예배당');await use('절단기');await reload('절단기');await use('잠긴 문 (예배당');ok('사슬 끊김',await F('c_chain'));await use('예배당');await run(40);
  await use('기도문');await use('구겨진 종이');await use('성냥 줍기');await use('이름표');await reload('성냥');await go(34,22.5,-1.57);await run(20);await pic('p_nave');
  const S=['배','비둘기','양','열쇠'],o=JSON.parse(await ev(`JSON.stringify(BW.G.story.order())`));await use(S[o[1]]+' 창문');await run(60);ok('틀리면 꺼진다',!(await F('c_seq')));for(let i=0;i<4;i++){await use(S[o[i]]+' 창문');await run(20)}ok('촛불 넷',await F('c_altar'));await run(20);await pic('p_candle');
  await use('종탑 열쇠');await use('종지기');await reload('종탑 열쇠');await use('잠긴 문 (종탑');await run(40);for(let i=0;i<3;i++){await use('종 울리기');await run(80)}ok('종 세 번',await F('c_bell')===3);await reload('종');await use('묘실로');await run(120);ok('묘실로',await ev(`BW.G.lvName`)==='CR',await st());await lvDone();
 }
 if(await ev(`BW.G.lvName`)==='CR'){
  await run(150);await reload('5장 시작');await use('장부');await use('잠긴 문 (봉인');const t=await ev(`BW.G.story.tomb()`);await use(`${(t+1)%4+1}번 석관`);await run(60);await use(`${t+1}번 석관`);await run(80);await use('돌 인장');ok('인장 1',await F('s_a'));await pic('p_tomb');
  for(let i=0;i<8;i++)if(!(await ev(`BW.G.flags.br3&&BW.G.flags.br4&&BW.G.flags.br5`)))await use('화로에');await run(80);await pic('p_oss');await use('돌 인장');ok('인장 2',await F('s_b'));await use('이름표');await reload('인장 2');
  await use('배수 밸브');await use('배수 밸브');await run(60);await use('돌 인장');ok('인장 3',await F('s_c'));await reload('인장 3');await use('잠긴 문 (봉인');await run(60);await reload('연구실');await use('조사서');await use('원장의 기록');await use('새 환자');await use('이름표');await go(41,23,-1.57);await run(20);await pic('p_lab');
  if(END==='c')await ev(`for(const k of ['t_long','t_pat','t_nurse','t_ceil','t_surg','t_boy','t_mourn','t_priest','t_crawl','t_you'])BW.G.book.d.t[k]=1;1`);else await ev(`BW.G.book.d.t={t_you:1};1`);
  if(END!=='a'){await use('생명 유지',null,{keep:1});await pickAsk('멈춘다');ok('기계 멈춤',await F('x_off'));await run(300);await reload('기계')}
  await use('레버 내리기',null,{keep:1});if(END==='a')await pickAsk('달아난다');ok('비상 통로',await F('x_gate'));await run(100);await reload('레버');await run(30);await go(54.5,16,0);await run(20);await pic('p_escape');await ev(`BW.G.grace=99;1`);await go(31,15.5,Math.PI);await run(70);await run(90);await pic('p_dawn');await run(END==='a'?420:700);
  ok('결말 '+END,await ev(`BW.G.state`)==='end'&&await ev(`BW.G.book.d.e['${END}']`),await st());await pic('p_end');console.log(await ev(`document.getElementById('endH').textContent+' | '+document.getElementById('endS').textContent`));
  const pv=JSON.parse(await ev(`JSON.stringify(__pv)`));ok('점수 보내기 '+JSON.stringify(pv),pv.length===1&&pv[0].w===1&&(FROM==='F4'?pv[0].v>=100&&pv[0].v<=10000:!('v' in pv[0])));ok('저장 지움',!(await ev(`localStorage.getItem('bw_save')`)));
 }
 console.log(await ev(`JSON.stringify({notes:BW.G.book.count('n'),tags:BW.G.book.count('t'),chal:Object.keys(BW.G.book.d.a)})`));console.log(bad?`실패 ${bad}개`:'모두 통과');
}
