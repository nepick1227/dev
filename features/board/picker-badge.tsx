import { CheckIcon } from "@/components/ui/icons";

/** [추천완료] 딱지. 화면에는 체크 아이콘만, 화면 읽기에는 "추천완료"로 읽힌다. 이름이 바뀌면 이 파일만 고친다 */
export default function PickerBadge() {
  return (
    <span
      role="img"
      aria-label="추천완료"
      title="추천완료"
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-text"
    >
      <CheckIcon size={12} />
    </span>
  );
}
