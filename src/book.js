// 수첩과 기록: 찾은 문서·이름표, 본 결말, 도전, 가 본 장, 새벽 기록(기기에 저장한다)
import {S} from './audio.js';
export const CH = [
  {lv: 'F4', n: '1장', t: '4층 병동', d: '잠긴 병동에서 깨어났다. 휠체어의 환자를 조심할 것.'},
  {lv: 'B1', n: '2장', t: '지하 1층', d: '퓨즈 세 개를 찾아 승강기를 되살려야 한다.'},
  {lv: 'OR', n: '3장', t: '수술 병동', d: '집도의가 다음 환자를 기다린다. 호출 벨을 이용하라.'},
  {lv: 'CH', n: '4장', t: '안뜰과 예배당', d: '우는 여자를 깨우지 말고 묘실로 가는 길을 열어라.'},
  {lv: 'CR', n: '5장', t: '묘실과 연구실', d: '빛을 싫어하는 것이 기어 다닌다. 끝을 정할 차례다.'},
];
// 문서: 글이 판마다 달라지는 것은 함수로 적는다(st = 이야기)
export const NOTES = {
  n_rules: ['정전 안내문', 'F4', '환자 여러분께\n\n정전이 되면 병실 밖으로 나오지 마십시오.\n복도에서 긁는 소리가 들리면\n불을 끄고, 숨을 죽이십시오.\n\n그것은 빛과 소리를 따라옵니다.\n\n— 4층 간호사실'],
  n_nurse: ['간호 일지', 'F4', '간호 일지 (마지막 장)\n\n원장님이 또 지하에 내려갔다.\n계단 열쇠는 원장실 책상에 있다.\n원장실 비밀번호는 원장님이 날마다\n들여다보던 그 환자의 차트에 적혀 있다.\n\n403호.\n그 환자는 휠체어에서 일어나지 않는다.\n그런데 아침마다 자리가 바뀌어 있다.'],
  chart: ['403호 환자 차트', 'F4', st => `환자 차트 — 403호\n\n이름: (긁혀서 지워짐)\n입원: 23년째\n\n원장 메모:\n"눈을 마주치지 말 것.\n 보고 있을 때는 움직이지 않는다."\n\n원장실 ${st.code}`],
  n_visit: ['면회 기록', 'F4', '면회 기록부\n\n403호 — 면회인 없음\n403호 — 면회인 없음\n403호 — 원장 (새벽 3시)\n403호 — 원장 (새벽 3시)\n403호 — 원장 (새벽 3시)\n\n관계 칸은 늘 비어 있다가\n마지막 줄에만 이렇게 적혀 있다.\n\n"아버지"'],
  n_b1: ['정전 시 조치', 'B1', '※ 지하 복도에 간호사가 보이면 절대 불빛을 비추지 마십시오.\n   불을 끄면 그녀는 멈춥니다.\n\n지하 1층 — 정전 시 조치\n\n1. 발전기실 패널에 예비 퓨즈 3개를 끼운다.\n2. 레버를 내린다.\n3. 화물 엘리베이터가 다시 움직인다.\n\n예비 퓨즈 보관: 보일러실 · 세탁실 · 영안실\n\n※ 영안실 3번 서랍은 열지 말 것.'],
  n_diary: ['원장의 일기', 'B1', '…실험체는 키가 계속 자란다.\n이제 2미터 반. 얼굴이 갈라졌다.\n눈은 덮였는데, 우리가 어디 있는지 안다.\n소리를 듣는다. 숨소리까지.\n\n오늘 밤 영안실 서랍에 넣었다.\n죽은 줄 알았다.\n\n— 원장'],
  n_guard: ['경비 일지', 'B1', '경비 일지\n\n원장님이 새 약을 맞으면\n월급을 세 배로 준다고 했다.\n딸 대학 등록금이 급했다.\n\n첫째 날: 아무렇지 않다.\n셋째 날: 바지가 짧아졌다.\n아홉째 날: 천장이 낮다.\n\n소리가 너무 잘 들린다.\n집에서 딸이 우는 소리까지 들린다.'],
  n_bell: ['당직 간호사의 쪽지', 'OR', '새로 온 간호사에게\n\n과장님은 이제 사람 말을 못 알아듣는다.\n그래도 호출 벨에는 꼭 대답하신다.\n벨이 울리면 무조건 그 방으로 가신다.\n\n한번 눈에 띄면 끝까지 따라온다.\n사물함도 열어 본다. 숨지 말고\n벨을 눌러서 다른 데로 보낼 것.\n\n뛰지는 않으신다. 급할 게 없으니까.'],
  n_cool: ['냉장 보관실 안내', 'OR', '냉장 보관실 문이 얼어붙었을 때\n\n1. 소독실 벽의 냉각기 스위치를 내린다.\n2. 얼음이 녹으면 문이 열린다.\n\n소독실 열쇠는 보호자 대기실에서\n잃어버렸다는 신고가 있었음.\n찾으면 간호 스테이션으로 연락 바람.'],
  n_r1: ['수술 기록 1', 'OR', st => `수술 기록 — 1번 쟁반\n\n환자: 야간 경비원\n집도: 외과 과장\n\n적출: ${st.organ(0)}\n\n비고: 떼어 낸 뒤에도\n환자는 계속 걸어 다녔다.`],
  n_r2: ['수술 기록 2', 'OR', st => `수술 기록 — 2번 쟁반\n\n환자: 4층 수간호사\n집도: 외과 과장\n\n적출: ${st.organ(1)}\n\n비고: 불빛을 비추면 발작.\n붕대로 눈을 가림.`],
  n_r3: ['수술 기록 3', 'OR', st => `수술 기록 — 3번 쟁반\n\n환자: 외과 과장 (본인)\n집도: 외과 과장 (본인)\n\n적출: ${st.organ(2)}\n\n비고: 아프지 않다.\n아무것도 아프지 않다.\n쟁반 세 개가 다 차면 수술은 끝난다.`],
  n_garden: ['정원사의 메모', 'CH', '안뜰에서 우는 여자를 보거든\n\n불은 켜도 된다. 소리가 문제다.\n앉아서 살금살금 지나가라.\n울음이 멈추면 들킨 거다.\n\n그때는 달아나지 말고 멈춰 서라.\n꼼짝하지 않으면 지나간다.\n\n예배당 사슬은 창고의 절단기로 끊을 것.\n창고에 없으면 온실에 두었음.'],
  n_prayer: ['오래된 기도문', 'CH', st => { const s = st.order(), J = ['배가', '비둘기가', '양이', '열쇠가'], w = ['먼저', '그 뒤를', '세 번째로', '마지막으로']; return '창 아래 촛대에 불을 켜는 차례\n\n' + s.map((k, i) => `${w[i]} ${J[k]} ${['길을 떠났고', '따라왔으며', '무릎을 꿇었고', '문을 열었다'][i]}`).join(',\n') + '.\n\n차례가 틀리면 바람이 불어\n모든 불이 꺼지리라.'; }],
  n_confess: ['고해실의 종이', 'CH', '신부님, 제 딸은 23년 전에 죽었어야 했습니다.\n\n예배당 아래에서 검은 샘을 찾았습니다.\n그 물을 맞으면 숨이 끊어지지 않습니다.\n대신 다른 무언가가 자랍니다.\n\n저는 사람들에게 그 물을 놓았습니다.\n딸에게 맞는 양을 알아내야 했으니까요.\n\n용서해 달라고는 하지 않겠습니다.\n아직 끝나지 않았으니까요.'],
  n_rope: ['종지기의 쪽지', 'CH', '제단 뒤의 돌문은 종의 무게추에 매달려 있다.\n\n종을 세 번 울리면 문이 열린다.\n\n다만 종소리는 그 여자도 듣는다.\n아들의 장례식 날 울리던 종이니까.'],
  n_grave: ['무덤지기의 장부', 'CR', st => `석관 장부 (왼쪽부터 1, 2, 3, 4)\n\n원장이 맡긴 돌 인장 하나를\n${st.tomb() + 1}번 석관에 넣어 두었다.\n\n나머지는 열지 마라.\n안에 누운 사람들이 화를 낸다.\n\n그리고 불을 꺼뜨리지 마라.\n그 녀석은 빛을 무서워한다.\n…녀석이 아니라, 이제는 나인가.`],
  n_spring: ['검은 샘 조사서', 'CR', '검은 샘 조사서\n\n· 상처가 하룻밤 사이에 아문다.\n· 심장이 멈춰도 다시 움직인다.\n· 맞은 사람은 모두 이어져 있다.\n\n마지막 줄이 중요하다.\n\n한 사람의 심장이 뛰는 동안\n나머지도 멈추지 못한다.\n가장 먼저 맞은 사람은 — 하연이다.'],
  n_last: ['원장의 마지막 기록', 'CR', '하연아.\n\n아빠는 네가 눈을 뜨기만 바랐다.\n그런데 너는 23년째 같은 말만 하는구나.\n\n"아빠, 이제 그만."\n\n기계를 끄면 모두가 잠들 수 있다.\n너도, 경비원도, 간호사도, 과장도.\n\n나는 끝내 끄지 못했다.\n누군가 대신 꺼 주기를 바란다.'],
  n_401: ['401호 새 환자 차트', 'CR', '환자 차트 — 401호\n\n이름: (비어 있음)\n직업: 기자로 보임. 병원을 캐고 다님.\n\n처치: 약으로 재움.\n오늘 밤 첫 주사.\n\n손전등을 쥔 채 놓지 않아 그대로 둠.\n\n\n…이건 내 병실 번호다.'],
};
export const TAGS = {
  t_long: ['오덕수', 'F4', '야간 경비원. 딸의 등록금 때문에 첫 번째로 약을 맞았다. 모두가 "키다리"라고 불렀다.'],
  t_pat: ['한하연', 'F4', '403호 환자. 원장의 딸. 23년 동안 열아홉 살이다.'],
  t_nurse: ['백미진', 'B1', '4층 수간호사. 환자들을 몰래 내보내려다 붙잡혔다.'],
  t_ceil: ['윤서라', 'B1', '실습 간호사. 천장 위로 숨어서 석 달을 버텼다.'],
  t_surg: ['서도경', 'OR', '외과 과장. 더는 못 하겠다고 말한 다음 날부터 말을 잃었다.'],
  t_boy: ['이준', 'OR', '열 살. 맹장 수술을 받으러 왔다. 어머니가 대기실에서 기다렸다.'],
  t_mourn: ['정말순', 'CH', '이준의 어머니. 장례식이 끝난 뒤에도 돌아가지 않았다.'],
  t_priest: ['유 신부', 'CH', '고해를 듣고 경찰에 편지를 썼다. 편지는 부쳐지지 않았다.'],
  t_crawl: ['문길', 'CR', '무덤지기. 검은 샘에 빠졌다가 나흘 만에 스스로 기어 나왔다.'],
  t_you: ['401호', 'CR', '이름 칸이 비어 있는 새 이름표. 끈에 아직 온기가 있다.'],
};
export const ENDS = {
  a: ['결말 1 · 나만 나왔다', '철문을 밀고 나오자 눈이 그쳐 있었다.\n등 뒤에서 아무도 따라오지 않았다. 따라올 필요가 없다는 듯이.\n\n며칠 뒤, 소매가 짧아졌다는 걸 알았다.\n방 안에서도 옆집 시계 소리가 들린다.'],
  b: ['결말 2 · 긴 잠', '기계가 멈추자 병원 전체가 숨을 내쉬었다.\n복도의 발소리도, 안뜰의 울음도 그쳤다.\n\n신문에는 "폐병원에서 불"이라는 두 줄만 실렸다.\n그들이 누구였는지는 아무도 묻지 않았다.'],
  c: ['진짜 결말 · 이름을 돌려주다', '기계가 멈추고, 긴 밤이 끝났다.\n\n이름표 열 개를 들고 경찰서로 갔다. 기사도 썼다.\n사람들은 이제 "키다리"가 아니라 오덕수라고 부른다.\n\n봄이 되자 안뜰에 비석이 새로 섰다.\n열 번째 이름표에는 내 이름을 적어서 가지고 있다.'],
};
export const CHAL = {
  clear: ['이야기의 끝', '아무 결말이나 본다'],
  nodown: ['한 번도 쓰러지지 않기', '1장부터 끝까지 한 번도 안 잡히고 결말을 본다'],
  dark: ['손전등 없이', '"손전등 없이" 조건을 켜고 아무 장이나 끝낸다'],
  darkall: ['어둠에 익은 눈', '"손전등 없이" 조건으로 1장부터 끝까지 간다'],
  nohide: ['숨지 않는다', '1장부터 끝까지 한 번도 숨지 않고 결말을 본다'],
  fast: ['날이 새기 전에', '1장부터 끝까지 35분 안에 결말을 본다'],
  hard: ['악몽에서 깨다', '악몽 난이도로 결말을 본다'],
  notes: ['모두 읽었다', '문서를 모두 찾아 읽는다'],
  tags: ['잊지 않는다', '이름표 10개를 모두 찾는다'],
  ends: ['세 갈래 길', '세 결말을 모두 본다'],
  night: ['새벽 다섯 번', '새벽까지 버티기에서 다섯째 밤을 넘긴다'],
};
export const DIFF = {easy: ['쉬움', {sp: 1, see: 1, grace: 4, goal: 1}], normal: ['보통', {sp: 1.13, see: 1.2, grace: 3, goal: 1}], hard: ['악몽', {sp: 1.27, see: 1.4, grace: 2, goal: 0}]};

