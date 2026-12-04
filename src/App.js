import React, { useCallback, useEffect, useState } from "react";

import useIsPhone from "./useIsPhone";

/*
  **API 게이트웨이 접속 확인 주소**(2026-12-03).

  로컬은 게이트웨이가 8100 에 뜨고, 운영은 `api.sj-lab.co.kr` 이다. `resolveFeaturePath`
  와 같은 hostname 분기를 쓰지 않고 따로 둔 것은, 이 주소가 **이 사이트의 하위 경로가 아니라
  처음부터 다른 오리진**이기 때문이다(상대경로로 적을 수가 없다).
*/
const GATEWAY_CHECK_PATH =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    ? "http://localhost:8100/check"
    : "https://api.sj-lab.co.kr/check";

/*
  **색·글꼴을 한곳에 모아 둔다**(2026-12-04 개편).

  종전에는 같은 흰색 반투명 값(`rgba(255,255,255,0.08)` 같은 것)이 파일 곳곳에 흩어져 있어
  **한 군데만 고치면 화면이 어긋났다.** 이 저장소는 CSS 파일을 쓰지 않으므로(인라인 스타일
  규칙) 토큰도 여기에 둔다 — 부동산 화면의 `src/theme.js` 와 같은 생각이다.

  **바탕색은 여기 없다.** 바탕은 `public/index.html` 한 곳에서만 깐다.
*/
const T = {
  text: "#f1f5f9",
  muted: "rgba(226, 232, 240, 0.64)",
  faint: "rgba(226, 232, 240, 0.42)",
  surface: "rgba(255, 255, 255, 0.045)",
  surfaceHover: "rgba(255, 255, 255, 0.085)",
  line: "rgba(255, 255, 255, 0.10)",
  lineHover: "rgba(255, 255, 255, 0.26)",
  font: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  display: "'Poppins', 'Helvetica Neue', Arial, sans-serif",
};

