# Maison de Marée — Design 폴더

메종드마레의 **디자인 표준**입니다. 새 화면·컴포넌트를 만들기 전에 여기를 먼저 보세요.
"통일성"은 이 폴더의 토큰을 모든 화면이 import 하는 것에서 시작합니다.

## 파일

| 파일 | 역할 | 비고 |
| --- | --- | --- |
| [`tokens.css`](./tokens.css) | **코드 원본.** 색·타이포·간격·모션의 CSS 변수(`--mdm-*`). | 값 변경은 항상 여기서 시작 |
| [`design-tokens.json`](./design-tokens.json) | 기계 판독용 토큰 사본. 디자인 툴/빌드 연동용. | `tokens.css`와 동기화 |
| [`DESIGN_GUIDELINES.md`](./DESIGN_GUIDELINES.md) | 브랜드·색·타이포·컴포넌트·접근성 등 모든 원칙. | 사람이 읽는 표준 문서 |
| [`styleguide.html`](./styleguide.html) | 토큰·컴포넌트를 실제 렌더링하는 라이브 스타일가이드. | 브라우저로 열어 확인 |

## 작동 방식

```
design/tokens.css   ←  단일 소스 (--mdm-* 변수)
      │  import
      ├─────────────►  /index.html (서비스 목업)
      └─────────────►  design/styleguide.html (스타일가이드)
```

- 목업(`/index.html`)과 스타일가이드는 **둘 다 `tokens.css`를 link** 합니다.
  토큰 한 줄을 바꾸면 서비스와 가이드가 동시에 바뀝니다 → 통일성이 강제됩니다.

## 변경 규칙

1. 색/간격/타이포 변경 → `tokens.css` 수정.
2. `design-tokens.json`의 같은 값 갱신(자동화 전까지 수동 동기화).
3. `styleguide.html`을 열어 시각 확인.
4. 새 컴포넌트는 `DESIGN_GUIDELINES.md`의 "6. 컴포넌트 표준"에 1줄이라도 추가.

## 핵심 요약 (치트시트)

- **브랜드:** 고요한 럭셔리로 편집한 심해. Quiet · Editorial · Depth.
- **색:** 쿨톤 오션(구조) + 따뜻한 종이(배경) + 코랄(행동, 아껴 쓰기).
- **타이포:** Cormorant(Display) · Pretendard(UI/본문) · Noto Serif KR(한글 제목).
- **간격:** 4px 스케일. 여백은 격식의 언어.
- **모션:** 진입은 느리게, 피드백은 빠르게. `prefers-reduced-motion` 존중.
