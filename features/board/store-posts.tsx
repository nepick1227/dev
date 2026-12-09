"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { BOARD_PREVIEW_POST_COUNT } from "@/lib/board";
import type { BoardStoreItem, BoardPostItem } from "@/types/database";
import { deleteBoardPost, fetchBoardStorePosts, BoardApiError } from "./api";
import CommentInput from "./comment-input";
import DeletePostConfirm from "./delete-post-confirm";
import PostThread, { groupPostThreads, type PostThreadHandlers } from "./post-thread";
import type { ReplyTarget } from "./reply-input";
import ReportDialog from "./report-dialog";
import type { BoardCardActions } from "./types";

interface StorePostsProps {
  slug: string;
  store: BoardStoreItem;
  /** 접었을 때 보여 주는 앞의 댓글 (답글 없이 답글 수만) */
  previewPosts: BoardPostItem[];
  actions: BoardCardActions;
}

/**
 * 가게 카드의 글 영역. 댓글 입력칸은 가게 정보 바로 아래에 늘 보이고, 댓글은 최신순이다.
 * 접혀 있으면 최근 댓글 2개(답글은 "답글 N개 보기"), 펼치면 댓글과 답글 전체를 보여 준다.
 * 새 댓글은 맨 앞에 붙으므로 쓰고 나면 지금 상태(접힘/펼침) 그대로 다시 불러온다.
 * 답글을 쓰면 답글이 보이도록 펼쳐서 다시 불러온다.
 */
