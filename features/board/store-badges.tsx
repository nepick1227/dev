"use client";

import { useEffect, useState } from "react";
import NepickIndexBadge from "@/components/ui/NepickIndexBadge";
import { formatNepickIndex } from "@/lib/board";
import type { BoardStoreBadge } from "@/types/database";
import { fetchBoardStoreBadges } from "./api";

const MAX_VISIBLE_BADGES = 2;

/**
 * 홈에서 선택한 가게의 네픽지수 배지를 불러온다.
 * 배지가 없거나 불러오지 못하면 빈 배열이다 (카드의 다른 기능을 막지 않는다).
 */
export function useStoreBadges(storeId: number): BoardStoreBadge[] {
  const [loaded, setLoaded] = useState<{ storeId: number; badges: BoardStoreBadge[] } | null>(null);
  // 아직 저장되지 않은 검색 결과 가게는 음수 id를 쓴다
  const isSavedStore = storeId > 0;

  useEffect(() => {
    if (!isSavedStore) return;
    let active = true;
    fetchBoardStoreBadges(storeId)
      .then((badges) => {
        if (active) setLoaded({ storeId, badges });
      })
      .catch(() => {
        // 뱃지는 보조 정보라 실패를 알리지 않는다
      });
    return () => {
      active = false;
    };
  }, [isSavedStore, storeId]);

  // 다른 가게로 바뀐 직후 이전 가게의 뱃지를 보여 주지 않는다
  return loaded?.storeId === storeId ? loaded.badges : [];
}

interface StoreBadgesProps {
  badges: BoardStoreBadge[];
  className?: string;
}

/** 네픽지수 배지 줄. 2개까지 보이고 나머지는 "외 N"으로 줄인다 */
export default function StoreBadges({ badges, className = "" }: StoreBadgesProps) {
  if (badges.length === 0) return null;

  const hiddenCount = badges.length - MAX_VISIBLE_BADGES;

  return (
    <ul className={`flex min-w-0 flex-wrap items-center gap-1.5 ${className}`} aria-label="네 픽 배지">
      {badges.slice(0, MAX_VISIBLE_BADGES).map((badge) => (
        <li key={badge.slug} className="min-w-0 max-w-full">
          <NepickIndexBadge label={formatNepickIndex(badge.food_name, badge.nepick_index)} />
        </li>
      ))}
      {hiddenCount > 0 && (
        <li className="shrink-0 text-[11px] font-bold text-text-secondary">외 {hiddenCount}</li>
      )}
    </ul>
  );
}
