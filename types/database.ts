/**
 * NePick 데이터베이스 타입 정의
 * Supabase 테이블 구조와 1:1 매핑됩니다.
 * DB 스키마 변경 시 반드시 이 파일도 함께 업데이트하세요.
 */

// ── DB 테이블 타입 ──────────────────────────────────────

export interface Profile {
  id: string; // UUID (Supabase Auth user.id)
  nickname: string | null;
  birth_date: string | null; // ISO date string (YYYY-MM-DD)
  gender: "male" | "female" | "unknown";
  intro: string | null;
  profile_image: string | null; // Supabase Storage path or legacy image URL
  is_public: boolean;
  marketing_agree: boolean;
  deleted_at: string | null;     // 탈퇴 요청 시각 (null = 정상 계정)
  withdrawal_reason: string | null; // 탈퇴 사유
  created_at: string; // ISO timestamp
  updated_at: string;
}

export interface Store {
  id: number;
  kakao_id: string; // 카카오 장소 ID
  name: string;
  category: "restaurant" | "cafe";
  subcategory: string | null; // 지도 필터용 대분류 (예: 한식, 중식, 커피전문점)
  address: string; // 지번 주소
  road_address: string | null; // 도로명 주소
  lat: number;
  lng: number;
  phone: string | null;
  score: number; // 추천(+2) / 보통(+1) / 비추(0) 누적
  pick_count: number; // 총 기록 수
  created_at: string;
}

/** 좋아요(하트). 사용자 × 가게 하나에 하나. RLS로 본인 행만 읽고 넣고 지운다 */
export interface StoreLike {
  user_id: string;
  store_id: number;
  created_at: string;
  /** 본인만 보는 100자 메모. 없으면 null (20261218000000_store_likes_memo.sql) */
  memo: string | null;
}

export interface Record {
  id: number;
  user_id: string; // UUID → profiles.id
  store_id: number; // → stores.id
  visited_at: string; // ISO timestamp
  recommendation: "recommend" | "neutral" | "not_recommend";
  comment: string;
  image_url: string | null; // Supabase Storage path or legacy image URL
  created_at: string;
  updated_at: string;
}

// ── 네 픽 게시판 ────────────────────────────────────────
// 브라우저에서 직접 읽거나 쓸 수 없는 테이블입니다.
// app/api 서버 라우트가 service_role로 board_* 함수를 호출합니다.

