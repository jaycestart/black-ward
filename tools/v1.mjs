// 괴물 여러 각도 촬영: C=long A=Idle_Loop node tools/shot.mjs tools/v1.mjs out view.html?c=long
export default async({ev,shot,wait})=>{
 const T=+(process.env.T||1.0); if(process.env.EX) await ev(process.env.EX);
 for(const [n,az,el,d,ty] of JSON.parse(process.env.CAMS||'[["front",0,0.1,3.2,1.1],["side",1.5,0.1,3.2,1.1],["face",0,0,0.75,1.75],["face3q",0.6,0.05,0.8,1.75],["back",3.1,0.2,3.2,1.1]]')){
  await ev(`BW.set(${az},${el},${d},${ty},${T})`);await wait(150);await shot((process.env.C||'c')+'_'+n)}
}
