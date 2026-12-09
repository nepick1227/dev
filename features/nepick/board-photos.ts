/**
 * 게시판 카드 배경 사진. 게시판 주소(slug) → public/nepick/boards/{slug}.webp
 * 사진이 없는 게시판은 어두운 기본 배경을 쓴다.
 * 사진을 바꾸거나 추가하면 docs/nepick-board-photos.md의 출처 표도 함께 고친다.
 */
const BOARD_PHOTO_SLUGS = new Set([
  "donkatsu",
  "gimbap",
  "hamburger",
  "baekban",
  "jeyuk-bokkeum",
  "jjajangmyeon",
  "sundaeguk",
  "jjamppong",
  "kimchi-jjigae",
  "tteokbokki",
]);

export function getBoardPhoto(slug: string) {
  return BOARD_PHOTO_SLUGS.has(slug) ? `/nepick/boards/${slug}.webp` : null;
}
