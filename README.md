# 검은 병동

정전된 폐병원에서 빠져나가는 1인칭 공포 게임 (three.js).

플레이: https://jaycestart.github.io/black-ward/

- 조작: WASD 이동 · 마우스/화살표 둘러보기 · Shift 달리기 · C 숙이기 · F 손전등 · E 줍기/열기/숨기 · Esc 멈춤
- 컨트롤러, 태블릿(터치)도 됩니다.
- 갑자기 놀라게 하는 장면과 깜빡이는 빛이 있습니다.

## 만든 것
- 엔진: [three.js](https://threejs.org) (MIT)
- 사람 몸·동작: Quaternius Universal Animation Library 1·2 (CC0) — 몸을 다시 빚고 늘여 괴물로 만들었습니다
- 소리·텍스처·건물·가구: 코드로 직접 생성

## 개발
- `python -m http.server` 후 `index.html` 열기
- `node build.mjs` → 한 파일짜리 `play.html`
- `tools/shot.mjs` 로 헤드리스 시험(`tools/play.mjs` 는 처음부터 끝까지 진행)
