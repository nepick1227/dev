/** 게시판 주소(slug) 형식. DB의 boards.slug 제약과 같다 */
export const BOARD_SLUG_PATTERN = /^(?=.{1,40}$)[a-z0-9]+(-[a-z0-9]+)*$/;

/** 카드를 펼치기 전에 보여 주는 글 수 */
export const BOARD_PREVIEW_POST_COUNT = 2;

/** 글(추천 이유, 댓글) 최대 길이. DB의 board_posts.body 제약과 같다 */
export const BOARD_POST_MAX_LENGTH = 200;

/** 가볼래요(추천 버튼) 수. 99까지는 그대로, 100부터는 "99+" */
export function formatVoteCount(count: number) {
  return count >= 100 ? "99+" : String(count);
}

/** 게시판 목록 카드의 추천 수·가게 수. 999까지는 그대로, 1000부터는 "999+" */
export function formatBoardCount(count: number) {
  return count >= 1000 ? "999+" : String(count);
}

/** 음식 제안의 음식 이름 최대 길이. DB의 board_suggest_food 검사와 같다 */
export const BOARD_FOOD_NAME_MAX_LENGTH = 20;

/** 예: "청국장 네픽지수 3" */
export function formatNepickIndex(foodName: string, index: number) {
  return `${foodName} 네픽지수 ${new Intl.NumberFormat("ko-KR").format(index)}`;
}

/** 1~3위 메달 이모지 (가게 카드, 웹 지도 핀) */
export const BOARD_RANK_MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

/** 내 추천 표시 이모지 (가게 카드 이름 앞, 게시판 위 "내 추천" 줄) */
export const BOARD_MY_PICK_EMOJI = "📌";
