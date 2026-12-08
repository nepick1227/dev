import { after, NextRequest, NextResponse } from "next/server";
import { NEPICK_FOOD_NAME_MAX_LENGTH } from "@/lib/nepick";
import { noticeSafeText, sendAdminNotice } from "@/lib/notify/admin-notify";
import { checkRateLimit, readJsonBody } from "@/lib/security/http";
import { containsBannedPostWord } from "@/utils/banned-words";
import {
  badRequest,
  bannedWordFound,
  cleanNepickText,
  createNepickClient,
  DAILY_LIMIT_MESSAGE,
  getViewerId,
  loginRequired,
  writeFailed,
} from "../_lib/server";

interface SuggestionBody {
  foodName?: unknown;
}

const FOOD_NAME_LENGTH_MESSAGE = `음식 이름은 1자 이상 ${NEPICK_FOOD_NAME_MAX_LENGTH}자 이하로 써 주세요`;

/** 음식 제안. 이름 1~20자. 24시간에 5건까지 (DB가 센다). 운영자만 본다 */
export async function POST(req: NextRequest) {
  const rateLimited = checkRateLimit(req, "nepick-suggestion", { limit: 10, windowMs: 60_000 });
  if (rateLimited) return rateLimited;

  const viewerId = await getViewerId();
  if (!viewerId) return loginRequired();

  const { data: body, error: bodyError } = await readJsonBody<SuggestionBody>(req, 512);
  if (bodyError) return bodyError;

  // DB(nepick_clean_text)와 같은 기준으로 지워야 눈에 안 보이는 문자만 쓴 이름을 여기서 막는다
  const foodName = typeof body?.foodName === "string" ? cleanNepickText(body.foodName) : "";
  if (foodName.length < 1 || foodName.length > NEPICK_FOOD_NAME_MAX_LENGTH) {
    return badRequest(FOOD_NAME_LENGTH_MESSAGE);
  }
  if (containsBannedPostWord(foodName)) {
    return bannedWordFound();
  }

  try {
    const client = createNepickClient();
    const { error } = await client.rpc("nepick_suggest_food", {
      p_user_id: viewerId,
      p_food_name: foodName,
      p_reason: null,
    });
    if (error) throw error;

    // 응답을 먼저 보내고 슬랙 알림은 그 뒤에 보낸다 (알림이 늦거나 실패해도 제안은 접수됨)
    after(() =>
      sendAdminNotice({
        title: `음식 제안 접수: ${noticeSafeText(foodName)}`,
        lines: [
          "네 픽에 새 음식 제안이 접수됐어요.",
          "",
          `음식 이름: ${noticeSafeText(foodName)}`,
          `제안한 사용자 id: ${viewerId}`,
          "",
          "제안 목록은 Supabase의 nepick_suggestions 테이블에서 볼 수 있어요.",
        ],
      })
    );

    return NextResponse.json({ suggested: true });
  } catch (error) {
    return writeFailed("suggestion", error, {
      nepick_invalid_text: FOOD_NAME_LENGTH_MESSAGE,
      nepick_rate_limited: DAILY_LIMIT_MESSAGE,
    });
  }
}
