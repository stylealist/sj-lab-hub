# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

SJ-LAB Hub는 React + Webpack 기반의 단일 페이지 랜딩 허브입니다. 임장 노트(부동산), 시설물 관리(지도), 공개 API 센터 같은 하위 서비스와 바깥 운영 도구(빌드·배포·클러스터)로 진입하는 카드형 UI 하나만 제공하는 아주 작은 프로젝트입니다. 별도 라우터 없이 `window.location.href`로 각 기능 경로(`/estate`, `/map`, `/openapi`, `/admin`)로 이동하고, 바깥 주소는 새 탭으로 엽니다. 아직 개발되지 않은 기능은 클릭 시 alert만 표시합니다.

## 명령어

- `npm start` — webpack-dev-server로 개발 서버 실행 (포트 3000, hot reload, 자동 브라우저 오픈)
- `npm run build` — production 모드로 `build/` 디렉터리에 번들 생성

테스트·린트 스크립트는 아직 구성되어 있지 않습니다. 변경 후 정확성 확인은 `npm start`로 브라우저에서 직접 확인하거나 `npm run build`로 빌드 성공 여부를 확인하는 방식이 유일한 검증 수단입니다.

## 아키텍처

- **SSO 로그인 게이트(2026-09-22 추가)**: [public/index.html](public/index.html)의 `<head>` 맨 위, React 번들보다 먼저 실행되는 인라인 스크립트가 로그인 여부를 확인한다. `localStorage`(`sjLabAuthToken`)에 유효한 토큰이 없으면 `sj-lab-authserver`의 공유 로그인 페이지(`/auth/login.html?redirect_uri=...`)로 즉시 리다이렉트하고, 로그인 서버가 다시 이 사이트로 돌려보낼 때 URL 해시(`#auth_token=...`)에 실려 오는 토큰을 저장한다. 전역 `window.SjLabAuth`(`getToken`/`getUsername`/`logout`)를 앱 어디서든 쓸 수 있다. **이 스크립트는 `HtmlWebpackPlugin`이 템플릿을 그대로 복사하기 때문에 인라인으로 유지한다** — 별도 파일(`public/*.js`)은 `npm start`(devServer의 `static`)에서는 서빙되지만 `npm run build` 결과(`build/`)에는 자동으로 복사되지 않으므로 쓰지 말 것(favicon만 `HtmlWebpackPlugin`의 `favicon` 옵션으로 예외 처리됨). `sj-lab-mapservice`의 `js/auth-gate.js`와 로직이 동일하며, 한쪽을 고치면 다른 쪽도 함께 고쳐야 한다. 자세한 SSO 흐름은 `sj-lab-authserver`의 `CLAUDE.md` 참고.
- [src/App.js](src/App.js) 우측 상단(`userBoxStyle`)에 "👤 아이디님" 형태의 접속자 표시(`userNameStyle`/`userIconStyle`/`userIdStyle`, `SjLabAuth.getUsername()`)와 로그아웃 버튼(`logoutButtonStyle`, `SjLabAuth.logout()`)이 있다.
- 엔트리 포인트: [src/index.js](src/index.js) → `createRoot`로 [src/App.js](src/App.js)의 `App` 컴포넌트를 `#root`에 렌더링
- [src/App.js](src/App.js) 최상단의 `features` 배열이 전체 UI를 구동하는 단일 데이터 소스입니다. 각 항목은 `title`, `gradient`, `icon`, `description`, `path`, `isAvailable`, `status`(비활성 시 배지 문구)로 구성되며, 새 기능 카드를 추가/수정하려면 이 배열만 편집하면 됩니다.
- 카드 클릭 핸들러 `handleCardClick`은 `isAvailable`이 true면 `path`로 이동하고, false면 `status`를 포함한 alert를 표시합니다. react-router 등 별도 라우팅 라이브러리는 사용하지 않습니다. `resolveFeaturePath()`(2026-09-22 추가)가 `path === "/map"`이고 로컬(`localhost`/`127.0.0.1`)이면 `http://localhost:4000`으로 바꿔치기합니다 — 로컬에서는 `sj-lab-mapservice`가 이 허브와 다른 포트에서 별도로 뜨기 때문에 상대경로로는 못 가고, 운영은 nginx가 `sj-lab.co.kr/map/`을 같은 오리진의 하위 경로로 서빙하므로 상대경로를 그대로 둡니다(`sj-lab-mapservice`의 `getApiUrl()`과 같은 hostname 분기 패턴).
- 스타일은 전부 인라인 style 객체(`camelCase` JS 객체, `xxxStyle` 네이밍)로 [src/App.js](src/App.js) 하단에 정의되어 있으며, 별도 CSS 파일이나 CSS-in-JS 라이브러리는 쓰지 않습니다.
- [public/index.html](public/index.html)에 Google Fonts(Poppins, Inter) 프리로드와 초기 로딩 화면(`.loading`)이 정의되어 있고, 실제 앱은 이 정적 HTML의 `#root`에 마운트됩니다.
- 탭 아이콘은 [public/favicon.svg](public/favicon.svg)입니다. 허브 배경색(슬레이트) 위에 `features` 네 카드의 그라데이션 시작색(파랑·초록·주황·딥 네이비 블루)을 2×2 타일로 배치한 모양이라, **카드를 추가·삭제하거나 카드 색을 바꾸면 이 파일도 함께 고칠 것**. 지도 서비스(`sj-lab-mapservice`)의 집 모양 아이콘과는 일부러 다르게 만들었습니다. `public/index.html`에 `<link rel="icon">`을 직접 넣지 말 것 — `HtmlWebpackPlugin`의 `favicon` 옵션이 `build/`로 파일을 복사하고 링크를 주입하므로, 템플릿에 따로 넣으면 링크가 두 번 생기거나 빌드 결과에 파일이 빠집니다.
- 빌드는 [webpack.config.js](webpack.config.js) 기준으로 [src/index.js](src/index.js)를 엔트리로 `build/bundle.js`를 생성하고, `HtmlWebpackPlugin`이 [public/index.html](public/index.html)을 템플릿으로 사용합니다. [.babelrc](.babelrc)는 `@babel/preset-env`, `@babel/preset-react`만 사용하며 TypeScript는 쓰지 않습니다.