/*
  **카드를 성격별로 묶는다**(2026-12-03 사용자 요청).

  종전에는 네 카드가 한 격자에 나란히 있어, 보여 주려고 만든 서비스(포트폴리오)와 개발자가
  가져다 쓰는 API, 아직 없는 관리 화면이 **같은 무게로** 보였다. 처음 보는 사람은 무엇부터
  눌러야 할지 알 수 없다.

  그래서 `groups` 배열 하나가 전체 화면을 만든다 — 그룹을 더하거나 카드를 옮기려면 이 배열만
  고치면 된다(종전의 `features` 배열이 하던 역할을 그대로 이어받았다).

  각 카드: `title`, `gradient`, `icon`, `description`, `path`, `isAvailable`, `status`(비활성 배지).
  각 그룹: `accent`(머리말 앞 작은 막대 색 — 묶음을 눈으로 구분하는 표식이다).
*/
const groups = [
  {
    key: "portfolio",
    title: "포트폴리오",
    caption: "직접 만들어 운영 중인 서비스",
    accent: "#38bdf8",
    /*
      **이 묶음만 카드가 크다**(2026-12-04). 처음 보는 사람에게 **가장 먼저 눌러 보라고**
      내놓는 것인데, 종전에는 "관리" · "시스템" 과 카드 크기가 같아 무엇이 중요한지
      드러나지 않았다. 두 칸짜리 격자라 **빈 칸 없이 한 줄이 꽉 찬다.**
    */
    featured: true,
    items: [
      {
        title: "부동산 실거래",
        gradient: "linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)",
        icon: "🏠",
        description: "20년치 실거래를 지도에서",
        path: "/estate",
        isAvailable: true,
      },
      {
        title: "시설물 관리",
        gradient: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
        icon: "🏢",
        description: "현장 조사 · 지도 · 내업 처리",
        path: "/map",
        isAvailable: true,
      },
    ],
  },
  {
    key: "api",
    title: "API",
    caption: "밖에서 가져다 쓰는 공개 데이터",
    accent: "#818cf8",
    items: [
      {
        title: "OpenAPI",
        gradient: "linear-gradient(135deg, #2563eb 0%, #1e3a8a 100%)",
        icon: "🔌",
        description: "공개 API 목록 · 키 발급 · 실행",
        path: "/openapi",
        isAvailable: true,
      },
    ],
  },
  {
    key: "admin",
    title: "관리",
    caption: "운영자용 화면",
    accent: "#a78bfa",
    items: [
      {
        title: "어드민",
        gradient: "linear-gradient(135deg, #64748b 0%, #334155 100%)",
        icon: "⚙️",
        description: "회원 · 사용량 · 배치 상태",
        path: "/admin",
        isAvailable: false,
        status: "개발 예정",
      },
      /*
        **개발 변경 로그**(2026-12-03 사용자 요청). 버전마다 "무엇을 왜 바꿨고 어떻게
        확인했는지" 를 남긴 페이지다. 하위 사이트(부동산 · API 센터)에는 이미 링크가 있는데
        **첫 화면에만 없었다** — 처음 보는 사람이 가장 먼저 궁금해하는 것이 여기 있다.
        로그인 없이 열리고 이 사이트 밖이므로 새 탭으로 연다.
      */
      {
        title: "개발 변경 로그",
        gradient: "linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)",
        icon: "📒",
        description: "버전마다 무엇을 왜 바꿨는지",
        path: "https://claude.ai/artifact/HhEYu2UmxSko5h8uef7hB9",
        isAvailable: true,
        external: true,
      },
    ],
  },
  /*
    **플랫폼을 떠받치는 바깥 시스템**(2026-12-03 사용자 요청). 빌드·배포·클러스터·현장
    데이터처럼 **이 사이트가 아닌 곳**으로 가는 링크다. 위의 서비스 카드와 섞어 두면
    "눌러 보는 서비스" 와 "운영하다 들어가는 도구" 가 구분되지 않는다.

    - `external: true` 는 **새 탭**으로 연다 — 보던 화면을 잃지 않게. 그리고 로그인이 이
      사이트와 별개라 돌아올 때 번거롭다.
    - 주소는 `sj-lab-mapservice`·`sj-lab-openapi-web` 의 "저장소 · 문의" 화면과 **같은 목록**
      이다. 주소가 바뀌면 세 곳을 함께 고칠 것.
  */
  {
    key: "system",
    title: "시스템",
    caption: "빌드 · 배포 · 클러스터 · 현장 데이터",
    accent: "#34d399",
    // 서비스 카드와 **같은 크기면 시스템이 더 커 보인다**(여덟이나 되므로). 작게 줄여
    // 한눈에 "도구 모음" 으로 읽히게 한다.
    compact: true,
    /*
      **순서는 사용자가 정했다**(2026-12-04): GitHub → Jenkins → ArgoCD → 쿠버네티스 →
      QFieldCloud → GeoServer → Eureka → API 게이트웨이.

      코드를 올리는 곳에서 시작해 **빌드 → 배포 → 돌아가는 곳** 으로 흐르고, 현장 데이터와
      지도 서버를 지나 **서비스 등록·입구**로 끝난다. 2026-12-03 에는 상태가 보이는
      게이트웨이를 맨 앞에 두었는데, 지금은 **맨 뒤**다.
    */
    items: [
      {
        title: "GitHub",
        gradient: "linear-gradient(135deg, #334155 0%, #0f172a 100%)",
        icon: "🐙",
        description: "플랫폼 소개 · 저장소 모음",
        path: "https://github.com/stylealist/sj-lab",
        isAvailable: true,
        external: true,
      },
      {
        title: "Jenkins",
        gradient: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
        icon: "🔧",
        description: "빌드 · 배포 파이프라인",
        path: "https://jenkins.sj-lab.co.kr",
        isAvailable: true,
        external: true,
      },
      {
        title: "ArgoCD",
        gradient: "linear-gradient(135deg, #f97316 0%, #c2410c 100%)",
        icon: "🚀",
        description: "배포 상태(GitOps)",
        path: "https://argo.sj-lab.co.kr",
        isAvailable: true,
        external: true,
      },
      {
        title: "쿠버네티스",
        gradient: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
        icon: "☸️",
        description: "클러스터 대시보드",
        path: "https://dashboard.sj-lab.co.kr",
        isAvailable: true,
        external: true,
      },
      {
        title: "QFieldCloud",
        gradient: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
        icon: "📍",
        description: "현장 조사 데이터가 올라가는 곳",
        path: "https://qfield.sj-lab.co.kr",
        isAvailable: true,
        external: true,
      },
      {
        title: "GeoServer",
        gradient: "linear-gradient(135deg, #059669 0%, #065f46 100%)",
        icon: "🗺️",
        description: "지도 배경 레이어 서버",
        path: "https://geoserver.sj-lab.co.kr/geoserver",
        isAvailable: true,
        external: true,
      },
      {
        title: "Eureka",
        gradient: "linear-gradient(135deg, #0891b2 0%, #155e75 100%)",
        icon: "📡",
        description: "마이크로서비스 등록 현황",
        path: "https://eureka.sj-lab.co.kr",
        isAvailable: true,
        external: true,
      },
      /*
        **게이트웨이도 다른 것들과 똑같은 크기의 카드다**(2026-12-03 사용자 요청).

        한때 넓은 띠였는데, 같은 묶음 안에서 **혼자만 폭이 달라** 따로 노는 것처럼 보였다.
        `live: true` 인 카드는 설명 자리에 **지금 상태**를 적고, 누르면 응답 원문을 연다.
        여기 있는 "새로고침" 만 다시 물어본다.
      */
      {
        title: "API 게이트웨이",
        gradient: "linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)",
        icon: "🛰️",
        description: "모든 요청이 지나는 단일 진입점",
        path: GATEWAY_CHECK_PATH,
        isAvailable: true,
        external: true,
        live: true,
      },
    ],
  },
];

