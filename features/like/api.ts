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

/** 내 픽 좋아요 목록: 하트를 누른 가게, 최근 누른 순 */
export async function fetchMyLikedStores(userId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("store_likes")
    .select("created_at, stores(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as unknown as { stores: Store | null }[])
    .map((row) => row.stores)
    .filter((store): store is Store => store !== null);
}
