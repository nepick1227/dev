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
  /** 가게 좌표. 웹 지도에 게시판 가게 핀을 그릴 때 쓴다 */
  storeLocations?: { store_id: number; lat: number; lng: number }[];
}

export interface NepickMyPost {
  board_store_id: number;
  body: string;
}

/** 게시판 화면이 가게 카드에 내려 주는 공통 동작 */
export interface NepickCardActions {
  /** 로그인했으면 true. 아니면 로그인 안내를 띄우고 false (로그인 뒤 이 게시판으로 돌아온다) */
  ensureLogin: () => boolean;
  /** 게시판(순위, 추천 수, 미리보기 글)을 다시 불러온다 */
  refresh: () => Promise<void>;
  /** 토스트 안내 */
  notify: (message: string) => void;
  /** 쓰기 실패 처리. 로그인이 풀렸으면(401) 로그인 안내를 띄우고, 아니면 오류 문구(없으면 fallback)를 토스트로 */
  handleError: (error: unknown, fallback: string) => void;
}
