import { NextRequest, NextResponse } from "next/server";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import {
  badRequest,
  createNepickClient,
  DAILY_LIMIT_MESSAGE,
  getViewerId,
  isPositiveId,
  loginRequired,
  writeFailed,
} from "../_lib/server";

interface ReportBody {
  postId?: unknown;
  reason?: unknown;
}

/**
 * 글 신고. 이유는 선택(200자). 같은 글은 한 번, 24시간에 20건까지 (DB가 센다).
 * 신고 내용은 운영자만 Supabase에서 본다.
 */
export async function POST(req: NextRequest) {
  const rateLimited = checkRateLimit(req, "nepick-report", { limit: 10, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const { data: body, error: bodyError } = await readJsonBody<ReportBody>(req, 2 * 1024);
  if (bodyError) return bodyError;

  const postId = body?.postId;
  if (body?.reason !== undefined && typeof body.reason !== "string") return badRequest("잘못된 요청이에요");
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (!isPositiveId(postId)) return badRequest("잘못된 요청이에요");
  if (reason.length > NEPICK_POST_MAX_LENGTH) {
    return badRequest(`신고 이유는 ${NEPICK_POST_MAX_LENGTH}자 이하로 써 주세요`);
  }

  try {
    const client = createNepickClient();
    const { error } = await client.rpc("nepick_report", {
      p_user_id: viewerId,
      p_board_store_id: null,
      p_post_id: postId,
      p_reason: reason || null,
    });
    if (error) throw error;

    return NextResponse.json({ reported: true });
  } catch (error) {
    return writeFailed("report", error, { nepick_rate_limited: DAILY_LIMIT_MESSAGE });
  }
}
