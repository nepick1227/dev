import { CheckIcon } from "@/components/ui/icons";

interface PickerBadgeProps {
  /** 화면 읽기와 마우스 툴팁 이름. 네 픽은 "추천완료", 내 픽 좋아요 행은 "기록완료" */
  label?: string;
}

/** [추천완료] 딱지. 화면에는 체크 아이콘만, 화면 읽기와 툴팁에는 label로 읽힌다. 모양이 바뀌면 이 파일만 고친다 */
export default function PickerBadge({ label = "추천완료" }: PickerBadgeProps) {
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
