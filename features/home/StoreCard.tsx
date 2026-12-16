"use client";

import { useCallback } from "react";
import StoreStatLine from "@/components/ui/StoreStatLine";
import LikeButton from "@/features/like/like-button";
import type { Store } from "@/types/database";

interface Coordinates {
  lat: number;
  lng: number;
}

interface StoreCardProps {
  store: Store;
  rank?: number;
  onClick?: (storeId: number) => void;
  userPosition?: Coordinates | null;
  /** 행을 눌렀을 때 GTM 이벤트 이름. 홈 순위가 기본이고, 내 픽 좋아요 목록은 따로 센다 */
  gtmEvent?: string;
}

function getDistanceMeters(from: Coordinates, to: Coordinates): number {
  const radius = 6371000;
  const toRadians = (degree: number) => degree * Math.PI / 180;
  const latitudeDelta = toRadians(to.lat - from.lat);
  const longitudeDelta = toRadians(to.lng - from.lng);
  const latitude1 = toRadians(from.lat);
  const latitude2 = toRadians(to.lat);
  const a = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(latitude1) * Math.cos(latitude2) * Math.sin(longitudeDelta / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)}m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)}km`;
}

export default function StoreCard({
  store,
  rank,
  onClick,
  userPosition,
  gtmEvent = "ranking_store_click",
}: StoreCardProps) {
  const handleClick = useCallback(() => {
    onClick?.(store.id);
  }, [store.id, onClick]);

  const distance = userPosition
    ? formatDistance(getDistanceMeters(userPosition, { lat: store.lat, lng: store.lng }))
    : undefined;

  return (
    <div
      className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-bg-soft active:bg-bg"
      onClick={handleClick}
      data-gtm-event={gtmEvent}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
    >
      {/* 순위: 홈은 빨간 숫자 유지(1~3위 빨강, 4위부터 회색). 메달은 네 픽 게시판에서만 쓴다 */}
      {rank !== undefined && (
        <span className={[
          "w-6 shrink-0 self-start text-center text-[18px] font-[800] leading-[22px]",
          rank <= 3 ? "text-primary" : "text-text-tertiary",
        ].join(" ")}>
          {rank}
        </span>
      )}

      {/* 가게 정보: 이름 / 음식점 · 거리 · N픽 / 주소 */}
      <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden">
        <span className="truncate text-[15px] font-bold leading-[22px] text-text-primary">
          {store.name}
        </span>
        <StoreStatLine category={store.category} pickCount={store.pick_count} distance={distance} />
        <span className="truncate text-[12px] text-text-tertiary">
          {store.road_address ?? store.address}
        </span>
      </div>

      {/* 좋아요(하트): 오른쪽 세로 가운데. 수는 보여 주지 않는다 */}
      <LikeButton storeId={store.id} size={20} className="-mr-2.5" />
    </div>
  );
}
