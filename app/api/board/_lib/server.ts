import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { BOARD_SLUG_PATTERN } from "@/lib/board";
import type { BoardErrorCode } from "@/types/database";

/**
 * 네 픽 테이블과 함수는 service_role만 쓸 수 있다. app/api/board 라우트 안에서만 사용한다.
 * 사용자 id는 반드시 getViewerId()로 확인한 값만 함수에 넘긴다 (요청 본문의 값을 넘기지 않는다).
 */
export function createBoardClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("board_config_missing");

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type BoardClient = ReturnType<typeof createBoardClient>;

/** Supabase 인증 서버로 확인한 로그인 사용자 id. 비로그인이면 null */
export async function getViewerId() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/** 주소의 slug로 열려 있는 게시판을 찾는다. 없으면 null */
export async function findActiveBoard(client: BoardClient, slug: string) {
  if (!BOARD_SLUG_PATTERN.test(slug)) return null;

  const { data, error } = await client
    .from("yourpick_boards")
    .select("id, slug, food_name")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  return data as { id: number; slug: string; food_name: string } | null;
}

export function boardNotFound() {
  return NextResponse.json({ error: "게시판을 찾을 수 없어요" }, { status: 404 });
}

function errorMessageOf(error: unknown) {
  return error instanceof Error
    ? error.message
    : error && typeof error === "object" && "message" in error
      ? String(error.message)
      : "unknown_error";
}

/** DB 오류 원문은 서버 로그에만 남기고 화면에는 안내 문구만 보낸다 */
export function loadFailed(scope: string, error: unknown) {
  const message = errorMessageOf(error);
  console.error(`[Board:${scope}]`, message);
  return NextResponse.json(
    { error: "네 픽을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." },
    { status: 500 }
  );
}

/** 쓰기 라우트는 로그인 관문(proxy.ts)이 막아 주지 않으므로 각자 이 응답으로 401을 돌려준다 */
export function loginRequired() {
  return NextResponse.json(
    { error: "로그인이 필요해요", code: "board_authentication_required" },
    { status: 401 }
  );
}

/** 쓰기 요청의 잘못된 입력. code가 있으면 화면이 문구 대신 code로 분기할 수 있다 */
export function badRequest(error: string, code?: string) {
  return NextResponse.json({ error, code }, { status: 400 });
}

/** 금칙어가 들어간 글. 닉네임 검사(utils/validation.ts)와 같은 문구 */
export function bannedWordFound() {
  return badRequest("사용할 수 없는 단어가 포함되어 있어요", "board_banned_word");
}

/** 네 픽 쓰기 함수가 내는 오류 이름 → 상태 코드와 안내 문구 */
const WRITE_ERRORS: Record<BoardErrorCode, { status: number; message: string }> = {
  board_authentication_required: { status: 401, message: "로그인이 필요해요" },
  board_profile_inactive: { status: 403, message: "닉네임이 있는 계정만 네 픽에 댓글을 쓸 수 있어요" },
  board_invalid_text: { status: 400, message: "댓글은 1자 이상 200자 이하로 써 주세요" },
  board_rate_limited: { status: 429, message: "잠시 후 다시 써 주세요" },
  board_not_found: { status: 404, message: "게시판을 찾을 수 없어요" },
  board_store_not_found: { status: 404, message: "가게를 찾을 수 없어요" },
  board_store_hidden: { status: 403, message: "운영자가 숨긴 가게라 추천할 수 없어요" },
  board_already_picked: { status: 409, message: "이미 이 가게를 추천했어요" },
  board_switch_required: { status: 409, message: "이 게시판에 이미 추천한 가게가 있어요" },
  board_post_not_found: { status: 404, message: "댓글을 찾을 수 없어요" },
  board_invalid_vote: { status: 400, message: "잘못된 요청이에요" },
  board_vote_on_my_pick: { status: 409, message: "내가 추천한 가게에는 누를 수 없어요" },
  board_invalid_report: { status: 400, message: "잘못된 신고예요" },
  board_already_reported: { status: 409, message: "이미 신고한 내용이에요" },
  board_report_reason_required: { status: 400, message: "신고 이유를 써 주세요" },
};

function findWriteErrorCode(message: string): BoardErrorCode | null {
  const code = message.match(/board_[a-z_]+/)?.[0];
  return code && code in WRITE_ERRORS ? (code as BoardErrorCode) : null;
}

/** 24시간 한도(신고·음식 제안)에 걸렸을 때. 잠시 뒤 다시 해도 계속 실패하므로 따로 안내한다 */
export const DAILY_LIMIT_MESSAGE = "오늘은 더 보낼 수 없어요. 내일 다시 보내 주세요.";

// DB의 yourpick_clean_text가 양 끝에서 지우는 문자와 같게 맞춘다 (공백, 눈에 안 보이는 문자)
const BOARD_TRIM_PATTERN = /^[ \t\r\n ᅟᅠ​‌‍⁠　ㅤ﻿ﾠ]+|[ \t\r\n ᅟᅠ​‌‍⁠　ㅤ﻿ﾠ]+$/g;

/** DB의 yourpick_clean_text와 같은 기준으로 양 끝을 지운다. 길이 검사를 DB와 맞추려고 쓴다 */
export function cleanBoardText(value: string) {
  return value.replace(BOARD_TRIM_PATTERN, "");
}

/**
 * 쓰기 실패 응답. DB가 알려 준 board_ 오류는 안내 문구와 code로 바꾸고,
 * 그 밖의 오류 원문은 서버 로그에만 남긴다.
 * messages로 라우트마다 안내 문구를 바꿀 수 있다 (예: 신고·제안의 하루 한도).
 */
export function writeFailed(
  scope: string,
  error: unknown,
  messages?: Partial<Record<BoardErrorCode, string>>
) {
  const message = errorMessageOf(error);
  const code = findWriteErrorCode(message);
  if (code) {
    const { status, message: defaultMessage } = WRITE_ERRORS[code];
    return NextResponse.json({ error: messages?.[code] ?? defaultMessage, code }, { status });
  }

  console.error(`[Board:${scope}]`, message);
  return NextResponse.json(
    { error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." },
    { status: 500 }
  );
}

/** 주소의 글 번호(/posts/[postId]) 검사. 1 이상의 안전한 정수가 아니면 null */
export function parsePostIdParam(raw: string): number | null {
  if (!/^\d{1,15}$/.test(raw)) return null;
  const postId = Number(raw);
  return Number.isSafeInteger(postId) && postId > 0 ? postId : null;
}

/** 요청 본문의 id 값 검사: 1 이상의 안전한 정수만 */
export function isPositiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/** 주소의 게시판에 올라온 가게인지 확인한다 (다른 게시판 가게에 쓰는 것을 막는다) */
export async function boardHasStore(client: BoardClient, boardId: number, boardStoreId: number) {
  const { data, error } = await client
    .from("yourpick_stores")
    .select("id")
    .eq("id", boardStoreId)
    .eq("board_id", boardId)
    .maybeSingle();

  if (error) throw error;
  return data !== null;
}

export function storeNotFound() {
  return NextResponse.json({ error: "가게를 찾을 수 없어요", code: "board_store_not_found" }, { status: 404 });
}
