"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLatestBoardPins, notifyBoardPinClick, onBoardFocus, onBoardPins, type BoardMapPin } from "./board-map-events";

interface UseBoardMapPinsOptions {
  /** 네 픽 화면의 지도일 때만 켠다 */
  enabled: boolean;
  /** 준비된 지도. 준비 전에는 null */
  map: kakao.maps.Map | null;
  createMarker: (map: kakao.maps.Map, pin: BoardMapPin, dimmed: boolean) => kakao.maps.Marker;
  fitToPins: (map: kakao.maps.Map, pins: BoardMapPin[]) => void;
  panToPin: (map: kakao.maps.Map, pin: BoardMapPin) => void;
  /** 가게를 골랐을 때 (지도 아래 가게 카드를 띄운다) */
  onSelect?: (pin: BoardMapPin) => void;
}

/**
 * 웹 네 픽 게시판을 열면 지도에 그 게시판 가게만 순위 핀으로 보여 준다.
 * 게시판을 나가면(null) 원래 지도 핀으로 돌아간다. 카드를 누르면 그 가게로 이동하고 나머지 핀은 흐리게 한다.
 * 가게를 고르면 onSelect로 알려 지도 아래 가게 카드를 띄운다.
 * 반환값: pins(게시판 핀 목록, null이면 게시판 모드가 아님), clearFocus(카드를 닫을 때 고른 가게를 푼다)
 */
export function useBoardMapPins({ enabled, map, createMarker, fitToPins, panToPin, onSelect }: UseBoardMapPinsOptions) {
  const [pins, setPins] = useState<BoardMapPin[] | null>(() => (enabled ? getLatestBoardPins() : null));
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const markersRef = useRef<kakao.maps.Marker[]>([]);
  // 같은 게시판의 목록이 다시 오면(추천 후 새로고침 등) 화면 맞춤을 다시 하지 않는다
  const fittedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    return onBoardPins((next) => {
      setPins(next);
      setFocusedId(null);
      if (!next) fittedKeyRef.current = null;
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    return onBoardFocus((storeId) => setFocusedId(storeId));
  }, [enabled]);

  // 핀 그리기
  useEffect(() => {
    if (!map || !pins) return;
    markersRef.current = pins.map((pin) => {
      const marker = createMarker(map, pin, focusedId !== null && focusedId !== pin.storeId);
      kakao.maps.event.addListener(marker, "click", () => {
        setFocusedId(pin.storeId); // 이동은 아래 효과에서 한다
        notifyBoardPinClick(pin.storeId);
      });
      return marker;
    });
    return () => {
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
    };
  }, [createMarker, focusedId, map, pins]);

  // 처음 열었을 때 게시판 가게가 모두 보이게 맞춘다
  useEffect(() => {
    if (!map || !pins || pins.length === 0) return;
    const key = pins.map((pin) => pin.storeId).sort((a, b) => a - b).join(",");
    if (fittedKeyRef.current === key) return;
    fittedKeyRef.current = key;
    fitToPins(map, pins);
  }, [fitToPins, map, pins]);

  // 고른 가게로 이동하고 가게 카드를 띄운다. 같은 게시판 목록이 다시 와도(투표 후 새로고침) 다시 하지 않는다
  const selectedKeyRef = useRef<number | null>(null);
  useEffect(() => {
    if (!map || !pins || focusedId === null) {
      selectedKeyRef.current = null;
      return;
    }
    if (selectedKeyRef.current === focusedId) return;
    const pin = pins.find((item) => item.storeId === focusedId);
    if (!pin) return;
    selectedKeyRef.current = focusedId;
    panToPin(map, pin);
    onSelect?.(pin);
  }, [focusedId, map, onSelect, panToPin, pins]);

  const clearFocus = useCallback(() => setFocusedId(null), []);

  return { pins, clearFocus };
}
