import { CheckIcon } from "@/components/ui/icons";

interface PickerBadgeProps {
  /** 화면 읽기와 마우스 툴팁 이름. 네 픽은 "추천완료", 내 픽 좋아요 행은 "내 픽" */
  label?: string;
  /** true면 체크 옆에 label 글자도 보여 준다 (내 픽 좋아요 행의 [✓ 내 픽]) */
  showLabel?: boolean;
}

/**
 * [추천완료] 딱지. 기본은 체크 아이콘만, 화면 읽기와 툴팁에는 label로 읽힌다.
 * showLabel이면 체크 + 글자 알약 모양이다. 모양이 바뀌면 이 파일만 고친다
 */
export default function PickerBadge({ label = "추천완료", showLabel = false }: PickerBadgeProps) {
  if (showLabel) {
    return (
      <span
        title={label}
        className="inline-flex h-5 shrink-0 items-center gap-0.5 rounded-full bg-success-soft pl-1.5 pr-2 text-[11px] font-bold text-success-text"
      >
        <CheckIcon size={12} />
        {label}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-text"
    >
      <CheckIcon size={12} />
    </span>
  );
}
