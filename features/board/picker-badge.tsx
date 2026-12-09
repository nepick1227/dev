import { CheckIcon } from "@/components/ui/icons";

/** [추천완료] 딱지. 이름이 바뀌면 이 파일만 고친다 */
export default function PickerBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-success-soft py-[3px] pr-2 pl-1.5 text-[11px] font-bold text-success-text">
      <CheckIcon size={11} />
      추천완료
    </span>
  );
}
