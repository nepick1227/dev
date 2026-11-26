import { NextRequest, NextResponse } from "next/server";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import { containsBannedPostWord } from "@/utils/banned-words";
import {
  badRequest,
  boardHasStore,
  boardNotFound,
  createNepickClient,
  findActiveBoard,
  getViewerId,
  isPositiveId,
  loadFailed,
  loginRequired,
  storeNotFound,
  writeFailed,
} from "../../../_lib/server";

/** 가게 카드를 펼쳤을 때 그 가게의 글 전체. 비로그인도 볼 수 있다 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = checkRateLimit(req, "nepick-posts", { limit: 120, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const boardStoreId = Number(req.nextUrl.searchParams.get("boardStoreId"));
  if (!Number.isSafeInteger(boardStoreId) || boardStoreId <= 0) {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  try {
    const { slug } = await params;
    const client = createNepickClient();
    const board = await findActiveBoard(client, slug);
    if (!board) return boardNotFound();

    const { data, error } = await client.rpc("nepick_list_posts", {
      p_board_id: board.id,
      p_viewer_id: await getViewerId(),
      p_board_store_id: boardStoreId,
    });
    if (error) throw error;

    return NextResponse.json({ posts: data ?? [] });
  } catch (error) {
    return loadFailed("posts", error);
  }
}

interface AddPostBody {
  boardStoreId?: unknown;
  body?: unknown;
}

/** 일반 댓글 쓰기. 1~200자, 금칙어 검사. 연속 작성 제한은 DB가 센다 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = checkRateLimit(req, "nepick-post-write", { limit: 20, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const { data: input, error: bodyError } = await readJsonBody<AddPostBody>(req, 2 * 1024);
  if (bodyError) return bodyError;

  const boardStoreId = input?.boardStoreId;
  const body = typeof input?.body === "string" ? input.body.trim() : "";
  if (!isPositiveId(boardStoreId)) return badRequest("잘못된 요청이에요.");
  if (body.length < 1 || body.length > NEPICK_POST_MAX_LENGTH) {
    return badRequest(`댓글은 1자 이상 ${NEPICK_POST_MAX_LENGTH}자 이하로 써 주세요.`);
  }
  if (containsBannedPostWord(body)) {
    return badRequest("쓸 수 없는 표현이 들어 있어요. 고쳐서 다시 써 주세요.", "nepick_banned_word");
  }

  try {
    const { slug } = await params;
    const client = createNepickClient();
    const board = await findActiveBoard(client, slug);
    if (!board) return boardNotFound();
    if (!(await boardHasStore(client, board.id, boardStoreId))) return storeNotFound();

    const { data, error } = await client.rpc("nepick_add_post", {
      p_user_id: viewerId,
      p_board_store_id: boardStoreId,
      p_body: body,
    });
    if (error) throw error;

    return NextResponse.json({ postId: data as number });
  } catch (error) {
    return writeFailed("add-post", error);
  }
}
