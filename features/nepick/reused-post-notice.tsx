interface ReusedPostNoticeProps {
  body: string;
}

/** 추천하기 시트: 고른 가게에 이미 쓴 내 글을 추천 이유로 다시 쓴다는 안내 */
export default function ReusedPostNotice({ body }: ReusedPostNoticeProps) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[12px] bg-bg-soft p-3.5">
      <p className="text-[13px] font-bold text-text-primary">이 가게에 쓴 글을 추천 이유로 다시 써요</p>
      <p className="line-clamp-3 whitespace-pre-line break-words text-[14px] leading-normal text-text-body">{body}</p>
    </div>
  );
}
