import { createClient } from "@/lib/supabase/client";
import type { PickChoice } from "./pick-store-options";

/**
 * 추천하기 시트에서 고른 가게가 이미 내 기록에 있는지 확인한다.
 * 없으면 추천할 때 서버가 오늘 날짜로 내 기록을 하나 만든다 (yourpick_pick_store).
 * records는 RLS로 내 기록만 읽힌다. 확인하지 못하면 throw한다.
 */
export async function hasMyRecordFor(choice: PickChoice): Promise<boolean> {
  const supabase = createClient();
  const query =
    choice.kind === "board"
      ? supabase.from("records").select("id").eq("store_id", choice.storeId)
      : supabase.from("records").select("id, stores!inner(kakao_id)").eq("stores.kakao_id", choice.place.id);
  const { data, error } = await query.limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}
