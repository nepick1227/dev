"use client";

import { ChevronLeftIcon } from "@/components/ui/icons";

interface NepickPanelHeaderProps {
  title: string;
  /** 있으면 제목 위 작은 글씨 (홈·내 픽 패널과 같은 모양) */
  label?: string;
  /** 있으면 왼쪽에 뒤로 버튼을 둔다 */
  onBack?: () => void;
}

/** 웹 사이드바 안의 네 픽 머리말. 홈·내 픽 패널 머리말과 같은 크기와 여백을 쓴다 */
export default function NepickPanelHeader({ title, label, onBack }: NepickPanelHeaderProps) {
  if (onBack) {
    return (
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-4">
        <button
          type="button"
          onClick={onBack}
          className="-ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-bg"
          aria-label="뒤로가기"
        >
          <ChevronLeftIcon size={24} color="var(--color-text-primary)" />
        </button>
        <h2 className="min-w-0 truncate text-[17px] font-extrabold text-text-primary">{title}</h2>
      </div>
    );
  }

  return (
    <div className="shrink-0 px-[22px] pt-5">
      {label && <p className="text-[11px] font-bold text-text-tertiary">{label}</p>}
      <h2 className="mt-0.5 text-[18px] font-[800] leading-snug text-text-primary">{title}</h2>
    </div>
  );
}
