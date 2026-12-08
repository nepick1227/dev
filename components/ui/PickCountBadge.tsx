interface PickCountBadgeProps {
  count: number;
  className?: string;
}

const formatter = new Intl.NumberFormat("ko-KR");

/** 가게의 픽 수. 홈 랭킹 카드와 선택 가게 카드가 같은 모양을 쓴다 (`N픽`) */
export default function PickCountBadge({ count, className = "" }: PickCountBadgeProps) {
  return (
    <span className={`shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-extrabold text-primary ${className}`}>
      {formatter.format(count)}픽
    </span>
  );
}