// 로컬 개발 시 각 사이트는 이 허브와 다른 포트에서 별도로 뜨기 때문에 상대경로로는 이동할 수
// 없다. 운영은 nginx가 sj-lab.co.kr/map/ 처럼 같은 오리진의 하위 경로로 서빙하므로 상대경로
// 그대로 둔다. sj-lab-mapservice의 getApiUrl()과 같은 패턴.
const LOCAL_FEATURE_PORTS = {
  "/map": "http://localhost:4000",
  "/openapi": "http://localhost:4100",
  "/estate": "http://localhost:4200",
};

function resolveFeaturePath(path) {
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return LOCAL_FEATURE_PORTS[path] || path;
  }
  return path;
}

function App() {
  /*
    **휴대폰에서도 쓸 수 있어야 한다**(2026-12-03). 종전에는 2열 격자가 390px 화면을 넘어
    **오른쪽 카드가 잘려** 보이지 않았다. 폰에서는 한 줄에 하나씩 세운다.
  */
  const isPhone = useIsPhone();
  const [hoveredKey, setHoveredKey] = useState("");

  /*
    **게이트웨이가 지금 살아 있는지 직접 물어본다**(2026-12-03 사용자 요청).

    `"확인 중" → "정상 연결" / "응답 없음"` 세 가지로만 말한다. 화면을 열 때 한 번 묻고,
    카드를 누르면 다시 묻는다(새로고침하지 않고도 다시 볼 수 있게).

    **실패해도 화면은 그대로다.** 게이트웨이가 내려가 있어도 첫 화면은 열려야 한다 —
    카드 한 칸의 글자만 바뀐다.
  */
  const [gatewayState, setGatewayState] = useState({ phase: "checking" });

  const checkGateway = useCallback(() => {
    setGatewayState({ phase: "checking" });
    const startedAt = Date.now();
    // 게이트웨이가 아주 느리거나 막혀 있을 때 "확인 중" 에 영원히 머물지 않게 한다
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = window.setTimeout(() => controller && controller.abort(), 6000);
    fetch(GATEWAY_CHECK_PATH, { signal: controller ? controller.signal : undefined })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("HTTP " + res.status))))
      .then((body) =>
        setGatewayState({
          phase: "up",
          message: (body && body.message) || "API 게이트웨이에 연결되었습니다.",
          elapsed: Date.now() - startedAt,
        })
      )
      .catch(() => setGatewayState({ phase: "down" }))
      .finally(() => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    checkGateway();
  }, [checkGateway]);

  const handleCardClick = (feature) => {
    if (!feature.isAvailable) {
      alert(`${feature.title}은(는) ${feature.status}입니다.\n\n곧 만나보실 수 있습니다!`);
      return;
    }
    /*
      바깥 시스템(빌드·배포·클러스터)은 **새 탭**으로 연다 — 보던 화면을 잃지 않게 하고,
      그쪽은 로그인이 이 사이트와 별개라 돌아올 때 번거롭다.
      `noopener`: 새 탭이 `window.opener` 로 이 창을 건드리지 못하게 막는다.
    */
    if (feature.external) {
      window.open(feature.path, "_blank", "noopener,noreferrer");
      return;
    }
    window.location.href = resolveFeaturePath(feature.path);
  };

  const handleLogout = () => {
    if (window.SjLabAuth) {
      window.SjLabAuth.logout();
    }
  };

  const username = window.SjLabAuth ? window.SjLabAuth.getUsername() : "";

  return (
    <div style={pageStyle}>
      {/*
        **머리말은 화면 위에 붙어 따라온다**(2026-12-04 개편). 종전에는 이름(로그아웃)만
        화면 모서리에 떠 있고 사이트 이름은 본문 안에 있었다 — 아래로 내려가면 **여기가
        어느 사이트인지 알려 주는 것이 하나도 남지 않았다.**
      */}
      <header style={isPhone ? { ...topbarStyle, ...topbarPhoneStyle } : topbarStyle}>
        <div style={isPhone ? { ...topbarInnerStyle, ...topbarInnerPhoneStyle } : topbarInnerStyle}>
          <span style={brandStyle}>
            <span style={brandMarkStyle} aria-hidden="true" />
            <span style={brandTextStyle}>SJ-LAB</span>
          </span>
          <div style={userBoxStyle}>
            {username && (
              <span style={isPhone ? { ...userNameStyle, ...userNamePhoneStyle } : userNameStyle}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={userIconStyle}>
                  <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <strong style={userIdStyle}>{username}</strong>님
              </span>
            )}
            <button style={logoutButtonStyle} onClick={handleLogout} type="button">
              로그아웃
            </button>
          </div>
        </div>
      </header>

      <main style={isPhone ? { ...shellStyle, ...shellPhoneStyle } : shellStyle}>
        {/*
          **머리글은 왼쪽으로 맞춘다**(2026-12-04). 아래 카드가 전부 왼쪽에서 시작하는데
          제목만 가운데에 있으면 **두 개의 다른 화면이 붙어 있는 것처럼** 보인다.
        */}
        <section style={isPhone ? { ...heroStyle, ...heroPhoneStyle } : heroStyle}>
          <p style={heroEyebrowStyle}>Creative Developer &amp; Designer</p>
          <h1 style={isPhone ? { ...heroTitleStyle, ...heroTitlePhoneStyle } : heroTitleStyle}>SJ-LAB</h1>
          <p style={heroLeadStyle}>
            지도 · 부동산 · 공개 API — 직접 만들고 운영하는 서비스를 한곳에서 엽니다.
          </p>
        </section>

        {groups.map((group) => (
          <section key={group.key} style={isPhone ? { ...groupStyle, ...groupPhoneStyle } : groupStyle}>
            {/*
              **묶음 머리말은 한 줄이다** — 작은 색 막대 · 이름 · 한 줄 설명 · 남는 자리를
              채우는 가는 선. 종전에는 묶음마다 폭 전체를 가로지르는 선이 먼저 와서
              **내용보다 선이 먼저 눈에 들어왔다.**
            */}
            <div style={isPhone ? { ...groupHeadStyle, ...groupHeadPhoneStyle } : groupHeadStyle}>
              <span style={{ ...groupBarStyle, background: group.accent }} aria-hidden="true" />
              <h2 style={groupTitleStyle}>{group.title}</h2>
              <p style={groupCaptionStyle}>{group.caption}</p>
              <span style={groupRuleStyle} aria-hidden="true" />
              <span style={groupCountStyle}>{group.items.length}</span>
            </div>

            <div
              style={
                isPhone
                  ? { ...gridStyle, ...gridPhoneStyle }
                  : group.compact
                    ? { ...gridStyle, ...gridCompactStyle }
                    : group.featured
                      ? { ...gridStyle, ...gridFeaturedStyle }
                      : gridStyle
              }
            >
              {group.items.map((feature) => {
                const key = group.key + "/" + feature.title;
                const hovered = hoveredKey === key && feature.isAvailable;
                /*
                  **상태 카드만 `div` 다**(2026-12-03). 안에 "새로고침" 단추가 들어가는데
                  `button` 안의 `button` 은 올바른 구조가 아니고 키보드로도 닿지 않는다.

                  그래도 **누르는 느낌은 다른 카드와 똑같아야 한다**(사용자 지적) — 카드
                  어디를 눌러도 응답 원문이 열린다. `role="link"` 와 `tabIndex` 로 키보드
                  에서도 같게 만든다(Enter·Space).
                */
                const Card = feature.live ? "div" : "button";
                return (
                  <Card
                    key={key}
                    type={feature.live ? undefined : "button"}
                    role={feature.live ? "link" : undefined}
                    tabIndex={feature.live ? 0 : undefined}
                    onKeyDown={
                      feature.live
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              handleCardClick(feature);
                            }
                          }
                        : undefined
                    }
                    style={{
                      ...cardStyle,
                      ...(group.compact ? cardCompactStyle : null),
                      /*
                        큰 카드에는 묶음 색을 **아주 옅게** 깐다 — 색이 짙으면 카드마다 다른
                        색 덩어리가 되어 오히려 산만하다. 폰에서는 카드를 눕히므로 빼지 않고
                        그대로 둔다(세로로 짧아 색이 덜 보인다).
                      */
                      ...(group.featured && !group.compact
                        ? { ...cardFeaturedStyle, backgroundImage: tintFor(group.accent) }
                        : null),
                      ...(isPhone ? cardPhoneStyle : null),
                      ...(feature.isAvailable ? null : disabledCardStyle),
                      ...(hovered ? cardHoverStyle : null),
                    }}
                    onClick={() => handleCardClick(feature)}
                    onMouseEnter={() => setHoveredKey(key)}
                    onMouseLeave={() => setHoveredKey("")}
                    onFocus={() => setHoveredKey(key)}
                    onBlur={() => setHoveredKey("")}
                    aria-disabled={!feature.isAvailable}
                  >
                    <span
                      style={{
                        ...iconTileStyle,
                        ...(group.featured && !isPhone ? iconTileFeaturedStyle : null),
                        ...(group.compact || isPhone ? iconTileSmallStyle : null),
                        backgroundImage: feature.gradient,
                      }}
                    >
                      <span
                        style={
                          group.compact || isPhone
                            ? { ...iconGlyphStyle, ...iconGlyphSmallStyle }
                            : group.featured
                              ? { ...iconGlyphStyle, ...iconGlyphFeaturedStyle }
                              : iconGlyphStyle
                        }
                      >
                        {feature.icon}
                      </span>
                    </span>

                    {/*
                      제목과 설명은 **한 묶음**이어야 한다. 폰에서 카드를 가로로 눕혔더니
                      셋이 나란히 늘어서다 설명만 아래 줄로 떨어져 **빈 자리가 생겼다**
                      (2026-12-03 실제 발생). 묶어 두면 [아이콘][제목 / 설명] 으로 읽힌다.
                    */}
                    <span style={textWrapStyle}>
                      <span
                        style={
                          group.compact
                            ? { ...labelStyle, ...labelCompactStyle }
                            : group.featured && !isPhone
                              ? { ...labelStyle, ...labelFeaturedStyle }
                              : labelStyle
                        }
                      >
                        {feature.title}
                      </span>
                      {feature.live ? (
                        <GatewayStatus state={gatewayState} onRecheck={checkGateway} />
                      ) : (
                        <span style={descriptionStyle}>{feature.description}</span>
                      )}
                    </span>

                    {/*
                      **모서리 표시는 한 자리를 함께 쓴다** — 아직 없는 기능은 "개발 예정"
                      배지, 쓸 수 있는 기능은 화살표다(바깥으로 나가면 ↗, 이 사이트 안이면 →).
                      준비 중은 카드를 덮지 않고 모서리에만 붙인다(2026-12-03) — 종전에는
                      흰 알약이 카드 한가운데를 덮어 **무슨 기능인지 가렸다.**
                    */}
                    <span style={isPhone ? { ...cornerStyle, ...cornerPhoneStyle } : cornerStyle}>
                      {feature.isAvailable ? (
                        <span
                          style={{ ...arrowStyle, ...(hovered ? arrowHoverStyle : null) }}
                          aria-hidden="true"
                        >
                          {feature.external ? "↗" : "→"}
                        </span>
                      ) : (
                        <span style={badgeStyle}>{feature.status}</span>
                      )}
                    </span>
                  </Card>
                );
              })}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

/*
  **게이트웨이가 지금 어떤지 카드 안에서 말한다**(2026-12-03 사용자 요청).

  카드 크기는 같은 묶음의 GitHub·Jenkins 와 **똑같다** — 한때 넓은 띠로 두었는데 혼자만
  폭이 달라 따로 노는 것처럼 보였다. 그래서 설명이 들어갈 자리에 상태를 적는다.

  세 가지만 말한다 — 확인 중 / 정상 연결 / 응답 없음. 색만으로 알리지 않고 **글자로도**
  적는다(색을 구분하기 어려운 사람에게도 같은 뜻이 전해져야 한다). 정상일 때는 **걸린
  시간**을 붙여 "되는 것 같다" 가 아니라 방금 받은 값임을 드러낸다.

  **카드를 누르면 다른 카드와 똑같이 응답 원문이 열린다**(2026-12-03 사용자 요청) — 상태
  카드라고 해서 누르는 느낌이 달라서는 안 된다. 여기 **"새로고침"** 만 따로 다시 물어본다.
  좁은 카드라 서버가 돌려준 긴 문구는 담지 않는다.
*/
function GatewayStatus({ state, onRecheck }) {
  const phase = state.phase;
  const tone =
    phase === "up" ? statusUpStyle : phase === "down" ? statusDownStyle : statusCheckingStyle;
  const label = phase === "up" ? "정상 연결" : phase === "down" ? "응답 없음" : "확인 중…";

  return (
    <span style={statusWrapStyle}>
      <span style={{ ...statusPillStyle, ...tone }}>
        <span style={{ ...statusDotStyle, background: tone.color }} aria-hidden="true" />
        {label}
        {phase === "up" && state.elapsed != null && (
          <span style={statusElapsedStyle}>{state.elapsed}ms</span>
        )}
      </span>
      {/*
        **카드 클릭과 분리한다.** 카드 어디를 눌러도 응답 원문이 열리므로, 막지 않으면
        새로고침을 누를 때 새 탭까지 함께 열린다.
      */}
      <button
        type="button"
        style={refreshButtonStyle}
        onClick={(event) => {
          event.stopPropagation();
          onRecheck();
        }}
        disabled={phase === "checking"}
        title="게이트웨이에 다시 물어봅니다"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20 11A8 8 0 1 0 18.4 16M20 5v6h-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        새로고침
      </button>
    </span>
  );
}

/* ---- 틀 ---- */

/*
  **화면 전체를 쓰는 대신 스크롤되는 쪽을 골랐다**(2026-12-03). 종전에는 `height: 100vh` +
  `overflow: hidden` 이라 내용이 화면보다 커지면 **그냥 잘렸다.**

  **바탕색을 여기서 주지 않는다**(2026-12-03) — `public/index.html` 의 것과 서로 다른
  높이로 끊겨 경계선처럼 보인다.
*/
const pageStyle = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
  boxSizing: "border-box",
};

/*
  **머리말은 붙어서 따라온다.** 뒤가 비치되 글이 겹쳐 읽히지 않게 흐리게 깐다.
  `position: sticky` 라 아래 본문이 밀려나지 않는다.
*/
const topbarStyle = {
  position: "sticky",
  top: 0,
  zIndex: 20,
  background: "rgba(11, 18, 32, 0.72)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
  borderBottom: "1px solid rgba(255,255,255,0.07)",
};

const topbarPhoneStyle = { background: "rgba(11, 18, 32, 0.85)" };

const topbarInnerStyle = {
  maxWidth: "72rem",
  margin: "0 auto",
  padding: "0.85rem 2rem",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "1rem",
  boxSizing: "border-box",
};

const topbarInnerPhoneStyle = { padding: "0.7rem 1rem", gap: "0.6rem" };

const brandStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.55rem",
  minWidth: 0,
};

