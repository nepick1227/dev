# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# NePick 프로젝트 — Claude 코드 규칙

> Claude Code가 이 프로젝트에서 코드를 생성할 때 자동으로 참조하는 규칙 파일입니다.

## 팀 구성

- **2인 팀**으로 개발 중 (팀원 각자 feature 브랜치에서 작업 후 PR)
- Claude Code는 팀원 중 한 명처럼 동작 — `develop` 기반 feature 브랜치에서만 작업
- 코드 리뷰는 PR을 통해 진행
- AI 에이전트용 규칙 파일은 이 `CLAUDE.md` 하나만 유지합니다. 같은 내용을 다른 파일(`AGENTS.md` 등)에 복제하지 않습니다.

## 에이전트

단계별 에이전트 설명서는 `.claude/agents/`에 있습니다. 모든 에이전트는 이 파일의 규칙을 먼저 따릅니다.

| 단계 | 무엇을 쓰나 | 결과가 남는 곳 |
|------|-------------|----------------|
| 기획 | 사람 + `write-spec` 스킬 | Notion → GitHub 이슈 |
| 개발 | 공식 `feature-dev` 플러그인 | feature 브랜치, PR |
| 코드 리뷰 | 공식 `code-review` 플러그인 (`/code-review`) — 개발한 대화창이 아닌 새 세션에서 실행 | PR 댓글 |
| QA | `.claude/agents/qa.md` | PR 댓글 |
| 배포 확인 | `.claude/agents/deploy-check.md` | PR 댓글 또는 이슈 |
| 운영 모니터링 | `.claude/agents/ops-monitor.md` (주 1회) | 이슈 `주간 운영 점검 YYYY-MM-DD` |
| 콘텐츠 | `.claude/agents/content-writer.md` (주 1회) | `content/drafts/` PR |

**에이전트가 하지 않는 일 (사람만 함):**
- `main` 머지, 운영 배포, 롤백
- 운영 DB와 사용자 데이터 변경, migration 운영 적용
- 네이버·카카오·구글·Vercel·Supabase 콘솔 설정 변경
- 외부 채널(스레드, 인스타그램, 블로그) 게시
- 결제, 플랜 변경

## 코드 리뷰 기준

리뷰는 확실한 문제만 지적합니다. 아래 항목은 발견하면 반드시 지적합니다.

- 비밀키(`SUPABASE_SERVICE_ROLE_KEY`, `NAVER_CLIENT_SECRET`, `KAKAO_REST_API_KEY`, `GEMINI_API_KEY`, `CRON_SECRET`)를 클라이언트 컴포넌트에서 읽거나 `NEXT_PUBLIC_`로 노출하는 변경
- 기존 `supabase/migrations/` 파일을 수정하는 변경 (새 migration 파일로 추가해야 함)
- RLS 정책 없이 새 table/view를 추가하는 변경, `auth.uid()` 검사 없는 `SECURITY DEFINER` 함수
- 브라우저 코드에서 `stores`를 직접 insert/update하는 변경
- 새 공개 라우트를 추가하면서 `proxy.ts` 허용 목록을 갱신하지 않은 변경
- 새 외부 도메인을 쓰면서 `next.config.ts`의 CSP allowlist를 갱신하지 않은 변경
- 입력 크기 제한·값 검증·요청 제한 없이 외부 API(카카오, Gemini, 네이버)를 호출하는 새 서버 라우트
- `main`을 대상으로 한 feature PR (`feature → develop`이어야 함)
- 요구사항에 없는데 기존 기능, 필드, 문구, 인증 흐름을 삭제하거나 바꾼 변경

아래는 지적하지 않습니다: 코드 스타일과 포맷(ESLint·Prettier가 처리), 파일 길이 권장치, 취향 차이인 리팩터링 제안.

## Git 브랜치 규칙 (필수)

- **절대 `main` 브랜치에서 작업 시작 금지** — `main`은 배포 전용, 직접 commit/push 불가
- 모든 작업은 `develop` 브랜치 또는 `develop`에서 분기한 feature 브랜치에서 시작
- feature 브랜치 네이밍: `feat/<기능명>`, `fix/<버그명>`, `refactor/<대상>`
- PR은 항상 `feature → develop` 방향으로 생성, `develop → main`은 팀원이 직접 진행
- 현재 브랜치가 `main`이면 즉시 `develop`으로 switch 후 작업