export default function StorePosts({ slug, store, previewPosts, actions }: StorePostsProps) {
  const [allPosts, setAllPosts] = useState<BoardPostItem[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  // 삭제 확인창을 띄운 글
  const [deleteTarget, setDeleteTarget] = useState<BoardPostItem | null>(null);
  // 접으면 올려서, 접기 전에 보낸 전체 글 요청의 응답을 버린다
  const loadIdRef = useRef(0);
  // 신고 확인창을 띄운 글
  const [reportTarget, setReportTarget] = useState<BoardPostItem | null>(null);
  // 고치는 중인 글, 답글 입력칸을 연 댓글 (한 번에 하나만 연다)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);

  const closeReport = useCallback(() => setReportTarget(null), []);
  const handleReported = useCallback(() => {
    setReportTarget(null);
    actions.notify("신고가 접수됐어요. 운영자가 확인할게요.");
  }, [actions]);
  /**
   * 다시 해도 소용없는 실패(이미 신고함, 글 없음, 로그인 풀림)만 여기로 온다. 창을 닫고 안내 문구나 로그인 안내를 띄운다.
   * 다시 시도할 수 있는 오류는 ReportDialog가 창 안에 안내한다
   */
  const handleReportFailed = useCallback((error: unknown) => {
    setReportTarget(null);
    actions.handleError(error, "신고하지 못했어요. 다시 시도해 주세요.");
  }, [actions]);

  const loadAll = useCallback(async () => {
    const loadId = ++loadIdRef.current;
    setIsLoading(true);
    setError("");
    try {
      const posts = await fetchBoardStorePosts(slug, store.board_store_id);
      if (loadId === loadIdRef.current) setAllPosts(posts);
    } catch (loadError) {
      if (loadId !== loadIdRef.current) return;
      setError(loadError instanceof BoardApiError ? loadError.message : "댓글을 불러오지 못했어요. 다시 시도해 주세요.");
    } finally {
      if (loadId === loadIdRef.current) setIsLoading(false);
    }
  }, [slug, store.board_store_id]);

  const collapse = useCallback(() => {
    loadIdRef.current += 1;
    setAllPosts(null);
    setIsLoading(false);
    setError("");
    setEditingId(null);
    setReplyTarget(null);
  }, []);

  const handleOpen = useCallback(() => void loadAll(), [loadAll]);

  /** 글을 쓰거나 지운 뒤: 펼친 목록과 게시판 순위를 함께 새로 고친다 */
  const reloadAfterWrite = useCallback(async () => {
    await Promise.all([loadAll(), actions.refresh()]);
  }, [actions, loadAll]);

  const isExpanded = allPosts !== null;
  // 전체 글을 불러오는 중에 쓰거나 지우면, 먼저 보낸 요청은 바뀌기 전 목록을 받아 온다. 그래서 펼친 경우처럼 다시 불러온다
  const shouldReloadAll = isExpanded || isLoading;

  /** 댓글을 쓴 뒤: 접혀 있으면 미리보기만, 펼쳐 있거나 펼치는 중이면 전체 목록까지 새로 고친다 */
  const handleSent = useCallback(async () => {
    await (shouldReloadAll ? reloadAfterWrite() : actions.refresh());
  }, [actions, shouldReloadAll, reloadAfterWrite]);

  /** 답글을 쓰거나 글을 고친 뒤: 입력칸을 닫고 다시 불러온다. 답글은 접힌 미리보기에 안 보이므로 답글을 쓰면 펼친다 */
  const handleWritten = useCallback(async () => {
    const wasReply = replyTarget !== null;
    if (wasReply) actions.notify("답글을 남겼어요");
    else actions.notify("댓글을 고쳤어요");
    setEditingId(null);
    setReplyTarget(null);
    await (wasReply || shouldReloadAll ? reloadAfterWrite() : actions.refresh());
  }, [actions, replyTarget, shouldReloadAll, reloadAfterWrite]);

  const handleDelete = useCallback(async (post: BoardPostItem) => {
    setDeletingId(post.post_id);
    try {
      await deleteBoardPost(post.post_id);
      setDeleteTarget(null);
      actions.notify(post.parent_post_id === null ? "댓글을 삭제했어요" : "답글을 삭제했어요");
      // 접힌 카드는 펼치지 않고 게시판(미리보기 글)만 새로 고친다
      await (shouldReloadAll ? reloadAfterWrite() : actions.refresh());
    } catch (deleteError) {
      setDeleteTarget(null);
      actions.handleError(deleteError, "삭제하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setDeletingId(null);
    }
  }, [actions, shouldReloadAll, reloadAfterWrite]);

  const handleCancelDelete = useCallback(() => setDeleteTarget(null), []);
  const handleConfirmDelete = useCallback(() => {
    if (deleteTarget) void handleDelete(deleteTarget);
  }, [deleteTarget, handleDelete]);

  const handlers = useMemo<PostThreadHandlers>(() => ({
    onEdit: (post) => {
      setReplyTarget(null);
      setEditingId(post.post_id);
    },
    onDelete: setDeleteTarget,
    onReport: (post) => {
      if (actions.ensureLogin()) setReportTarget(post);
    },
    onReply: (post) => {
      if (!actions.ensureLogin()) return;
      setEditingId(null);
      // 답글에 답하면 원 댓글 묶음에 달고, 누구에게 답하는지 "@닉네임"을 앞에 채워 둔다
      const isReply = post.parent_post_id !== null;
      setReplyTarget({
        parentPostId: post.parent_post_id ?? post.post_id,
        nickname: post.nickname,
        mention: isReply && post.nickname && !post.is_mine ? `@${post.nickname} ` : "",
      });
    },
    onShowReplies: () => void loadAll(),
    onCancelEdit: () => setEditingId(null),
    onCancelReply: () => setReplyTarget(null),
    onWritten: handleWritten,
  }), [actions, handleWritten, loadAll]);

  const posts = allPosts ?? previewPosts;
  const threads = useMemo(() => groupPostThreads(posts), [posts]);

  const hasMorePosts = store.post_count > BOARD_PREVIEW_POST_COUNT;

  return (
    <div className="flex flex-col">
      {deleteTarget && (
        <DeletePostConfirm
          isSubmitting={deletingId === deleteTarget.post_id}
          onCancel={handleCancelDelete}
          onConfirm={handleConfirmDelete}
        />
      )}

      <div className="border-t border-divider pt-3">
        <CommentInput slug={slug} store={store} actions={actions} onSent={handleSent} />
      </div>

      {threads.length > 0 && (
        <ul className="mt-3 border-t border-divider">
          {threads.map((thread) => (
            <PostThread
              key={thread.post.post_id}
              thread={thread}
              hasReplies={isExpanded}
              editingId={editingId}
              replyTarget={replyTarget}
              deletingId={deletingId}
              isLoadingReplies={isLoading}
              actions={actions}
              handlers={handlers}
            />
          ))}
        </ul>
      )}

      {error && <p className="pt-2 text-[13px] text-primary" role="alert">{error}</p>}

      {isExpanded ? (
        <button
          type="button"
          onClick={collapse}
          aria-expanded="true"
          className="-mb-3 min-h-11 border-t border-divider text-left text-[13px] font-bold text-text-secondary active:text-text-primary"
        >
          접기
        </button>
      ) : hasMorePosts && (
        <button
          type="button"
          onClick={handleOpen}
          disabled={isLoading}
          aria-expanded="false"
          className="-mb-3 min-h-11 border-t border-divider text-left text-[13px] font-bold text-text-body active:text-text-primary disabled:text-disabled-text"
        >
          {isLoading ? "불러오는 중…" : `댓글 ${store.post_count}개 모두 보기`}
        </button>
      )}

      {reportTarget && (
        <ReportDialog
          post={reportTarget}
          onClose={closeReport}
          onReported={handleReported}
          onFailed={handleReportFailed}
        />
      )}
    </div>
  );
}
