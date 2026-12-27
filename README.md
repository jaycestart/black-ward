# 검은 병동

정전된 폐병원에서 빠져나가는 1인칭 공포 게임 (three.js).

플레이: https://jaycestart.github.io/black-ward/

이야기 다섯 장: 4층 병동 → 지하 1층 → 수술 병동 → 안뜰과 예배당 → 묘실과 연구실. 결말 셋.
장 고르기 · 난이도 셋 · 손전등 없이 · 수첩(문서 20, 이름표 10, 결말 3, 도전 11) · 새벽까지 버티기 · 1~4명 같이 하기.

- 조작: WASD 이동 · 마우스/화살표 둘러보기 · Shift 달리기 · C 숙이기 · F 손전등 · E 줍기/열기/숨기 · M 지도 · Esc 멈춤
- 컨트롤러, 휴대폰(가로)·태블릿 터치도 됩니다. 화질은 기기에 맞춰 스스로 고르고 설정에서 바꿀 수 있습니다.
- 갑자기 놀라게 하는 장면과 깜빡이는 빛이 있습니다.

## 만든 것
- 엔진: [three.js](https://threejs.org) (MIT)
- 사람 몸·동작: Quaternius Universal Animation Library 1·2 (CC0) — 몸을 다시 빚고 늘여 괴물로 만들었습니다
- 소리·텍스처·건물·가구: 코드로 직접 생성

## 개발
- `python -m http.server` 후 `index.html` 열기
- `node build.mjs` → 한 파일짜리 `play.html`
- 장 하나 = `src/level2.js`(공간) + `src/chapters.js`(장치·목표) + `src/beasts.js`(괴물) + `src/book.js`(문서). 진행은 `G.flags` 하나로만 정하고 화면은 `sync()` 가 깃발을 보고 그립니다(저장·같이 하기가 이걸 그대로 씁니다).
- 시험: `node tools/shot.mjs tools/<시험>.mjs <출력폴더>`
  - `play.mjs` 끝까지 진행 (`END=a|b|c`, `FROM=F4|B1|OR|CH|CR`), `beasts.mjs` 괴물마다, `night.mjs` 새벽까지 버티기, `touch.mjs` 손가락 입력
- 같이 하기 시험: `node tools/net.mjs tools/coop.mjs <출력폴더>` (`coop2.mjs` 세 명, `coop3.mjs` 새 장·`MODE=night`)
