/**
 * 웹 네 픽 게시판과 오른쪽 지도(MapView) 사이의 신호.
 * 게시판 화면과 지도는 서로 다른 트리에 있어서 window 이벤트로 주고받는다.
 * - 게시판 → 지도: 이 게시판 가게 핀 목록(나가면 null), 카드를 누른 가게
 * - 지도 → 게시판: 누른 핀의 가게
 */
export interface BoardMapPin {
  storeId: number;
  name: string;
  /** 게시판 순위 (핀 안 숫자) */
  rank: number;
  lat: number;
  lng: number;
}

const PINS_EVENT = "nepick:board-pins";
const FOCUS_EVENT = "nepick:board-focus";
const PIN_CLICK_EVENT = "nepick:board-pin-click";

// 지도가 게시판보다 늦게 준비될 수 있어서 마지막 목록을 들고 있다
let latestPins: BoardMapPin[] | null = null;

export function getLatestBoardPins() {
  return latestPins;
}

export function publishBoardPins(pins: BoardMapPin[] | null) {
  latestPins = pins;
  window.dispatchEvent(new CustomEvent<BoardMapPin[] | null>(PINS_EVENT, { detail: pins }));
}

export function focusBoardStoreOnMap(storeId: number) {
  window.dispatchEvent(new CustomEvent<number>(FOCUS_EVENT, { detail: storeId }));
}

export function notifyBoardPinClick(storeId: number) {
  window.dispatchEvent(new CustomEvent<number>(PIN_CLICK_EVENT, { detail: storeId }));
}

function listen<T>(name: string, handler: (detail: T) => void) {
  const listener = (event: Event) => handler((event as CustomEvent<T>).detail);
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}

export const onBoardPins = (handler: (pins: BoardMapPin[] | null) => void) => listen(PINS_EVENT, handler);
export const onBoardFocus = (handler: (storeId: number) => void) => listen(FOCUS_EVENT, handler);
export const onBoardPinClick = (handler: (storeId: number) => void) => listen(PIN_CLICK_EVENT, handler);
