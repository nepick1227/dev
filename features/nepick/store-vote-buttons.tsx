"use client";

import { useCallback, useState } from "react";
import { ThumbDownIcon, ThumbUpIcon } from "@/components/ui/icons";
import { formatVoteCount } from "@/lib/nepick";
import type { NepickBoardStoreItem } from "@/types/database";
import { voteNepickStore } from "./api";
import type { NepickCardActions } from "./types";

interface StoreVoteButtonsProps {
  slug: string;
  store: NepickBoardStoreItem;
  actions: NepickCardActions;
}

interface SentVote {
  /** 저장할 때 보고 있던 가게 데이터 */
  base: NepickBoardStoreItem;
  myVote: NepickBoardStoreItem["my_vote"];
  upCount: number;
}

// 주소와 같은 13px 글자 버튼. 터치 영역은 40px를 유지하고, 글자 위치는 주소와 맞도록 좌우 여백만큼 당긴다
const BASE = "-mx-2 flex min-h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-[10px] px-2 text-[13px] transition-transform";
const PRESSABLE = "active:scale-[0.97] active:bg-bg-soft";
const OFF = "font-semibold text-text-secondary";
const UP_ON = "font-bold text-primary";
const DOWN_ON = "font-bold text-text-primary";
const DISABLED = "font-semibold text-disabled-text";

/**
 * 가볼래요(추천) / 안 가볼래요(비추천). 눌린 쪽을 다시 누르면 취소된다.
 * 가볼래요 수만 보여 주고(100부터 99+), 안 가볼래요 수는 어디에도 보여 주지 않는다.
 * 추천하기를 하면 가볼래요가 함께 눌리고, 내 추천 가게인 동안에는 눌린 채로 바꿀 수 없다.
 * 철회하거나 다른 가게로 바꿔도 가볼래요는 눌린 채로 남고, 그때부터 다시 누를 수 있다.
 */
export default function StoreVoteButtons({ slug, store, actions }: StoreVoteButtonsProps) {
  const [isSending, setIsSending] = useState(false);
  // 저장에 성공한 값. 게시판 새로고침이 실패해도 버튼이 예전 상태로 남지 않게 한다.
  // 새로고침에 성공해 store가 바뀌면 base가 달라져 서버 값을 쓴다
  const [sent, setSent] = useState<SentVote | null>(null);
  const isLocked = store.is_my_pick;
  const current = sent && sent.base === store ? sent : { myVote: store.my_vote, upCount: store.up_count };

  const vote = useCallback(async (direction: 1 | -1) => {
    if (isLocked || !actions.ensureLogin()) return;
    const nextVote = current.myVote === direction ? 0 : direction;
    setIsSending(true);
    try {
      await voteNepickStore(slug, store.board_store_id, nextVote);
      const upCount = current.upCount - (current.myVote === 1 ? 1 : 0) + (nextVote === 1 ? 1 : 0);
      setSent({ base: store, myVote: nextVote, upCount: Math.max(0, upCount) });
      await actions.refresh();
    } catch (error) {
      actions.handleError(error, "반영하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, current.myVote, current.upCount, isLocked, slug, store]);

  const handleUp = useCallback(() => void vote(1), [vote]);
  const handleDown = useCallback(() => void vote(-1), [vote]);

  // 내 추천 가게는 가볼래요가 눌린 것으로 보여 준다 (DB도 추천하기와 함께 추천(1)을 저장한다)
  const isUp = isLocked || current.myVote === 1;
  const isDown = !isLocked && current.myVote === -1;
  const styleFor = (isOn: boolean, onStyle: string) => {
    if (isSending) return DISABLED;
    if (isOn) return `${onStyle} ${isLocked ? "" : PRESSABLE}`;
    return isLocked ? DISABLED : `${OFF} ${PRESSABLE}`;
  };

  return (
    <div className="flex items-center gap-3" title={isLocked ? "내가 추천한 가게예요" : undefined}>
      <button
        type="button"
        onClick={handleUp}
        disabled={isSending || isLocked}
        aria-pressed={isUp}
        aria-label={`가볼래요 ${current.upCount}`}
        className={`${BASE} ${styleFor(isUp, UP_ON)}`}
      >
        <ThumbUpIcon size={15} />
        가볼래요 {formatVoteCount(current.upCount)}
      </button>
      <span aria-hidden="true" className="text-[13px] text-text-muted">·</span>
      <button
        type="button"
        onClick={handleDown}
        disabled={isSending || isLocked}
        aria-pressed={isDown}
        className={`${BASE} ${styleFor(isDown, DOWN_ON)}`}
      >
        <ThumbDownIcon size={15} />
        안 가볼래요
      </button>
    </div>
  );
}
