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
  **카드를 성격별로 묶는다**(2026-12-03 사용자 요청).

  종전에는 네 카드가 한 격자에 나란히 있어, 보여 주려고 만든 서비스(포트폴리오)와 개발자가
  가져다 쓰는 API, 아직 없는 관리 화면이 **같은 무게로** 보였다. 처음 보는 사람은 무엇부터
  눌러야 할지 알 수 없다.

  그래서 `groups` 배열 하나가 전체 화면을 만든다 — 그룹을 더하거나 카드를 옮기려면 이 배열만
  고치면 된다(종전의 `features` 배열이 하던 역할을 그대로 이어받았다).

  각 카드: `title`, `gradient`, `icon`, `description`, `path`, `isAvailable`, `status`(비활성 배지).
*/
const groups = [
  {
    key: "portfolio",
    title: "포트폴리오",
    caption: "직접 만들어 운영 중인 서비스",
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
    // 서비스 카드와 **같은 크기면 시스템이 더 커 보인다**(일곱이나 되므로). 작게 줄여
    // 한눈에 "도구 모음" 으로 읽히게 한다.
    compact: true,
    items: [
      /*
        **게이트웨이도 다른 것들과 똑같은 크기의 카드다**(2026-12-03 사용자 요청).

        한때 넓은 띠였는데, 같은 묶음 안에서 **혼자만 폭이 달라** 따로 노는 것처럼 보였다.
        `live: true` 인 카드는 설명 자리에 **지금 상태**를 적고, 누르면 새 탭이 아니라
        **다시 확인**한다 — 가는 곳이 아니라 읽는 값이기 때문이다.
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
        title: "Eureka",
        gradient: "linear-gradient(135deg, #0891b2 0%, #155e75 100%)",
        icon: "📡",
        description: "마이크로서비스 등록 현황",
        path: "https://eureka.sj-lab.co.kr",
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
    <div style={isPhone ? { ...outerStyle, ...outerPhoneStyle } : outerStyle}>
      <div style={isPhone ? { ...userBoxStyle, ...userBoxPhoneStyle } : userBoxStyle}>
        {username && (
          <span style={userNameStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={userIconStyle}>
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

      <div style={isPhone ? { ...containerStyle, ...containerPhoneStyle } : containerStyle}>
        <div style={isPhone ? { ...headerStyle, ...headerPhoneStyle } : headerStyle}>
          <h1 style={isPhone ? { ...titleStyle, ...titlePhoneStyle } : titleStyle}>
            <span style={titleGradient}>SJ-LAB</span>
          </h1>
          <p style={subtitleStyle}>Creative Developer &amp; Designer</p>
        </div>


        {groups.map((group) => (
          <section key={group.key} style={isPhone ? { ...groupStyle, ...groupPhoneStyle } : groupStyle}>
            <div style={groupHeadStyle}>
              <h2 style={groupTitleStyle}>{group.title}</h2>
              <p style={groupCaptionStyle}>{group.caption}</p>
            </div>
            <div
              style={
                isPhone
                  ? { ...gridStyle, ...gridPhoneStyle }
                  : group.compact
                    ? { ...gridStyle, ...gridCompactStyle }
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
                    <div
                      style={{
                        ...iconContainerStyle,
                        ...(group.compact ? iconCompactStyle : null),
                        background: feature.gradient,
                      }}
                    >
                      <span style={group.compact ? { ...iconStyle, ...iconGlyphCompactStyle } : iconStyle}>
                        {feature.icon}
                      </span>
                    </div>
                    {/*
                      제목과 설명은 **한 묶음**이어야 한다. 폰에서 카드를 가로로 눕혔더니
                      셋이 나란히 늘어서다 설명만 아래 줄로 떨어져 **빈 자리가 생겼다**
                      (2026-12-03 실제 발생). 묶어 두면 [아이콘][제목 / 설명] 으로 읽힌다.
                    */}
                    <span
                      style={
                        isPhone || group.compact
                          ? { ...textWrapStyle, ...textWrapPhoneStyle }
                          : textWrapStyle
                      }
                    >
                      <span style={labelStyle}>{feature.title}</span>
                      {feature.live ? (
                        <GatewayStatus state={gatewayState} onRecheck={checkGateway} />
                      ) : (
                        <span style={descriptionStyle}>{feature.description}</span>
                      )}
                    </span>
                    {!feature.isAvailable && <span style={badgeStyle}>{feature.status}</span>}

                  </Card>
                );
              })}
            </div>
          </section>
        ))}
      </div>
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
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

/*
  **화면 전체를 쓰는 대신 스크롤되는 쪽을 골랐다**(2026-12-03). 종전에는 `height: 100vh` +
  `overflow: hidden` 이라 내용이 화면보다 커지면 **그냥 잘렸다.** 그룹이 셋이 되면서 큰
  화면에서도 아슬아슬해졌고, 폰에서는 확실히 잘린다.
*/
const outerStyle = {
  position: "relative",
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "flex-start",
  /*
    **바탕색은 `public/index.html` 의 `body` 가 깐다.** 여기서도 같은 그라데이션을 주면
    내용이 한 화면보다 길어질 때 **두 그라데이션이 서로 다른 높이로 끊겨 경계선처럼
    보인다**(2026-12-03 실제 발생). 바탕은 한 곳에서만 깐다.
  */
  padding: "5rem 2rem 3rem",
  boxSizing: "border-box",
};

