"use client";

import { useCallback, type ReactNode } from "react";
import MoreMenu from "@/components/ui/MoreMenu";
import { EditIcon, SirenIcon, TrashIcon } from "@/components/ui/icons";
import type { BoardPostItem } from "@/types/database";
import PostEditInput from "./post-edit-input";
import PostItem from "./post-item";
import ReplyInput, { type ReplyTarget } from "./reply-input";
import type { BoardCardActions } from "./types";

export interface PostThreadData {
  post: BoardPostItem;
  replies: BoardPostItem[];
}

/** 서버가 준 순서(일반 댓글 최신순, 답글은 원 댓글 바로 뒤에 오래된 순)대로 댓글 묶음을 만든다 */
export function groupPostThreads(posts: BoardPostItem[]): PostThreadData[] {
  const threads: PostThreadData[] = [];
  const byId = new Map<number, PostThreadData>();
  for (const post of posts) {
    if (post.parent_post_id === null) {
      const thread = { post, replies: [] };
      threads.push(thread);
      byId.set(post.post_id, thread);
    } else {
      byId.get(post.parent_post_id)?.replies.push(post);
    }
  }
  return threads;
}

export interface PostThreadHandlers {
  onEdit: (post: BoardPostItem) => void;
  onDelete: (post: BoardPostItem) => void;
  onReport: (post: BoardPostItem) => void;
  onReply: (post: BoardPostItem) => void;
  onShowReplies: () => void;
  onCancelEdit: () => void;
  onCancelReply: () => void;
  /** 글을 고치거나 답글을 쓴 뒤 목록을 다시 불러온다 */
  onWritten: () => Promise<void>;
}

interface PostThreadProps {
  thread: PostThreadData;
  /** 답글까지 불러온 상태인지 (접힌 미리보기에는 답글이 없고 답글 수만 있다) */
  hasReplies: boolean;
  editingId: number | null;
  replyTarget: ReplyTarget | null;
  deletingId: number | null;
  isLoadingReplies: boolean;
  actions: BoardCardActions;
  handlers: PostThreadHandlers;
}

// 글자 버튼은 누르면 글자색이 진해진다 (눌림 상태)
const TEXT_BUTTON = "-mx-1 min-h-11 px-1.5 text-[12px] text-text-secondary active:text-text-primary disabled:text-disabled-text";
// 아이콘 버튼 (신고). 터치 영역 44px, 누르면 진해진다
const ICON_BUTTON = "-my-3 flex h-11 w-9 items-center justify-center text-text-tertiary active:text-text-primary disabled:text-disabled-text";
const FOOTER_BUTTON = "-my-3 self-start min-h-11 pr-3 text-left text-[12px] font-bold text-text-secondary active:text-text-primary disabled:text-disabled-text";

interface PostButtonProps {
  post: BoardPostItem;
  label: string;
  onSelect: (post: BoardPostItem) => void;
  className?: string;
  disabled?: boolean;
  /** 있으면 글자 대신 아이콘만 보이고 label은 화면 읽기용 이름이 된다 */
  icon?: ReactNode;
}

function PostButton({ post, label, onSelect, className, disabled = false, icon }: PostButtonProps) {
  const handleClick = useCallback(() => onSelect(post), [onSelect, post]);
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label={icon ? label : undefined}
      title={icon ? label : undefined}
      className={className ?? (icon ? ICON_BUTTON : TEXT_BUTTON)}
    >
      {icon ?? label}
    </button>
  );
}

/**
 * 댓글 하나와 그 답글. 내 글에는 ⋮ 메뉴(수정하기·삭제하기), 남의 글에는 신고(사이렌) 버튼을 둔다.
 * 답글은 한 단계만: 답글의 "답글 달기"도 원 댓글 묶음 끝에 입력칸을 연다.
 */
export default function PostThread({
  thread,
  hasReplies,
  editingId,
  replyTarget,
  deletingId,
  isLoadingReplies,
  actions,
  handlers,
}: PostThreadProps) {
  const { post, replies } = thread;

  const renderAction = (item: BoardPostItem) => {
    if (editingId === item.post_id) return null;
    if (!item.is_mine) return <PostButton post={item} label="신고" icon={<SirenIcon size={16} />} onSelect={handlers.onReport} />;
    const isDeleting = deletingId === item.post_id;
    return (
      <MoreMenu
        label="댓글 더보기"
        items={[
          { label: "수정하기", icon: <EditIcon size={18} color="var(--color-text-primary)" />, onSelect: () => handlers.onEdit(item), disabled: isDeleting },
          { label: "삭제하기", icon: <TrashIcon size={18} color="var(--color-primary)" />, onSelect: () => handlers.onDelete(item), disabled: isDeleting, danger: true },
        ]}
      />
    );
  };

  const renderEditor = (item: BoardPostItem) => editingId === item.post_id ? (
    <PostEditInput post={item} actions={actions} onSaved={handlers.onWritten} onCancel={handlers.onCancelEdit} />
  ) : undefined;

  const isReplyOpen = replyTarget?.parentPostId === post.post_id;
  const hiddenReplyCount = hasReplies ? 0 : post.reply_count;

  return (
    <PostItem
      post={post}
      action={renderAction(post)}
      editor={renderEditor(post)}
      footer={editingId === post.post_id ? null : (
        <div className="flex items-center">
          {!post.removed && (
            <PostButton post={post} label="답글 달기" onSelect={handlers.onReply} className={FOOTER_BUTTON} />
          )}
          {hiddenReplyCount > 0 && (
            <button type="button" onClick={handlers.onShowReplies} disabled={isLoadingReplies} className={FOOTER_BUTTON}>
              {isLoadingReplies ? "불러오는 중…" : `답글 ${hiddenReplyCount}개 보기`}
            </button>
          )}
        </div>
      )}
    >
      {(replies.length > 0 || isReplyOpen) && (
        <div className="ml-1 mt-1 border-l-2 border-divider pl-3">
          {replies.length > 0 && (
            <ul aria-label="답글">
              {replies.map((reply) => (
                <PostItem
                  key={reply.post_id}
                  post={reply}
                  isReply
                  action={renderAction(reply)}
                  editor={renderEditor(reply)}
                  footer={editingId === reply.post_id ? null : (
                    <PostButton post={reply} label="답글 달기" onSelect={handlers.onReply} className={FOOTER_BUTTON} />
                  )}
                />
              ))}
            </ul>
          )}
          {isReplyOpen && replyTarget && (
            <div className="py-2">
              <ReplyInput
                key={`${replyTarget.parentPostId}:${replyTarget.mention}`}
                target={replyTarget}
                actions={actions}
                onSent={handlers.onWritten}
                onCancel={handlers.onCancelReply}
              />
            </div>
          )}
        </div>
      )}
    </PostItem>
  );
}
