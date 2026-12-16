"use client";

import NepickIndexBadge from "@/components/ui/NepickIndexBadge";
import Button from "@/components/ui/Button";
import { MedalIcon } from "@/components/ui/icons";
import { BOARD_MY_PICK_EMOJI } from "@/lib/board";
import { getMedalColors } from "@/lib/rank-medal";
import LikeButton from "@/features/like/like-button";
import type { BoardStoreItem, BoardPostItem } from "@/types/database";
import { useIsBoardPanel } from "./panel-context";
import StorePosts from "./store-posts";
import type { BoardCardActions } from "./types";

interface BoardStoreCardProps {
  slug: string;
  rank: number;
  store: BoardStoreItem;
  /** 접었을 때 보여 주는 앞의 글 */
  previewPosts: BoardPostItem[];
  actions: BoardCardActions;
  /** "나도 추천": 이 가게를 골라 둔 추천하기 시트를 연다 */
  onPick: (store: BoardStoreItem) => void;
  /** "추천 철회": 내 추천 가게에서만 보인다 */
  onWithdraw: (store: BoardStoreItem) => void;
  /** 철회 요청을 보내는 중이면 버튼을 막는다 */
  isWithdrawing: boolean;
  /** 웹: 카드를 누르면 오른쪽 지도를 이 가게로 옮긴다 (버튼·입력칸을 누른 것은 제외) */
  onFocusMap?: (storeId: number) => void;
  /** 지도에서 핀을 누르면 이 카드로 스크롤할 때 쓰는 id */
  elementId?: string;
}

const INTERACTIVE_SELECTOR = "button, a, input, textarea, select, label";

/** 게시판 안 가게 한 곳. 하트, 나도 추천, 댓글 읽기와 댓글을 모두 카드 안에서 한다 */
export default function BoardStoreCard({
  slug,
  rank,
  store,
  previewPosts,
  actions,
  onPick,
  onWithdraw,
  isWithdrawing,
  onFocusMap,
  elementId,
}: BoardStoreCardProps) {
  // 내 추천 줄을 눌러 이 카드로 스크롤할 때 위 여백. 모바일은 화면 위에 고정된 헤더(56px) 아래로 맞춘다
  const isPanel = useIsBoardPanel();
  // 전체 주소 (도로명 우선). 길면 줄을 바꿔 다 보여 준다
  const address = store.road_address || store.address;
  const medal = getMedalColors(rank);

  return (
    <article
      id={elementId}
      onClick={
        onFocusMap
          ? (event) => {
              if ((event.target as Element).closest(INTERACTIVE_SELECTOR)) return;
              onFocusMap(store.store_id);
            }
          : undefined
      }
      className={`flex ${isPanel ? "scroll-mt-3" : "scroll-mt-[68px]"} flex-col gap-3 rounded-[18px] border border-border bg-surface p-4 ${onFocusMap ? "cursor-pointer" : ""}`}
    >
      <div className="flex items-start gap-2.5">
        {/* 1~3위는 금·은·동 메달(지도 핀과 같은 모양), 4위부터 회색 숫자. 칸 폭(22px)은 같아서 아래 줄 정렬(pl-8)이 그대로다 */}
        <span className="min-w-[22px] shrink-0 text-[18px] font-[800] leading-snug text-text-tertiary">
          <span className="sr-only">순위 </span>
          {medal ? (
            <>
              <MedalIcon rank={rank} colors={medal} size={22} className="mt-px" />
              <span className="sr-only">{rank}</span>
            </>
          ) : rank}
        </span>
        <div className="min-w-0 flex-1">
          {/* 압정(내 추천) + 가게명 + 하트·하트 수. 가게명이 길면 가게명만 남는 폭에 맞춰 말줄임표로 줄인다 */}
          <div className="flex min-w-0 items-center gap-1.5">
            {/* 내 추천 표시: 압정 이모지 (화면 읽기 프로그램에는 "내 추천"). 게시판 위 "내 추천 ○○ ›" 줄과 같은 아이콘이다 */}
            {store.is_my_pick && (
              <span className="shrink-0 text-[14px]" title="내 추천">
                <span aria-hidden="true">{BOARD_MY_PICK_EMOJI}</span>
                <span className="sr-only">내 추천</span>
              </span>
            )}
            <h2 className="min-w-0 truncate text-[16px] font-[800] text-text-primary" title={store.name}>{store.name}</h2>
            {/* 하트 + 하트 수: 가게 전체 기준(홈·내 픽에서 누른 하트 포함)이고, 네픽지수 다음 순위 기준이다.
                터치 영역(40px)은 유지하되 위아래 음수 여백으로 가게명 줄 높이를 늘리지 않는다 */}
            <span className="flex shrink-0 pl-1">
              <LikeButton
                storeId={store.store_id}
                size={15}
                variant="count"
                serverCount={store.like_count}
                serverLiked={store.is_liked}
                toastPosition="above-action-bar"
                className="-my-3"
              />
            </span>
          </div>
          <div className="mt-[3px] flex min-w-0 items-center gap-1.5">
            {address && <p className="break-keep text-[13px] leading-snug text-text-secondary">{address}</p>}
          </div>
          {/* 가게 정보(주소) 다음 줄에 이 게시판의 지표. 메달과 같이 1~3위에만 둔다. 가게명 줄은 이름과 하트만 둔다 */}
          {medal && (
            <NepickIndexBadge
              label={`네픽지수 ${store.nepick_index}`}
              muted={store.nepick_index <= 0}
              className="mt-1.5"
            />
          )}
        </div>
        {/* 카드 오른쪽 맨 위. 하트와 떨어뜨려 헷갈리지 않게 한다 */}
        <div className="shrink-0">
          {store.is_my_pick ? (
            <Button variant="secondary" size="sm" className="whitespace-nowrap" onClick={() => onWithdraw(store)} isLoading={isWithdrawing}>
              추천 철회
            </Button>
          ) : (
            <Button size="sm" className="whitespace-nowrap" onClick={() => onPick(store)}>
              나도 추천
            </Button>
          )}
        </div>
      </div>

      <StorePosts slug={slug} store={store} previewPosts={previewPosts} actions={actions} />
    </article>
  );
}
