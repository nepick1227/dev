"use client";

import { CloseIcon, MapPinIcon } from "@/components/ui/icons";
import StoreSearch, { type KakaoPlace } from "@/features/record/StoreSearch";
import type { BoardStoreItem } from "@/types/database";

/** 추천하기 시트에서 고른 가게. 게시판에 있는 가게이거나 카카오 검색으로 새로 찾은 가게 */
export type PickChoice =
  | { kind: "board"; storeId: number; boardStoreId: number; name: string; address: string }
  | { kind: "kakao"; place: KakaoPlace; name: string; address: string };

export function boardStoreToChoice(store: BoardStoreItem): PickChoice {
  return {
    kind: "board",
    storeId: store.store_id,
    boardStoreId: store.board_store_id,
    name: store.name,
    address: store.road_address || store.address,
  };
}

interface PickStoreOptionsProps {
  /** 이 게시판에 올라와 있고 내가 추천하지 않은 가게 */
  boardStores: BoardStoreItem[];
  choice: PickChoice | null;
  onChoose: (choice: PickChoice) => void;
  onClear: () => void;
}

/**
 * 가게 선택. 기록 추가 화면(RecordForm)과 같은 흐름이다.
 * 고르기 전에는 게시판 가게 목록과 카카오 검색, 고른 뒤에는 선택한 가게 카드만 보여 준다 (X로 다시 고르기).
 */
export default function PickStoreOptions({ boardStores, choice, onChoose, onClear }: PickStoreOptionsProps) {
  if (choice) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-bg p-4">
        <MapPinIcon size={18} color="var(--color-primary)" className="shrink-0" />
        <div className="flex-1 overflow-hidden">
          <p className="truncate text-[15px] font-bold text-text-primary">{choice.name}</p>
          <p className="truncate text-[12px] text-text-description">{choice.address}</p>
        </div>
        <button type="button" onClick={onClear} className="-m-[11px] shrink-0 p-[11px]" aria-label="가게 선택 취소">
          <CloseIcon size={18} color="var(--color-text-tertiary)" />
        </button>
      </div>
    );
  }

  const handleSearchSelect = (place: KakaoPlace) => {
    onChoose({
      kind: "kakao",
      place,
      name: place.place_name,
      address: place.road_address_name || place.address_name,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {boardStores.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] text-text-secondary">이 게시판에 올라온 가게</p>
          {/* 검색 결과 목록(StoreSearch)과 같은 모양 */}
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {boardStores.map((store) => (
              <li key={store.board_store_id}>
                <button
                  type="button"
                  onClick={() => onChoose(boardStoreToChoice(store))}
                  className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-all active:scale-[0.97] active:bg-bg"
                >
                  <MapPinIcon size={16} color="var(--color-primary)" className="mt-0.5 shrink-0" />
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    <span className="truncate text-[14px] font-semibold text-text-primary">{store.name}</span>
                    <span className="truncate text-[12px] text-text-secondary">{store.road_address || store.address}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {/* 위에 게시판 가게 목록이 있을 때만: 목록에 없으면 검색하라는 안내. 목록이 없으면 검색칸만 둔다 */}
        {boardStores.length > 0 && (
          <p className="text-[13px] text-text-secondary">찾는 가게가 없으면 검색해서 올려 주세요.</p>
        )}
        <StoreSearch onSelect={handleSearchSelect} />
      </div>
    </div>
  );
}