/* 이름 앞의 작은 표식 — 탭 아이콘과 같은 생각(네 서비스 색을 한 점에 모은 것) */
const brandMarkStyle = {
  width: "20px",
  height: "20px",
  borderRadius: "7px",
  background: "linear-gradient(135deg, #38bdf8 0%, #3b82f6 46%, #7c3aed 100%)",
  boxShadow: "0 4px 14px rgba(59,130,246,0.45)",
  flexShrink: 0,
};

const brandTextStyle = {
  fontFamily: T.display,
  fontSize: "0.95rem",
  fontWeight: 600,
  letterSpacing: "0.16em",
  color: T.text,
  whiteSpace: "nowrap",
};

const shellStyle = {
  width: "100%",
  maxWidth: "72rem",
  margin: "0 auto",
  padding: "3.5rem 2rem 5rem",
  display: "flex",
  flexDirection: "column",
  gap: "3rem",
  boxSizing: "border-box",
};

const shellPhoneStyle = { padding: "2rem 1rem 3rem", gap: "2.25rem" };

/* ---- 머리글 ---- */

const heroStyle = { display: "flex", flexDirection: "column", gap: "0.65rem", maxWidth: "46rem" };

const heroPhoneStyle = { gap: "0.5rem" };

const heroEyebrowStyle = {
  margin: 0,
  fontFamily: T.font,
  fontSize: "0.72rem",
  fontWeight: 500,
  letterSpacing: "0.22em",
  textTransform: "uppercase",
  color: T.faint,
};