export class Book {
  constructor(G) { this.G = G; let d = {}; try { d = JSON.parse(localStorage.getItem('bw_book') || '{}') || {}; } catch (e) {} this.d = Object.assign({n: {}, t: {}, e: {}, a: {}, c: {F4: 1}, night: 0, diff: 'easy', dark: false}, d); if (!DIFF[this.d.diff]) this.d.diff = 'easy'; }
  save() { try { localStorage.setItem('bw_book', JSON.stringify(this.d)); } catch (e) {} }
  count(k) { const src = {n: NOTES, t: TAGS, e: ENDS, a: CHAL}[k]; return Object.keys(src).filter(i => this.d[k][i]).length; }
  note(k) { if (!NOTES[k]) return; if (!this.d.n[k]) { this.d.n[k] = 1; if (this.count('n') === Object.keys(NOTES).length) this.win('notes'); } this.save(); }
  tag(k) { if (!TAGS[k] || this.d.t[k]) return; this.d.t[k] = 1; if (this.count('t') === Object.keys(TAGS).length) this.win('tags'); this.save(); }
  chap(lv) { if (!this.d.c[lv]) { this.d.c[lv] = 1; this.save(); } }
  end(k) { this.d.e[k] = 1; this.win('clear'); if (this.count('e') === 3) this.win('ends'); this.save(); }
  win(k) { if (this.d.a[k]) return; this.d.a[k] = 1; this.save(); this.toast('도전 달성 · ' + CHAL[k][0]); }
  toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 4200); S.ding(); }
  text(k) { const t = NOTES[k][2]; return typeof t === 'function' ? t(this.G.story) : t; }
  // ---------- 수첩 화면 ----------
  open(back) {
    const $ = id => document.getElementById(id), B = $('bookB'); this.back = back; $('book').classList.remove('hidden');
    const tab = k => {
      for (const b of $('bookTabs').children) b.classList.toggle('sel', b.dataset.k === k); B.innerHTML = ''; B.scrollTop = 0; $('bookV').classList.add('hidden');
      const add = (cls, a, b, on, click) => { const d = document.createElement(click ? 'button' : 'div'); d.className = 'bk ' + cls + (on ? '' : ' no'); const x = document.createElement('b'), y = document.createElement('span'); x.textContent = a; y.textContent = b; d.append(x, y); if (click) d.onclick = click; B.append(d); return d; };
      const where = lv => CH.find(c => c.lv === lv);
      if (k === 'n') for (const i in NOTES) { const has = this.d.n[i], c = where(NOTES[i][1]); add('nt', has ? NOTES[i][0] : '아직 못 찾은 문서', c.n + ' ' + c.t, has, has ? () => { $('bookT').textContent = this.text(i); $('bookV').classList.remove('hidden'); $('bookV').scrollTop = 0; S.pickup(); } : null); }
      if (k === 't') for (const i in TAGS) { const has = this.d.t[i], c = where(TAGS[i][1]); add('tg', has ? TAGS[i][0] : '???', has ? TAGS[i][2] : c.n + ' ' + c.t + ' 어딘가에', has); }
      if (k === 'e') for (const i in ENDS) { const has = this.d.e[i]; add('en', has ? ENDS[i][0] : '아직 못 본 결말', has ? ENDS[i][1] : {a: '연구실의 기계를 그대로 두고 나가면…', b: '연구실의 기계를 멈추고 나가면…', c: '이름표 10개를 모두 모으고 기계를 멈추면…'}[i], has); }
      if (k === 'a') for (const i in CHAL) add('ch', (this.d.a[i] ? '✓ ' : '') + CHAL[i][0], CHAL[i][1], this.d.a[i]);
    };
    const T = $('bookTabs'); T.innerHTML = ''; for (const [k, n, m] of [['n', '문서', NOTES], ['t', '이름표', TAGS], ['e', '결말', ENDS], ['a', '도전', CHAL]]) { const b = document.createElement('button'); b.dataset.k = k; b.textContent = `${n} ${this.count(k)}/${Object.keys(m).length}`; b.onclick = () => tab(k); T.append(b); } tab('n');
  }
}
