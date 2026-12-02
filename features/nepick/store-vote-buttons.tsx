"use client";

import { useCallback, useState } from "react";
import { ThumbDownIcon, ThumbUpIcon } from "@/components/ui/icons";
import type { NepickBoardStoreItem } from "@/types/database";
import { NepickApiError, voteNepickStore } from "./api";
import type { NepickCardActions } from "./types";

interface StoreVoteButtonsProps {
  slug: string;
  store: NepickBoardStoreItem;
  actions: NepickCardActions;
}

const BASE = "flex h-10 min-w-11 items-center gap-1.5 rounded-[12px] border px-3 text-[13px] transition-transform";
const PRESSABLE = "active:scale-[0.97]";
const OFF = "border-border bg-surface font-bold text-text-body active:bg-bg-soft";
const UP_ON = "border-primary-border bg-primary-soft font-[800] text-primary-dark";
const DOWN_ON = "border-text-primary bg-text-primary font-[800] text-white";
const DISABLED = "border-disabled-bg bg-disabled-bg font-bold text-disabled-text";

/**
 * 추천/비추천 버튼. 눌린 버튼을 다시 누르면 취소된다.
 * 숫자는 카드 위쪽 "추천 N"에만 보여 준다 (비추천 수는 어디에도 안 보임).
 * 추천하기를 하면 추천 버튼이 함께 눌리고, 내 추천 가게인 동안에는 눌린 채로 바꿀 수 없다.
 * 철회하거나 다른 가게로 바꿔도 추천 버튼은 눌린 채로 남고, 그때부터 다시 누를 수 있다.
 */
export default function StoreVoteButtons({ slug, store, actions }: StoreVoteButtonsProps) {
  const [isSending, setIsSending] = useState(false);
  const isLocked = store.is_my_pick;

  const vote = useCallback(async (direction: 1 | -1) => {
    if (isLocked || !actions.ensureLogin()) return;
    setIsSending(true);
    try {
      await voteNepickStore(slug, store.board_store_id, store.my_vote === direction ? 0 : direction);
      await actions.refresh();
    } catch (error) {
      actions.notify(error instanceof NepickApiError ? error.message : "반영하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, isLocked, slug, store.board_store_id, store.my_vote]);

  // 내 추천 가게는 추천이 눌린 것으로 보여 준다 (DB도 추천하기와 함께 추천(1)을 저장한다)
  const isUp = isLocked || store.my_vote === 1;
  const isDown = !isLocked && store.my_vote === -1;
  const styleFor = (isOn: boolean, onStyle: string) => {
    if (isSending) return DISABLED;
    if (isOn) return `${onStyle} ${isLocked ? "" : PRESSABLE}`;
    return isLocked ? DISABLED : `${OFF} ${PRESSABLE}`;
  };

  return (
    <div className="flex gap-1.5" title={isLocked ? "내가 추천한 가게예요" : undefined}>
      <button
        type="button"
        onClick={() => void vote(1)}
        disabled={isSending || isLocked}
        aria-pressed={isUp}
        className={`${BASE} ${styleFor(isUp, UP_ON)}`}
      >
        <ThumbUpIcon />
        추천
      </button>
      <button
        type="button"
        onClick={() => void vote(-1)}
        disabled={isSending || isLocked}
        aria-pressed={isDown}
        className={`${BASE} ${styleFor(isDown, DOWN_ON)}`}
      >
        <ThumbDownIcon />
        비추천
      </button>
    </div>
  );
}