## 참고

### 코드 스타일 컨벤션

- 화면에 노출되는 텍스트(제목 등)는 한국어, `description`·변수명·주석은 영어를 혼용하는 기존 패턴을 따릅니다.
- 새 style 객체를 추가할 때는 기존처럼 `xxxStyle` 네이밍과 파일 하단 배치 컨벤션을 유지합니다.

### 알려진 제약

- 라우팅 라이브러리가 없으므로 `/estate`, `/map`, `/openapi` 경로 이동 시 실제 페이지가 존재하는지는 이 저장소 범위 밖(별도 배포/서버) 문제일 수 있습니다.
- 테스트 프레임워크가 구성되어 있지 않으므로, 변경 후에는 반드시 `npm start`로 브라우저에서 동작을 직접 확인해야 합니다.

## README 유지 규칙

- **이 저장소에 기능·API·화면·실행 방법·설정(환경변수/시크릿)·배포 방식이 추가되거나 바뀌면, 같은 작업에서 `README.md`도 함께 갱신할 것.** 코드만 고치고 README를 그대로 두지 말 것.
- 갱신 대상 예: 새 엔드포인트·화면·모듈, 빌드/실행 명령 변경, 포트·의존 서비스 변경, 환경변수·Secret 추가, 배포 절차 변경, 해결한 이슈·새로 생긴 한계.
- **README는 면접관·처음 보는 사람이 읽는 문서**다(이 프로젝트는 포트폴리오). 사용자·리뷰어 관점의 설명(무엇을·왜·어떻게 확인하는지)은 README에, 에이전트/내부 작업 규칙은 이 문서(CLAUDE.md)에 둔다.
- 문구가 실제 코드와 어긋나지 않는지 확인하고, 구현되지 않은 기능을 적지 말 것. 한계·미구현 항목은 숨기지 말고 "현재 한계"에 적는다.

