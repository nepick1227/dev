import { TrophyIcon } from "@/components/ui/icons";

interface NepickIndexBadgeProps {
  /** 배지 글자. 예: "칼국수 네픽지수 12", "네픽지수 12" */
  label: string;
  /** 지수가 0이면 회색으로 낮춘다 (네 픽 게시판 카드) */
  muted?: boolean;
  className?: string;
}

/**
 * 네픽지수 배지: 노랑(warning) 바탕 + 트로피. 홈 가게 카드와 네 픽 게시판 카드가 같은 모양을 쓴다.
 * 빨강(primary)은 버튼·순위와 겹쳐서 지표에는 쓰지 않는다.
 */
export default function NepickIndexBadge({ label, muted = false, className = "" }: NepickIndexBadgeProps) {
  return (
    <span
      className={[
        "inline-flex max-w-full items-center gap-1 rounded-[7px] px-[7px] py-[3px] text-[11px] font-bold ring-1 ring-inset",
        muted
          ? "bg-bg-soft text-text-secondary ring-border"
          : "bg-warning-soft text-warning-text ring-warning-border",
        className,
      ].join(" ")}
    >
      <TrophyIcon size={12} className="shrink-0" />
      <span className="min-w-0 truncate">{label}</span>
    </span>
  );
}
