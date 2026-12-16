import { createClient } from "@/lib/supabase/client";
import type { Store } from "@/types/database";

/** 내가 하트를 누른 가게 id 전체. 화면마다 따로 묻지 않고 한 번 받아 같이 쓴다 (like-store.ts) */
export async function fetchMyLikedStoreIds(userId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("store_likes")
    .select("store_id")
    .eq("user_id", userId);

  if (error) throw error;
  return ((data ?? []) as { store_id: number }[]).map((row) => row.store_id);
}

/** 하트 누르기. 이미 눌려 있으면(다른 탭에서 먼저 누름) 성공으로 본다 */
export async function likeStore(userId: string, storeId: number) {
  const supabase = createClient();
  const { error } = await supabase
    .from("store_likes")
    .insert({ user_id: userId, store_id: storeId });

  if (error && error.code !== "23505") throw error;
}

/** 하트 취소 */
export async function unlikeStore(userId: string, storeId: number) {
  const supabase = createClient();
  const { error } = await supabase
    .from("store_likes")
    .delete()
    .eq("user_id", userId)
    .eq("store_id", storeId);

  if (error) throw error;
}

/** 좋아요 메모 최대 길이. DB의 store_likes.memo 제약과 같다 */
export const LIKE_MEMO_MAX_LENGTH = 100;

export interface LikedStoreItem {
  store: Store;
  /** 본인만 보는 메모. 없으면 null */
  memo: string | null;
  /** 내가 이 가게를 기록한 적이 있으면 true (기록완료 체크) */
  hasRecord: boolean;
}

/** 내 픽 좋아요 목록: 하트를 누른 가게와 메모, 최근 누른 순 */
export async function fetchMyLikedStores(userId: string): Promise<LikedStoreItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("store_likes")
    .select("created_at, memo, stores(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  const rows = ((data ?? []) as unknown as { memo: string | null; stores: Store | null }[])
    .filter((row): row is { memo: string | null; stores: Store } => row.stores !== null);
  if (rows.length === 0) return [];

  // 좋아요한 가게 중 내가 기록한 가게 (records는 본인 행만 읽힌다)
  const { data: recordRows, error: recordError } = await supabase
    .from("records")
    .select("store_id")
    .eq("user_id", userId)
    .in("store_id", rows.map((row) => row.stores.id));
  if (recordError) throw recordError;
  const recordedIds = new Set((recordRows ?? []).map((row) => row.store_id as number));

  return rows.map((row) => ({ store: row.stores, memo: row.memo, hasRecord: recordedIds.has(row.stores.id) }));
}

/**
 * 메모 저장. 빈 글이면 메모를 지운다(null).
 * 그 사이 다른 화면에서 좋아요를 취소해 행이 없으면 오류로 본다.
 */
export async function updateLikeMemo(userId: string, storeId: number, memo: string) {
  const trimmed = memo.trim().slice(0, LIKE_MEMO_MAX_LENGTH);
  const supabase = createClient();
  const { data, error } = await supabase
    .from("store_likes")
    .update({ memo: trimmed || null })
    .eq("user_id", userId)
    .eq("store_id", storeId)
    .select("store_id");

  if (error) throw error;
  if (!data || data.length === 0) throw new Error("좋아요한 가게가 아니에요");
  return trimmed || null;
}
