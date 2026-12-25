export default async({ev,shot,wait})=>{
 await ev(`document.getElementById('warnOk').click();document.getElementById('start').click();BW.hold=true;1`);
 await ev(`for(let i=0;i<60;i++)BW.step(1/30);1`);
 await ev(`BW.inp.press.add('map');BW.step(1/30);1`); await ev(`document.getElementById('fade').style.opacity=0;1`);await wait(400);
 console.log(await ev(`JSON.stringify({modal:BW.G.modal,goals:BW.G.story.goals()})`)); await shot('map_f4');
 await ev(`BW.inp.press.add('map');BW.step(1/30);1`); console.log('closed',await ev(`BW.G.modal`));
 await ev(`(()=>{const G=BW.G;G.flags.n_b1=1;G.setLevel('B1');G.P.pos.set(23.5,0,9.5);G.P.yaw=0.8;return 1})()`);
 await ev(`BW.step(1/30);BW.inp.press.add('map');BW.step(1/30);1`); await ev(`document.getElementById('fade').style.opacity=0;1`);await wait(400);
 console.log(await ev(`JSON.stringify({modal:BW.G.modal,goals:BW.G.story.goals()})`)); await shot('map_b1');
}