const heroTitleStyle = {
  margin: 0,
  fontFamily: T.display,
  fontWeight: 300,
  fontSize: "3.4rem",
  letterSpacing: "0.16em",
  lineHeight: 1.1,
  color: T.text,
  // 자간이 넓어 좁은 화면에서 "SJ-" / "LAB" 으로 쪼개졌다 — 한 줄로 둔다
  whiteSpace: "nowrap",
};

const heroTitlePhoneStyle = { fontSize: "2.1rem", letterSpacing: "0.12em" };

const heroLeadStyle = {
  margin: 0,
  fontFamily: T.font,
  fontSize: "0.98rem",
  fontWeight: 300,
  lineHeight: 1.65,
  color: T.muted,
  wordBreak: "keep-all",
};

/* ---- 묶음 ---- */

const groupStyle = { display: "flex", flexDirection: "column", gap: "1.15rem" };

const groupPhoneStyle = { gap: "0.85rem" };

const groupHeadStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.7rem",
  minWidth: 0,
};

/* 폰: 한 줄 설명이 제목을 밀어내지 않게 줄여 준다 */
const groupHeadPhoneStyle = { gap: "0.5rem" };

const groupBarStyle = { width: "3px", height: "18px", borderRadius: "2px", flexShrink: 0 };