const outerPhoneStyle = { padding: "4.2rem 0.9rem 2rem" };

const containerStyle = {
  background: "rgba(255, 255, 255, 0.08)",
  backdropFilter: "blur(30px)",
  borderRadius: "2.5rem",
  boxShadow: "0 25px 50px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)",
  padding: "3rem 3.5rem 3.5rem",
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  gap: "2.5rem",
  border: "1px solid rgba(255,255,255,0.1)",
  width: "100%",
  maxWidth: "62rem",
  boxSizing: "border-box",
};

const containerPhoneStyle = {
  borderRadius: "1.5rem",
  padding: "1.75rem 1.1rem 2rem",
  gap: "1.75rem",
};

const headerStyle = { textAlign: "center" };

const headerPhoneStyle = { textAlign: "left" };

const titleStyle = {
  fontWeight: 200,
  fontSize: "3.5rem",
  margin: "0 0 0.75rem",
  letterSpacing: "0.25em",
  color: "#ffffff",
  textShadow: "0 2px 10px rgba(0,0,0,0.1)",
  fontFamily: "'Poppins', 'Helvetica Neue', Arial, sans-serif",
  lineHeight: 1.2,
  // 자간이 넓어 좁은 화면에서 "SJ-" / "LAB" 으로 쪼개졌다 — 한 줄로 둔다
  whiteSpace: "nowrap",
};

const titlePhoneStyle = { fontSize: "2.1rem", letterSpacing: "0.18em" };

const titleGradient = {
  background: "linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
};

const subtitleStyle = {
  fontSize: "0.95rem",
  fontWeight: 300,
  color: "rgba(255, 255, 255, 0.7)",
  letterSpacing: "0.15em",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  margin: 0,
};

/* 그룹 — 머리말(이름 + 한 줄 설명) + 카드 격자 */
const groupStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "1.1rem",
  paddingTop: "1.5rem",
  borderTop: "1px solid rgba(255,255,255,0.12)",
};

const groupPhoneStyle = { paddingTop: "1.1rem", gap: "0.85rem" };

const groupHeadStyle = { display: "flex", flexDirection: "column", gap: "0.2rem" };

const groupTitleStyle = {
  margin: 0,
  fontSize: "1.05rem",
  fontWeight: 600,
  letterSpacing: "0.12em",
  color: "#ffffff",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
};

const groupCaptionStyle = {
  margin: 0,
  fontSize: "0.82rem",
  fontWeight: 300,
  color: "rgba(255,255,255,0.55)",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
};

/*
  **`auto-fill` 이어야 한다**(`auto-fit` 아님). 카드 수가 그룹마다 다른데(3개·1개·1개)
  `auto-fit` 은 빈 칸을 접어 버려 **카드가 하나뿐인 그룹에서 카드가 폭 전체로 늘어난다** —
  포트폴리오 카드와 크기가 달라져 같은 종류로 읽히지 않는다(2026-12-03 실제 발생).
  `auto-fill` 은 빈 칸을 그대로 두어 모든 그룹의 카드가 같은 크기다.
*/
const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
  gap: "1.25rem",
};

/* 폰: 한 줄에 하나. 종전 2열 격자는 390px 화면에서 오른쪽 카드가 잘렸다. */
const gridPhoneStyle = { gridTemplateColumns: "1fr", gap: "0.8rem" };

/* 시스템 그룹: 작은 카드라 한 줄에 더 많이 선다 */
const gridCompactStyle = { gridTemplateColumns: "repeat(auto-fill, minmax(11.5rem, 1fr))", gap: "0.75rem" };

const cardStyle = {
  background: "rgba(255, 255, 255, 0.08)",
  borderRadius: "1.25rem",
  boxShadow: "0 15px 40px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.1)",
  padding: "1.75rem 1.5rem",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.5rem",
  transition: "transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), background 0.25s ease, border-color 0.25s ease",
  cursor: "pointer",
  border: "1px solid rgba(255,255,255,0.1)",
  position: "relative",
  // 단추로 바꿨으므로(키보드로 닿게) 브라우저 기본 모양을 지운다
  font: "inherit",
  color: "inherit",
  textAlign: "center",
  width: "100%",
  boxSizing: "border-box",
};

/*
  폰: 아이콘을 왼쪽에 두고 글을 오른쪽에 세워 한 줄로 읽히게 한다(세로 길이를 줄인다).
  오른쪽 여백을 넉넉히 두는 것은 **"준비 중" 배지가 제목을 덮지 않게** 하기 위해서다.
*/
const cardPhoneStyle = {
  flexDirection: "row",
  alignItems: "center",
  textAlign: "left",
  gap: "0.9rem",
  padding: "0.9rem 4.5rem 0.9rem 1.1rem",
};

const textWrapStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.3rem",
  minWidth: 0,
};

const textWrapPhoneStyle = { alignItems: "flex-start", gap: "0.15rem" };

/* 시스템 그룹의 작은 카드 — 아이콘을 왼쪽에 두고 글을 오른쪽에 세운다(세로 길이를 줄인다) */
const cardCompactStyle = {
  flexDirection: "row",
  alignItems: "center",
  textAlign: "left",
  gap: "0.7rem",
  padding: "0.8rem 0.9rem",
  borderRadius: "1rem",
};

const iconCompactStyle = { width: "40px", height: "40px" };

const iconGlyphCompactStyle = { fontSize: "1.25rem" };
const cardHoverStyle = {
  background: "rgba(255, 255, 255, 0.14)",
  border: "1px solid rgba(255,255,255,0.28)",
  transform: "translateY(-3px)",
};

const disabledCardStyle = { opacity: 0.55, cursor: "not-allowed" };

const iconContainerStyle = {
  width: "60px",
  height: "60px",
  borderRadius: "50%",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  boxShadow: "0 12px 30px rgba(0,0,0,0.2)",
  flexShrink: 0,
};

const iconStyle = {
  fontSize: "1.9rem",
  filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.2))",
  lineHeight: 1,
};

const labelStyle = {
  fontSize: "1.02rem",
  fontWeight: 500,
  color: "#ffffff",
  letterSpacing: "0.04em",
  textShadow: "0 2px 8px rgba(0,0,0,0.15)",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  lineHeight: 1.3,
};

const descriptionStyle = {
  fontSize: "0.82rem",
  fontWeight: 300,
  color: "rgba(255, 255, 255, 0.6)",
  letterSpacing: "0.02em",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  lineHeight: 1.4,
  // 좁은 화면에서 "실행" 이 "실 / 행" 으로 쪼개졌다 — 한글은 단어 단위로 끊는다
  wordBreak: "keep-all",
};

/*
  **준비 중은 카드를 덮지 않고 배지로 붙인다**(2026-12-03). 종전에는 흰 알약이 카드 한가운데를
  덮어 **무슨 기능인지 가렸다** — 아직 없다는 사실보다 무엇이 생길지가 더 중요한 정보다.
*/
const badgeStyle = {
  position: "absolute",
  top: "0.7rem",
  right: "0.7rem",
  padding: "0.15rem 0.5rem",
  borderRadius: "999px",
  background: "rgba(255,255,255,0.16)",
  border: "1px solid rgba(255,255,255,0.22)",
  color: "rgba(255,255,255,0.85)",
  fontSize: "0.68rem",
  fontWeight: 500,
  letterSpacing: "0.06em",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  whiteSpace: "nowrap",
};

const userBoxStyle = {
  position: "absolute",
  top: "1.5rem",
  right: "1.5rem",
  display: "flex",
  alignItems: "center",
  gap: "0.75rem",
  zIndex: 10,
};

const userBoxPhoneStyle = { top: "1rem", right: "0.9rem", gap: "0.5rem" };

// "👤 아이디님" 형태의 로그인 사용자 표시
const userNameStyle = {
  display: "flex",
  alignItems: "center",
  gap: "0.35rem",
  color: "rgba(255,255,255,0.7)",
  fontSize: "0.85rem",
  fontWeight: 400,
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  whiteSpace: "nowrap",
};

const userIconStyle = { flexShrink: 0, color: "rgba(255,255,255,0.75)" };

const userIdStyle = {
  fontWeight: 600,
  color: "#ffffff",
  maxWidth: "120px",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const logoutButtonStyle = {
  padding: "0.45rem 0.9rem",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.2)",
  background: "rgba(255,255,255,0.08)",
  color: "rgba(255,255,255,0.8)",
  fontSize: "0.8rem",
  fontWeight: 500,
  letterSpacing: "0.05em",
  cursor: "pointer",
  whiteSpace: "nowrap",
  flexShrink: 0,
};


/* ---- 게이트웨이 상태 ---- */

/* 카드 안에서 상태 배지와 원문 링크를 세로로 쌓는다(설명 한 줄이 들어가던 자리다) */
const statusWrapStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.25rem",
};




const statusPillStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35rem",
  padding: "0.14rem 0.55rem",
  borderRadius: "999px",
  fontSize: "0.72rem",
  fontWeight: 600,
  letterSpacing: "0.02em",
  fontFamily: "'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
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

const statusDotStyle = { width: "7px", height: "7px", borderRadius: "50%", flexShrink: 0 };

const statusElapsedStyle = { fontWeight: 400, opacity: 0.8, fontVariantNumeric: "tabular-nums" };


const refreshButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.25rem",
  padding: "0.12rem 0.45rem",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.2)",
  background: "rgba(255,255,255,0.08)",
  color: "rgba(255,255,255,0.78)",
  fontSize: "0.68rem",
  fontWeight: 500,
  cursor: "pointer",
  whiteSpace: "nowrap",
  fontFamily: "inherit",
};

export default App;
