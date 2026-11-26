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

const BASE = "flex h-10 min-w-11 items-center gap-1.5 rounded-[12px] border px-3 text-[13px] disabled:opacity-60";
const OFF = "border-border bg-surface font-bold text-text-body active:bg-bg-soft";
const UP_ON = "border-primary-border bg-primary-soft font-[800] text-primary-dark";
const DOWN_ON = "border-text-primary bg-text-primary font-[800] text-white";

/**
 * 추천/비추천 버튼. 내 추천 가게에는 보여 주지 않는다.
 * 눌린 버튼을 다시 누르면 취소된다. 숫자는 카드 위쪽 "추천 N"에만 보여 준다 (비추천 수는 어디에도 안 보임).
 */
export default function StoreVoteButtons({ slug, store, actions }: StoreVoteButtonsProps) {
  const [isSending, setIsSending] = useState(false);

  const vote = useCallback(async (direction: 1 | -1) => {
    if (!actions.ensureLogin()) return;
    setIsSending(true);
    try {
      await voteNepickStore(slug, store.board_store_id, store.my_vote === direction ? 0 : direction);
      await actions.refresh();
    } catch (error) {
      actions.notify(error instanceof NepickApiError ? error.message : "반영하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, slug, store.board_store_id, store.my_vote]);

  const isUp = store.my_vote === 1;
  const isDown = store.my_vote === -1;

  return (
    <div className="flex gap-1.5">
      <button
        type="button"
        onClick={() => void vote(1)}
        disabled={isSending}
        aria-pressed={isUp}
        className={`${BASE} ${isUp ? UP_ON : OFF}`}
      >
        <ThumbUpIcon />
        추천
      </button>
      <button
        type="button"
        onClick={() => void vote(-1)}
        disabled={isSending}
        aria-pressed={isDown}
        className={`${BASE} ${isDown ? DOWN_ON : OFF}`}
      >
        <ThumbDownIcon />
        비추천
      </button>
    </div>
  );
}
