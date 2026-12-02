import { NextRequest, NextResponse } from "next/server";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import { containsBannedPostWord } from "@/utils/banned-words";
import type { NepickPickResult } from "@/types/database";
import {
  badRequest,
  boardNotFound,
  createNepickClient,
  findActiveBoard,
  getViewerId,
  loginRequired,
  writeFailed,
} from "../../../_lib/server";

interface PickBody {
  storeId?: unknown;
  reason?: unknown;
  allowSwitch?: unknown;
}

type RouteContext = { params: Promise<{ slug: string }> };

/**
 * 추천하기 / 다른 가게로 바꾸기.
 * 가게 등록, 이유 글, 추천, 자동 기록은 DB 함수가 한 번에 처리한다.
 * 이미 다른 가게를 추천했으면 allowSwitch가 true일 때만 바꾼다 (화면에서 확인을 받은 뒤).
 */
export async function POST(req: NextRequest, { params }: RouteContext) {
  const rateLimited = checkRateLimit(req, "nepick-pick", { limit: 20, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  // 이유 200자(한글 600바이트 남짓)와 나머지 값이 들어가는 크기
  const { data: body, error: bodyError } = await readJsonBody<PickBody>(req, 2 * 1024);
  if (bodyError) return bodyError;

  const storeId = body?.storeId;
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  const allowSwitch = body?.allowSwitch === true;

  if (typeof storeId !== "number" || !Number.isSafeInteger(storeId) || storeId <= 0) {
    return badRequest("가게를 다시 골라 주세요.");
  }
  // 그 가게에 쓴 내 글이 있으면 DB가 새 글 대신 그 글을 다시 쓰거나 고친다 (화면은 이유 칸에 미리 채워 준다)
  if (reason.length < 1 || reason.length > NEPICK_POST_MAX_LENGTH) {
    return badRequest(`추천하는 이유를 1자 이상 ${NEPICK_POST_MAX_LENGTH}자 이하로 써 주세요.`);
  }
  if (containsBannedPostWord(reason)) {
    return badRequest("쓸 수 없는 표현이 들어 있어요. 고쳐서 다시 써 주세요.", "nepick_banned_word");
  }

  try {
    const { slug } = await params;
    const client = createNepickClient();
    const board = await findActiveBoard(client, slug);
    if (!board) return boardNotFound();

    const { data, error } = await client.rpc("nepick_pick_store", {
      p_user_id: viewerId,
      p_board_id: board.id,
      p_store_id: storeId,
      p_reason: reason,
      p_allow_switch: allowSwitch,
    });
    if (error) throw error;

    return NextResponse.json({ result: data as NepickPickResult });
  } catch (error) {
    return writeFailed("pick", error);
  }
}

/** 추천 철회. 글과 자동 기록은 남고 딱지와 네픽지수만 빠진다 */
export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const rateLimited = checkRateLimit(req, "nepick-pick", { limit: 20, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  try {
    const { slug } = await params;
    const client = createNepickClient();
    const board = await findActiveBoard(client, slug);
    if (!board) return boardNotFound();

    const { data, error } = await client.rpc("nepick_unpick", {
      p_user_id: viewerId,
      p_board_id: board.id,
    });
    if (error) throw error;

    return NextResponse.json({ withdrawn: data === true });
  } catch (error) {
    return writeFailed("unpick", error);
  }
}
