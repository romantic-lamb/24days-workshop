# 스물네 날의 공방

농사짓고, 만들고, 동물을 돌보며 마을의 의뢰를 처리하는 도트 그래픽 턴제 웹게임입니다. 24일 동안 월세를 네 번 내면 이깁니다.

플레이: https://romantic-lamb.github.io/24days-workshop/

## 파일

| 파일 | 내용 |
|---|---|
| `index.html`, `style.css` | 화면 뼈대와 모양 |
| `engine.js` | 게임 규칙과 수치(작물, 동물, 레시피, 의뢰, 월세) |
| `sprites.js` | 코드로 찍은 도트 그림 |
| `scene.js` | 농장 풍경과 움직임 |
| `ui.js` | 버튼, 창, 저장, 소리 |

빌드 과정이 없어서 `index.html`을 브라우저로 열면 바로 실행됩니다. 하던 판은 브라우저(localStorage)에 저장됩니다.

글꼴은 [갈무리](https://github.com/quiple/galmuri)(SIL OFL 1.1)를 CDN으로 불러옵니다.
