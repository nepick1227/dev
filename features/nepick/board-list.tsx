"use client";

import { useCallback, useState } from "react";
import Toast from "@/components/ui/Toast";
import { PlusIcon } from "@/components/ui/icons";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { useToast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import { fetchNepickBoards } from "./api";
import BoardListCard from "./board-list-card";
import LoadState from "./load-state";
import SuggestSheet from "./suggest-sheet";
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
          {boards.map((board, index) => (
            <li key={board.board_id}>
              <BoardListCard board={board} isAboveFold={index < 3} />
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
