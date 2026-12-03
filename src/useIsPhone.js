import { useEffect, useState } from "react";

/*
  **휴대폰 폭인지**(2026-12-03).

  이 화면은 CSS 파일 없이 **인라인 스타일만** 쓰므로 미디어 쿼리를 적을 자리가 없다.
  그래서 `matchMedia` 로 직접 보고, 값이 바뀌면 다시 그린다.

  **기준은 760px이다** — sj-lab 프론트 전체가 같은 값을 쓴다(부동산·API 센터).
  한 곳만 다르게 두면 "어디서는 폰 모양인데 어디서는 아니다" 가 되어 설명할 수 없다.

  서버에서 그릴 때(window 없음)를 대비해 기본값은 **데스크톱**이다 — 좁은 쪽을 기본으로
  두면 큰 화면에서 잠깐 좁은 모양이 비친다.
*/
export const PHONE_MAX_WIDTH = 760;

const query = `(max-width: ${PHONE_MAX_WIDTH}px)`;

function read() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(query).matches;
}

/**
 * 지금 한 번만 보고 싶을 때(첫 상태값 등). 다시 그리지 않으므로 <b>초기값에만</b> 쓴다.
 */
export function readIsPhoneOnce() {
  return read();
}

export default function useIsPhone() {
  const [isPhone, setIsPhone] = useState(read);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mq = window.matchMedia(query);
    const onChange = (event) => setIsPhone(event.matches);
    // 사파리 14 이하는 addEventListener 가 없다 — 둘 다 받아 둔다
    if (mq.addEventListener) {
      mq.addEventListener("change", onChange);
    } else {
      mq.addListener(onChange);
    }
    setIsPhone(mq.matches);
    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener("change", onChange);
      } else {
        mq.removeListener(onChange);
      }
    };
  }, []);

  return isPhone;
}
