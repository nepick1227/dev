import type { NepickBoardStoreItem, NepickBoardSummary, NepickPostItem } from "@/types/database";

export interface NepickBoardListItem extends NepickBoardSummary {
  /** 로그인한 사용자가 이 게시판에서 한 곳을 골랐는지 */
  is_picked: boolean;
}

/** GET /api/nepick/boards/[slug] 응답 */
export interface NepickBoardDetail {
  board: { id: number; slug: string; food_name: string };
  isAuthenticated: boolean;
  stores: NepickBoardStoreItem[];
  /** 가게마다 앞의 글 2개 */
  posts: NepickPostItem[];
  /** 가게마다 내가 쓴 가장 최근 글. 다시 추천할 때 추천 이유로 다시 쓴다 (비로그인은 빈 목록) */
  myPosts: NepickMyPost[];
}

export interface NepickMyPost {
  board_store_id: number;
  body: string;
}
