"use client";

import { useCallback, useState } from "react";
import type { ChangeEvent } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import { BOARD_POST_MAX_LENGTH } from "@/lib/board";
import type { BoardPostItem } from "@/types/database";
import { BoardApiError, reportBoardPost } from "./api";
import SectionLabel from "./section-label";

// 로그인 풀림(401), 글 없음(404), 이미 신고함(409)은 다시 해도 같으므로 창을 닫는다
const CLOSING_STATUSES = new Set([401, 404, 409]);

interface ReportDialogProps {
  post: BoardPostItem;
  onClose: () => void;
  /** 접수했을 때 */
  onReported: () => void;
  /** 다시 해도 소용없는 실패 (로그인 풀림, 글 없음, 이미 신고함). 부모가 창을 닫고 안내하거나 로그인 안내를 띄운다 */
  onFailed: (error: unknown) => void;
}

/** 글 신고 확인. 이유는 필수(1자 이상)이고, 운영자만 본다 */
export default function ReportDialog({ post, onClose, onReported, onFailed }: ReportDialogProps) {
  const [reason, setReason] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const trimmedReason = reason.trim();

  const submit = useCallback(async () => {
    if (isSending || !trimmedReason) return;
    setIsSending(true);
    setError("");
    try {
      await reportBoardPost(post.post_id, trimmedReason);
      onReported();
    } catch (reportError) {
      // 다시 해도 소용없는 오류만 부모에 넘겨 창을 닫는다. 나머지는 쓴 이유를 지키고 창 안에 안내한다
      if (reportError instanceof BoardApiError && CLOSING_STATUSES.has(reportError.status)) {
        onFailed(reportError);
        return;
      }
      setError(reportError instanceof BoardApiError ? reportError.message : "신고하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [isSending, onFailed, onReported, post.post_id, trimmedReason]);

  const handleSubmit = useCallback(() => void submit(), [submit]);
  const handleClose = useCallback(() => {
    if (!isSending) onClose();
  }, [isSending, onClose]);
  const handleReasonChange = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    setReason(event.target.value);
  }, []);

  return (
    <Modal
      isOpen
      variant="dialog"
      title="이 댓글을 신고하시겠어요?"
      onClose={handleClose}
      footer={
        <div className="flex flex-col gap-2">
          {error && <p className="text-[13px] text-primary" role="alert">{error}</p>}
          <div className="flex gap-2.5">
            <Button variant="secondary" fullWidth onClick={onClose} disabled={isSending}>
              취소
            </Button>
            <Button variant="danger" fullWidth onClick={handleSubmit} isLoading={isSending} disabled={!trimmedReason}>
              신고
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4 text-left">
        <p className="break-keep text-center text-[14px] leading-relaxed text-text-secondary">
          운영자가 확인한 뒤 규칙에 맞지 않으면 숨겨요.
        </p>
        <div>
          <SectionLabel htmlFor="board-report-reason" required>신고 이유</SectionLabel>
          <Textarea
            id="board-report-reason"
            placeholder="어떤 점이 문제인지 알려 주세요"
            rows={3}
            required
            value={reason}
            onChange={handleReasonChange}
            maxLength={BOARD_POST_MAX_LENGTH}
            currentLength={reason.length}
          />
        </div>
      </div>
    </Modal>
  );
}
