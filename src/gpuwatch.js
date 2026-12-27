// 화질을 낮출지 정하는 눈금. 프레임 수만 보면 절전 모드(크롬이 30프레임으로 묶음)나 다른 프로그램 탓에도 화질을 낮추게 되니,
// 그래픽카드가 실제로 쓴 시간을 재서 정말 버거울 때만 낮춘다. avg 는 한 장에 걸린 평균 시간(ms)
export function gpuWatch(getGl){let gl,X,n=0,ms=0,open=null,was=0,hold=0,tried=-1e9,gap=4000;const q=[],a=[],now=()=>performance.now();
  const take=()=>{if(a.length>2){const s=a.splice(0).sort((x,y)=>x-y);ms=s[s.length>>1]}},spent=()=>{ms=0;a.length=0;return true};
  const w={get ms(){return ms},get on(){return !!X},get held(){return now()<hold},
    begin(){if(!gl){gl=getGl();X=gl.getExtension('EXT_disjoint_timer_query_webgl2')}if(!X||++n%4||q.length>3||open)return;open=gl.createQuery();gl.beginQuery(X.TIME_ELAPSED_EXT,open)},
    end(){if(open){gl.endQuery(X.TIME_ELAPSED_EXT);q.push(open);open=null}while(q[0]&&gl.getQueryParameter(q[0],gl.QUERY_RESULT_AVAILABLE)){const o=q.shift();if(!gl.getParameter(X.GPU_DISJOINT_EXT)){a.push(gl.getQueryParameter(o,gl.QUERY_RESULT)/1e6);if(a.length>40)a.shift()}gl.deleteQuery(o)}},
    // 30프레임에 딱 묶여 있나 (이때는 그래픽카드도 천천히 일해서 시간이 길게 나온다)
    at30(avg){take();return avg>31.5&&avg<35.5&&(!X||ms<25)},
    heavy(avg){take();if(X)return ms>11&&ms>avg*.5&&avg>18.4&&!w.at30(avg)&&(gap=now()-tried<9000?Math.min(gap*3,90000):4000,spent());
      // 시간을 잴 수 없으면 한 번 낮춰 보고, 나아지지 않으면 1분 동안 낮추지 않는다
      if(avg<18.4){was=0;return false}if(now()<hold)return false;if(was&&avg>was*.92){was=0;hold=now()+60000;return false}was=avg;return true},
    // 그림이 grow 배 넓어져도 되나
    // (여유로울 때는 그래픽카드가 느긋하게 돌아 시간이 길게 나온다. 60프레임이 잘 나오면 가끔 올려 보고, 바로 버거워지면 다음엔 더 오래 기다린다)
    room(avg,grow){take();if(X){if(!ms)return false;if(ms*grow<(w.at30(avg)?25:9.5)||avg<18&&ms*grow<11.5)return spent();if(avg<17.6&&ms<14&&now()-tried>gap){tried=now();return spent()}return false}return now()<hold||avg<17.6}};
  return window.__gw=w}
