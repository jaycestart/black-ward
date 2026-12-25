// 키다리 쫓기·숨기·놓치기 시험
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 const run=async(n,dt=1/30)=>ev(`for(let i=0;i<${n};i++)BW.step(${dt});1`);
 const st=()=>ev(`(()=>{const G=BW.G,h=G.story.hunt,o=G.C.long.obj.position;return JSON.stringify({st:h.st,see:h.see,d:+Math.hypot(o.x-G.P.pos.x,o.z-G.P.pos.z).toFixed(2),m:[+o.x.toFixed(1),+o.z.toFixed(1)],p:[+G.P.pos.x.toFixed(1),+G.P.pos.z.toFixed(1)],state:G.state,stam:+G.P.stam.toFixed(2),hid:!!G.P.hidden})})()`);
 await run(30);
 // 1) 지하 위 복도에서 서쪽으로 달아난다. 괴물은 8m 뒤에서 쫓는다
 await ev(`(()=>{const G=BW.G;G.story.evT=999;G.story.fired.crawl=1;G.setLevel('B1');G.P.pos.set(36,0,9.5);G.P.yaw=Math.PI/2;G.P.hasTorch=true;G.P.torch=true;G.story.startHunt(new G.THREE.Vector3(44,0,9.5),'chase');BW.inp.keys.KeyW=true;BW.inp.keys.ShiftLeft=true;return 1})()`);
 for(let i=0;i<8;i++){await run(30);console.log('run',i,await st());}
 await ev(`BW.inp.keys.KeyW=false;BW.inp.keys.ShiftLeft=false;1`);
 // 2) 탈의실 사물함에 숨는다(보이지 않는 곳에서)
 await ev(`(()=>{const G=BW.G;G.state='play';G.P.dead=false;const h=G.lv.hides[2];G.P.pos.set(h.x,0,h.z+.8);G.hide(h);G.story.onHide(h);const o=G.C.long.obj;o.position.set(20,0,9.5);G.story.hunt.st='search';G.story.hunt.searchT=2;return 1})()`);
 for(let i=0;i<6;i++){await run(60);console.log('hide',i,await st());}
 // 3) 숨는 걸 들킨다
 await ev(`(()=>{const G=BW.G;G.unhide();G.state='play';G.P.dead=false;const h=G.lv.hides[3];G.P.pos.set(h.x,0,h.z+.9);const o=G.C.long.obj;o.position.set(h.x,0,h.z+5);o.rotation.y=Math.PI;G.story.hunt.st='chase';G.story.hunt.see=true;G.hide(h);G.story.onHide(h);return 1})()`);
 for(let i=0;i<4;i++){await run(45);console.log('caught?',i,await st());}
 // 4) 순찰: 가만히 서 있으면 지나가나
 await ev(`(()=>{const G=BW.G;document.getElementById('dead').classList.add('hidden');G.state='play';G.P.dead=false;G.P.hidden=null;G.P.pos.set(44,0,3);G.P.torch=false;G.story.startHunt(new G.THREE.Vector3(5,0,21),'patrol');return 1})()`);
 for(let i=0;i<8;i++){await run(150);console.log('patrol',i,await st());}
}
