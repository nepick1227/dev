import type { Store } from "@/types/database";

/** 웹 사이드바 화면이 오른쪽 지도에 가게 하나를 띄울 때 보내는 이벤트 (MapView가 받는다) */
export const FOCUS_STORE_EVENT = "nepick:focus-store";

export function focusStoreOnMap(store: Store) {
  window.dispatchEvent(new CustomEvent<Store>(FOCUS_STORE_EVENT, { detail: store }));
}

/** 모바일: 홈으로 가서 이 가게 카드를 띄우는 주소 */
export function homeStorePath(storeId: number) {
  return `/home?store=${storeId}`;
}
