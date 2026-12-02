"use client";

import { useCallback, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { NEPICK_FOOD_NAME_MAX_LENGTH } from "@/lib/nepick";
import { NepickApiError, suggestNepickFood } from "./api";
import SectionLabel from "./section-label";

interface SuggestSheetProps {
  onClose: () => void;
  onSent: () => void;
}

/** 음식 제안 시트. 운영자만 보고, 게시판은 운영자가 Supabase에서 직접 만든다 */
export default function SuggestSheet({ onClose, onSent }: SuggestSheetProps) {
  const [foodName, setFoodName] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const trimmed = foodName.trim();

  const submit = useCallback(async () => {
    // 보내는 중에 Enter를 다시 눌러도 한 번만 보낸다
    if (!trimmed || isSending) return;
    setIsSending(true);
    setError("");
    try {
      await suggestNepickFood(trimmed);
      onSent();
    } catch (sendError) {
      if (sendError instanceof NepickApiError && sendError.status === 401) {
        onClose();
        openLoginPrompt("/nepick");
        return;
      }
      setError(sendError instanceof NepickApiError ? sendError.message : "보내지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }, [isSending, onClose, onSent, trimmed]);

  const handleClose = useCallback(() => {
    if (!isSending) onClose();
  }, [isSending, onClose]);
  const handleSubmitClick = useCallback(() => void submit(), [submit]);
  const handleFormSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  }, [submit]);
  const handleNameChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setFoodName(event.target.value.slice(0, NEPICK_FOOD_NAME_MAX_LENGTH));
  }, []);

  return (
    <Modal
      isOpen
      onClose={handleClose}
      title="음식 제안하기"
      footer={
        <div className="flex flex-col gap-2">
          {error && <p className="text-[13px] text-primary" role="alert">{error}</p>}
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={handleClose} disabled={isSending}>
              취소
            </Button>
            <Button className="flex-2" onClick={handleSubmitClick} disabled={!trimmed} isLoading={isSending}>
              제안 보내기
            </Button>
          </div>
        </div>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={handleFormSubmit}
      >
        <p className="-mt-2 text-[13px] leading-normal text-text-secondary">
          게시판으로 만들었으면 하는 음식을 알려 주세요. 운영자만 볼 수 있어요.
        </p>
        <div>
          <SectionLabel htmlFor="nepick-suggest-name" required>음식 이름</SectionLabel>
          <Input
            id="nepick-suggest-name"
            placeholder="예: 칼국수"
            value={foodName}
            onChange={handleNameChange}
            maxLength={NEPICK_FOOD_NAME_MAX_LENGTH}
            autoComplete="off"
          />
        </div>
      </form>
    </Modal>
  );
}
