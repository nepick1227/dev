"use client";

import { useState } from "react";
import StoreSearch, { type KakaoPlace } from "@/features/record/StoreSearch";
import { formatStoreArea } from "@/utils/format";
import type { NepickBoardStoreItem } from "@/types/database";

/** 추천하기 시트에서 고른 가게. 게시판에 있는 가게이거나 카카오 검색으로 새로 찾은 가게 */
export type PickChoice =
  | { kind: "board"; storeId: number; name: string; area: string }
  | { kind: "kakao"; place: KakaoPlace; name: string; area: string };

interface PickStoreOptionsProps {
  /** 이 게시판에 올라와 있고 내가 추천하지 않은 가게 */
  boardStores: NepickBoardStoreItem[];
  choice: PickChoice | null;
  onChoose: (choice: PickChoice) => void;
}

function isSameChoice(a: PickChoice | null, b: PickChoice) {
  if (!a || a.kind !== b.kind) return false;
  return a.kind === "board" && b.kind === "board"
    ? a.storeId === b.storeId
    : a.kind === "kakao" && b.kind === "kakao" && a.place.id === b.place.id;
}

/** 가게 선택: 게시판에 있는 가게 목록 + 카카오 검색으로 새 가게 찾기 */
export default function PickStoreOptions({ boardStores, choice, onChoose }: PickStoreOptionsProps) {
  // 검색으로 고른 가게. 다른 가게를 눌러도 목록에서 사라지지 않게 따로 기억한다
  const [searched, setSearched] = useState<PickChoice | null>(null);

  const options: PickChoice[] = boardStores.map((store) => ({
    kind: "board",
    storeId: store.store_id,
    name: store.name,
    area: formatStoreArea(store.address),
  }));
  // 검색으로 고른 가게는 목록 맨 위에 둔다
  if (searched) options.unshift(searched);

  const handleSearchSelect = (place: KakaoPlace) => {
    const next: PickChoice = {
      kind: "kakao",
      place,
      name: place.place_name,
      area: formatStoreArea(place.address_name),
    };
    setSearched(next);
    onChoose(next);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[14px] font-bold text-text-primary">가게 선택</p>

      {options.length > 0 && (
        <ul className="flex flex-col gap-2">
          {options.map((option) => {
            const isSelected = isSameChoice(choice, option);
            const key = option.kind === "board" ? `board-${option.storeId}` : `kakao-${option.place.id}`;
            return (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => onChoose(option)}
                  aria-pressed={isSelected}
                  className={`flex min-h-14 w-full items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-left ${
                    isSelected
                      ? "border-2 border-primary bg-primary-soft"
                      : "border border-border bg-surface active:bg-bg-soft"
                  }`}
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className={`truncate text-[15px] text-text-primary ${isSelected ? "font-[800]" : "font-bold"}`}>
                      {option.name}
                    </span>
                    {option.area && <span className="truncate text-[12px] text-text-secondary">{option.area}</span>}
                  </span>
                  <span className={`shrink-0 text-[12px] ${isSelected ? "font-bold text-primary" : "text-text-secondary"}`}>
                    {isSelected ? "선택됨" : option.kind === "kakao" ? "새로 등록" : "게시판에 있는 가게"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="pt-2 text-[13px] text-text-secondary">찾는 가게가 없으면 검색해서 올려 주세요.</p>
      <StoreSearch onSelect={handleSearchSelect} />
    </div>
  );
}
