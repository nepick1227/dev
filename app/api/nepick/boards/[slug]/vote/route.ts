import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import {
  badRequest,
  boardHasStore,
  boardNotFound,
  createNepickClient,
  findActiveBoard,
  getViewerId,
  isPositiveId,
  loginRequired,
  storeNotFound,
  writeFailed,
} from "../../../_lib/server";

interface VoteBody {
  boardStoreId?: unknown;
  value?: unknown;
}

/** 추천(1) / 비추천(-1) / 취소(0). 내 추천 가게에는 누를 수 없다 (DB가 거절) */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = checkRateLimit(req, "nepick-vote", { limit: 60, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const { data: body, error: bodyError } = await readJsonBody<VoteBody>(req, 512);
  if (bodyError) return bodyError;

  const boardStoreId = body?.boardStoreId;
  const value = body?.value;
  if (!isPositiveId(boardStoreId) || (value !== 1 && value !== 0 && value !== -1)) {
    return badRequest("잘못된 요청이에요.");
  }

  try {
    const { slug } = await params;
    const client = createNepickClient();
    const board = await findActiveBoard(client, slug);
    if (!board) return boardNotFound();
    if (!(await boardHasStore(client, board.id, boardStoreId))) return storeNotFound();

    const { error } = await client.rpc("nepick_set_vote", {
      p_user_id: viewerId,
      p_board_store_id: boardStoreId,
      p_value: value,
    });
    if (error) throw error;

    return NextResponse.json({ value });
  } catch (error) {
    return writeFailed("vote", error);
  }
}
