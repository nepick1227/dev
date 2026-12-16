"use client";

import { useCallback } from "react";
import { BookmarkIcon, CafeIcon, RestaurantIcon } from "@/components/ui/icons";
import LikeButton from "@/features/like/like-button";
import type { Store } from "@/types/database";

interface LikedStoreRowProps {
  store: Store;
  onClick: (storeId: number) => void;
  /** 웹 사이드바: 기록 카드(compact)와 같은 크기 */
  compact?: boolean;
}

const formatter = new Intl.NumberFormat("ko-KR");

/**
 * 내 픽 좋아요 목록 한 줄. 기록 카드와 같은 카테고리 아이콘·글자 크기를 쓴다.
 *   [아이콘] 가게명 [북마크] N픽          [하트]
 *            주소
 * N픽은 모든 사용자의 기록 수(stores.pick_count)다. 하트 수는 보이지 않는다(네 픽에서만).
 */
export default function LikedStoreRow({ store, onClick, compact = false }: LikedStoreRowProps) {
  const handleClick = useCallback(() => onClick(store.id), [onClick, store.id]);
  const address = store.road_address || store.address;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
      data-gtm-event="liked_store_click"
      className={`flex items-center gap-3 py-2.5 text-left transition-colors hover:bg-bg-soft active:bg-bg ${compact ? "px-5" : "px-5 md:px-0"}`}
    >
      {/* 카테고리 아이콘: 기록 카드 왼쪽 아이콘과 같은 모양 */}
      <div className={[
        compact
          ? "flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] border border-divider"
          : "flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-divider",
        store.category === "cafe" ? "bg-category-cafe-soft text-category-cafe" : "bg-category-food-soft text-category-food",
      ].join(" ")}>
        {store.category === "cafe" ? <CafeIcon size={18} /> : <RestaurantIcon size={18} />}
      </div>

      <div className="min-w-0 flex-1">
        {/* 가게명 + 전체 기록 수. 가게명이 길면 가게명만 줄인다 */}
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={`min-w-0 truncate font-bold text-text-primary ${compact ? "text-[14px]" : "text-[15px]"}`}>
            {store.name}
          </span>
          <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-text-secondary">
            <BookmarkIcon size={13} className="text-primary" />
            {formatter.format(store.pick_count)}픽
          </span>
        </div>
        {address && (
          <p className="mt-0.5 truncate text-[12px] font-semibold text-text-tertiary">{address}</p>
        )}
      </div>

      <LikeButton storeId={store.id} size={18} className="-mr-2" />
    </div>
  );
}
