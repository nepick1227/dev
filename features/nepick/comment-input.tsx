"use client";

import { useCallback, useState } from "react";
import { SendIcon } from "@/components/ui/icons";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import type { NepickBoardStoreItem } from "@/types/database";
import { addNepickPost, NepickApiError } from "./api";
import type { NepickCardActions } from "./types";

interface CommentInputProps {
  slug: string;
  store: NepickBoardStoreItem;
  actions: NepickCardActions;
  /** 저장한 뒤 글 목록을 다시 불러온다 */
  onSent: () => Promise<void>;
}

/** 가게 카드를 펼쳤을 때 나오는 댓글 입력칸 (200자) */
export default function CommentInput({ slug, store, actions, onSent }: CommentInputProps) {
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const trimmed = text.trim();

  const send = useCallback(async () => {
    if (!trimmed || isSending) return;
    if (!actions.ensureLogin()) return;
    setIsSending(true);
    try {
      await addNepickPost(slug, store.board_store_id, trimmed);
      setText("");
      await onSent();
    } catch (error) {
      actions.notify(error instanceof NepickApiError ? error.message : "저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, isSending, onSent, slug, store.board_store_id, trimmed]);

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <input
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, NEPICK_POST_MAX_LENGTH))}
        maxLength={NEPICK_POST_MAX_LENGTH}
        placeholder={`댓글을 남겨 보세요 (${NEPICK_POST_MAX_LENGTH}자)`}
        aria-label={`${store.name}에 댓글 입력`}
        disabled={isSending}
        className="h-11 min-w-0 flex-1 rounded-[12px] border-[1.5px] border-border bg-surface px-3 text-[15px] text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary disabled:bg-bg-soft"
      />
      <button
        type="submit"
        disabled={!trimmed || isSending}
        aria-label="댓글 보내기"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-primary text-white disabled:bg-disabled-bg disabled:text-disabled-text"
      >
        <SendIcon />
      </button>
    </form>
  );
}
