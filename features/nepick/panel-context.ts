"use client";

import { createContext, useContext } from "react";

/** 웹에서 네 픽 화면이 지도 옆 사이드바 안에 그려지는지. 홈·내 픽과 같은 패널 머리말을 쓰려고 확인한다 */
export const NepickPanelContext = createContext(false);

export function useIsNepickPanel() {
  return useContext(NepickPanelContext);
}
