"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner";
import { HeartIcon } from "@/components/ui/icons";
import { focusStoreOnMap, homeStorePath, showLikedStoresOnMap } from "@/features/home/map-events";
import { fetchMyLikedStores, type LikedStoreItem } from "@/features/like/api";
import { mergeLikedIds, useLikedStoreIds } from "@/features/like/like-store";
import { pushGtmEvent } from "@/lib/analytics/gtm";
import { createClient } from "@/lib/supabase/client";
import LikedStoreRow from "./LikedStoreRow";

interface LikedStoreListProps {
  /** 웹 사이드바: 가게를 누르면 오른쪽 지도에 띄운다. 모바일은 홈으로 가서 띄운다 */
  desktopPanel?: boolean;
  /** 메모 저장 실패, 좋아요 취소 등 안내 (내 픽 화면의 토스트) */
  onShowToast: (message: string) => void;
}

/**
 * 내 픽 좋아요 목록: 하트를 누른 가게를 기록 카드와 같은 아이콘·글자 크기의 행(LikedStoreRow)으로 최근 누른 순으로 보여 준다.
 * 가게마다 본인만 보는 메모를 남길 수 있다. 좋아요를 취소하면(여기서든 다른 화면에서든) 목록에서 바로 빠진다.
 * 하트 수는 보여 주지 않는다(네 픽에서만).
 */
export default function LikedStoreList({ desktopPanel = false, onShowToast }: LikedStoreListProps) {
  const router = useRouter();
  const [items, setItems] = useState<LikedStoreItem[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const { likedIds, isReady } = useLikedStoreIds();

  const load = useCallback(async () => {
    setHasError(false);
    setItems(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인이 필요해요");
      const nextItems = await fetchMyLikedStores(user.id);
      // 다른 탭·기기에서 누른 좋아요도 하트 목록에 넣어야 아래 거르기에서 빠지지 않는다
      mergeLikedIds(user.id, nextItems.map((item) => item.store.id));
      setItems(nextItems);
    } catch {
      setHasError(true);
      setItems([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStoreClick = useCallback((storeId: number) => {
    const store = items?.find((item) => item.store.id === storeId)?.store;
    if (!store) return;
    if (desktopPanel) focusStoreOnMap(store);
    else router.push(homeStorePath(store.id));
  }, [desktopPanel, items, router]);

  const handleMemoChange = useCallback((storeId: number, memo: string | null) => {
    setItems((prev) => prev?.map((item) => (item.store.id === storeId ? { ...item, memo } : item)) ?? prev);
  }, []);

  const handleUnliked = useCallback((storeId: number) => {
    setItems((prev) => prev?.filter((item) => item.store.id !== storeId) ?? prev);
  }, []);

  // 홈 카드 등 다른 곳에서 하트를 떼도 바로 빠지게 지금 하트 상태로 거른다
  const visibleItems = useMemo(
    () => (items && isReady ? items.filter((item) => likedIds.has(item.store.id)) : items ?? []),
    [isReady, items, likedIds]
  );

  // 웹: 좋아요 목록을 보는 동안 오른쪽 지도에 좋아요한 가게 핀을 그린다. 목록을 떠나면 내 기록 가게로 돌아간다
  useEffect(() => {
    if (!desktopPanel || !items) return;
    showLikedStoresOnMap(visibleItems.map((item) => item.store));
  }, [desktopPanel, items, visibleItems]);

  useEffect(() => {
    if (!desktopPanel) return;
    return () => showLikedStoresOnMap(null);
  }, [desktopPanel]);

  if (!items) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner size={28} />
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="nepick-fade-in flex flex-col items-center gap-3 px-5 py-16 text-center">
        <p className="text-[15px] font-bold text-text-body">좋아요한 가게를 불러오지 못했어요</p>
        <button
          type="button"
          onClick={() => void load()}
          className="h-10 rounded-full border border-border px-5 text-[13px] font-semibold text-text-body"
        >
          다시 불러오기
        </button>
      </div>
    );
  }


  if (visibleItems.length === 0) {
    return (
      <div className="nepick-fade-in flex flex-col items-center justify-center gap-3 px-5 py-16">
        {!desktopPanel && <HeartIcon size={40} className="text-primary-border" />}
        <div className="text-center">
          <p className="text-[15px] font-bold text-text-body">아직 좋아요한 가게가 없어요</p>
          <p className="mt-1 text-[13px] text-text-tertiary">다른 사람이 추천한 가게에 하트를 눌러 보세요</p>
        </div>
        {/* 타임라인 빈 화면의 `첫 맛집 픽하기`와 같은 버튼. 하트를 가장 많이 누르는 네 픽으로 안내한다 */}
        <button
          type="button"
          onClick={() => {
            pushGtmEvent("liked_empty_to_yourpick");
            router.push("/yourpick");
          }}
          className="mt-2 h-[52px] rounded-[14px] bg-primary px-7 text-[15px] font-[800] text-white"
        >
          네 픽 둘러보기
        </button>
      </div>
    );
  }

  return (
    <div className={desktopPanel ? "" : "app-content-readable md:px-0"}>
      <p className={`pb-1.5 pt-3 text-[13px] font-semibold text-text-secondary ${desktopPanel ? "px-5" : "px-5 md:px-0"}`}>
        좋아요한 가게 {visibleItems.length}곳
      </p>
      <div>
        {visibleItems.map((item) => (
          <LikedStoreRow
            key={item.store.id}
            item={item}
            onClick={handleStoreClick}
            onMemoChange={handleMemoChange}
            onUnliked={handleUnliked}
            onShowToast={onShowToast}
            compact={desktopPanel}
          />
        ))}
      </div>
    </div>
  );
}
