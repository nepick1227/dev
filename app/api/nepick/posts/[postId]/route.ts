import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/http";
import { badRequest, createNepickClient, getViewerId, loginRequired, writeFailed } from "../../_lib/server";

/**
 * 본인 글 삭제. 글은 화면에서만 사라지고 행은 남는다 (연속 작성 제한에 계속 센다).
 * 추천 이유 글을 지워도 추천은 유지된다. 남의 글이면 DB가 nepick_post_not_found로 거절한다.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ postId: string }> }) {
  const rateLimited = checkRateLimit(req, "nepick-post-delete", { limit: 30, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const { postId: rawPostId } = await params;
  const postId = Number(rawPostId);
  if (!/^\d{1,15}$/.test(rawPostId) || !Number.isSafeInteger(postId) || postId <= 0) {
    return badRequest("잘못된 요청이에요.");
  }

  try {
    const client = createNepickClient();
    const { error } = await client.rpc("nepick_delete_post", { p_user_id: viewerId, p_post_id: postId });
    if (error) throw error;

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return writeFailed("delete-post", error);
  }
}
