"use client";

import { useCallback, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { SendIcon } from "@/components/ui/icons";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import type { NepickBoardStoreItem } from "@/types/database";
import { addNepickPost } from "./api";
import type { NepickCardActions } from "./types";

interface CommentInputProps {
  slug: string;
  store: NepickBoardStoreItem;
  actions: NepickCardActions;
  /** 저장한 뒤 글 목록을 다시 불러온다 */
  onSent: () => Promise<void>;
}

/** 이 글자 수부터 글자 수를 보여 준다 */
const COUNTER_VISIBLE_FROM = 150;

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
      actions.handleError(error, "저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, isSending, onSent, slug, store.board_store_id, trimmed]);

  const handleSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send();
  }, [send]);

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value.slice(0, NEPICK_POST_MAX_LENGTH));
  }, []);

  return (
    <form className="flex flex-col gap-1.5" onSubmit={handleSubmit}>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={handleChange}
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
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-primary text-white transition-transform active:scale-[0.97] disabled:bg-disabled-bg disabled:text-disabled-text"
        >
          <SendIcon />
        </button>
      </div>
      {/* 글자 수는 입력칸 아래 오른쪽 (공통 폼 규칙). 한 줄 입력칸이라 한도에 가까울 때만 보여 준다 */}
      {text.length >= COUNTER_VISIBLE_FROM && (
        <p className="text-right text-[12.5px] font-semibold text-text-description" aria-live="polite">
          {text.length}/{NEPICK_POST_MAX_LENGTH}
        </p>
      )}
    </form>
  );
}
