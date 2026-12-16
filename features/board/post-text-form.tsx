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
  /** 있으면 보내기·저장 버튼 바로 아래 가운데에 취소 버튼을 둔다 (답글, 수정, 내 픽 메모) */
  onCancel?: () => void;
  autoFocus?: boolean;
  /** 최대 글자 수 (기본 200자, 네 픽 글). 내 픽 좋아요 메모는 100자 */
  maxLength?: number;
}

/** 한도까지 이만큼 남으면 글자 수를 보여 준다 (200자 → 150자부터) */
const COUNTER_REMAINING = 50;

/**
 * 네 픽의 한 줄 글 입력칸 (댓글, 답글, 수정 공용). 200자. 내 픽 좋아요 메모도 같은 모양을 쓴다.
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
  maxLength = BOARD_POST_MAX_LENGTH,
}: PostTextFormProps) {
  const isEmpty = value.trim().length === 0;

  const handleSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  }, [onSubmit]);

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value.slice(0, maxLength));
  }, [maxLength, onChange]);

  const showCounter = value.length >= Math.max(0, maxLength - COUNTER_REMAINING);

  return (
    // 2열 그리드: [입력칸 | 보내기·저장]. 아래 줄의 취소를 저장 버튼과 같은 열 가운데에 맞추려고 그리드를 쓴다
    <form className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5" onSubmit={handleSubmit}>
      <input
        type="text"
        value={value}
        onChange={handleChange}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={inputLabel}
        disabled={isSending}
        autoFocus={autoFocus}
        className="h-11 min-w-0 rounded-[12px] border-[1.5px] border-border bg-surface px-3 text-[15px] text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary disabled:bg-bg-soft"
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
      {/* 아래 줄: 글자 수는 입력칸 아래 오른쪽(취소가 없으면 맨 오른쪽), 취소는 저장 버튼 바로 아래 가운데 */}
      {showCounter && (
        <p
          className={`min-h-5 justify-self-end text-right text-[12px] font-semibold leading-5 text-text-description ${onCancel ? "" : "col-span-2"}`}
          aria-live="polite"
        >
          {value.length}/{maxLength}
        </p>
      )}
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={isSending}
          className={`-my-3 min-h-11 justify-self-center px-2 text-[12px] font-semibold text-text-secondary active:text-text-primary disabled:text-disabled-text ${showCounter ? "" : "col-start-2"}`}
        >
          취소
        </button>
      )}
    </form>
  );
}
