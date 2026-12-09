"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { useToast } from "@/hooks/use-toast";
import type { NepickBoardStoreItem, NepickPickResult, NepickPostItem } from "@/types/database";
import { fetchNepickBoard, NepickApiError, unpickNepickStore } from "./api";
import BoardStoreCard from "./board-store-card";
import LoadState from "./load-state";
import { useIsNepickPanel } from "./panel-context";
import NepickPanelHeader from "./panel-header";
import PickSheet from "./pick-sheet";
import type { NepickCardActions } from "./types";
import WithdrawConfirm from "./withdraw-confirm";
import { useNepickResource } from "./use-nepick-resource";

interface BoardViewProps {
  slug: string;
}

/** 추천하기 시트 상태. null이면 닫힘, storeId는 카드에서 열었을 때 미리 고를 가게 */
type SheetState = { initialStoreId: number | null } | null;

/** 게시판 페이지. 글 읽기부터 추천까지 모두 이 한 페이지에서 한다 */
export default function BoardView({ slug }: BoardViewProps) {
  const router = useRouter();
  const isPanel = useIsNepickPanel();
  const load = useCallback(() => fetchNepickBoard(slug), [slug]);
  const { data, error, reload } = useNepickResource(load);
  const { toast, showToast } = useToast();
  const [sheet, setSheet] = useState<SheetState>(null);
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);
  // 철회 확인창을 띄운 가게
  const [withdrawTarget, setWithdrawTarget] = useState<NepickBoardStoreItem | null>(null);

  const postsByStore = useMemo(() => {
    const grouped = new Map<number, NepickPostItem[]>();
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
    openLoginPrompt(`/nepick/${slug}`);
    return false;
  }, [isAuthenticated, slug]);

  /** 쓰기 실패: 로그인이 풀렸으면 로그인 안내, 아니면 토스트 */
  const handleCardError = useCallback((cardError: unknown, fallback: string) => {
    if (cardError instanceof NepickApiError && cardError.status === 401) {
      openLoginPrompt(`/nepick/${slug}`);
      return;
    }
    showToast(cardError instanceof NepickApiError ? cardError.message : fallback);
  }, [showToast, slug]);

  /** 가게 카드 안의 추천/비추천, 댓글, 삭제가 함께 쓰는 동작 */
  const cardActions = useMemo<NepickCardActions>(() => ({
    ensureLogin,
    refresh: reload,
    notify: showToast,
    handleError: handleCardError,
  }), [ensureLogin, handleCardError, reload, showToast]);

  const openSheet = useCallback((initialStoreId: number | null) => {
    if (!ensureLogin()) return;
    setSheet({ initialStoreId });
  }, [ensureLogin]);

  const handlePickStore = useCallback((store: NepickBoardStoreItem) => {
    openSheet(store.store_id);
  }, [openSheet]);

  const handlePicked = useCallback((result: NepickPickResult) => {
    setSheet(null);
    // 토스트 문장부호는 기존 화면과 같게: 한 문장이면 마침표 없이, 두 문장이면 마침표
    const action = result.previous_board_store_id ? "추천 가게를 바꿨어요" : "추천했어요";
    showToast(result.record_created ? `${action}. 내 기록에도 저장했어요.` : action);
    void reload();
  }, [reload, showToast]);

  const handleWithdraw = useCallback(async (store: NepickBoardStoreItem) => {
    setWithdrawingId(store.board_store_id);
    try {
      await unpickNepickStore(slug);
      setWithdrawTarget(null);
      showToast("추천을 철회했어요. 쓴 댓글은 그대로 남아 있어요.");
      await reload();
    } catch (withdrawError) {
      setWithdrawTarget(null);
      if (withdrawError instanceof NepickApiError && withdrawError.status === 401) {
        openLoginPrompt(`/nepick/${slug}`);
        return;
      }
      showToast(withdrawError instanceof NepickApiError ? withdrawError.message : "철회하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setWithdrawingId(null);
    }
  }, [reload, showToast, slug]);

  const pickButtonLabel = myPick ? "다른 가게로 바꾸기" : `+ 인생 ${foodName ?? ""} 맛집 추천하기`;

  return (
    <>
      {isPanel ? (
        <NepickPanelHeader title={foodName ?? "네 픽"} onBack={() => router.push("/nepick")} />
      ) : (
        <Header title={foodName ?? "네 픽"} showBack onBack={() => router.push("/nepick")} />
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
                <p className="mt-1.5 text-[13px] text-text-body">
                  내 추천 <strong className="font-bold">{myPick.name}</strong>
                </p>
              )}
              {/* 웹은 하단 고정 대신 내용 흐름 안에 둔다. 아래 가게 카드와 같은 폭(바깥 px-1을 상쇄) */}
              <div className="-mx-1 mt-4 hidden md:block">
                <Button variant={myPick ? "secondary" : "primary"} fullWidth onClick={() => openSheet(null)}>
                  {pickButtonLabel}
                </Button>
              </div>
            </div>

            {data.stores.length === 0 ? (
              <p className="rounded-[18px] border border-border bg-surface px-6 py-14 text-center text-[14px] text-text-secondary">
                아직 추천된 가게가 없어요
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
                      onPick={handlePickStore}
                      onWithdraw={setWithdrawTarget}
                      isWithdrawing={withdrawingId === store.board_store_id}
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>

      {/* 모바일은 하단 탭 바로 위에 고정 */}
      {data && (
        <div className="border-t border-divider bg-surface px-5 py-3 md:hidden">
          <Button variant={myPick ? "secondary" : "primary"} fullWidth onClick={() => openSheet(null)}>
            {pickButtonLabel}
          </Button>
        </div>
      )}

      {sheet && data && (
        <PickSheet
          slug={slug}
          foodName={data.board.food_name}
          stores={data.stores}
          myPosts={data.myPosts ?? []}
          initialStoreId={sheet.initialStoreId}
          onClose={() => setSheet(null)}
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
