import type { Store } from "@/types/database";

/** 웹 사이드바 화면이 오른쪽 지도에 가게 하나를 띄울 때 보내는 이벤트 (MapView가 받는다) */
export const FOCUS_STORE_EVENT = "nepick:focus-store";

export function focusStoreOnMap(store: Store) {
  window.dispatchEvent(new CustomEvent<Store>(FOCUS_STORE_EVENT, { detail: store }));
}

/**
 * 웹 내 픽 패널이 좋아요 목록을 보는 동안 오른쪽 지도에 그릴 가게 (내 기록 가게 대신).
 * null이면 좋아요 목록을 떠난 것이라 내 기록 가게로 돌아간다.
 */
export const LIKED_STORES_MAP_EVENT = "nepick:liked-stores-map";

export function showLikedStoresOnMap(stores: Store[] | null) {
  window.dispatchEvent(new CustomEvent<Store[] | null>(LIKED_STORES_MAP_EVENT, { detail: stores }));
}

/** 모바일: 홈으로 가서 이 가게 카드를 띄우는 주소 */
export function homeStorePath(storeId: number) {
  return `/home?store=${storeId}`;
}
