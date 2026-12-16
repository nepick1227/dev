"use client";

import { useCallback, useState } from "react";
import MoreMenu from "@/components/ui/MoreMenu";
import { BookmarkIcon, CafeIcon, ChevronDownIcon, EditIcon, HeartIcon, PlusIcon, RestaurantIcon, TrashIcon } from "@/components/ui/icons";
import { getLikeUserId, unlike } from "@/features/like/like-store";
import { updateLikeMemo, type LikedStoreItem } from "@/features/like/api";
import PickerBadge from "@/features/board/picker-badge";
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
 *   [아이콘] 가게명 [북마크] N픽          [⋮]
 *            주소
 *            [메모]
 * N픽은 모든 사용자의 기록 수(stores.pick_count)다. 메모는 본인만 본다.
 * ⋮ 메뉴: 메모가 없으면 메모 추가, 있으면 메모 수정 · 메모 삭제. 아래에 좋아요 취소.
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
  const [expanded, setExpanded] = useState(false);
  // 기록 카드 코멘트와 같은 기준: 60자 넘거나 세 줄 이상이면 두 줄로 접는다
  const memoOverflow = !!memo && (memo.length > 60 || memo.split("\n").length > 2);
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
      className={`group flex gap-3 py-2.5 text-left transition-colors ${isEditing ? "" : "hover:bg-bg-soft active:bg-bg"} ${compact ? "px-5" : "px-5 md:px-0"}`}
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
        {/* 가게명 + 전체 기록 수 + [✓ 내 픽](내 기록이 있는 가게) + ⋮. 가게명이 길면 가게명만 줄인다 */}
        <div className="flex min-h-[22px] items-center gap-1.5">
          <span className={`min-w-0 truncate font-bold text-text-primary ${compact ? "text-[14px]" : "text-[15px]"}`}>
            {store.name}
          </span>
          <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-text-secondary">
            <BookmarkIcon size={13} className="text-primary" />
            {formatter.format(store.pick_count)}픽
          </span>
          {item.hasRecord && <PickerBadge label="내 픽" showLabel />}
          <MoreMenu
            label="좋아요 더보기"
            buttonClassName={`-my-3 -mr-2 ml-auto flex h-11 w-9 shrink-0 items-center justify-center text-text-tertiary transition-colors active:bg-bg ${compact ? "rounded-[7px]" : "rounded-full"}`}
            items={[
              ...(memo
                ? [
                    { label: "메모 수정", icon: <EditIcon size={18} color="var(--color-text-primary)" />, onSelect: () => setIsEditing(true) },
                    { label: "메모 삭제", icon: <TrashIcon size={18} color="var(--color-text-primary)" />, onSelect: () => void handleDeleteMemo() },
                  ]
                : [
                    { label: "메모 추가", icon: <PlusIcon size={18} color="var(--color-text-primary)" />, onSelect: () => setIsEditing(true) },
                  ]),
              { label: "좋아요 취소", icon: <HeartIcon size={18} color="var(--color-primary)" />, onSelect: () => void handleUnlike(), danger: true },
            ]}
          />
        </div>
        {address && (
          <p className="mt-0.5 truncate text-[12px] font-semibold text-text-tertiary">{address}</p>
        )}

        {/* 메모: 기록 카드 코멘트와 같은 회색 칸. 행에 마우스를 올리면 행이 같은 회색(bg-soft)이 되므로 칸은 한 단계 더 어두운 divider로 바꿔 구분한다.
            고치는 중이면 그 자리에 입력칸 */}
        {isEditing ? (
          <LikeMemoInput
            storeId={store.id}
            initialMemo={memo}
            onSaved={handleSaved}
            onCancel={() => setIsEditing(false)}
            onError={onShowToast}
          />
        ) : memo && (
          <div
            className={`relative mt-2 whitespace-pre-wrap break-words bg-bg-soft text-[13px] leading-normal text-text-body transition-colors group-hover:bg-divider group-active:bg-divider ${compact ? "rounded-[11px] px-3 py-2.5" : "rounded-[12px] px-[13px] py-[11px]"} ${memoOverflow ? "pb-7" : ""}`}
          >
            {/* 기록 카드 코멘트처럼 접힌 상태는 두 줄, 펼치기 버튼은 아래 여백(pb-7)에 둔다 */}
            <p className={!expanded && memoOverflow ? "line-clamp-2" : ""}>{memo}</p>
            {memoOverflow && (
              <button
                type="button"
                onClick={(event) => { event.stopPropagation(); setExpanded((prev) => !prev); }}
                className="absolute bottom-1.5 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-bg-soft transition-colors before:absolute before:-inset-2 before:content-[''] group-hover:bg-divider group-active:bg-divider"
                aria-label={expanded ? "접기" : "더보기"}
              >
                <ChevronDownIcon
                  size={16}
                  color="var(--color-text-secondary)"
                  className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