const groupTitleStyle = {
  margin: 0,
  fontFamily: T.font,
  fontSize: "1.02rem",
  fontWeight: 600,
  letterSpacing: "0.04em",
  color: T.text,
  whiteSpace: "nowrap",
};

const groupCaptionStyle = {
  margin: 0,
  fontFamily: T.font,
  fontSize: "0.8rem",
  fontWeight: 300,
  color: T.faint,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  minWidth: 0,
};

/* 남는 자리를 채우는 가는 선 — 묶음이 어디서 시작하는지 눈으로 끊어 준다 */
const groupRuleStyle = {
  flex: 1,
  height: "1px",
  background: "linear-gradient(90deg, rgba(255,255,255,0.12), rgba(255,255,255,0))",
  minWidth: "1rem",
};

const groupCountStyle = {
  fontFamily: T.font,
  fontSize: "0.72rem",
  fontWeight: 500,
  color: T.faint,
  fontVariantNumeric: "tabular-nums",
  flexShrink: 0,
};

/*
  **`auto-fill` 이어야 한다**(`auto-fit` 아님). 카드 수가 그룹마다 다른데(2개·1개·2개·8개)
  `auto-fit` 은 빈 칸을 접어 버려 **카드가 하나뿐인 그룹에서 카드가 폭 전체로 늘어난다** —
  포트폴리오 카드와 크기가 달라져 같은 종류로 읽히지 않는다(2026-12-03 실제 발생).
  `auto-fill` 은 빈 칸을 그대로 두어 모든 그룹의 카드가 같은 크기다.
*/
const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(20rem, 1fr))",
  gap: "1rem",
};