## 통합 허브

저장소를 넘나드는 작업(DB → 백엔드 → 디스커버리 → 게이트웨이 → 프론트엔드 → 배포)의 총괄 기준 저장소는 `C:\developer\workspace\sj-lab`입니다. 시스템 전체 구조·API 계약·배포 경로는 그 저장소의 `docs/system-architecture.md`, 로컬 포트·기동 순서·CORS는 `docs/dev-environment.md`에 있고, MCP(GitHub/DB)와 로컬 비밀값도 그 저장소에서만 관리합니다.

## 모바일 + 웹 둘 다 (2026-12-03 사용자 지정)

**앞으로 이 저장소에 만드는 모든 화면은 휴대폰과 데스크톱 양쪽에서 쓸 수 있어야 합니다.**
"나중에 반응형을 입힌다" 로 미루지 말 것 — 뒤에 붙이면 이미 자리를 잡은 요소들이 서로
밀어내 고칠 곳이 훨씬 많아집니다(2026-12-02~03 에 부동산·허브·지도·API 센터를 한꺼번에
고치며 확인).

### 기준

- **좁은 화면의 경계는 760px** 입니다. sj-lab 프론트 **네 곳이 모두 같은 값**을 씁니다
  (허브 · 부동산 · API 센터는 `src/useIsPhone.js`, 지도는 `css/layouts/mobile.css`).
  한 곳만 다르게 두면 "어디서는 폰 모양인데 어디서는 아니다" 가 되어 설명할 수 없습니다.
- `<meta name="viewport" content="width=device-width, initial-scale=1.0">` 가 있어야 합니다.

### 받아들일 수 있는 상태

1. **가로로 넘치지 않을 것** — `document.documentElement.scrollWidth` 가
   `clientWidth` 보다 크면 브라우저가 화면 전체를 축소해 글자가 읽히지 않습니다.
   이것이 가장 자주 생기는 고장이고, 대개 **머리말의 단추들**이 원인입니다.
2. **무엇도 화면 밖에 숨지 않을 것** — 각 요소의 `getBoundingClientRect().right` 가
   화면 폭 안에 있어야 합니다(일부러 가로로 미는 상자 안은 예외).
3. **옆칸(패널·목록)은 폰에서 옆칸이 아닙니다** — 화면을 덮는 창이거나 위아래로 세웁니다.
   폭을 반만 쓰면 둘 다 못 씁니다.
4. **데스크톱이 그대로일 것** — 폰을 고치다 큰 화면을 깨뜨리는 일이 실제로 있었습니다.

### 확인 방법

헤드리스 브라우저로 **360 · 390 · 430 · 768 · 1500** 다섯 폭에서 위 1·2를 재고,
폰과 데스크톱 화면을 캡처해 눈으로 봅니다. 콘솔 오류 0건도 함께 확인합니다.

## 화면 틀 (2026-12-04 개편)

정보는 그대로 두고 **보이는 순서와 무게**를 다시 잡았다. 고칠 때 되돌리기 쉬운 것들이라
이유를 함께 적는다.

- **화면을 덮던 둥근 상자(`containerStyle`)를 없앴다.** 1,485px 화면에서 내용이 폭 620px
  상자에 갇혀 **카드 안에 카드**가 되고 좌우가 비었다. 지금은 `shellStyle`(`max-width: 72rem`)
  안에서 격자가 화면을 그대로 쓴다.
- **머리말은 `position: sticky` 로 따라온다**(`topbarStyle`). 아래로 내려가면 **여기가 어느
  사이트인지 알려 주는 것이 하나도 남지 않았다.** 접속자·로그아웃도 이 줄 안으로 들어왔다
  (종전에는 화면 모서리에 따로 떠 있었다).
