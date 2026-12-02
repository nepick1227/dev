import type { ReactNode } from "react";
import { formatPostDate } from "@/utils/format";
import type { NepickPostItem } from "@/types/database";
import PickerBadge from "./picker-badge";

interface PostItemProps {
  post: NepickPostItem;
  /** 닉네임 줄 오른쪽 끝에 두는 작은 버튼 (삭제, 신고) */
  action?: ReactNode;
}

/** 글 한 개. 닉네임 옆에 쓴 날짜를 둔다 (다시 추천하면 그날로 바뀐다) */
export default function PostItem({ post, action }: PostItemProps) {
  return (
    <li className="flex flex-col gap-1 border-b border-divider py-2.5 last:border-b-0">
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
        </span>
        {action && <span className="ml-auto shrink-0">{action}</span>}
      </div>
      <p className="whitespace-pre-line break-words text-[14px] leading-normal text-text-body">{post.body}</p>
    </li>
  );
}