/* 폰: 한 줄에 하나. 종전 2열 격자는 390px 화면에서 오른쪽 카드가 잘렸다. */
const gridPhoneStyle = { gridTemplateColumns: "1fr", gap: "0.7rem" };

/* 시스템 묶음: 작은 카드라 한 줄에 네 개가 선다(여덟 개가 두 줄로 딱 떨어진다) */
const gridCompactStyle = {
  gridTemplateColumns: "repeat(auto-fill, minmax(15.5rem, 1fr))",
  gap: "0.7rem",
};

/* 포트폴리오: 한 줄에 두 개 — 카드 둘이 **빈 칸 없이** 한 줄을 채운다 */
const gridFeaturedStyle = {
  gridTemplateColumns: "repeat(auto-fill, minmax(26rem, 1fr))",
  gap: "1.1rem",
};

/*
  묶음 색을 아주 옅게 깐 무늬. 8자리 16진수(`#RRGGBBAA`)로 투명도를 붙인다 —
  `accent` 가 7자리 16진수라 그대로 이어 붙이면 된다.
*/
function tintFor(accent) {
  return "linear-gradient(145deg, " + accent + "22 0%, rgba(255,255,255,0) 62%)";
}

/* ---- 카드 ---- */

const cardStyle = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  /*
    **아이콘은 위, 글은 아래에 붙인다**(`space-between` + 최소 높이).
    그냥 쌓아 두면 카드가 **납작하고 넓어** 오른쪽이 텅 빈 것처럼 보였다(2026-12-04 실측
    113px). 위아래로 벌려 두면 같은 내용이라도 짜임새가 생긴다. 폰·시스템 카드는 가로로
    눕히므로 이 값을 덮어쓴다.
  */
  justifyContent: "space-between",
  minHeight: "9.5rem",
  gap: "1rem",
  padding: "1.4rem 1.4rem 1.5rem",
  borderRadius: "1.1rem",
  /*
    **`background` 가 아니라 `backgroundColor` 다.** 큰 카드에 옅은 무늬(`backgroundImage`)를
    덧씌우는데, 뒤에 오는 `background` 한 줄이 그 무늬를 **지워 버린다**(줄임 속성이라).
    마우스를 올렸을 때 색만 바뀌어야 하므로 양쪽 다 색 속성만 쓴다.
  */
  backgroundColor: T.surface,
  border: "1px solid " + T.line,
  cursor: "pointer",
  transition:
    "transform 0.22s cubic-bezier(0.4,0,0.2,1), background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease",
  // 단추로 쓰므로(키보드로 닿게) 브라우저 기본 모양을 지운다
  font: "inherit",
  color: "inherit",
  textAlign: "left",
  width: "100%",
  boxSizing: "border-box",
};

/* 시스템 묶음의 작은 카드 — 아이콘을 왼쪽에 두고 글을 오른쪽에 세운다(세로 길이를 줄인다) */
const cardCompactStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "flex-start",
  minHeight: 0,
  gap: "0.75rem",
  padding: "0.85rem 2.2rem 0.85rem 0.9rem",
  borderRadius: "0.85rem",
};

/*
  폰: 아이콘을 왼쪽에 두고 글을 오른쪽에 세워 한 줄로 읽히게 한다(세로 길이를 줄인다).
  오른쪽 여백을 넉넉히 두는 것은 **"개발 예정" 배지가 제목을 덮지 않게** 하기 위해서다.
*/
const cardPhoneStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "flex-start",
  minHeight: 0,
  gap: "0.8rem",
  padding: "0.9rem 4.6rem 0.9rem 0.95rem",
  borderRadius: "0.9rem",
};

const cardHoverStyle = {
  backgroundColor: T.surfaceHover,
  borderColor: T.lineHover,
  transform: "translateY(-3px)",
  boxShadow: "0 18px 34px rgba(2, 8, 20, 0.45)",
};

/* 포트폴리오 카드 — 더 크고, 묶음 색이 옅게 깔린다 */
const cardFeaturedStyle = {
  minHeight: "11.5rem",
  padding: "1.6rem 1.6rem 1.7rem",
  borderRadius: "1.25rem",
};

const iconTileFeaturedStyle = { width: "52px", height: "52px", borderRadius: "0.95rem" };

const iconGlyphFeaturedStyle = { fontSize: "1.55rem" };

const labelFeaturedStyle = { fontSize: "1.2rem" };

const disabledCardStyle = { opacity: 0.5, cursor: "not-allowed" };

