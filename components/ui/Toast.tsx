"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const subscribeNothing = () => () => {};

interface ToastProps {
  message: string;
  visible: boolean;
  /**
   * 토스트는 가장 아래 고정 UI보다 20px 위에 뜬다.
   * - default: 하단 탭이나 하단 고정 버튼 하나 위 (기존 모든 화면)
   * - above-action-bar: 모바일에서 하단 탭 위에 고정 버튼 줄이 하나 더 있는 화면 (네 픽 게시판).
   *   하단 탭 76px + 버튼 줄 77px + 20px. 웹(768px 이상)은 버튼 줄이 왼쪽 패널 안에 있고 토스트는 화면 가운데라 기본 위치와 같다.
   */
  position?: "default" | "above-action-bar";
}

/**
 * 화면 아래 가운데 안내. body에 띄워서, 부른 화면이 들어 있는 영역의 쌓임 순서와 상관없이 늘 맨 앞에 보인다
 * (웹 왼쪽 패널 안에서 띄워도 지도 위 가게 카드 뒤로 숨지 않는다). 서버 렌더링과 첫 렌더링에서는 그리지 않는다.
 */
export default function Toast({ message, visible, position = "default" }: ToastProps) {
  // 브라우저에서만 true (서버 렌더링과 hydration 중에는 false라 HTML이 어긋나지 않는다)
  const isClient = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const isRaised = position === "above-action-bar";

  if (!isClient) return null;

  return createPortal(
    <div
      aria-live="polite"
      role="status"
      className={`pointer-events-none fixed left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 break-keep rounded-[14px] bg-text-primary px-[22px] py-[14px] text-center text-[14px] font-semibold text-white shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-all duration-300 ${
        isRaised
          ? "bottom-[calc(173px+env(safe-area-inset-bottom))] md:bottom-[calc(6rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(6rem+env(safe-area-inset-bottom))]"
      } ${visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
    >
      {message}
    </div>,
    document.body
  );
}
