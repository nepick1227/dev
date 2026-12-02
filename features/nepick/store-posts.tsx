"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NEPICK_PREVIEW_POST_COUNT } from "@/lib/nepick";
import type { NepickBoardStoreItem, NepickPostItem } from "@/types/database";
import { deleteNepickPost, fetchNepickStorePosts, NepickApiError } from "./api";
import CommentInput from "./comment-input";
import DeletePostConfirm from "./delete-post-confirm";
import PostItem from "./post-item";
import type { NepickCardActions } from "./types";

interface StorePostsProps {
  slug: string;
  store: NepickBoardStoreItem;
  /** 접었을 때 보여 주는 앞의 글 */
  previewPosts: NepickPostItem[];
  actions: NepickCardActions;
}

const TEXT_BUTTON = "-mx-2 min-h-11 px-2 text-[12px] text-text-secondary disabled:text-disabled-text";

/**
 * 가게 카드의 글 영역. 접혀 있으면 앞의 글 2개, 펼치면 글 전체와 댓글 입력칸을 보여 준다.
 * 새 댓글은 맨 뒤에 붙으므로 쓰고 나면 펼친 상태로 다시 불러온다.
 */
export default function StorePosts({ slug, store, previewPosts, actions }: StorePostsProps) {
  const [allPosts, setAllPosts] = useState<NepickPostItem[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  // 삭제 확인창을 띄운 글
  const [deleteTarget, setDeleteTarget] = useState<NepickPostItem | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setAllPosts(await fetchNepickStorePosts(slug, store.board_store_id));
    } catch (loadError) {
      setError(loadError instanceof NepickApiError ? loadError.message : "글을 불러오지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  }, [slug, store.board_store_id]);

  /** 글을 쓰거나 지운 뒤: 펼친 목록과 게시판 순위를 함께 새로 고친다 */
  const reloadAfterWrite = useCallback(async () => {
    await Promise.all([loadAll(), actions.refresh()]);
  }, [actions, loadAll]);

  const handleDelete = useCallback(async (post: NepickPostItem) => {
    setDeletingId(post.post_id);
    try {
      await deleteNepickPost(post.post_id);
      setDeleteTarget(null);
      actions.notify("댓글을 삭제했어요.");
      await reloadAfterWrite();
    } catch (deleteError) {
      setDeleteTarget(null);
      actions.notify(deleteError instanceof NepickApiError ? deleteError.message : "삭제하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setDeletingId(null);
    }
  }, [actions, reloadAfterWrite]);

  const isExpanded = allPosts !== null;
  const posts = allPosts ?? previewPosts;

  // 펼치거나 새 글을 쓴 뒤에는 목록 맨 아래(가장 최신 글)부터 보여 준다. 입력칸 바로 위에 최신 글이 오게
  useEffect(() => {
    const list = listRef.current;
    if (list && allPosts) list.scrollTop = list.scrollHeight;
  }, [allPosts]);
  const openLabel = store.post_count > NEPICK_PREVIEW_POST_COUNT
    ? `댓글 ${store.post_count}개 모두 보기 · 댓글 쓰기`
    : "댓글 쓰기";

  return (
    <div className="flex flex-col">
      {deleteTarget && (
        <DeletePostConfirm
          isSubmitting={deletingId === deleteTarget.post_id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleDelete(deleteTarget)}
        />
      )}

      {posts.length > 0 && (
        <ul
          ref={listRef}
          // 펼쳤을 때는 화면의 약 40%까지만 보이고 안에서 스크롤한다 (입력칸이 늘 목록 바로 아래에 보이게)
          className={`border-t border-divider ${isExpanded ? "hide-scrollbar max-h-[40dvh] overflow-y-auto" : ""}`}
        >
          {posts.map((post) => (
            <PostItem
              key={post.post_id}
              post={post}
              action={post.is_mine && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(post)}
                  disabled={deletingId === post.post_id}
                  className={TEXT_BUTTON}
                >
                  삭제
                </button>
              )}
            />
          ))}
        </ul>
      )}

      {error && <p className="pt-2 text-[13px] text-primary" role="alert">{error}</p>}

      {isExpanded ? (
        <div className="flex flex-col gap-1 border-t border-divider pt-3">
          <CommentInput slug={slug} store={store} actions={actions} onSent={reloadAfterWrite} />
          <button
            type="button"
            onClick={() => setAllPosts(null)}
            aria-expanded="true"
            className="-mb-3 min-h-11 text-left text-[13px] font-bold text-text-secondary"
          >
            접기
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={isLoading}
          aria-expanded="false"
          className={`-mb-3 min-h-11 text-left text-[13px] font-bold text-text-body disabled:text-disabled-text ${
            posts.length > 0 ? "" : "border-t border-divider"
          }`}
        >
          {isLoading ? "불러오는 중…" : openLabel}
        </button>
      )}
    </div>
  );
}
