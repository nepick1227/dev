import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_ASSET_PATHS = new Set([
  "/",
  "/home",
  "/mypick",
  "/profile",
  "/robots.txt",
  "/sitemap.xml",
  "/site.webmanifest",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/og-image.png",
]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ASSET_PATHS.has(pathname) || pathname.startsWith("/brand/")) {
    return NextResponse.next({ request });
  }

  // Vercel Cron 호출 — 세션 대신 route 내부에서 CRON_SECRET으로 인증
  if (pathname.startsWith("/api/cron/")) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // 쿠키 JWT를 로컬에서 읽음 — 네트워크 요청 없음
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  // "/", /auth/*, /api/auth/*, /api/kakao-search, /yourpick, /yourpick/*, /api/board/* 경로는 항상 허용
  // /nepick, /nepick/*는 옛 네 픽 주소다 (next.config.ts가 /yourpick으로 영구 이동시킨다)
  // 네 픽은 비로그인도 볼 수 있고, /api/board의 쓰기 라우트는 각자 로그인을 확인해 401을 돌려준다
  // "/"는 서버에서 307로 리다이렉트하지 않고 200으로 응답해야
  // AdSense 소유권 확인 등 외부 크롤러가 <head> 태그를 읽을 수 있음
  if (
    pathname === "/" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/kakao-search") ||
    pathname === "/yourpick" ||
    pathname.startsWith("/yourpick/") ||
    pathname === "/nepick" ||
    pathname.startsWith("/nepick/") ||
    pathname.startsWith("/api/board/")
  ) {
    // 이미 로그인된 유저가 /auth/login 접근 시 홈으로
    if (pathname === "/auth/login" && user && !request.nextUrl.searchParams.has("error")) {
      return NextResponse.redirect(new URL("/home", request.url));
    }
    return supabaseResponse;
  }

  // 비로그인 유저 → 로그인 페이지로
  if (!user) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|site.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