```bash
# 작업 시작 전 항상 확인
git checkout develop
git pull origin develop
git checkout -b feat/<기능명>
```

## 프로젝트 개요

- **서비스**: 맛집·카페 방문 기록 & 추천 앱 (모바일 웹)
- **스택**: Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase · 카카오맵 SDK
- **배포**: Vercel (nepick.kr)
- **경로 별칭**: `@/*` → 프로젝트 루트 (`./`)

## UI/UX 작업 필수 규칙

UI, 반응형 레이아웃, 디자인 토큰, 공통 컴포넌트, 화면 문구를 변경하기 전에 `docs/design-system.md`를 먼저 확인합니다.

- UI의 최종 기준은 최신 `main`의 실제 코드입니다. 과거 HTML 디자인 가이드와 목업은 참고 자료입니다.
- 판단 우선순위는 현재 사용자 요구사항 → 실제 공통 컴포넌트와 화면 코드 → `docs/design-system.md` → 과거 목업 순서입니다.
- 디자인을 적용하면서 기존 기능, 필드, 문구, 데이터 순서, 인증 흐름을 임의로 삭제하거나 바꾸지 않습니다.
- 공통 규격이 바뀌면 화면별 스타일을 복제하지 말고 토큰 또는 공통 컴포넌트를 수정하고 `docs/design-system.md`도 같은 변경에서 갱신합니다.
- 모바일과 태블릿 사이의 화면 크기 변경으로 다른 라우트로 이동시키지 않습니다. 현재 코드의 `768px` 반응형 기준을 유지합니다.

## 개발 명령어

```bash
npm run dev      # 로컬 개발 서버 (localhost:3000)
npm run build    # 프로덕션 빌드 (타입 체크 포함)
npm run start    # 빌드 결과 실행
npm run lint     # ESLint (eslint-config-next core-web-vitals + typescript)
```

- 자동화된 테스트 스위트는 없습니다. 변경 후 최소 `npm run lint`와 `npm run build`로 검증합니다.
- 의존성을 추가/변경했다면 `npm audit`도 함께 실행하고 결과를 커밋/PR 설명에 남깁니다 (`docs/security-qa-handoff.md` 참고).
- 단일 페이지/기능만 확인하려면 `npm run dev` 후 해당 라우트를 직접 열어 QA 체크리스트(`docs/security-qa-handoff.md`의 "운영 QA 체크리스트")를 참고합니다.

## 아키텍처 개요

