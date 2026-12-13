"use client";

import { useCallback, useState } from "react";
import { BOARD_POST_MAX_LENGTH } from "@/lib/board";
import type { BoardStoreItem } from "@/types/database";
import { addBoardPost } from "./api";
import PostTextForm from "./post-text-form";
import type { BoardCardActions } from "./types";

interface CommentInputProps {
  slug: string;
  store: BoardStoreItem;
  actions: BoardCardActions;
  /** 저장한 뒤 글 목록을 다시 불러온다 */
  onSent: () => Promise<void>;
}

/** 가게 카드의 댓글 입력칸 (200자) */
export default function CommentInput({ slug, store, actions, onSent }: CommentInputProps) {
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const trimmed = text.trim();

  const send = useCallback(async () => {
    if (!trimmed || isSending) return;
    if (!actions.ensureLogin()) return;
    setIsSending(true);
    try {
      await addBoardPost(slug, store.board_store_id, trimmed);
      setText("");
      await onSent();
    } catch (error) {
      actions.handleError(error, "저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, isSending, onSent, slug, store.board_store_id, trimmed]);

  const handleSubmit = useCallback(() => void send(), [send]);

  return (
    <PostTextForm
      value={text}
      onChange={setText}
      onSubmit={handleSubmit}
      isSending={isSending}
      placeholder={`댓글을 남겨 보세요 (${BOARD_POST_MAX_LENGTH}자)`}
      inputLabel={`${store.name}에 댓글 입력`}
      submitLabel="댓글 보내기"
    />
  );
}
