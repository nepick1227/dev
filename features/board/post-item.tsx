import type { ReactNode } from "react";
import { formatPostDate } from "@/utils/format";
import type { BoardPostItem } from "@/types/database";
import PickerBadge from "./picker-badge";

interface PostItemProps {
  post: BoardPostItem;
  /** 닉네임 줄 오른쪽 끝에 두는 작은 버튼 (수정·삭제, 신고) */
  action?: ReactNode;
  /** 글 대신 보여 줄 내용 (수정 입력칸) */
  editor?: ReactNode;
  /** 글 아래 줄 (답글 달기, 답글 N개 보기) */
  footer?: ReactNode;
  /** 글 묶음 아래에 붙는 내용 (답글 목록, 답글 입력칸) */
  children?: ReactNode;
  isReply?: boolean;
}

const REMOVED_TEXT: Record<NonNullable<BoardPostItem["removed"]>, string> = {
  deleted: "삭제된 댓글이에요",
  hidden: "운영자가 가린 댓글이에요",
};

/**
 * 글 한 개. 닉네임 옆에 쓴 날짜를 두고, 고친 글은 날짜 뒤에 (수정됨)을 붙인다.
 * 답글은 원 댓글 안에 들여 써서 보여 준다 (구분선 없이).
 * 원 댓글이 지워졌어도 답글이 남아 있으면 내용 없이 자리만 보여 준다.
 */
export default function PostItem({ post, action, editor, footer, children, isReply = false }: PostItemProps) {
  const itemClass = isReply
    ? "flex flex-col gap-1 py-2"
    : "flex flex-col gap-1 border-b border-divider py-2.5 last:border-b-0";

  if (post.removed) {
    return (
      <li className={itemClass}>
        <p className="text-[13px] text-text-tertiary">{REMOVED_TEXT[post.removed]}</p>
        {footer}
        {children}
      </li>
    );
  }

  return (
    <li className={itemClass}>
      <div className="flex min-w-0 items-center gap-1.5">
        {post.is_picker && <PickerBadge />}
        {/* 닉네임(13px)과 날짜(12px)는 글자 크기가 달라서 가운데가 아니라 글자 아랫선에 맞춘다 */}
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={`truncate text-[13px] font-[800] ${post.nickname ? "text-text-primary" : "text-text-tertiary"}`}>
            {post.nickname ?? "탈퇴한 사용자"}
          </span>
          <time dateTime={post.created_at} className="shrink-0 text-[12px] text-text-tertiary">
            {formatPostDate(post.created_at)}
          </time>
          {post.edited_at && <span className="shrink-0 text-[12px] text-text-tertiary">(수정됨)</span>}
        </span>
        {action && <span className="ml-auto flex shrink-0 items-center gap-1">{action}</span>}
      </div>
      {editor ?? <p className="whitespace-pre-line break-words text-[14px] leading-normal text-text-body">{post.body}</p>}
      {footer}
      {children}
    </li>
  );
}
