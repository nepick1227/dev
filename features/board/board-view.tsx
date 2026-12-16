"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import { ChevronRightIcon } from "@/components/ui/icons";
import { BOARD_MY_PICK_EMOJI } from "@/lib/board";
import Toast from "@/components/ui/Toast";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { useToast } from "@/hooks/use-toast";
import type { BoardStoreItem, BoardPickResult, BoardPostItem } from "@/types/database";
import { fetchBoard, BoardApiError, unpickBoardStore } from "./api";
import BoardStoreCard from "./board-store-card";
import LoadState from "./load-state";
import { useIsBoardPanel } from "./panel-context";
import BoardPanelHeader from "./panel-header";
import PickSheet from "./pick-sheet";
import type { BoardCardActions } from "./types";
import WithdrawConfirm from "./withdraw-confirm";
import { boardStoreElementId, useBoardMapSync } from "./use-board-map-sync";
import { useBoardResource } from "./use-board-resource";

interface BoardViewProps {
  slug: string;
}


/** 게시판 페이지. 글 읽기부터 추천까지 모두 이 한 페이지에서 한다 */
export default function BoardView({ slug }: BoardViewProps) {
  const router = useRouter();
  const isPanel = useIsBoardPanel();
  const load = useCallback(() => fetchBoard(slug), [slug]);
  const { data, error, reload } = useBoardResource(load);
  const focusStoreOnMap = useBoardMapSync(isPanel, data);
  const { toast, showToast } = useToast();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);
  // 철회 확인창을 띄운 가게
  const [withdrawTarget, setWithdrawTarget] = useState<BoardStoreItem | null>(null);

  const postsByStore = useMemo(() => {
    const grouped = new Map<number, BoardPostItem[]>();
    for (const post of data?.posts ?? []) {
      const list = grouped.get(post.board_store_id);
      if (list) list.push(post);
      else grouped.set(post.board_store_id, [post]);
    }
    return grouped;
  }, [data]);

  const foodName = data?.board.food_name;
  const myPick = data?.stores.find((store) => store.is_my_pick);
  const isAuthenticated = data?.isAuthenticated ?? false;

  /** 쓰기 동작은 로그인한 사람만. 비로그인이면 로그인 뒤 이 게시판으로 돌아온다 */
  const ensureLogin = useCallback(() => {
    if (isAuthenticated) return true;
    openLoginPrompt(`/yourpick/${slug}`);
    return false;
  }, [isAuthenticated, slug]);

  /** 쓰기 실패: 로그인이 풀렸으면 로그인 안내, 아니면 토스트 */
  const handleCardError = useCallback((cardError: unknown, fallback: string) => {
    if (cardError instanceof BoardApiError && cardError.status === 401) {
      openLoginPrompt(`/yourpick/${slug}`);
      return;
    }
    showToast(cardError instanceof BoardApiError ? cardError.message : fallback);
  }, [showToast, slug]);

  /** 가게 카드 안의 추천/비추천, 댓글, 삭제가 함께 쓰는 동작 */
  const cardActions = useMemo<BoardCardActions>(() => ({
    ensureLogin,
    refresh: reload,
    notify: showToast,
    handleError: handleCardError,
  }), [ensureLogin, handleCardError, reload, showToast]);

  const openSheet = useCallback(() => {
    if (!ensureLogin()) return;
    setIsSheetOpen(true);
  }, [ensureLogin]);

  const handlePicked = useCallback((result: BoardPickResult) => {
    setIsSheetOpen(false);
    // 토스트 문장부호는 기존 화면과 같게: 한 문장이면 마침표 없이, 두 문장이면 마침표
    const action = result.previous_board_store_id ? "추천 가게를 바꿨어요" : "추천했어요";
    showToast(result.record_created ? `${action}. 내 기록에도 저장했어요.` : action);
    void reload();
  }, [reload, showToast]);

  const handleWithdraw = useCallback(async (store: BoardStoreItem) => {
    setWithdrawingId(store.board_store_id);
    try {
      await unpickBoardStore(slug);
      setWithdrawTarget(null);
      showToast("추천을 철회했어요. 쓴 댓글은 그대로 남아 있어요.");
      await reload();
    } catch (withdrawError) {
      setWithdrawTarget(null);
      if (withdrawError instanceof BoardApiError && withdrawError.status === 401) {
        openLoginPrompt(`/yourpick/${slug}`);
        return;
      }
      showToast(withdrawError instanceof BoardApiError ? withdrawError.message : "철회하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setWithdrawingId(null);
    }
  }, [reload, showToast, slug]);

  const scrollToMyPick = useCallback((storeId: number) => {
    document.getElementById(boardStoreElementId(storeId))?.scrollIntoView({ behavior: "smooth", block: "start" });
    focusStoreOnMap?.(storeId);
  }, [focusStoreOnMap]);

  const pickButtonLabel = myPick ? "다른 가게로 바꾸기" : `+ 인생 ${foodName ?? ""} 맛집 추천하기`;

  return (
    <>
      {isPanel ? (
        <BoardPanelHeader title={foodName ?? "네 픽"} onBack={() => router.push("/yourpick")} />
      ) : (
        <Header title={foodName ?? "네 픽"} showBack onBack={() => router.push("/yourpick")} />
      )}
      <div className={`min-h-0 flex-1 overflow-y-auto bg-bg ${isPanel ? "ranking-scrollbar" : "hide-scrollbar"}`}>
        {!data ? (
          <LoadState
            message={error?.message}
            onRetry={error && error.status !== 404 ? () => void reload() : undefined}
          />
        ) : (
          <div className={`app-content-readable flex flex-col gap-3 pb-6 pt-4 ${isPanel ? "px-4" : "px-4 md:px-6"}`}>
            <div className="px-1 pb-1">
              <p className="text-[20px] font-[800] leading-snug tracking-[-0.5px] text-text-primary">
                당신의 인생 {foodName} 맛집은 어디인가요?
              </p>
              {myPick && (
                // 누르면 목록의 내 추천 가게 카드로 스크롤한다 (웹은 지도도 그 가게로 옮긴다)
                <button
                  type="button"
                  onClick={() => scrollToMyPick(myPick.store_id)}
                  className="-mx-1 -mb-[13px] mt-[-7px] flex min-h-11 max-w-full items-center gap-1 px-1 text-left text-[13px] text-text-body active:text-text-primary"
                >
                  <span aria-hidden="true" className="shrink-0 text-[13px]">{BOARD_MY_PICK_EMOJI}</span>
                  <span className="shrink-0">내 추천</span>
                  <strong className="min-w-0 truncate font-bold">{myPick.name}</strong>
                  <ChevronRightIcon size={14} color="var(--color-text-tertiary)" className="shrink-0" />
                </button>
              )}
            </div>

            {data.stores.length === 0 ? (
              <p className="rounded-[18px] border border-border bg-surface px-6 py-14 text-center text-[14px] text-text-secondary">
                첫 추천을 기다리고 있어요
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {data.stores.map((store, index) => (
                  <li key={store.board_store_id}>
                    <BoardStoreCard
                      slug={slug}
                      rank={index + 1}
                      store={store}
                      previewPosts={postsByStore.get(store.board_store_id) ?? []}
                      actions={cardActions}
                      onFocusMap={focusStoreOnMap}
                      elementId={boardStoreElementId(store.store_id)}
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>

      {/* 추천 버튼은 화면 아래에 고정한다. 모바일은 하단 탭 바로 위, 웹은 왼쪽 패널 맨 아래.
          내 추천이 있으면 [다른 가게로 바꾸기] [추천 철회] 두 개로 나눈다 (가게 카드에는 추천 버튼이 없다) */}
      {data && (
        <div className={`flex gap-2.5 border-t border-divider bg-surface py-3 ${isPanel ? "px-4" : "px-5 md:px-6"}`}>
          {/* 버튼 두 개일 때는 좁은 폰(320px)에서도 한 줄에 들어가도록 좌우 여백을 줄인다.
              Button 기본 px-7과 겹치므로 ! 로 확실히 덮어쓴다 */}
          <Button
            variant={myPick ? "secondary" : "primary"}
            fullWidth
            className={myPick ? "min-w-0 whitespace-nowrap px-4!" : ""}
            onClick={openSheet}
          >
            {pickButtonLabel}
          </Button>
          {myPick && (
            <Button
              variant="secondary"
              className="shrink-0 whitespace-nowrap px-5!"
              onClick={() => setWithdrawTarget(myPick)}
              isLoading={withdrawingId === myPick.board_store_id}
            >
              추천 철회
            </Button>
          )}
        </div>
      )}

      {isSheetOpen && data && (
        <PickSheet
          slug={slug}
          foodName={data.board.food_name}
          stores={data.stores}
          myPosts={data.myPosts ?? []}
          onClose={() => setIsSheetOpen(false)}
          onPicked={handlePicked}
        />
      )}

      {withdrawTarget && (
        <WithdrawConfirm
          isSubmitting={withdrawingId === withdrawTarget.board_store_id}
          onCancel={() => setWithdrawTarget(null)}
          onConfirm={() => void handleWithdraw(withdrawTarget)}
        />
      )}

      {/* 하단 탭 위에 추천 버튼 줄이 고정돼 있어서 토스트를 그 위로 올린다 */}
      <Toast message={toast.message} visible={toast.visible} position={data ? "above-action-bar" : "default"} />
    </>
  );
}
