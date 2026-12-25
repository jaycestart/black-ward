// 새 깜놀 장면과 지하 간호사를 하나씩 시험한다
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});BW.draw();1`);
 const st=async()=>ev(`(()=>{const S=BW.G.story,sc=S.scene;return JSON.stringify({state:BW.G.state,lv:BW.G.lvName,torch:BW.G.P.torch,scene:sc&&sc.k,c:sc&&sc.c,hit:sc&&sc.hit,vis:Object.fromEntries(Object.entries(BW.G.C).map(([k,c])=>[k,c.obj.visible])),nurse:S.nurse.st,lit:+(S.nurse.litT||0).toFixed(2),deaths:BW.G.deaths})})()`);
 await run(200); console.log('start', await st());
 const S='BW.G.story', G='BW.G';
 // 1) 손전등 깜빡 + 눈앞 얼굴 (4층 복도)
 await ev(`${G}.P.pos.set(10,0,12.5);${G}.P.yaw=-Math.PI/2;${G}.P.pitch=0.05;${S}.fired.glimpse=1;1`); await run(5);
 console.log('flick start', await ev(`${S}.flickFace()`)); await run(20); await shot('s1_flick'); console.log('flick', await st()); await run(30); console.log('flick end', await st());
 // 2) 등 뒤에 서 있다
 await ev(`${G}.P.pos.set(8,0,12.5);${G}.P.yaw=-Math.PI/2;1`); await run(3);
 console.log('lurk start', await ev(`${S}.lurk()`)); await run(30); await ev(`${G}.P.yaw+=Math.PI;1`); await run(3); await shot('s2_lurk'); console.log('lurk', await st()); await run(30); console.log('lurk end', await st());
 // 3) 화장실 천장
 await ev(`${G}.P.pos.set(20,0,13);${G}.P.yaw=Math.PI;1`); await run(5); await ev(`(()=>{const d=${G}.LV.F4.doors.find(d=>d.name==='화장실');d.want=1;})();1`); await run(40);
 await ev(`${G}.P.pos.set(20,0,16);${G}.P.pitch=0.25;1`); await run(4); console.log('bath', await st()); await shot('s3_bath_a'); await run(10); await shot('s3_bath_b'); await run(30); console.log('bath end', await st());
 // 4) 전화
 await ev(`${G}.P.pos.set(38.4,0,9.3);${G}.P.yaw=0;${G}.P.pitch=-.3;${S}.phoneT=.1;1`); await run(10); console.log('ringing', await ev(`${S}.ringing`));
 await ev(`${S}.answerPhone();${S}.evT=99;1`); for(let i=0;i<10;i++) await run(19); console.log('phone', await st()); await ev(`${G}.P.yaw+=Math.PI;${G}.P.pitch=0;1`); await run(3); await shot('s4_phone'); await run(30); console.log('phone end', await st());
 // 5) 지하 간호사: 빛을 비추면 달려들고, 끄면 멈춘다
 await ev(`${G}.setLevel('B1');${G}.placePlayer(new ${G}.THREE.Vector3(40,0,9),Math.PI/2);${S}.hunt.on=false;${S}.startNurse(new ${G}.THREE.Vector3(33,0,9));${G}.grace=0;${G}.P.torch=true;1`);
 await run(4); await shot('s5_nurse_lit'); await run(20); console.log('nurse lit', await st(), await ev(`BW.G.C.nurse.obj.position.x.toFixed(2)`));
 await run(15); await shot('s5_nurse_charge'); await ev(`${G}.P.torch=false;1`); await run(30); console.log('nurse dark', await st(), await ev(`BW.G.C.nurse.obj.position.x.toFixed(2)`));
 await run(120); console.log('nurse wander', await st());
 // 계속 비추면 죽는다
 await ev(`${S}.startNurse(new ${G}.THREE.Vector3(34,0,9));${G}.P.pos.set(40,0,9);${G}.P.yaw=Math.PI/2;${G}.P.torch=true;1`); await run(150); console.log('nurse kill', await st());
 await run(90); console.log('after kill', await ev(`BW.G.state`)); if(await ev(`BW.G.state`)==='dead'){ await ev(`document.getElementById('retry').click();BW.hold=true;1`); for(let i=0;i<4;i++) await run(15); }
 // 간호사 가까이서
 await ev(`(()=>{const G=BW.G,S=G.story;G.setLevel('F4');S.nurse.on=false;S.scene=null;S.evT=99;G.P.pos.set(12,0,12.5);G.P.yaw=-Math.PI/2;G.P.pitch=0.1;G.P.torch=true;const c=G.C.nurse;S.showAt('nurse',new G.THREE.Vector3(14.2,0,12.5),-Math.PI/2);c.play('Zombie_Walk_Fwd_Loop',0,.8);})();1`); await run(20); await shot('s7_nurse_close'); await ev(`BW.G.C.nurse.obj.visible=false;1`);
 // 6) 사물함 안
 await ev(`(()=>{const G=BW.G,S=G.story;G.setLevel('B1');S.nurse.on=false;G.C.nurse.obj.visible=false;S.hunt.on=false;S.scene=null;const h=G.LV.B1.hides[0];G.P.pos.set(h.x,0,h.z);G.hide(h);S.fired.lockN=0;S.evT=99;S.onHide(h);S.lockPlan.at=2;})();1`);
 for(let i=0;i<4;i++) await run(30); await shot('s6_locker'); console.log('locker', await st()); await run(80); console.log('locker end', await st());
};
