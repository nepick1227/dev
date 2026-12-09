import { NextRequest, NextResponse } from "next/server";
import { BOARD_PREVIEW_POST_COUNT } from "@/lib/board";
import { checkRateLimit } from "@/lib/security/http";
import type { BoardStoreItem } from "@/types/database";
import { boardNotFound, createBoardClient, findActiveBoard, getViewerId, loadFailed, type BoardClient } from "../../_lib/server";

/**
 * 가게마다 내가 쓴 가장 최근 일반 댓글 (삭제·숨김·답글 제외).
 * 철회했다가 다시 추천할 때 이 글을 추천 이유로 다시 쓸 수 있게 화면에 알려 준다.
 * DB의 yourpick_pick_store가 이유를 비워 보냈을 때 고르는 글과 같은 기준이다.
 */
async function findMyLatestPosts(client: BoardClient, viewerId: string, stores: BoardStoreItem[]) {
  if (stores.length === 0) return [];

  const { data, error } = await client
    .from("yourpick_posts")
    .select("board_store_id, body")
    .eq("user_id", viewerId)
    .in("board_store_id", stores.map((store) => store.board_store_id))
    .is("deleted_at", null)
    .is("parent_post_id", null)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;

  const latest = new Map<number, string>();
  for (const post of (data ?? []) as { board_store_id: number; body: string }[]) {
    if (!latest.has(post.board_store_id)) latest.set(post.board_store_id, post.body);
  }
  return [...latest].map(([board_store_id, body]) => ({ board_store_id, body }));
}

/**
 * 웹 지도 핀용 가게 좌표. yourpick_list_stores는 좌표를 내려 주지 않아서 stores에서 따로 읽는다.
 * stores는 공용 가게 정보라 비로그인에게 보여도 된다 (가게 이름·주소는 이미 내려 준다).
 */
async function findStoreLocations(client: BoardClient, stores: BoardStoreItem[]) {
  if (stores.length === 0) return [];
  const { data, error } = await client
    .from("stores")
    .select("id, lat, lng")
    .in("id", stores.map((store) => store.store_id));
  if (error) throw error;
  return ((data ?? []) as { id: number; lat: number; lng: number }[]).map(({ id, lat, lng }) => ({ store_id: id, lat, lng }));
}

/** 게시판 한 개: 가게 순위와 가게마다 앞의 글 2개. 비로그인도 볼 수 있다 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = checkRateLimit(req, "board-detail", { limit: 120, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  try {
    const { slug } = await params;
    const client = createBoardClient();
    const board = await findActiveBoard(client, slug);
    if (!board) return boardNotFound();

    const viewerId = await getViewerId();
    const [storesRes, postsRes] = await Promise.all([
      client.rpc("yourpick_list_stores", { p_board_id: board.id, p_viewer_id: viewerId }),
      client.rpc("yourpick_list_posts", {
        p_board_id: board.id,
        p_viewer_id: viewerId,
        p_per_store: BOARD_PREVIEW_POST_COUNT,
      }),
    ]);
    if (storesRes.error) throw storesRes.error;
    if (postsRes.error) throw postsRes.error;

    const stores = (storesRes.data ?? []) as BoardStoreItem[];
    const [myPosts, storeLocations] = await Promise.all([
      viewerId ? findMyLatestPosts(client, viewerId, stores) : Promise.resolve([]),
      findStoreLocations(client, stores),
    ]);

    return NextResponse.json({
      board,
      isAuthenticated: viewerId !== null,
      stores,
      posts: postsRes.data ?? [],
      myPosts,
      storeLocations,
    });
  } catch (error) {
    return loadFailed("board", error);
  }
}
