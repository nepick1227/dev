/**
 * 운영자 알림 (네 픽 신고·음식 제안 접수). 서버 라우트에서만 쓴다.
 *
 * 슬랙 Incoming Webhook으로 채널에 메시지를 보낸다. 환경변수:
 * - SLACK_WEBHOOK_URL: 웹훅 주소(비밀값, https://hooks.slack.com/services/...). 없으면 보내지 않고 넘어간다 (로컬 개발 등)
 *   받는 채널을 바꾸려면 슬랙에서 다른 채널로 웹훅을 새로 만들어 이 값만 바꾸면 된다
 *
 * 알림 실패는 신고·제안 접수를 막지 않는다. 서버 로그에만 남긴다.
 */

const SLACK_WEBHOOK_PREFIX = "https://hooks.slack.com/";

const PRODUCTION_DB_LABEL = "운영";
const UNKNOWN_DB_LABEL = "알 수 없음";

/**
 * Supabase 프로젝트 ref(https://<ref>.supabase.co) → 알림 제목 앞에 붙이는 DB 이름.
 * 개발·운영 DB가 같은 슬랙 채널로 알림을 보내므로 어느 DB에서 온 신고인지 구분한다. ref는 공개값이다.
 * Supabase 프로젝트를 새로 만들거나 바꾸면 이 목록도 함께 고친다 (안 고치면 알림이 "알 수 없음"으로 온다)
 */
const SUPABASE_DB_LABELS: Record<string, string> = {
  mgmckbmthnhdepdlbxpt: PRODUCTION_DB_LABEL,
  naccuashlrdatyubgwtt: "개발",
};

/** 지금 서버가 쓰는 Supabase DB 이름. 목록에 없거나 주소를 읽지 못하면 "알 수 없음" */
function getDbLabel() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  let ref = "";
  try {
    ref = url ? new URL(url).hostname.split(".")[0] : "";
  } catch {
    // 주소를 읽지 못하면 아래에서 "알 수 없음"으로 처리한다
  }
  const label = SUPABASE_DB_LABELS[ref];
  if (!label) {
    console.warn("[AdminNotice] Supabase 프로젝트를 알 수 없어요. admin-notify.ts의 SUPABASE_DB_LABELS를 확인해 주세요:", ref || "(주소 없음)");
    return UNKNOWN_DB_LABEL;
  }
  return label;
}

/** 운영 DB에서 보내는 알림인지. 운영일 때만 nepick.kr 링크를 붙인다 (개발 DB에만 있는 게시판으로 잘못 안내하지 않게) */
export function isProductionDb() {
  return getDbLabel() === PRODUCTION_DB_LABEL;
}
const SEND_TIMEOUT_MS = 5_000;
/** 알림에 넣는 사용자 글 최대 길이 (DB 제한 200자보다 넉넉하게) */
const MAX_FIELD_LENGTH = 500;

interface AdminNotice {
  /** 메시지 첫 줄(굵게). 앞에 [네픽·운영]/[네픽·개발]이 붙는다. 예: (글 #123) 신고 접수: 햄버거 > 포온스수제버거 */
  title: string;
  /** 본문 줄. 사용자 입력이 들어가므로 각 값은 noticeSafeText로 감싼다 */
  lines: string[];
}

/**
 * 알림에 넣을 사용자 글. 줄바꿈을 한 줄로 합치고 길이를 자른 뒤,
 * 슬랙 서식 문자(&, <, >)를 바꿔 @channel 호출이나 링크로 바뀌지 않게 한다
 */
export function noticeSafeText(value: string | null | undefined) {
  if (!value) return "(없음)";
  const singleLine = value.replace(/[\r\n]+/g, " ").trim();
  const clipped = singleLine.length > MAX_FIELD_LENGTH ? `${singleLine.slice(0, MAX_FIELD_LENGTH)}…` : singleLine;
  return clipped.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** 알림에 적는 한국 시각. 예: 2026. 12. 8. 오후 3:12:05 */
export function formatKoreanTime(value: string | Date) {
  return new Date(value).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
}

export async function sendAdminNotice({ title, lines }: AdminNotice) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn("[AdminNotice] SLACK_WEBHOOK_URL이 없어 슬랙 알림을 보내지 않았어요:", title);
    return;
  }
  if (!webhookUrl.startsWith(SLACK_WEBHOOK_PREFIX)) {
    console.error("[AdminNotice] SLACK_WEBHOOK_URL이 슬랙 웹훅 주소가 아니에요");
    return;
  }

  const text = [
    `*[네픽·${getDbLabel()}] ${title}*`,
    ...lines,
    "",
    `접수 시각: ${formatKoreanTime(new Date())}`,
  ].join("\n");

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error("[AdminNotice] 슬랙 알림 실패", response.status, await response.text().catch(() => ""));
    }
  } catch (error) {
    console.error("[AdminNotice] 슬랙 알림 오류", error instanceof Error ? error.message : error);
  }
}
