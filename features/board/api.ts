import type { BoardPickResult, BoardPostItem, BoardStoreBadge } from "@/types/database";
import type { BoardDetail, BoardListItem } from "./types";

const DEFAULT_ERROR = "네 픽을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
const DEFAULT_WRITE_ERROR = "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";

export class BoardApiError extends Error {
  /** 서버가 알려 준 오류 이름 (예: board_switch_required). 화면에서 분기할 때 쓴다 */
  readonly code: string | null;

  constructor(message: string, readonly status: number, code?: string | null) {
    super(message);
    this.code = code ?? null;
  }
}

async function requestJson<T>(path: string, init?: RequestInit, fallbackError = DEFAULT_ERROR): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { cache: "no-store", ...init });
  } catch {
    throw new BoardApiError("네트워크 연결을 확인하고 다시 시도해 주세요", 0);
  }

  // 로그인이 풀려 proxy가 로그인 페이지로 보낸 경우 (redirect: "manual"로 보낸 요청)
  if (response.type === "opaqueredirect") {
    throw new BoardApiError("로그인이 필요해요", 401);
  }

  const data = await response.json().catch(() => null) as (T & { error?: string; code?: string }) | null;
  if (!response.ok || !data) {
    throw new BoardApiError(data?.error ?? fallbackError, response.status, data?.code);
  }
  return data;
}

/**
 * 쓰기 요청. 실패 문구는 저장 실패 기준으로 안내한다.
 * 로그인 페이지로 리다이렉트되면 따라가지 않고 401로 처리한다 (/api/stores/resolve는 proxy가 리다이렉트한다)
 */
function sendJson<T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
  return requestJson<T>(
    path,
    {
      method,
      redirect: "manual",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    DEFAULT_WRITE_ERROR
  );
}

export async function fetchBoards() {
  const { boards } = await requestJson<{ boards: BoardListItem[] }>("/api/board/boards");
  return boards;
}

export function fetchBoard(slug: string) {
  return requestJson<BoardDetail>(`/api/board/boards/${encodeURIComponent(slug)}`);
}

export async function fetchBoardStorePosts(slug: string, boardStoreId: number) {
  const { posts } = await requestJson<{ posts: BoardPostItem[] }>(
    `/api/board/boards/${encodeURIComponent(slug)}/posts?boardStoreId=${boardStoreId}`
  );
  return posts;
}

export async function fetchBoardStoreBadges(storeId: number) {
  const { badges } = await requestJson<{ badges: BoardStoreBadge[] }>(`/api/board/stores/${storeId}/badges`);
  return badges;
}

interface PickStoreInput {
  storeId: number;
  reason: string;
  /** 이미 다른 가게를 추천한 게시판에서, 바꾸기 확인을 받은 뒤에만 true */
  allowSwitch: boolean;
}

/** 추천하기 / 다른 가게로 바꾸기 */
export async function pickBoardStore(slug: string, input: PickStoreInput) {
  const { result } = await sendJson<{ result: BoardPickResult }>(
    `/api/board/boards/${encodeURIComponent(slug)}/pick`,
    "POST",
    input
  );
  return result;
}

/** 추천 철회 */
export async function unpickBoardStore(slug: string) {
  const { withdrawn } = await sendJson<{ withdrawn: boolean }>(
    `/api/board/boards/${encodeURIComponent(slug)}/pick`,
    "DELETE"
  );
  return withdrawn;
}

/** 일반 댓글 쓰기 */
export async function addBoardPost(slug: string, boardStoreId: number, body: string) {
  const { postId } = await sendJson<{ postId: number }>(
    `/api/board/boards/${encodeURIComponent(slug)}/posts`,
    "POST",
    { boardStoreId, body }
  );
  return postId;
}

/** 답글 쓰기 (한 단계만. 원 댓글에 단다) */
export async function addBoardReply(parentPostId: number, body: string) {
  const { postId } = await sendJson<{ postId: number }>(`/api/board/posts/${parentPostId}/replies`, "POST", { body });
  return postId;
}

/** 본인 글 수정 */
export async function editBoardPost(postId: number, body: string) {
  await sendJson<{ edited: boolean }>(`/api/board/posts/${postId}`, "PATCH", { body });
}

/** 본인 글 삭제 */
export async function deleteBoardPost(postId: number) {
  await sendJson<{ deleted: boolean }>(`/api/board/posts/${postId}`, "DELETE");
}

/** 추천(1) / 비추천(-1) / 취소(0) */
export async function voteBoardStore(slug: string, boardStoreId: number, value: 1 | 0 | -1) {
  await sendJson<{ value: number }>(
    `/api/board/boards/${encodeURIComponent(slug)}/vote`,
    "POST",
    { boardStoreId, value }
  );
}

/** 글 신고. 이유는 필수(1~200자) */
export async function reportBoardPost(postId: number, reason: string) {
  await sendJson<{ reported: boolean }>("/api/board/reports", "POST", { postId, reason });
}

/** 음식 제안 */
export async function suggestBoardFood(foodName: string) {
  await sendJson<{ suggested: boolean }>("/api/board/suggestions", "POST", { foodName });
}

interface KakaoPlaceInput {
  id: string;
  place_name: string;
  x: string;
  y: string;
}

/**
 * 카카오 검색으로 고른 가게를 stores에 등록하고 id를 받는다.
 * 브라우저에서 stores에 직접 쓰지 않고, 서버가 카카오에서 다시 확인한 뒤 저장한다.
 */
export async function resolveKakaoStore(place: KakaoPlaceInput) {
  const { storeId } = await sendJson<{ storeId?: number }>("/api/stores/resolve", "POST", {
    kakaoId: place.id,
    query: place.place_name,
    x: place.x,
    y: place.y,
  });
  if (typeof storeId !== "number") {
    throw new BoardApiError("가게 정보를 확인하지 못했어요. 다시 시도해 주세요.", 500);
  }
  return storeId;
}