export interface Board {
  id: number;
  slug: string; // 주소용 이름 (영문 소문자, 숫자, 하이픈)
  food_name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface BoardStore {
  id: number;
  board_id: number; // → yourpick_boards.id
  store_id: number; // → stores.id
  created_by: string | null; // UUID → profiles.id
  is_hidden: boolean; // 운영자 숨김
  created_at: string;
}

export interface BoardPost {
  id: number;
  board_store_id: number; // → yourpick_stores.id
  user_id: string; // UUID → profiles.id
  body: string; // 1~200자
  is_hidden: boolean; // 운영자 숨김
  deleted_at: string | null; // 본인 삭제 시각
  created_at: string;
}

export interface BoardPick {
  id: number;
  board_id: number; // → yourpick_boards.id (게시판마다 한 사람 한 곳)
  board_store_id: number; // → yourpick_stores.id
  user_id: string; // UUID → profiles.id
  reason_post_id: number; // → yourpick_posts.id
  created_at: string;
}

export interface BoardVote {
  board_store_id: number; // → yourpick_stores.id
  user_id: string; // UUID → profiles.id
  value: 1 | -1; // 추천 / 비추천
  created_at: string;
}

export interface BoardReport {
  id: number;
  reporter_id: string; // UUID → profiles.id
  board_store_id: number | null; // 가게 신고일 때
  post_id: number | null; // 글 신고일 때
  reason: string | null;
  created_at: string;
}

export interface BoardSuggestion {
  id: number;
  user_id: string; // UUID → profiles.id
  food_name: string;
  reason: string | null;
  created_at: string;
}

// ── 네 픽 함수 결과 타입 ────────────────────────────────

/** yourpick_list() */
export interface BoardSummary {
  board_id: number;
  slug: string;
  food_name: string;
  store_count: number;
  pick_count: number;
  top_store_name: string | null;
  top_nepick_index: number | null;
}

/** yourpick_list_stores(p_board_id, p_viewer_id) */
export interface BoardStoreItem {
  board_store_id: number;
  store_id: number;
  name: string;
  category: Store["category"];
  subcategory: string | null;
  address: string;
  road_address: string | null;
  nepick_index: number;
  /** 이 가게의 하트 수 (가게 전체 기준, 탈퇴한 사람 제외). 네 픽에서만 보여 준다 */
  like_count: number;
  post_count: number;
  is_my_pick: boolean;
  /** 보는 사람이 하트를 눌렀는지 (비로그인은 false) */
  is_liked: boolean;
}

/** yourpick_list_posts(p_board_id, p_viewer_id, p_board_store_id, p_per_store) */
export interface BoardPostItem {
  post_id: number;
  board_store_id: number;
  nickname: string | null; // 탈퇴한 사용자는 null
  body: string;
  is_picker: boolean; // [추천완료] 딱지
  is_mine: boolean;
  /** 답글이면 원 댓글 id. 일반 댓글은 null */
  parent_post_id: number | null;
  /** 원 댓글이 지워졌지만 답글이 남아 자리만 보여 줄 때. 이때 nickname·body는 비어 있다 */
  removed: "deleted" | "hidden" | null;
  /** 일반 댓글에 달린 보이는 답글 수 (답글은 0) */
  reply_count: number;
  created_at: string;
  /** 본인이 고친 시각. 화면에 (수정됨) 표시 */
  edited_at: string | null;
}

/** yourpick_list_store_badges(p_store_id) */
export interface BoardStoreBadge {
  slug: string;
  food_name: string;
  nepick_index: number;
}

/** yourpick_pick_store(...) */
export interface BoardPickResult {
  board_store_id: number;
  post_id: number;
  previous_board_store_id: number | null;
  record_created: boolean;
  /** 새 글 대신 그 가게에 쓴 내 글을 다시 썼으면 true (20261202000000 migration) */
  reused_post?: boolean;
  /** 다시 쓰면서 글 내용을 고쳤으면 true */
  edited_post?: boolean;
}

// yourpick_begin_write, yourpick_insert_post, yourpick_clean_text,
// yourpick_store_is_writable, yourpick_store_is_visible은
// 다른 DB 함수 안에서만 쓰므로 서버에서 직접 부르지 않는다.

/** 네 픽 쓰기 함수가 내는 오류 이름. 서버 라우트에서 안내 문구로 바꾼다 */
export type BoardErrorCode =
  | "board_authentication_required"
  | "board_profile_inactive"
  | "board_invalid_text"
  | "board_rate_limited"
  | "board_not_found"
  | "board_store_not_found"
  | "board_store_hidden"
  | "board_already_picked"
  | "board_switch_required"
  | "board_post_not_found"
  | "board_invalid_report"
  | "board_already_reported"
  | "board_report_reason_required";

// ── 조인 타입 ───────────────────────────────────────────

export type RecordWithStore = Record & {
  stores: Store;
};

export type RecordWithProfile = Record & {
  profiles: Profile;
};

// ── 폼 입력 타입 (DB 타입과 분리) ─────────────────────

export interface RecordFormData {
  // 가게 정보
  storeKakaoId: string;
  storeName: string;
  storeCategory: "restaurant" | "cafe";
  storeAddress: string;
  storeRoadAddress: string | null;
  storeLat: number;
  storeLng: number;
  storePhone: string | null;

  // 기록 정보
  visitedAt: Date;
  recommendation: "recommend" | "neutral" | "not_recommend";
  comment: string;
  imageFile: File | null;
}

export interface ProfileFormData {
  nickname: string;
  intro: string;
  imageFile: File | null;
  removeImage: boolean;
}

export interface SignupFormData {
  nickname: string;
  birthDate: string; // YYYY-MM-DD
  gender: "male" | "female" | "unknown";
  intro: string;
}

// ── Supabase Insert/Update 타입 ────────────────────────

export type StoreInsert = Omit<Store, "id" | "score" | "pick_count" | "created_at">;

export type RecordInsert = Omit<Record, "id" | "created_at" | "updated_at">;

export type ProfileUpdate = Partial<
  Pick<Profile, "nickname" | "intro" | "profile_image" | "birth_date" | "gender" | "is_public">
>;
