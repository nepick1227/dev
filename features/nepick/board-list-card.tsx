import Image from "next/image";
import Link from "next/link";
import { formatBoardCount } from "@/lib/nepick";
import { getBoardPhoto } from "./board-photos";
import PickerBadge from "./picker-badge";
import type { NepickBoardListItem } from "./types";

interface BoardListCardProps {
  board: NepickBoardListItem;
  /** 처음 화면에 보이는 카드만 먼저 불러온다 */
  isAboveFold: boolean;
}

/**
 * 게시판 목록 카드. 카드 전체에 음식 사진을 깔고 아래쪽을 어둡게 덮어 흰 글자를 올린다.
 * 사진이 없는 게시판은 어두운 기본 배경을 쓴다.
 */
export default function BoardListCard({ board, isAboveFold }: BoardListCardProps) {
  const photo = getBoardPhoto(board.slug);

  return (
    <Link
      href={`/nepick/${board.slug}`}
      className="relative isolate flex min-h-[148px] flex-col justify-end gap-1.5 overflow-hidden rounded-[18px] bg-linear-to-br from-text-body to-text-primary p-4 text-white transition-[transform,filter] duration-200 active:scale-[0.99] md:hover:brightness-110"
    >
      {photo && (
        <Image
          src={photo}
          alt=""
          fill
          sizes="(min-width: 768px) 720px, 100vw"
          priority={isAboveFold}
          className="-z-10 object-cover"
        />
      )}
      {/* 사진 위 글자가 읽히도록 아래쪽을 어둡게 */}
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/45 to-black/5" />

      <span className="flex items-center justify-between gap-2">
        {/* 게시판 이름 옆에 추천 N · 가게 N. 글자 크기가 달라서 가운데가 아니라 글자 아랫선에 맞춘다 */}
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="min-w-0 truncate text-[20px] font-[800] tracking-[-0.5px]">{board.food_name}</span>
          <span className="shrink-0 whitespace-nowrap text-[13px] text-white/80">
            추천 {formatBoardCount(board.pick_count)} · 가게 {formatBoardCount(board.store_count)}
          </span>
        </span>
        {board.is_picked && <PickerBadge />}
      </span>
      <span className="text-[14px] leading-snug text-white/90">
        네 픽 피셜 인생 맛집 순위
      </span>
      <span className="truncate text-[13px] text-white/80">
        {board.top_store_name ? (
          <>
            1위 <strong className="font-bold text-white">{board.top_store_name}</strong>
          </>
        ) : (
          "아직 추천이 없어요"
        )}
      </span>
    </Link>
  );
}
