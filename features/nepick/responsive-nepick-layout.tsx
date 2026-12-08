"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import BottomNav from "@/components/layout/BottomNav";
import Spinner from "@/components/ui/Spinner";
import MapView from "@/features/home/MapView";
import { NepickPanelContext } from "./panel-context";

interface ResponsiveNepickLayoutProps {
  children: ReactNode;
}

type LayoutMode = "pending" | "mobile" | "web";

/**
 * 네 픽 화면의 공통 틀. 모바일은 화면 전체 + 하단 탭, 웹(768px 이상)은 홈·내 픽처럼 지도 옆 사이드바 안에 그린다.
 * 게시판 목록과 게시판 사이를 오가도 이 틀이 유지되어 지도를 다시 불러오지 않는다.
 *
 * 화면(children)은 모드와 상관없이 React 트리의 같은 자리에 두고, 웹에서는 그 DOM만 사이드바 자리로 옮긴다.
 * - 768px을 넘나들어도 다시 마운트되지 않아 입력 중인 댓글·추천 이유, 펼친 목록이 유지된다
 * - 서버 HTML에도 모바일 화면이 그대로 들어간다 (웹은 사이드바로 옮기기 전까지 가리고 스피너를 보인다)
 */
export default function ResponsiveNepickLayout({ children }: ResponsiveNepickLayoutProps) {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("pending");
  const [panelSlot, setPanelSlot] = useState<HTMLDivElement | null>(null);
  const homeRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const updateLayout = () => setLayoutMode(media.matches ? "web" : "mobile");

    updateLayout();
    media.addEventListener("change", updateLayout);
    return () => media.removeEventListener("change", updateLayout);
  }, []);

  // 화면 DOM을 웹이면 사이드바 자리로, 아니면 원래 자리로 옮긴다. 그리기 전에 옮겨 깜빡이지 않게 한다
  useLayoutEffect(() => {
    const content = contentRef.current;
    const target = layoutMode === "web" && panelSlot ? panelSlot : homeRef.current;
    if (content && target && content.parentNode !== target) target.appendChild(content);
  }, [layoutMode, panelSlot]);

  const isWeb = layoutMode === "web";
  // 웹인데 아직 사이드바로 옮기지 못했을 때(확인 전·지도 준비 전)는 화면을 가린다
  const homeClassName = isWeb ? "hidden" : layoutMode === "pending" ? "contents md:hidden" : "contents";

  return (
    <>
      {isWeb && (
        <div className="flex min-h-0 flex-1 flex-col">
          <MapView initialPanel="nepick" onPanelSlotChange={setPanelSlot} />
        </div>
      )}
      {layoutMode === "pending" && (
        <div className="hidden min-h-0 flex-1 items-center justify-center md:flex">
          <Spinner size={28} />
        </div>
      )}
      <div ref={homeRef} className={homeClassName}>
        <NepickPanelContext.Provider value={isWeb}>
          <div ref={contentRef} className="contents">
            {children}
          </div>
        </NepickPanelContext.Provider>
      </div>
      {!isWeb && <BottomNav />}
    </>
  );
}
