"use client";

import { useCallback, useState } from "react";
import type { BoardPostItem } from "@/types/database";
import { editBoardPost } from "./api";
import PostTextForm from "./post-text-form";
import type { BoardCardActions } from "./types";

interface PostEditInputProps {
  post: BoardPostItem;
  actions: BoardCardActions;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

/** 내 글 수정 입력칸. 글 자리에 열리고, 내용이 그대로면 저장 버튼을 막는다 */
export default function PostEditInput({ post, actions, onSaved, onCancel }: PostEditInputProps) {
  const [text, setText] = useState(post.body);
  const [isSending, setIsSending] = useState(false);

  const trimmed = text.trim();
  const isUnchanged = trimmed === post.body.trim();

  const save = useCallback(async () => {
    if (!trimmed || isUnchanged || isSending) return;
    setIsSending(true);
    try {
      await editBoardPost(post.post_id, trimmed);
      await onSaved();
    } catch (error) {
      actions.handleError(error, "고치지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, isSending, isUnchanged, onSaved, post.post_id, trimmed]);

  const handleSubmit = useCallback(() => void save(), [save]);

  return (
    <PostTextForm
      value={text}
      onChange={setText}
      onSubmit={handleSubmit}
      isSending={isSending}
      submitDisabled={isUnchanged}
      placeholder="댓글을 입력해 주세요"
      inputLabel="댓글 고치기"
      submitLabel="저장"
      submitText="저장"
      onCancel={onCancel}
      autoFocus
    />
  );
}
