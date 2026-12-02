"use client";

import { useCallback, useState } from "react";
import type { ChangeEvent } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import type { NepickPostItem } from "@/types/database";
import { reportNepickPost } from "./api";
import SectionLabel from "./section-label";

interface ReportDialogProps {
  post: NepickPostItem;
  onClose: () => void;
  /** 접수했을 때 */
  onReported: () => void;
  /** 실패했을 때 (이미 신고함, 로그인 풀림 등). 부모가 안내하거나 로그인 안내를 띄운다 */
  onFailed: (error: unknown) => void;
}

/** 글 신고 확인. 이유는 선택이고, 운영자만 본다 */
export default function ReportDialog({ post, onClose, onReported, onFailed }: ReportDialogProps) {
  const [reason, setReason] = useState("");
  const [isSending, setIsSending] = useState(false);

  const submit = useCallback(async () => {
    setIsSending(true);
    try {
      await reportNepickPost(post.post_id, reason.trim());
      onReported();
    } catch (error) {
      onFailed(error);
    } finally {
      setIsSending(false);
    }
  }, [onFailed, onReported, post.post_id, reason]);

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
      title="이 글을 신고하시겠어요?"
      onClose={handleClose}
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" fullWidth onClick={onClose} disabled={isSending}>
            취소
          </Button>
          <Button variant="danger" fullWidth onClick={handleSubmit} isLoading={isSending}>
            신고
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 text-left">
        <p className="break-keep text-center text-[14px] leading-relaxed text-text-secondary">
          운영자가 확인한 뒤 규칙에 맞지 않으면 숨겨요.
        </p>
        <div>
          <SectionLabel htmlFor="nepick-report-reason">신고 이유 (선택)</SectionLabel>
          <Textarea
            id="nepick-report-reason"
            placeholder="어떤 점이 문제인지 알려 주세요"
            rows={3}
            value={reason}
            onChange={handleReasonChange}
            maxLength={NEPICK_POST_MAX_LENGTH}
            currentLength={reason.length}
          />
        </div>
      </div>
    </Modal>
  );
}