- **색·글꼴 값은 파일 맨 위 `T` 한 곳**에 모았다. 종전에는 같은 반투명 흰색 값이 곳곳에
  흩어져 한 군데만 고치면 화면이 어긋났다. CSS 파일은 여전히 쓰지 않는다.
- **포트폴리오 묶음만 카드가 크다**(`featured: true` → `gridFeaturedStyle` · `cardFeaturedStyle`).
  가장 먼저 눌러 보라고 내놓는 것인데 "관리"·"시스템" 과 크기가 같았다. 두 칸 격자라
  **빈 칸 없이 한 줄이 꽉 찬다.**
- **묶음 머리말은 한 줄**이다 — 색 막대(`group.accent`) · 이름 · 한 줄 설명 · 남는 자리를
  채우는 가는 선 · 개수. 종전에는 폭 전체를 가로지르는 선이 먼저 와서 **내용보다 선이 먼저**
  눈에 들어왔다.
- **모서리 표시는 한 자리를 함께 쓴다**(`cornerStyle`) — 쓸 수 있으면 화살표(`→` 안쪽 /
  `↗` 바깥), 아직 없으면 "개발 예정" 배지.
- **아이콘은 60px 원이 아니라 44px 둥근 네모**다. 읽어야 하는 것은 이름인데 그림이 더 컸다.

### 되돌리기 쉬운 함정 둘

1. **바탕 무늬에 `background-repeat: no-repeat` 이 꼭 있어야 한다**(`public/index.html`).
   `fixed` 무늬는 화면 크기로 그려지는데 기본값 `repeat` 이면 **화면 높이마다 무늬가 다시
   시작해 가로줄**이 보인다(실측: 문서 1,554px · 화면 1,000px 일 때 y=1000). 아래쪽은
   `background-color` 가 받치고, 그 값은 `html` 의 색과 **같아야** 한다.
2. **카드 색은 `background` 가 아니라 `backgroundColor` 로 준다.** 큰 카드에 묶음 색을
   옅게 깐 무늬(`backgroundImage`)가 있는데, 줄임 속성인 `background` 한 줄이 **그 무늬를
   지운다**(마우스를 올리면 색이 사라졌다).

### 카드 설명 창 (2026-12-04)

카드마다 모서리에 **작은 `?` 단추**가 있고, 누르면 화면 가운데에 설명 창이 열립니다
(`AboutDialog`). 카드의 한 줄 설명만으로는 **무엇을 하는 곳인지** 알 수 없기 때문입니다 —
특히 시스템 묶음(Jenkins · ArgoCD · Eureka …)은 이름만으로 짐작이 안 됩니다.

- 내용은 `groups` 의 각 항목에 `about` 으로 들어 있습니다:
  `lead`(왜 만들었나 · 무슨 일을 하나) → `points`(할 수 있는 것) → `built`(무엇으로
  만들었나, 우리 서비스만). 바깥 도구는 `pointsLabel` 로 목록 이름만 바꿉니다
  ("여기서 하는 일" · "여기서 보는 것").
- **카드가 모두 `div role="link"` 가 된 이유가 이것입니다.** `button` 안의 `button` 은
  올바른 구조가 아니고 키보드로도 닿지 않습니다. 대신 Enter/Space 처리를 직접 붙였습니다.
- **`stopPropagation()` 이 없으면** 설명을 누를 때 카드까지 함께 눌려 **그 사이트가 새 탭으로
  열립니다.**
- **시스템 카드의 오른쪽 여백은 3.9rem 입니다.** 모서리에 단추가 하나 늘면서 2.2rem 으로는
  모자라 **긴 이름이 그 밑으로 파고들었습니다**(실측 1500px 에서 QFieldCloud).
