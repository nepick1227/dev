import { after, NextRequest, NextResponse } from "next/server";
import { BOARD_POST_MAX_LENGTH } from "@/lib/board";
import { formatKoreanTime, isProductionDb, noticeSafeText, sendAdminNotice } from "@/lib/notify/admin-notify";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import {
  badRequest,
  cleanBoardText,
  createBoardClient,
  DAILY_LIMIT_MESSAGE,
  getViewerId,
  isPositiveId,
  loginRequired,
  writeFailed,
  type BoardClient,
} from "../_lib/server";

interface ReportedPostRow {
  body: string;
  created_at: string;
  yourpick_stores: {
    stores: { name: string } | null;
    yourpick_boards: { food_name: string; slug: string } | null;
  } | null;
}

/** 신고 접수 슬랙 알림. 글 내용과 가게·게시판을 함께 적는다. 조회가 실패해도 번호만으로 보낸다 */
async function notifyReport(client: BoardClient, postId: number, reason: string, reporterId: string) {
  let post: ReportedPostRow | null = null;
  try {
    const { data } = await client
      .from("yourpick_posts")
      .select("body, created_at, yourpick_stores(stores(name), yourpick_boards(food_name, slug))")
      .eq("id", postId)
      .maybeSingle();
    post = data as unknown as ReportedPostRow | null;
  } catch {
    // 조회 실패는 무시하고 번호만 보낸다
  }

  const board = post?.yourpick_stores?.yourpick_boards;
  const storeName = post?.yourpick_stores?.stores?.name;
  // 운영 DB일 때만 운영 게시판 링크를 붙인다. 개발 DB면 이름과 slug만 적는다
  const boardText = board
    ? isProductionDb()
      ? `${noticeSafeText(board.food_name)} (https://nepick.kr/yourpick/${board.slug})`
      : `${noticeSafeText(board.food_name)} (slug: ${noticeSafeText(board.slug)})`
    : "(확인 못 함)";

  await sendAdminNotice({
    // 예: (글 #123) 신고 접수: 햄버거 > 포온스수제버거. 게시판·가게를 못 찾으면 번호만 적는다
    title: board && storeName
      ? `(글 #${postId}) 신고 접수: ${noticeSafeText(board.food_name)} > ${noticeSafeText(storeName)}`
      : `(글 #${postId}) 신고 접수`,
    lines: [
      "네 픽에 글 신고가 접수됐어요.",
      "",
      `게시판: ${boardText}`,
      `가게: ${noticeSafeText(storeName)}`,
      `글 번호: ${postId}`,
      `글 내용: ${noticeSafeText(post?.body)}`,
      `글 작성 시각: ${post?.created_at ? formatKoreanTime(post.created_at) : "(확인 못 함)"}`,
      `신고 이유: ${noticeSafeText(reason)}`,
      `신고한 사용자 id: ${reporterId}`,
      "",
      "처리는 Supabase의 yourpick_reports, yourpick_posts 테이블에서 해 주세요.",
    ],
  });
}

interface ReportBody {
  postId?: unknown;
  reason?: unknown;
}

/**
 * 글 신고. 이유는 필수(1~200자). 같은 글은 한 번, 24시간에 20건까지 (DB가 센다).
 * 신고 내용은 운영자만 Supabase에서 본다.
 */
export async function POST(req: NextRequest) {
  const rateLimited = checkRateLimit(req, "board-report", { limit: 10, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const { data: body, error: bodyError } = await readJsonBody<ReportBody>(req, 2 * 1024);
  if (bodyError) return bodyError;

  const postId = body?.postId;
  if (typeof body?.reason !== "string") return badRequest("신고 이유를 써 주세요", "board_report_reason_required");
  const reason = cleanBoardText(body.reason);
  if (!isPositiveId(postId)) return badRequest("잘못된 요청이에요");
  if (reason.length < 1) return badRequest("신고 이유를 써 주세요", "board_report_reason_required");
  if (reason.length > BOARD_POST_MAX_LENGTH) {
    return badRequest(`신고 이유는 ${BOARD_POST_MAX_LENGTH}자 이하로 써 주세요`);
  }

  try {
    const client = createBoardClient();
    const { error } = await client.rpc("yourpick_report", {
      p_user_id: viewerId,
      p_board_store_id: null,
      p_post_id: postId,
      p_reason: reason,
    });
    if (error) throw error;

    // 응답을 먼저 보내고 슬랙 알림은 그 뒤에 보낸다 (알림이 늦거나 실패해도 신고는 접수됨)
    after(() => notifyReport(client, postId, reason, viewerId));

    return NextResponse.json({ reported: true });
  } catch (error) {
    return writeFailed("report", error, { board_rate_limited: DAILY_LIMIT_MESSAGE });
  }
}
