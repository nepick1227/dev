"use client";

import { useCallback, useState } from "react";
import { addBoardReply } from "./api";
import PostTextForm from "./post-text-form";
import type { BoardCardActions } from "./types";

export interface ReplyTarget {
  /** 답글을 다는 원 댓글 (답글의 답글도 원 댓글에 단다) */
  parentPostId: number;
  /** 답글을 누른 글의 닉네임. 입력칸 안내 문구에 쓴다 */
  nickname: string | null;
  /** 답글에 답할 때 앞에 채워 두는 "@닉네임 " */
  mention: string;
}

interface ReplyInputProps {
  target: ReplyTarget;
  actions: BoardCardActions;
  onSent: () => Promise<void>;
  onCancel: () => void;
}

/** 댓글 묶음 아래에 열리는 답글 입력칸 */
export default function ReplyInput({ target, actions, onSent, onCancel }: ReplyInputProps) {
  const [text, setText] = useState(target.mention);
  const [isSending, setIsSending] = useState(false);

  const trimmed = text.trim();
  // "@닉네임"만 있으면 아직 쓴 글이 없다
  const isOnlyMention = target.mention !== "" && trimmed === target.mention.trim();

  const send = useCallback(async () => {
    if (!trimmed || isOnlyMention || isSending) return;
    if (!actions.ensureLogin()) return;
    setIsSending(true);
    try {
      await addBoardReply(target.parentPostId, trimmed);
      await onSent();
    } catch (error) {
      actions.handleError(error, "저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [actions, isOnlyMention, isSending, onSent, target.parentPostId, trimmed]);

  const handleSubmit = useCallback(() => void send(), [send]);
  const name = target.nickname ?? "탈퇴한 사용자";

  return (
    <PostTextForm
      value={text}
      onChange={setText}
      onSubmit={handleSubmit}
      isSending={isSending}
      submitDisabled={isOnlyMention}
      placeholder={`${name}님에게 답글 남기기`}
      inputLabel={`${name}님에게 답글 입력`}
      submitLabel="답글 보내기"
      onCancel={onCancel}
      autoFocus
    />
  );
}
