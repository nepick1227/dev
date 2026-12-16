"use client";

import { useCallback, useState } from "react";
import PostTextForm from "@/features/board/post-text-form";
import { LIKE_MEMO_MAX_LENGTH, updateLikeMemo } from "@/features/like/api";
import { getLikeUserId } from "@/features/like/like-store";

interface LikeMemoInputProps {
  storeId: number;
  /** 고치기면 지금 메모, 새로 쓰기면 null */
  initialMemo: string | null;
  onSaved: (memo: string | null) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}

/** 좋아요 메모 입력칸. 네 픽 댓글 수정과 같은 한 줄 입력칸이고, 100자까지다. 내용이 그대로면 저장을 막는다 */
export default function LikeMemoInput({ storeId, initialMemo, onSaved, onCancel, onError }: LikeMemoInputProps) {
  const [text, setText] = useState(initialMemo ?? "");
  const [isSending, setIsSending] = useState(false);
  const isUnchanged = text.trim() === (initialMemo ?? "").trim();

  const handleSubmit = useCallback(async () => {
    if (isUnchanged || isSending) return;
    setIsSending(true);
    try {
      const userId = await getLikeUserId();
      if (!userId) throw new Error("로그인이 필요해요");
      onSaved(await updateLikeMemo(userId, storeId, text));
    } catch {
      onError("메모를 저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [isSending, isUnchanged, onError, onSaved, storeId, text]);

  return (
    // 행 전체를 누르면 지도로 가므로, 입력칸 안의 누름은 행까지 올라가지 않게 막는다
    <div className="mt-2" onClick={(event) => event.stopPropagation()}>
      <PostTextForm
        value={text}
        onChange={setText}
        onSubmit={() => void handleSubmit()}
        isSending={isSending}
        submitDisabled={isUnchanged}
        placeholder="메모를 남겨 보세요"
        inputLabel={initialMemo ? "메모 고치기" : "메모 쓰기"}
        submitLabel="저장"
        submitText="저장"
        onCancel={onCancel}
        maxLength={LIKE_MEMO_MAX_LENGTH}
        autoFocus
      />
    </div>
  );
}
