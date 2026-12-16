"use client";

import { useCallback } from "react";
import Toast from "@/components/ui/Toast";
import { HeartIcon } from "@/components/ui/icons";
import { useToast } from "@/hooks/use-toast";
import { formatLikeCount } from "@/lib/board";
import { toggleLike, useLikeState } from "./like-store";

interface LikeButtonProps {
  storeId: number;
  /** 아이콘 크기. 터치 영역은 크기와 상관없이 40px 이상이다 */
  size?: number;
  /**
   * round: 아이콘만 있는 원형(목록·기록 카드)
   * square: 46px 테두리 사각형(홈 가게 카드 CTA 왼쪽, H1안)
   * count: 하트 + 수 테두리 박스 [♥ N](네 픽 게시판 카드 오른쪽 위). serverCount가 있어야 한다
   */
  variant?: "round" | "square" | "count";
  /** count: 서버가 준 하트 수(내 하트 포함 여부는 serverLiked) */
  serverCount?: number;
  /** 내 하트 목록을 받기 전에 보여 줄 상태, 하트 수 계산의 기준 */
  serverLiked?: boolean;
  /** 저장 실패 토스트 위치 (네 픽 게시판은 하단 버튼 줄 위) */
  toastPosition?: "default" | "above-action-bar";
  className?: string;
}

/**
 * 좋아요(하트) 버튼. "가보고 싶은 곳 / 또 가고 싶은 찐 맛집"을 표시하고, 같은 가게면 어느 화면에서든 같은 상태다.
 * 누르면 화면에 먼저 반영하고 저장한다. 실패하면 되돌리고 토스트, 비로그인이면 로그인 안내를 띄운다.
 * 하트 수는 네 픽(count)에서만 보여 준다.
 */
export default function LikeButton({
  storeId,
  size = 20,
  variant = "round",
  serverCount,
  serverLiked = false,
  toastPosition = "default",
  className = "",
}: LikeButtonProps) {
  const { isLiked: storedLiked, isPending, isReady } = useLikeState(storeId);
  const { toast, showToast } = useToast();
  const liked = isReady ? storedLiked : serverLiked;

  const handleClick = useCallback(async (e: React.MouseEvent) => {
    // 카드 전체를 누르는 동작(가게 열기 등)과 겹치지 않게 한다
    e.stopPropagation();
    const result = await toggleLike(storeId);
    // 누르면 어디에 담겼는지, 떼면 취소됐는지 알려 준다 (내 픽 좋아요 목록의 취소 토스트와 같은 문구)
    if (result === "liked") showToast("내 픽 좋아요에 담았어요");
    else if (result === "unliked") showToast("좋아요를 취소했어요");
    else if (result === "error") showToast("하트를 저장하지 못했어요. 다시 시도해 주세요.");
  }, [showToast, storeId]);

  const label = liked ? "좋아요 취소" : "좋아요";
  const toastElement = toast.message ? (
    <Toast message={toast.message} visible={toast.visible} position={toastPosition} />
  ) : null;

  if (variant === "count") {
    // 서버 하트 수에서 서버 기준 내 하트를 빼고 지금 내 하트를 더한다 (다시 불러오지 않아도 바로 맞는 수)
    const count = (serverCount ?? 0) - (serverLiked ? 1 : 0) + (liked ? 1 : 0);
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          aria-pressed={liked}
          aria-label={`${label}, 좋아요 ${Math.max(0, count)}개`}
          data-store-id={storeId}
          className={[
            // 테두리 박스 [♥ N]: 홈 카드 사각 하트(square)처럼 누르면 primary-soft 바탕 + primary-border 테두리
            "flex h-10 min-w-14 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-[10px] border px-2.5 text-[13px] transition-transform active:scale-[0.97]",
            liked
              ? "border-primary-border bg-primary-soft font-bold text-primary"
              : "border-border bg-surface font-semibold text-text-secondary active:bg-bg-soft",
            isPending ? "opacity-70" : "",
            className,
          ].join(" ")}
        >
          <HeartIcon size={size} filled={liked} />
          {formatLikeCount(count)}
        </button>
        {toastElement}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={liked}
        aria-label={label}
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
      {toastElement}
    </>
  );
}
