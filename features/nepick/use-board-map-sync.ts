"use client";

import { useCallback, useEffect } from "react";
import { focusBoardStoreOnMap, onBoardPinClick, publishBoardPins } from "./board-map-events";
import type { NepickBoardDetail } from "./types";

/** 가게 카드 요소 id. 지도에서 핀을 누르면 이 카드로 스크롤한다 */
export function boardStoreElementId(storeId: number) {
  return `nepick-board-store-${storeId}`;
}

/**
 * 웹(사이드바 패널)에서 게시판 가게를 오른쪽 지도 핀과 맞춘다. 모바일은 지도가 없어 아무것도 하지 않는다.
 * 반환값: 카드를 눌렀을 때 지도를 그 가게로 옮기는 함수 (모바일은 undefined)
 */
export function useBoardMapSync(isPanel: boolean, data: NepickBoardDetail | null | undefined) {
  useEffect(() => {
    if (!isPanel || !data) return;
    const locations = new Map((data.storeLocations ?? []).map((location) => [location.store_id, location]));
    const pins = data.stores.flatMap((store, index) => {
      const location = locations.get(store.store_id);
      return location ? [{ storeId: store.store_id, name: store.name, rank: index + 1, lat: location.lat, lng: location.lng }] : [];
    });
    publishBoardPins(pins);
  }, [data, isPanel]);

  // 게시판을 떠나면 지도를 원래 핀으로 돌린다
  useEffect(() => {
    if (!isPanel) return;
    return () => publishBoardPins(null);
  }, [isPanel]);

  useEffect(() => {
    if (!isPanel) return;
    return onBoardPinClick((storeId) => {
      document.getElementById(boardStoreElementId(storeId))?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, [isPanel]);

  const focusStore = useCallback((storeId: number) => focusBoardStoreOnMap(storeId), []);
  return isPanel ? focusStore : undefined;
}
