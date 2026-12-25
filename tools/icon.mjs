// 아이콘: 환자 얼굴을 가까이에서
export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 await ev(`(()=>{const G=BW.G;G.setLevel('F4');G.P.pos.set(20,0,12.5);G.P.yaw=0;G.P.pitch=0.05;G.P.hasTorch=true;G.P.torch=true;const c=G.C.patient;c.obj.visible=true;c.obj.position.set(20,0,11.55);c.obj.rotation.y=0;c.play('Idle_Loop');c.pose.headUp=.75;c.pose.noStut=1;document.querySelectorAll('#obj,#sub,#prompt,#dot').forEach(e=>e.style.display='none');document.getElementById('fade').style.opacity=0;return 1})()`);
 for(let i=0;i<40;i++) await ev(`BW.step(1/30);1`);
 await ev(`BW.draw();1`); await shot('_w'); await ev(`BW.draw();1`); await shot('icon_src');
}
