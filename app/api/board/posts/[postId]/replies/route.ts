import { NextRequest, NextResponse } from "next/server";
import { BOARD_POST_MAX_LENGTH } from "@/lib/board";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import { containsBannedPostWord } from "@/utils/banned-words";
import {
  badRequest,
  bannedWordFound,
  cleanBoardText,
  createBoardClient,
  getViewerId,
  loginRequired,
  parsePostIdParam,
  writeFailed,
} from "../../../_lib/server";

interface AddReplyBody {
  body?: unknown;
}

/**
 * 답글 쓰기. 1~200자, 금칙어 검사. 한 단계만: 원 댓글이 보이는 일반 댓글이어야 한다 (DB가 확인).
 * 연속 작성 제한은 일반 댓글과 같이 센다 (1분 5개, 24시간 50개).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ postId: string }> }) {
  const rateLimited = checkRateLimit(req, "board-post-write", { limit: 20, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const parentPostId = parsePostIdParam((await params).postId);
  if (!parentPostId) return badRequest("잘못된 요청이에요");

  const { data: input, error: bodyError } = await readJsonBody<AddReplyBody>(req, 2 * 1024);
  if (bodyError) return bodyError;

  const body = typeof input?.body === "string" ? cleanBoardText(input.body) : "";
  if (body.length < 1 || body.length > BOARD_POST_MAX_LENGTH) {
    return badRequest(`답글은 1자 이상 ${BOARD_POST_MAX_LENGTH}자 이하로 써 주세요`);
  }
  if (containsBannedPostWord(body)) return bannedWordFound();

  try {
    const client = createBoardClient();
    const { data, error } = await client.rpc("yourpick_add_reply", {
      p_user_id: viewerId,
      p_parent_post_id: parentPostId,
      p_body: body,
    });
    if (error) throw error;

    return NextResponse.json({ postId: data as number });
  } catch (error) {
    return writeFailed("add-reply", error);
  }
}
