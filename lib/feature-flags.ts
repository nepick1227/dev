/**
 * 아직 기능이 없는 화면 요소를 미리 보는 스위치.
 * 로컬 개발(npm run dev)과 Vercel 미리보기 배포에서만 켜지고, 운영(nepick.kr)에서는 꺼진다.
 * NEXT_PUBLIC_VERCEL_ENV가 없으면(값을 못 받으면) 꺼진 쪽으로 둔다.
 */
export const IS_LIKE_PREVIEW =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";
