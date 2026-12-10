"use client";

import { useCallback, useState } from "react";
import { HeartIcon } from "@/components/ui/icons";
import { IS_LIKE_PREVIEW } from "@/lib/feature-flags";

interface LikeButtonProps {
  storeId: number;
  /** 아이콘 크기. 터치 영역은 크기와 상관없이 40px 이상이다 */
  size?: number;
  /** round: 아이콘만 있는 원형(목록·기록 카드). square: 46px 테두리 사각형(홈 가게 카드 CTA 왼쪽, H1안) */
  variant?: "round" | "square";
  className?: string;
}

/**
 * 좋아요(하트) 버튼 자리 미리보기.
 * 하트는 기록과 별개로 "가보고 싶은 곳 / 또 가고 싶은 찐 맛집"을 표시한다. 같은 가게면 어느 화면에서든 같은 상태다.
 * 저장 기능은 아직 없다: 누르면 이 화면에서만 채워졌다 비워진다. 운영에서는 IS_LIKE_PREVIEW로 숨긴다.
 * 자리 목록과 남은 일은 docs/like-heart-placement.md를 본다.
 */
export default function LikeButton({ storeId, size = 20, variant = "round", className = "" }: LikeButtonProps) {
  const [liked, setLiked] = useState(false);

  const handleClick = useCallback((e: React.MouseEvent) => {
    // 카드 전체를 누르는 동작(가게 열기 등)과 겹치지 않게 한다
    e.stopPropagation();
    setLiked((prev) => !prev);
  }, []);

  if (!IS_LIKE_PREVIEW) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={liked}
      aria-label={liked ? "좋아요 취소" : "좋아요"}
      data-store-id={storeId}
      className={[
        "flex shrink-0 items-center justify-center transition-colors active:bg-bg",
        variant === "square"
          ? `h-[46px] w-[46px] rounded-xl border ${liked ? "border-primary-border bg-primary-soft" : "border-border bg-surface"}`
          : "h-10 w-10 rounded-full",
        liked ? "text-primary" : "text-text-tertiary",
        className,
      ].join(" ")}
    >
      <HeartIcon size={size} filled={liked} />
    </button>
  );
}