/*
  **아이콘은 둥근 네모다**(2026-12-04 개편). 종전에는 60px 원이라 카드마다 커다란 색 덩어리가
  먼저 보였다 — 읽어야 하는 것은 이름인데 그림이 더 컸다.
*/
const iconTileStyle = {
  width: "44px",
  height: "44px",
  borderRadius: "0.8rem",
  display: "inline-flex",
  justifyContent: "center",
  alignItems: "center",
  boxShadow: "0 8px 20px rgba(2, 8, 20, 0.35)",
  flexShrink: 0,
};

const iconTileSmallStyle = { width: "36px", height: "36px", borderRadius: "0.65rem" };

const iconGlyphStyle = { fontSize: "1.3rem", lineHeight: 1 };

const iconGlyphSmallStyle = { fontSize: "1.05rem" };

const textWrapStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.3rem",
  minWidth: 0,
};

const labelStyle = {
  fontFamily: T.font,
  fontSize: "1.02rem",
  fontWeight: 600,
  letterSpacing: "0.01em",
  lineHeight: 1.3,
  color: T.text,
};

const labelCompactStyle = { fontSize: "0.9rem" };

const descriptionStyle = {
  fontFamily: T.font,
  fontSize: "0.82rem",
  fontWeight: 300,
  lineHeight: 1.5,
  color: T.muted,
  // 좁은 화면에서 "실행" 이 "실 / 행" 으로 쪼개졌다 — 한글은 단어 단위로 끊는다
  wordBreak: "keep-all",
};

/* 모서리 — 화살표(쓸 수 있음)와 "개발 예정" 배지가 같은 자리를 쓴다 */
const cornerStyle = {
  position: "absolute",
  top: "1.1rem",
  right: "1.1rem",
  display: "inline-flex",
  alignItems: "center",
};

const cornerPhoneStyle = { top: "0.8rem", right: "0.9rem" };

const arrowStyle = {
  fontSize: "0.95rem",
  lineHeight: 1,
  color: T.faint,
  transition: "color 0.2s ease, transform 0.2s ease",
};

const arrowHoverStyle = { color: T.text, transform: "translate(2px, -2px)" };

const badgeStyle = {
  padding: "0.15rem 0.5rem",
  borderRadius: "999px",
  background: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.2)",
  color: "rgba(255,255,255,0.82)",
  fontFamily: T.font,
  fontSize: "0.68rem",
  fontWeight: 500,
  letterSpacing: "0.04em",
  whiteSpace: "nowrap",
};

/* ---- 접속자 ---- */

const userBoxStyle = { display: "flex", alignItems: "center", gap: "0.7rem", minWidth: 0 };

const userNameStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.35rem",
  fontFamily: T.font,
  fontSize: "0.84rem",
  fontWeight: 400,
  color: T.muted,
  whiteSpace: "nowrap",
  minWidth: 0,
};

const userNamePhoneStyle = { fontSize: "0.78rem" };

const userIconStyle = { flexShrink: 0, color: T.faint };

const userIdStyle = {
  fontWeight: 600,
  color: T.text,
  maxWidth: "7.5rem",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const logoutButtonStyle = {
  padding: "0.4rem 0.85rem",
  borderRadius: "999px",
  border: "1px solid " + T.line,
  background: "rgba(255,255,255,0.06)",
  color: T.muted,
  fontFamily: T.font,
  fontSize: "0.78rem",
  fontWeight: 500,
  letterSpacing: "0.03em",
  cursor: "pointer",
  whiteSpace: "nowrap",
  flexShrink: 0,
};

/* ---- 게이트웨이 상태 ---- */

/* 카드 안에서 상태 배지와 새로고침을 세로로 쌓는다(설명 한 줄이 들어가던 자리다) */
const statusWrapStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.3rem",
};

const statusPillStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  padding: "0.14rem 0.5rem",
  borderRadius: "999px",
  fontFamily: T.font,
  fontSize: "0.72rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

/* 색은 거들 뿐이고 뜻은 글자가 지닌다 */
const statusUpStyle = {
  color: "#6ee7b7",
  background: "rgba(16, 185, 129, 0.16)",
  border: "1px solid rgba(110, 231, 183, 0.35)",
};

const statusDownStyle = {
  color: "#fca5a5",
  background: "rgba(239, 68, 68, 0.16)",
  border: "1px solid rgba(252, 165, 165, 0.35)",
};

const statusCheckingStyle = {
  color: "rgba(226, 232, 240, 0.8)",
  background: "rgba(148, 178, 232, 0.14)",
  border: "1px solid rgba(148, 178, 232, 0.28)",
};

const statusDotStyle = { width: "6px", height: "6px", borderRadius: "50%", flexShrink: 0 };

const statusElapsedStyle = { fontWeight: 400, opacity: 0.8, fontVariantNumeric: "tabular-nums" };

const refreshButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.25rem",
  padding: "0.1rem 0.45rem",
  borderRadius: "999px",
  border: "1px solid " + T.line,
  background: "rgba(255,255,255,0.06)",
  color: T.muted,
  fontFamily: T.font,
  fontSize: "0.68rem",
  fontWeight: 500,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

export default App;
