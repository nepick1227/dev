"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner";
import { HeartIcon } from "@/components/ui/icons";
import StoreCard from "@/features/home/StoreCard";
import { focusStoreOnMap, homeStorePath } from "@/features/home/map-events";
import { fetchMyLikedStores } from "@/features/like/api";
import { useLikedStoreIds } from "@/features/like/like-store";
import { createClient } from "@/lib/supabase/client";
import type { Store } from "@/types/database";

interface LikedStoreListProps {
  /** 웹 사이드바: 가게를 누르면 오른쪽 지도에 띄운다. 모바일은 홈으로 가서 띄운다 */
  desktopPanel?: boolean;
}

/**
 * 내 픽 좋아요 목록: 하트를 누른 가게를 홈 순위 리스트와 같은 행(순위 숫자 없이)으로 최근 누른 순으로 보여 준다.
 * 여기서 하트를 떼도 행은 남고(빈 하트), 다음에 들어올 때 빠진다. 실수로 뗐을 때 바로 다시 누를 수 있게.
 * 하트 수는 보여 주지 않는다(네 픽에서만).
 */
export default function LikedStoreList({ desktopPanel = false }: LikedStoreListProps) {
  const router = useRouter();
  const [stores, setStores] = useState<Store[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const { likedIds, isReady } = useLikedStoreIds();

  const load = useCallback(async () => {
    setHasError(false);
    setStores(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인이 필요해요");
      setStores(await fetchMyLikedStores(user.id));
    } catch {
      setHasError(true);
      setStores([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStoreClick = useCallback((storeId: number) => {
    const store = stores?.find((item) => item.id === storeId);
    if (!store) return;
    if (desktopPanel) focusStoreOnMap(store);
    else router.push(homeStorePath(store.id));
  }, [desktopPanel, router, stores]);

  if (!stores) {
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

  if (stores.length === 0) {
    return (
      <div className="nepick-fade-in flex flex-col items-center justify-center gap-3 px-5 py-16">
        {!desktopPanel && <HeartIcon size={40} className="text-primary-border" />}
        <div className="text-center">
          <p className="text-[15px] font-bold text-text-body">아직 좋아요한 가게가 없어요</p>
          <p className="mt-1 text-[13px] text-text-tertiary">마음에 드는 가게에 하트를 눌러 보세요</p>
        </div>
      </div>
    );
  }

  // 하트를 뗀 행도 남기므로 개수는 지금 하트가 눌린 가게만 센다
  const likedCount = isReady ? stores.filter((store) => likedIds.has(store.id)).length : stores.length;

  return (
    <div className={desktopPanel ? "" : "app-content-readable md:px-0"}>
      <p className={`pb-1 pt-3 text-[13px] font-semibold text-text-secondary ${desktopPanel ? "px-[22px]" : "px-5"}`}>
        좋아요한 가게 {likedCount}곳
      </p>
      <div className="divide-y divide-divider">
        {stores.map((store) => (
          <StoreCard key={store.id} store={store} onClick={handleStoreClick} gtmEvent="liked_store_click" />
        ))}
      </div>
    </div>
  );
}
