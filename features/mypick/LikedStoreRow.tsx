"use client";

import { useCallback, useState } from "react";
import MoreMenu from "@/components/ui/MoreMenu";
import { BookmarkIcon, CafeIcon, EditIcon, HeartIcon, PlusIcon, RestaurantIcon, TrashIcon } from "@/components/ui/icons";
import { getLikeUserId, unlike } from "@/features/like/like-store";
import { updateLikeMemo, type LikedStoreItem } from "@/features/like/api";
import LikeMemoInput from "./LikeMemoInput";

interface LikedStoreRowProps {
  item: LikedStoreItem;
  onClick: (storeId: number) => void;
  /** 메모가 저장·삭제되면 목록의 값을 바꾼다 */
  onMemoChange: (storeId: number, memo: string | null) => void;
  /** 좋아요를 취소하면 목록에서 뺀다 */
  onUnliked: (storeId: number) => void;
  onShowToast: (message: string) => void;
  /** 웹 사이드바: 기록 카드(compact)와 같은 크기 */
  compact?: boolean;
}

const formatter = new Intl.NumberFormat("ko-KR");

/**
 * 내 픽 좋아요 목록 한 줄. 기록 카드와 같은 카테고리 아이콘·글자 크기를 쓴다.
 *   [아이콘] 가게명 [북마크] N픽          [+ 메모] 또는 [⋮]
 *            주소
 *            [메모]
 * N픽은 모든 사용자의 기록 수(stores.pick_count)다. 메모는 본인만 본다.
 * 메모가 없으면 [+ 메모] 버튼만, 있으면 ⋮ 메뉴(메모 수정 · 메모 삭제 · 좋아요 취소)를 둔다.
 */
export default function LikedStoreRow({
  item,
  onClick,
  onMemoChange,
  onUnliked,
  onShowToast,
  compact = false,
}: LikedStoreRowProps) {
  const { store, memo } = item;
  const [isEditing, setIsEditing] = useState(false);
  const address = store.road_address || store.address;

  const handleClick = useCallback(() => {
    if (!isEditing) onClick(store.id);
  }, [isEditing, onClick, store.id]);

  const handleSaved = useCallback((nextMemo: string | null) => {
    onMemoChange(store.id, nextMemo);
    setIsEditing(false);
  }, [onMemoChange, store.id]);

  const handleDeleteMemo = useCallback(async () => {
    try {
      const userId = await getLikeUserId();
      if (!userId) throw new Error("로그인이 필요해요");
      await updateLikeMemo(userId, store.id, "");
      onMemoChange(store.id, null);
      onShowToast("메모를 삭제했어요");
    } catch {
      onShowToast("메모를 삭제하지 못했어요. 다시 시도해 주세요.");
    }
  }, [onMemoChange, onShowToast, store.id]);

  const handleUnlike = useCallback(async () => {
    const result = await unlike(store.id);
    if (result === "unliked") {
      onUnliked(store.id);
      onShowToast("좋아요를 취소했어요");
    } else if (result !== "login") {
      onShowToast("좋아요를 취소하지 못했어요. 다시 시도해 주세요.");
    }
  }, [onShowToast, onUnliked, store.id]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        // 메모 입력칸에서 누른 Enter는 저장이므로, 행 자체에 초점이 있을 때만 연다
        if (e.key === "Enter" && e.target === e.currentTarget) handleClick();
      }}
      data-gtm-event="liked_store_click"
      className={`flex gap-3 py-2.5 text-left transition-colors ${isEditing ? "" : "hover:bg-bg-soft active:bg-bg"} ${compact ? "px-5" : "px-5 md:px-0"}`}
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
        {/* 가게명 + 전체 기록 수 + 메모 버튼/⋮. 가게명이 길면 가게명만 줄인다 */}
        <div className="flex min-h-[22px] items-center gap-1.5">
          <span className={`min-w-0 truncate font-bold text-text-primary ${compact ? "text-[14px]" : "text-[15px]"}`}>
            {store.name}
          </span>
          <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-text-secondary">
            <BookmarkIcon size={13} className="text-primary" />
            {formatter.format(store.pick_count)}픽
          </span>
          {memo ? (
            <MoreMenu
              label="좋아요 더보기"
              buttonClassName={`-my-3 -mr-2 ml-auto flex h-11 w-9 shrink-0 items-center justify-center text-text-tertiary transition-colors active:bg-bg ${compact ? "rounded-[7px]" : "rounded-full"}`}
              items={[
                { label: "메모 수정", icon: <EditIcon size={18} color="var(--color-text-primary)" />, onSelect: () => setIsEditing(true) },
                { label: "메모 삭제", icon: <TrashIcon size={18} color="var(--color-text-primary)" />, onSelect: () => void handleDeleteMemo() },
                { label: "좋아요 취소", icon: <HeartIcon size={18} color="var(--color-primary)" />, onSelect: () => void handleUnlike(), danger: true },
              ]}
            />
          ) : !isEditing && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
              className="-my-2 ml-auto flex h-7 shrink-0 items-center gap-0.5 rounded-full bg-bg-soft px-2.5 text-[12px] font-bold text-text-secondary transition-transform active:scale-[0.97]"
            >
              <PlusIcon size={12} />
              메모
            </button>
          )}
        </div>
        {address && (
          <p className="mt-0.5 truncate text-[12px] font-semibold text-text-tertiary">{address}</p>
        )}

        {/* 메모: 기록 카드 코멘트와 같은 회색 칸. 고치는 중이면 그 자리에 입력칸 */}
        {isEditing ? (
          <LikeMemoInput
            storeId={store.id}
            initialMemo={memo}
            onSaved={handleSaved}
            onCancel={() => setIsEditing(false)}
            onError={onShowToast}
          />
        ) : memo && (
          <p className={`mt-2 whitespace-pre-wrap break-words bg-bg-soft text-[13px] leading-normal text-text-body ${compact ? "rounded-[11px] px-3 py-2" : "rounded-[12px] px-[13px] py-2.5"}`}>
            {memo}
          </p>
        )}
      </div>
    </div>
  );
}
