import { BOARD_SLUG_PATTERN } from "@/lib/board";

// /nepick은 옛 네 픽 주소다. 로그인 중이던 사용자가 돌아올 수 있게 남겨 두고, next.config.ts가 /yourpick으로 보낸다
const ALLOWED_NEXT_PATHS = new Set(["/home", "/yourpick", "/nepick", "/mypick", "/profile", "/record"]);
const BOARD_PREFIXES = ["/yourpick/", "/nepick/"];

function isAllowedNextPath(pathname: string) {
  if (ALLOWED_NEXT_PATHS.has(pathname)) return true;
  // 네 픽 게시판: /yourpick/[slug] (옛 주소 /nepick/[slug])
  return BOARD_PREFIXES.some(
    (prefix) => pathname.startsWith(prefix) && BOARD_SLUG_PATTERN.test(pathname.slice(prefix.length))
  );
}

/** 로그인 뒤 돌아갈 수 있는 주소면 그대로, 아니면 null */
export function parseAuthNextPath(next: string | null | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;

  try {
    const url = new URL(next, "https://nepick.local");
    return isAllowedNextPath(url.pathname) ? `${url.pathname}${url.search}` : null;
  } catch {
    return null;
  }
}

export function getSafeAuthNextPath(next: string | null | undefined) {
  return parseAuthNextPath(next) ?? "/home";
}
