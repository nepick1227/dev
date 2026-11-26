import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { NEPICK_SLUG_PATTERN } from "@/lib/nepick";
import type { NepickErrorCode } from "@/types/database";

/**
 * 네 픽 테이블과 함수는 service_role만 쓸 수 있다. app/api/nepick 라우트 안에서만 사용한다.
 * 사용자 id는 반드시 getViewerId()로 확인한 값만 함수에 넘긴다 (요청 본문의 값을 넘기지 않는다).
 */
export function createNepickClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("nepick_config_missing");

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type NepickClient = ReturnType<typeof createNepickClient>;

/** Supabase 인증 서버로 확인한 로그인 사용자 id. 비로그인이면 null */
export async function getViewerId() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

/** 주소의 slug로 열려 있는 게시판을 찾는다. 없으면 null */
export async function findActiveBoard(client: NepickClient, slug: string) {
  if (!NEPICK_SLUG_PATTERN.test(slug)) return null;

  const { data, error } = await client
    .from("nepick_boards")
    .select("id, slug, food_name")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw error;
  return data as { id: number; slug: string; food_name: string } | null;
}

export function boardNotFound() {
  return NextResponse.json({ error: "게시판을 찾을 수 없어요." }, { status: 404 });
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
  console.error(`[Nepick:${scope}]`, message);
  return NextResponse.json(
    { error: "네 픽을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." },
    { status: 500 }
  );
}

/** 쓰기 라우트는 로그인 관문(proxy.ts)이 막아 주지 않으므로 각자 이 응답으로 401을 돌려준다 */
export function loginRequired() {
  return NextResponse.json(
    { error: "로그인이 필요해요", code: "nepick_authentication_required" },
    { status: 401 }
  );
}

/** 쓰기 요청의 잘못된 입력. code가 있으면 화면이 문구 대신 code로 분기할 수 있다 */
export function badRequest(error: string, code?: string) {
  return NextResponse.json({ error, code }, { status: 400 });
}

/** 금칙어가 들어간 글. 닉네임 검사(utils/validation.ts)와 같은 문구 */
export function bannedWordFound() {
  return badRequest("사용할 수 없는 단어가 포함되어 있어요", "nepick_banned_word");
}

/** 네 픽 쓰기 함수가 내는 오류 이름 → 상태 코드와 안내 문구 */
const WRITE_ERRORS: Record<NepickErrorCode, { status: number; message: string }> = {
  nepick_authentication_required: { status: 401, message: "로그인이 필요해요" },
  nepick_profile_inactive: { status: 403, message: "닉네임이 있는 계정만 네 픽에 글을 쓸 수 있어요" },
  nepick_invalid_text: { status: 400, message: "글은 1자 이상 200자 이하로 써 주세요" },
  nepick_rate_limited: { status: 429, message: "잠시 후 다시 써 주세요" },
  nepick_board_not_found: { status: 404, message: "게시판을 찾을 수 없어요" },
  nepick_store_not_found: { status: 404, message: "가게를 찾을 수 없어요" },
  nepick_store_hidden: { status: 403, message: "운영자가 숨긴 가게라 추천할 수 없어요" },
  nepick_already_picked: { status: 409, message: "이미 이 가게를 추천했어요" },
  nepick_switch_required: { status: 409, message: "이 게시판에 이미 추천한 가게가 있어요" },
  nepick_post_not_found: { status: 404, message: "글을 찾을 수 없어요" },
  nepick_invalid_vote: { status: 400, message: "잘못된 요청이에요" },
  nepick_vote_on_my_pick: { status: 409, message: "내가 추천한 가게에는 누를 수 없어요" },
  nepick_invalid_report: { status: 400, message: "잘못된 신고예요" },
  nepick_already_reported: { status: 409, message: "이미 신고한 내용이에요" },
};

function findWriteErrorCode(message: string): NepickErrorCode | null {
  const code = message.match(/nepick_[a-z_]+/)?.[0];
  return code && code in WRITE_ERRORS ? (code as NepickErrorCode) : null;
}

/**
 * 쓰기 실패 응답. DB가 알려 준 nepick_ 오류는 안내 문구와 code로 바꾸고,
 * 그 밖의 오류 원문은 서버 로그에만 남긴다.
 */
export function writeFailed(scope: string, error: unknown) {
  const message = errorMessageOf(error);
  const code = findWriteErrorCode(message);
  if (code) {
    const { status, message: userMessage } = WRITE_ERRORS[code];
    return NextResponse.json({ error: userMessage, code }, { status });
  }

  console.error(`[Nepick:${scope}]`, message);
  return NextResponse.json(
    { error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." },
    { status: 500 }
  );
}

/** 요청 본문의 id 값 검사: 1 이상의 안전한 정수만 */
export function isPositiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/** 주소의 게시판에 올라온 가게인지 확인한다 (다른 게시판 가게에 쓰는 것을 막는다) */
export async function boardHasStore(client: NepickClient, boardId: number, boardStoreId: number) {
  const { data, error } = await client
    .from("nepick_board_stores")
    .select("id")
    .eq("id", boardStoreId)
    .eq("board_id", boardId)
    .maybeSingle();

  if (error) throw error;
  return data !== null;
}

export function storeNotFound() {
  return NextResponse.json({ error: "가게를 찾을 수 없어요.", code: "nepick_store_not_found" }, { status: 404 });
}
