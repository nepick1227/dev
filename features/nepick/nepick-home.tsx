"use client";

import Header from "@/components/layout/Header";
import BoardList from "./board-list";
import { useIsNepickPanel } from "./panel-context";
import NepickPanelHeader from "./panel-header";

const INTRO = "음식마다 당신의 최고의 한 곳을 알려 주세요. 게시판마다 한 곳만 추천할 수 있어요.";

/** 네 픽 첫 화면 (게시판 목록). 웹 사이드바 안이면 홈·내 픽 패널과 같은 머리말을 쓴다 */
export default function NepickHome() {
  const isPanel = useIsNepickPanel();

  if (isPanel) {
    return (
      <>
        <NepickPanelHeader label="음식별 최고의 한 곳" title="네 픽" />
        <div className="ranking-scrollbar min-h-0 flex-1 overflow-y-auto">
          <div className="px-[22px] pb-6">
            <p className="pb-4 pt-2 text-[13px] leading-normal text-text-secondary">{INTRO}</p>
            <BoardList />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header title="네 픽" size="large" />
      <div className="hide-scrollbar min-h-0 flex-1 overflow-y-auto bg-surface md:bg-bg">
        <div className="app-content-readable px-5 pb-6 md:px-6">
          <p className="pb-4 pt-4 text-[14px] md:pt-1 leading-normal text-text-secondary">{INTRO}</p>
          <BoardList />
        </div>
      </div>
    </>
  );
}
