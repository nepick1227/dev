"use client";

import { useEffect, useState, type ReactNode } from "react";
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
 */
export default function ResponsiveNepickLayout({ children }: ResponsiveNepickLayoutProps) {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("pending");

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const updateLayout = () => setLayoutMode(media.matches ? "web" : "mobile");

    updateLayout();
    media.addEventListener("change", updateLayout);
    return () => media.removeEventListener("change", updateLayout);
  }, []);

  if (layoutMode === "pending") {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Spinner size={28} />
      </div>
    );
  }

  if (layoutMode === "web") {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MapView
          initialPanel="nepick"
          panelContent={<NepickPanelContext.Provider value>{children}</NepickPanelContext.Provider>}
        />
      </div>
    );
  }

  return (
    <>
      {children}
      <BottomNav />
    </>
  );
}
