"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import Toast from "@/components/ui/Toast";
import { PlusIcon } from "@/components/ui/icons";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { useToast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import { fetchNepickBoards } from "./api";
import LoadState from "./load-state";
import PickerBadge from "./picker-badge";
import SuggestSheet from "./suggest-sheet";
import type { NepickBoardListItem } from "./types";
import { useNepickResource } from "./use-nepick-resource";

export default function BoardList() {
  const { data: boards, error, reload } = useNepickResource(fetchNepickBoards);
  const { toast, showToast } = useToast();
  const [isSuggesting, setIsSuggesting] = useState(false);

  /** 음식 제안은 로그인한 사람만. 화면만 가르는 확인이고, 서버가 다시 확인한다 */
  const openSuggest = useCallback(async () => {
    const { data: { session } } = await createClient().auth.getSession();
    if (!session) {
      openLoginPrompt("/nepick");
      return;
    }
    setIsSuggesting(true);
  }, []);

  const handleSuggestClick = useCallback(() => void openSuggest(), [openSuggest]);
  const closeSuggest = useCallback(() => setIsSuggesting(false), []);
  const handleSuggestSent = useCallback(() => {
    setIsSuggesting(false);
    showToast("제안을 보냈어요. 운영자가 검토할게요.");
  }, [showToast]);

  if (!boards) {
    return <LoadState message={error?.message} onRetry={() => void reload()} />;
  }

  return (
    <>
      {boards.length === 0 ? (
        <p className="px-6 py-20 text-center text-[14px] text-text-secondary">
          아직 열린 게시판이 없어요.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {boards.map((board) => (
            <li key={board.board_id}>
              <BoardListCard board={board} />
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={handleSuggestClick}
        className="mt-3 flex min-h-13 w-full items-center justify-center gap-2 rounded-[18px] border border-dashed border-text-muted bg-bg-soft text-[14px] font-bold text-text-body active:bg-bg"
      >
        <PlusIcon size={18} />
        찾는 음식이 없나요? 음식 제안하기
      </button>

      {isSuggesting && (
        <SuggestSheet
          onClose={closeSuggest}
          onSent={handleSuggestSent}
        />
      )}

      <Toast message={toast.message} visible={toast.visible} />
    </>
  );
}

function BoardListCard({ board }: { board: NepickBoardListItem }) {
  return (
    <Link
      href={`/nepick/${board.slug}`}
      className="flex flex-col gap-2 rounded-[18px] border border-border bg-surface p-4 transition-colors hover:border-primary-border active:bg-bg-soft"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[18px] font-[800] text-text-primary">{board.food_name}</span>
        {board.is_picked && <PickerBadge />}
      </span>
      <span className="text-[14px] leading-snug text-text-body">
        당신의 최고의 {board.food_name} 맛집은 어디인가요?
      </span>
      {board.top_store_name ? (
        <span className="flex min-w-0 text-[13px] text-text-secondary">
          <span className="truncate">
            1위 <strong className="font-bold text-text-primary">{board.top_store_name}</strong>
          </span>
          <span className="shrink-0 whitespace-pre"> · 네픽지수 {board.top_nepick_index} · 참여 {board.pick_count}명</span>
        </span>
      ) : (
        <span className="text-[13px] text-text-secondary">아직 추천이 없어요</span>
      )}
    </Link>
  );
}
