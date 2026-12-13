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
} from "../../_lib/server";

/**
 * 본인 글 삭제. 글은 화면에서만 사라지고 행은 남는다 (연속 작성 제한에 계속 센다).
 * 추천 이유 글을 지워도 추천은 유지된다. 남의 글이면 DB가 board_post_not_found로 거절한다.
 * 답글이 달린 댓글을 지우면 답글은 남고 원 댓글 자리에 "삭제된 댓글"이 보인다.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ postId: string }> }) {
  const rateLimited = checkRateLimit(req, "board-post-delete", { limit: 30, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const postId = parsePostIdParam((await params).postId);
  if (!postId) return badRequest("잘못된 요청이에요");

  try {
    const client = createBoardClient();
    const { error } = await client.rpc("yourpick_delete_post", { p_user_id: viewerId, p_post_id: postId });
    if (error) throw error;

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return writeFailed("delete-post", error);
  }
}

interface EditPostBody {
  body?: unknown;
}

/**
 * 본인 글 수정. 1~200자, 금칙어 검사. 삭제·숨김 글이나 남의 글이면 DB가 board_post_not_found로 거절한다.
 * 추천 이유 글을 고쳐도 이미 만들어진 내 픽 기록은 바뀌지 않는다.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ postId: string }> }) {
  const rateLimited = checkRateLimit(req, "board-post-edit", { limit: 20, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const postId = parsePostIdParam((await params).postId);
  if (!postId) return badRequest("잘못된 요청이에요");

  const { data: input, error: bodyError } = await readJsonBody<EditPostBody>(req, 2 * 1024);
  if (bodyError) return bodyError;

  const body = typeof input?.body === "string" ? cleanBoardText(input.body) : "";
  if (body.length < 1 || body.length > BOARD_POST_MAX_LENGTH) {
    return badRequest(`댓글은 1자 이상 ${BOARD_POST_MAX_LENGTH}자 이하로 써 주세요`);
  }
  if (containsBannedPostWord(body)) return bannedWordFound();

  try {
    const client = createBoardClient();
    const { error } = await client.rpc("yourpick_edit_post", { p_user_id: viewerId, p_post_id: postId, p_body: body });
    if (error) throw error;

    return NextResponse.json({ edited: true });
  } catch (error) {
    return writeFailed("edit-post", error);
  }
}
