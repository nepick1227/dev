import { BookmarkIcon } from "@/components/ui/icons";

interface StoreStatLineProps {
  category: "restaurant" | "cafe";
  pickCount: number;
  /** 내 위치에서의 거리 글자 (예: "350m"). 없으면 뺀다 */
  distance?: string;
  className?: string;
}

const formatter = new Intl.NumberFormat("ko-KR");

/**
 * 가게 정보 줄: `음식점 · [북마크] N픽`. 홈 선택 가게 카드와 순위 리스트가 같은 모양을 쓴다.
 * N픽은 칩이 아닌 글자 줄로 둔다 (칩은 네픽지수 배지와 네 픽 좋아요 박스에만 쓴다).
 */
export default function StoreStatLine({ category, pickCount, distance, className = "" }: StoreStatLineProps) {
  return (
    <p className={`flex min-w-0 items-center gap-1 text-[12px] font-semibold text-text-secondary ${className}`}>
      <span className="shrink-0">{category === "cafe" ? "카페" : "음식점"}</span>
      {distance && (
        <>
          <span aria-hidden="true" className="text-text-muted">·</span>
          <span className="shrink-0">{distance}</span>
        </>
      )}
      <span aria-hidden="true" className="text-text-muted">·</span>
      <span className="flex shrink-0 items-center gap-0.5">
        <BookmarkIcon size={13} className="text-primary" />
        {formatter.format(pickCount)}픽
      </span>
    </p>
  );
}