- 창은 `position: fixed` 로 띄웁니다 — 이 화면에는 `transform` 을 쓰는 조상이 없어
  부동산 화면처럼 `createPortal` 로 빼낼 필요가 없습니다. Esc 와 뒷배경 클릭으로 닫힙니다.

**설명 글을 쓸 때**(2026-12-04 사용자 지적: "AI 가 쓴 것 같다")

- **굵은 글씨를 쓰지 않습니다.** 한 줄 건너 하나씩 굵게 하면 그 자체가 티가 납니다.
- **겪은 일부터 적습니다.** "~하려고 만들었습니다" 로 모든 카드가 시작하면 틀에서 찍어낸
  것처럼 읽힙니다. 무엇이 불편했는지를 먼저 적고 그래서 만들었다고 잇습니다.
- **줄표(—)를 접속사처럼 쓰지 않습니다.** 문장을 끊습니다.
- "노릇을 합니다" · "일일이" 처럼 **평소 안 쓰는 말**을 피합니다.

### 탭 아이콘

`public/favicon.svg` 는 **머리말 표식(`brandMarkStyle`)과 같은 모양**이다 — 바탕 + 브랜드
그라데이션 둥근 네모 하나. 종전에는 카드 네 개의 색을 2×2 로 담았는데 **그중 둘(3D · Lab)이
없어진 기능**이라 가리키는 것이 없었다. `brandMarkStyle` 을 바꾸면 이 파일도 함께 고칠 것.

## 카드 구성 (2026-12-03 개편)

카드는 **성격이 다른 넷**으로 나뉩니다. `src/App.js` 의 `groups` 배열 **하나**가 화면 전체를
만듭니다(종전 `features` 배열을 대체). 그룹을 더하거나 카드를 옮길 때 JSX 를 고치지 않습니다.

| 그룹 | 담긴 것 |
|---|---|
| 포트폴리오 | 시설물 관리 · 임장 노트 |
| API | OpenAPI |
| 관리 | 관리자 페이지 · 개발 변경 로그 |
| 시스템 | GitHub · Jenkins · ArgoCD · 쿠버네티스 · Eureka · QFieldCloud |

- **`external: true` 인 카드는 새 탭으로 엽니다**(`window.open(..., "noopener,noreferrer")`).
  바깥 시스템은 로그인이 이 사이트와 별개라, 같은 탭에서 열면 돌아올 때 번거롭습니다.
  - 그 주소들은 `sj-lab-mapservice`·`sj-lab-openapi-web` 의 "저장소 · 문의" 화면과 **같은
    목록**입니다 — 주소가 바뀌면 **세 곳을 함께** 고칠 것.
- **시스템 그룹은 `compact: true`** 로 작은 카드입니다. 서비스 카드와 같은 크기로 두면 카드가
  여섯이나 되어 **시스템이 더 커 보입니다** — 눌러 보는 서비스와 운영하다 들어가는 도구는
  무게가 달라야 합니다.
- **"준비 중/개발 예정"은 카드를 덮지 않고 모서리 배지**입니다. 종전에는 흰 알약이 카드
  한가운데를 덮어 **무슨 기능인지 가렸습니다** — 아직 없다는 사실보다 무엇이 생길지가 더
  중요한 정보입니다.
- **카드 격자는 `auto-fill` 입니다**(`auto-fit` 아님). `auto-fit` 은 빈 칸을 접어 버려
  **카드가 하나뿐인 그룹에서 카드가 폭 전체로 늘어납니다**(2026-12-03 실제 발생).
- **페이지는 스크롤됩니다.** 종전에는 `public/index.html` 에서 `html, body, #root` 에
  `overflow: hidden` 을 걸어 두었는데, 그룹이 넷이 되면서 **아래쪽 그룹이 통째로 잘렸습니다.**
  - 바탕색은 **`body` 의 그라데이션(`background-attachment: fixed`) + `html` 의 단색** 두
    겹입니다. `App.js` 에서 같은 그라데이션을 또 주면 **둘이 서로 다른 높이로 끊겨 경계선처럼
    보이고**, `html` 단색이 없으면 내용이 길어질 때 **그 아래가 흰색으로 남습니다**(둘 다 실제 발생).
