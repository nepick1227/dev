"use client";

import { useCallback } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { SendIcon } from "@/components/ui/icons";
import { BOARD_POST_MAX_LENGTH } from "@/lib/board";

interface PostTextFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSending: boolean;
  placeholder: string;
  /** 입력칸 이름 (화면 읽기 프로그램용) */
  inputLabel: string;
  /** 보내기 버튼 이름 (화면 읽기 프로그램용). submitText가 없으면 보내기 아이콘만 보인다 */
  submitLabel: string;
  /** 아이콘 대신 버튼에 쓸 글자 (예: 저장) */
  submitText?: string;
  /** 보내기 버튼을 막을 조건 (빈 글은 늘 막는다) */
  submitDisabled?: boolean;
  /** 있으면 입력칸 아래 왼쪽에 취소 버튼을 둔다 (답글, 수정) */
  onCancel?: () => void;
  autoFocus?: boolean;
}

/** 이 글자 수부터 글자 수를 보여 준다 */
const COUNTER_VISIBLE_FROM = 150;

/**
 * 네 픽의 한 줄 글 입력칸 (댓글, 답글, 수정 공용). 200자.
 * 글자 수는 입력칸 아래 오른쪽 (공통 폼 규칙). 한 줄 입력칸이라 한도에 가까울 때만 보여 준다.
 */
export default function PostTextForm({
  value,
  onChange,
  onSubmit,
  isSending,
  placeholder,
  inputLabel,
  submitLabel,
  submitText,
  submitDisabled = false,
  onCancel,
  autoFocus = false,
}: PostTextFormProps) {
  const isEmpty = value.trim().length === 0;

  const handleSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  }, [onSubmit]);

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value.slice(0, BOARD_POST_MAX_LENGTH));
  }, [onChange]);

  const showCounter = value.length >= COUNTER_VISIBLE_FROM;

  return (
    <form className="flex flex-col gap-1.5" onSubmit={handleSubmit}>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={handleChange}
          maxLength={BOARD_POST_MAX_LENGTH}
          placeholder={placeholder}
          aria-label={inputLabel}
          disabled={isSending}
          autoFocus={autoFocus}
          className="h-11 min-w-0 flex-1 rounded-[12px] border-[1.5px] border-border bg-surface px-3 text-[15px] text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary disabled:bg-bg-soft"
        />
        <button
          type="submit"
          disabled={isEmpty || submitDisabled || isSending}
          aria-label={submitText ? undefined : submitLabel}
          className={`flex h-11 shrink-0 items-center justify-center rounded-[12px] bg-primary text-white transition-transform active:scale-[0.97] disabled:bg-disabled-bg disabled:text-disabled-text ${
            submitText ? "px-3.5 text-[14px] font-bold" : "w-11"
          }`}
        >
          {submitText ?? <SendIcon />}
        </button>
      </div>
      {(onCancel || showCounter) && (
        <div className="flex min-h-5 items-center justify-between">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSending}
              className="-mx-2 -my-3 min-h-11 px-2 text-[12.5px] font-semibold text-text-secondary active:text-text-primary disabled:text-disabled-text"
            >
              취소
            </button>
          ) : <span />}
          {showCounter && (
            <p className="text-right text-[12.5px] font-semibold text-text-description" aria-live="polite">
              {value.length}/{BOARD_POST_MAX_LENGTH}
            </p>
          )}
        </div>
      )}
    </form>
  );
}
