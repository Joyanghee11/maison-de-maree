# Maison de Marée — 메종드마레

바다와 수중 사진 작가들의 작품을 모으는, 우아한 패션 매거진 컨셉의 **수중사진 갤러리**와
이를 둘러싼 **PSA 프로젝트 브로셔**입니다. 백엔드 없는 정적 사이트(HTML·CSS·Vanilla JS)이며,
좋아요·댓글·글쓰기는 브라우저 localStorage로 동작합니다.

## 페이지
| 페이지 | 설명 |
| --- | --- |
| [`index.html`](index.html) | 갤러리 — 타이틀 · 카테고리 · 기간별 좋아요 랭킹(1~3위) · 마조너리 피드 · 좋아요/댓글/글쓰기 |
| [`brochure.html`](brochure.html) | PSA 프로젝트 인터랙티브 브로셔 — 문제·비전·3단계 로드맵·선순환·기대가치 그래프 (아이패드 최적화) |

## 구조
```
index.html · brochure.html
assets/
  css/   styles.css · brochure.css
  js/    data.js · art.js · app.js · brochure.js
design/  tokens.css · design-tokens.json · DESIGN_GUIDELINES.md · styleguide.html   ← 디자인 표준(단일 소스)
```

## 디자인 시스템
색·타이포·간격은 [`design/tokens.css`](design/tokens.css)의 `--mdm-*` 토큰을 단일 소스로 사용합니다.
모든 화면이 이 토큰을 import 하므로 토큰 한 줄을 바꾸면 사이트 전체가 함께 바뀝니다.
자세한 표준은 [`design/DESIGN_GUIDELINES.md`](design/DESIGN_GUIDELINES.md), 라이브 가이드는
[`design/styleguide.html`](design/styleguide.html) 참고.

## 로컬에서 보기
```bash
python3 -m http.server 4173
# http://localhost:4173
```

수중 장면 이미지는 네트워크 없이도 렌더되도록 SVG로 생성됩니다(`assets/js/art.js`).
실제 사진을 쓰려면 `assets/js/data.js`의 각 피드 `image` 필드에 URL을 넣으면 됩니다.