- **탭 아이콘은 2026-12-04 에 머리말 표식과 같은 모양으로 바뀌었습니다** — 위의 "탭 아이콘"
  절을 볼 것(종전에는 카드 네 개의 색을 2×2 로 담았습니다).

### 게이트웨이 상태 카드 (2026-12-03)

시스템 묶음 **첫 카드**가 **API 게이트웨이가 지금 살아 있는지**를 보여 줍니다
(`groups` 의 `live: true`, 주소는 `GATEWAY_CHECK_PATH` — 로컬 `localhost:8100/check`,
운영 `api.sj-lab.co.kr/check`).

- **크기는 같은 묶음의 다른 카드와 똑같습니다.** 중간에 "제목 아래 넓은 띠" 로 만들어 봤다가
  되돌렸습니다 — 같은 묶음 안에서 **혼자만 폭이 달라 따로 노는 것처럼** 보였습니다
  (2026-12-03 사용자 지적). 설명이 들어갈 자리에 상태를 적습니다.
- **세 가지만 말합니다** — 확인 중 / 정상 연결 / 응답 없음. **색만으로 알리지 않고 글자로도**
  적습니다(색을 구분하기 어려운 사람에게도 같은 뜻이 전해져야 합니다). 정상이면 **걸린
  시간**을 붙여 방금 받은 값임을 드러냅니다.
- **좁은 카드라 서버가 돌려준 긴 문구는 담지 않습니다** — "응답 원문" 링크로 엽니다.
  그 링크는 `stopPropagation()` 으로 카드 클릭과 분리합니다.
- **누르면 새 탭이 아니라 다시 확인합니다** — 가는 곳이 아니라 읽는 값이기 때문입니다.
- **실패해도 화면은 그대로입니다.** 게이트웨이가 내려가 있어도 첫 화면은 열리고 카드 한 칸의
  글자만 바뀝니다. 6초 안에 답이 없으면 끊습니다(`AbortController`).
- 이 API 는 `sj-lab-apigateway` 의 `GatewayCheckController` 입니다. 응답 키를 바꾸면 이 화면도
  함께 고칠 것(총괄 `docs/system-architecture.md` 의 API 계약 표에도 적혀 있습니다).
### 카드 순서는 "먼저 보여 주고 싶은 것" 순이다 (2026-12-03)

- **포트폴리오**: 임장 노트 → 시설물 관리(사용자 지정)
  - **카드 이름은 "임장 노트" 다**(2026-12-15 사용자 지정, 종전 "부동산 실거래"). 그 사이트가
    하는 일이 **가 본 집을 기록하고 비교하는 것**이고, 실거래는 그 판단에 쓰는 재료입니다.
    재료 이름을 카드에 적으면 무엇을 하러 들어가는 곳인지 알 수 없습니다. `path` 는
    `/estate` 그대로입니다(주소·포트는 바뀌지 않았습니다).
- **관리**: 관리자 페이지 → 개발 변경 로그
- **시스템**(2026-12-04 사용자 지정): GitHub → Jenkins → ArgoCD → 쿠버네티스 →
  QFieldCloud → GeoServer → Eureka → **API 게이트웨이(마지막)**
  - 코드를 올리는 곳에서 시작해 **빌드 → 배포 → 돌아가는 곳**으로 흐르고, 현장 데이터와
    지도 서버를 지나 **서비스 등록·입구**로 끝납니다.
  - 2026-12-03 에는 상태가 보이는 **게이트웨이가 맨 앞**이었습니다 — 지금은 맨 뒤입니다.

GeoServer 주소는 `https://geoserver.sj-lab.co.kr/geoserver` 입니다 — 루트(`/`)가 아니라
**`/geoserver` 하위**가 관리 화면입니다(2026-12-03 사용자 확인).