- **인증 게이트 (`proxy.ts`)**: Next.js 16의 `middleware.ts` 대체 파일로, 모든 요청이 이 파일을 거칩니다. Supabase 쿠키에서 세션을 읽어 `/`, `/home`, `/mypick`, `/profile`, `/yourpick`, `/yourpick/*`(네 픽. 옛 주소 `/nepick`, `/nepick/*`는 `next.config.ts`가 `/yourpick`으로 영구 이동. 이 화면들은 비로그인도 열리고, 로그인이 필요한 동작은 화면 안에서 로그인 안내를 띄움), `/auth/*`, `/api/auth/*`, `/api/kakao-search`, `/api/board/*`(읽기는 비로그인 허용, 쓰기 라우트는 각자 로그인을 확인해 401), `/api/cron/*`(route 내부에서 `CRON_SECRET` 인증)를 제외한 모든 경로에서 비로그인 사용자를 `/auth/login`으로 리다이렉트합니다. 새 공개 라우트를 추가하면 `PUBLIC_ASSET_PATHS`나 경로 허용 목록도 함께 갱신해야 합니다.
- **보안 헤더 (`next.config.ts`)**: 프로덕션 빌드에서만 CSP 등 보안 헤더를 주입합니다(`isDev`일 때는 미적용). 카카오맵/Supabase/GA 등 새 외부 도메인을 쓰면 이 파일의 CSP allowlist(`script-src`, `img-src`, `connect-src` 등)도 함께 수정해야 하며, 브라우저 Console/Network로 차단 여부를 확인합니다.
- **API 라우트 (`app/api/`)**: `auth/naver`(OAuth 시작/콜백), `kakao-search`(카카오 장소 검색 프록시), `monthly-menu`(월간 메뉴판 대상 여부·전월 사진 기록 조회), `monthly-menu/generate`(월간 메뉴판 기록 확인 + 생성 횟수 차감, 이미지는 브라우저 canvas에서 생성), `board/*`(네 픽 게시판), `stores/resolve`(카카오 place → `stores` 테이블 upsert), `cron/keepalive`(Vercel Cron이 하루 1회 호출, Supabase 무료 플랜 일시정지 방지). 비밀 API 키(`KAKAO_REST_API_KEY`, `NAVER_CLIENT_SECRET`, `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)는 이 서버 라우트들에서만 다루고 프론트로 내려보내지 않습니다.
- **Supabase 스키마/RLS (`supabase/migrations/`)**: DB 스키마와 RLS 정책의 단일 소스입니다. 새 정책은 기존 migration을 수정하지 말고 새 파일을 추가합니다. `docs/security-qa-handoff.md`에 로컬 코드는 통과했지만 운영 DB에 아직 적용 안 됐을 수 있는 migration 목록이 있으니, 보안 관련 작업 전에 먼저 확인합니다.
- **네 픽 게시판 DB (`yourpick_boards`, `yourpick_*`)**: 테이블·뷰·함수를 모두 브라우저에서 막아 두었습니다. `app/api/board` 라우트에서 `auth.getUser()`로 사용자를 확인한 뒤 `service_role`로 `yourpick_*` 함수를 호출합니다. 이름은 `nepick_*` → `board_*`(`20261209000000`) → `yourpick_*`(`20261211000000`, 화면 주소 `/yourpick`과 맞춤)로 바뀌었습니다. 열 이름(`board_id`, `board_store_id`), 오류 코드(`board_*`), API 주소(`/api/board`), 네픽지수 컬럼 `nepick_index`는 그대로입니다. `p_user_id`, `p_viewer_id`에 요청 본문의 값을 넘기지 않습니다. 금칙어 검사는 라우트에서 합니다.
- **데이터/훅 레이어**: `features/*/api.ts`가 Supabase 쿼리를 감싸고(에러는 throw), `hooks/`(`use-kakao-map`, `use-kakao-search`, `use-map-stores`, `use-signed-image-url`, `use-toast`)가 지도·검색·서명 URL·토스트 등 여러 페이지에서 재사용하는 상태를 관리합니다.

## 디렉토리 구조

```
nepick/
├── app/                    # Next.js App Router (페이지 라우팅만)
│   ├── layout.tsx
│   ├── page.tsx            # 랜딩 (→ /home 리다이렉트)
│   ├── error.tsx           # Next.js 전역 에러 바운더리
│   ├── api/
│   │   ├── auth/naver/route.ts           # 네이버 OAuth 시작
│   │   ├── auth/naver/callback/route.ts  # 네이버 OAuth 콜백
│   │   ├── kakao-search/route.ts         # 카카오 장소 검색 프록시
│   │   ├── monthly-menu/route.ts          # 월간 메뉴판 상태 조회·노출 기록
│   │   ├── monthly-menu/generate/route.ts # 월간 메뉴판 기록 확인·횟수 차감
│   │   ├── board/                         # 네 픽 게시판 (공용 코드는 _lib/server.ts)
│   │   ├── stores/resolve/route.ts       # 카카오 place → stores upsert
│   │   └── cron/keepalive/route.ts       # Supabase 일시정지 방지 (Vercel Cron)
│   ├── auth/
│   │   ├── login/page.tsx
│   │   ├── callback/route.ts
│   │   ├── terms/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── error/page.tsx       # 인증 오류 안내
│   │   ├── signout/route.ts     # 로그아웃
│   │   └── naver/verify/page.tsx
│   ├── home/page.tsx
│   ├── record/
│   │   ├── page.tsx
│   │   └── [id]/edit/page.tsx
│   ├── yourpick/page.tsx           # 네 픽 게시판 목록 (옛 주소 /nepick → 308)
│   ├── yourpick/[slug]/page.tsx    # 네 픽 게시판
│   ├── mypick/page.tsx
│   └── profile/
│       ├── page.tsx
│       ├── edit/page.tsx
│       ├── permissions/page.tsx
│       ├── withdrawal/page.tsx
│       └── withdrawal/done/page.tsx
├── components/             # 공통 UI 컴포넌트
│   ├── ui/                 # Button, Input, Modal, Toast, Spinner, Badge, Chip, Textarea
│   ├── layout/             # Header, BottomNav, PageContainer
│   └── map/                # KakaoMap, MapMarker, BottomSheet
├── features/               # 페이지별 비즈니스 로직 + 전용 컴포넌트
│   ├── auth/               # AuthGate, LoginPromptHost
│   ├── home/               # MapView, RankingSheet, StoreCard
│   ├── record/             # RecordForm, StoreSearch, ImageUpload
│   ├── board/              # 네 픽: BoardList, BoardView, BoardStoreCard
│   ├── mypick/             # Timeline, RecordCard, MonthFilter
│   ├── monthly-menu/       # MonthlyMenuEvent
│   └── profile/            # ProfileView, ProfileEditForm
├── hooks/                  # 커스텀 훅
│   ├── use-kakao-map.ts        # 카카오맵 인스턴스
│   ├── use-kakao-search.ts     # 카카오 장소 검색
│   ├── use-map-stores.ts       # 지도에 표시할 가게 목록
│   ├── use-signed-image-url.ts # private bucket signed URL
│   └── use-toast.ts            # 토스트 메시지
├── lib/                    # 외부 서비스 클라이언트
│   ├── supabase/
│   │   ├── client.ts       # 브라우저용 (CSR)
│   │   ├── server.ts       # 서버용 (SSR/RSC)
│   │   └── storage.ts      # 이미지 저장소
│   ├── kakao/
│   │   └── map.ts          # SDK 로드 + 유틸
│   ├── analytics/gtm.ts    # GTM 이벤트
│   └── security/http.ts    # 요청 제한·입력 검증 유틸
├── styles/
│   └── tokens.ts           # 디자인 토큰 (색상, 폰트, 레이아웃)
├── types/
│   ├── database.ts         # Supabase 테이블 타입
│   └── kakao.d.ts          # 카카오맵 SDK 전역 타입
└── utils/
    ├── format.ts           # 날짜·텍스트 포맷
    ├── validation.ts       # 입력값 검증
    └── banned-words.ts     # 금칙어
```

## 네이밍 규칙

| 대상 | 규칙 | 예시 |
|------|------|------|
| 파일/폴더 | kebab-case | `store-card.tsx`, `use-auth.ts` |
| React 컴포넌트 | PascalCase | `StoreCard`, `BottomSheet` |
| 함수/변수 | camelCase | `handleSubmit`, `isLoading` |
| 상수 | UPPER_SNAKE_CASE | `MAX_COMMENT_LENGTH` |
| 타입/인터페이스 | PascalCase | `Store`, `RecordFormData` |
| DB 컬럼 | snake_case | `visited_at`, `pick_count` |

## 컴포넌트 작성 패턴

```tsx
// 1. import 순서: 외부 라이브러리 → 내부 모듈 → 타입
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { colors } from "@/styles/tokens";
import type { Store } from "@/types/database";

// 2. Props 타입은 반드시 interface로 정의
interface StoreCardProps {
  store: Store;
  onClick?: (storeId: number) => void;
}

// 3. default export 함수형 컴포넌트
export default function StoreCard({ store, onClick }: StoreCardProps) {
  // hooks 최상단 선언
  const [isActive, setIsActive] = useState(false);

  // 핸들러는 useCallback
  const handleClick = useCallback(() => {
    onClick?.(store.id);
  }, [store.id, onClick]);

  // 조건부 early return
  if (!store) return null;

  return (
    <div className="flex items-center gap-3 p-4 border-b border-border">
      ...
    </div>
  );
}
```

**핵심 규칙:**
- 파일 당 200줄 이하 권장 → 초과 시 하위 컴포넌트로 분리
- 인라인 스타일(`style={{}}`) 사용 금지 → Tailwind 클래스 사용
- `any` 타입 사용 금지 → `unknown` + 타입 가드 사용
- SVG 아이콘은 `components/ui/icons/` 에 컴포넌트로 분리

## 디자인 토큰 (app/globals.css @theme inline)

색상은 `globals.css`의 `@theme inline {}` 블록에 CSS 변수로 정의됩니다. Tailwind 클래스(`text-primary`, `bg-surface` 등)로 바로 사용할 수 있습니다. 새 색상이 필요하면 `tailwind.config.ts`가 아닌 `globals.css @theme inline`에 추가합니다.

```
/* 브랜드 */
primary:         #D32F2F   주요 액션, 에러 상태
primary-dark:    #B71C1C   호버/강조
primary-soft:    #FDECEA   선택된 항목 배경
primary-border:  #F3B4B4   선택된 항목 테두리

/* 텍스트 */
text-primary:    #17191C   제목·주요 본문
text-body:       #3A3F45   일반 본문
text-secondary:  #6E7379   보조
text-description:#8A9097   설명
text-tertiary:   #9AA0A6   비활성
text-muted:      #B4B8BD   플레이스홀더

/* UI */
border:          #E6E8EB   선
divider:         #EEF0F2   구분선
bg:              #F4F5F7   페이지 배경
bg-soft:         #F6F7F9   보조 배경
surface:         #FFFFFF   카드/시트 배경

/* 성공 */
success:         #10B981   성공 아이콘
success-text:    #047857   성공 텍스트
success-border:  #34D399   성공 테두리
success-soft:    #ECFDF5   성공 배경

/* 주의 (만료 임박·확인 필요) */
warning:         #FACC15   주의 아이콘·배경 (위 글자는 text-primary)
warning-text:    #854D0E   주의 텍스트 (soft 위)
warning-border:  #FDE047   주의 테두리
warning-soft:    #FEFCE8   주의 배경

/* 안내 (도움말·정보 전달) */
info:            #4F46E5   안내 아이콘·링크
info-text:       #3730A3   안내 텍스트 (soft 위)
info-border:     #A5B4FC   안내 테두리
info-soft:       #EEF2FF   안내 배경

/* 가게 카테고리 마크 (내 픽 기록 카드) */
category-food:   #EA580C   음식점 마크 아이콘
category-food-soft: #FFF1E6 음식점 마크 배경
category-cafe:   #8A5A35   카페 마크 아이콘
category-cafe-soft: #F6EEE7 카페 마크 배경

/* 비활성 */
disabled-bg:     #EDEEF0
disabled-text:   #9AA0A6
```

### 추천 배지 색상

추천 배지는 별도 색상 토큰 없이 아래 조합을 사용합니다 (`components/ui/Badge.tsx` 참조):

```
추천(👍):   bg-primary-soft text-primary
보통(😐):   bg-rating-neutral-soft text-text-secondary
비추(👎):   bg-rating-negative-soft text-rating-negative
```

### CSS 유틸리티 클래스 (globals.css)

```
nepick-fade-in   진입 애니메이션 (240ms, translateY 8px→0 + opacity)
                 stagger는 [animation-delay:Xms] Tailwind 임의값으로 추가
safe-area-pb     padding-bottom: max(16px, env(safe-area-inset-bottom))
                 → 탭바·바텀시트 footer 등 iOS 홈 인디케이터 영역에 사용
safe-area-pb-lg  padding-bottom: calc(24px + env(safe-area-inset-bottom))
                 → 페이지 고정 CTA 버튼 영역에 사용
```

## Supabase 데이터 레이어 패턴

```ts
// features/*/api.ts — 데이터 함수 분리
// 에러는 throw, 컴포넌트에서 try-catch 처리

export async function fetchRecords(userId: string) {
  const supabase = createClient();        // @/lib/supabase/client
  const { data, error } = await supabase
    .from("records")
    .select("*, stores(*)")
    .eq("user_id", userId)
    .order("visited_at", { ascending: false });

  if (error) throw error;
  return data;
}
```

- `service_role` 키는 서버 라우트(`app/api/`)에서만 사용합니다.
- 카카오 REST API 키는 서버 라우트(`app/api/kakao-search/`, `app/api/stores/resolve/`)를 통해서만 사용합니다.
- `NEXT_PUBLIC_` 접두사 변수만 프론트엔드에서 사용 가능합니다.

## 보안 / QA 필수 가드레일

이 프로젝트를 이어받는 사람과 AI 모델은 작업 전 `docs/security-qa-handoff.md`를 먼저 확인합니다.

- OWASP Top 10 관점으로 접근권한, 인증, 입력 검증, 공급망, 로깅, 보안 설정을 매 변경마다 재점검합니다.
- 프론트 번들/F12 Network에 `SUPABASE_SERVICE_ROLE_KEY`, `NAVER_CLIENT_SECRET`, `KAKAO_REST_API_KEY`, `GEMINI_API_KEY`가 노출되면 안 됩니다.
- `NEXT_PUBLIC_` 값은 공개되어도 되는 값만 사용합니다. 비밀키를 `NEXT_PUBLIC_`로 만들지 않습니다.
- Supabase RLS 변경은 기존 적용 가능성이 있는 migration을 수정하지 말고 새 migration으로 추가합니다.
- exposed schema의 table/view는 RLS와 정책을 먼저 확인합니다. view는 가능하면 `security_invoker = true`로 만듭니다.
- `SECURITY DEFINER` 함수는 정말 필요한 경우에만 사용하고, 함수 내부에서 `auth.uid()` 검사를 수행한 뒤 `REVOKE ALL FROM PUBLIC`과 필요한 role `GRANT`를 명시합니다.
- 사용자의 개인 기록과 이미지 저장소는 개인 데이터입니다. 이미지는 기본 private bucket + signed URL로 다룹니다.
- 공용 가게 데이터는 브라우저에서 직접 `stores.insert/update`하지 않습니다. 카카오 REST API로 서버에서 검증한 뒤 저장합니다.
- 기록 데이터는 개인 `records`에 쌓이며, 한 사용자가 같은 가게에 여러 기록을 남길 수 있습니다.
- 탈퇴 계정의 닉네임은 재사용 가능해야 합니다. 활성 계정끼리만 닉네임 중복을 막습니다.
- 외부 API/Gemini/카카오/인증 route는 입력 크기 제한, 값 검증, 요청 제한을 고려합니다.
- 새 dependency를 추가하거나 버전을 바꾸면 `npm audit`, `npm run lint`, `npm run build`를 실행하고 결과를 PR/커밋 설명에 남깁니다.
- 보안 헤더/CSP를 바꾸면 카카오맵, Supabase 이미지 signed URL, 폰트, 로그인 흐름이 깨지지 않는지 브라우저 Console/Network로 확인합니다.
- 운영 DB 적용은 Supabase migration 적용 여부를 확인한 뒤 진행합니다. 적용 전에는 로컬 코드가 통과해도 운영 보안이 완성된 것으로 보지 않습니다.

## 카카오맵 규칙

- JS Key는 SDK 로드에만 사용 (`@/lib/kakao/map.ts`의 `loadKakaoMapSDK()` 호출)
- 지도 인스턴스는 `useRef`로 관리, 언마운트 시 마커/오버레이 정리
- REST API Key는 절대 프론트 코드에 포함하지 않음

## 에러 처리

```ts
// features 레이어: throw
if (error) throw error;

// 컴포넌트 레이어: try-catch + Toast
try {
  await createRecord(data);
  showToast("저장되었습니다");
} catch {
  showToast("저장에 실패했습니다. 다시 시도해주세요");
} finally {
  setIsSubmitting(false);
}
```

## Git 커밋 메시지

```
feat: 카카오 로그인 연동
fix: 닉네임 중복 검사 오류 수정
style: 홈 지도 마커 색상 변경
refactor: useAuth 세션 관리 로직 분리
chore: Supabase SDK 버전 업데이트
```

## 보안 규칙

- `.env.local`은 절대 git commit 하지 않음
- `KAKAO_REST_API_KEY`는 서버 환경변수(Vercel)로만 설정
- 이미지 업로드 시 MIME 타입 검사 + 5MB 이하 제한

## 참고 문서

- 실제 구현 기준 디자인 시스템: `docs/design-system.md`
- 상세 작업 리스트 및 전체 가이드: `NePick_작업리스트_코드규칙가이드.md` (저장소에 없음)
- DB 스키마 / 정책정의서: `NePick_정책정의서_v0.2.2.xlsx` (저장소에 없음)
- 보안/QA 인수인계 체크리스트: `docs/security-qa-handoff.md`
