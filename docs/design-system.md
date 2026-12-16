# NePick 구현 기준 디자인 시스템

> 기준 브랜치: `main`  
> 최초 정리 기준 커밋: `2c845a0`  
> 최종 기준: 문서가 아니라 현재 공통 컴포넌트와 화면 코드

이 문서는 NePick의 현재 구현에서 반복되는 UI 규칙을 정리한 작업 기준서다. 과거 목업이나 디자인 핸드오프를 그대로 재현하기 위한 문서가 아니다. 새 화면을 만들거나 기존 화면을 수정할 때 현재 제품과 같은 모양과 동작을 유지하기 위해 사용한다.

## 1. 기준과 우선순위

UI 작업 전 아래 순서로 판단한다.

1. 현재 작업에서 사용자가 명시한 요구사항
2. 현재 `main`의 실제 화면 코드와 공통 컴포넌트
3. 이 문서에 정리된 공통 규칙
4. 과거 디자인 가이드, HTML 목업, 스크린샷

이 문서와 코드가 다르면 먼저 최신 `main`의 구현을 확인한다. 의도적인 코드 변경이면 같은 PR에서 이 문서도 함께 고친다. 문서만 보고 현재 기능, 문구, 데이터 순서, 인증 흐름을 삭제하거나 바꾸지 않는다.

기존 디자인 핸드오프는 시각적 배경 자료다. 이후 QA와 사용자 피드백으로 바뀐 부분이 많으므로 크기나 동작 값을 가져올 때 직접적인 기준으로 사용하지 않는다.

## 2. 구현 원칙

- 색상은 `app/globals.css`의 CSS 변수와 Tailwind 토큰을 사용한다.
- TypeScript에서 색상이나 입력 제한이 필요하면 `styles/tokens.ts`를 사용한다.
- 공통 UI는 `components/ui`, 공통 레이아웃은 `components/layout`, 지도 공통 요소는 `components/map`을 먼저 사용한다.
- 동일한 패턴이 둘 이상의 화면에서 쓰이면 화면 안에 복제하지 말고 공통 컴포넌트나 토큰을 수정한다.
- 액션 아이콘은 `components/ui/icons/index.tsx`의 아이콘을 사용한다. 화면별 인라인 SVG는 지도 SDK처럼 이유가 분명한 경우에만 허용한다.
- 페이지를 디자인에 맞춘다는 이유로 기존 필드, 사진 업로드, 버튼, 문구, 상태 처리, 인증 흐름을 생략하지 않는다.
- 모바일과 태블릿 사이에서 화면 너비가 바뀌어도 현재 라우트를 유지한다.

## 3. 디자인 토큰

### 색상

실제 정의 위치는 `app/globals.css`의 `@theme inline`이다.

| 용도 | Tailwind 토큰 | 값 |
|---|---|---|
| 브랜드 기본 | `primary` | `#D32F2F` |
| 브랜드 호버 | `primary-dark` | `#B71C1C` |
| 브랜드 연한 배경 | `primary-soft` | `#FDECEA` |
| 브랜드 연한 테두리 | `primary-border` | `#F3B4B4` |
| 제목·주요 본문 | `text-primary` | `#17191C` |
| 일반 본문 | `text-body` | `#3A3F45` |
| 보조 텍스트 | `text-secondary` | `#6E7379` |
| 설명 텍스트 | `text-description` | `#8A9097` |
| 비활성·보조 | `text-tertiary` | `#9AA0A6` |
| 플레이스홀더 | `text-muted` | `#B4B8BD` |
| 기본 테두리 | `border` | `#E6E8EB` |
| 진한 테두리·시트 손잡이 | `border-strong` | `#D8DADE` |
| 구분선 | `divider` | `#EEF0F2` |
| 페이지 배경 | `bg` | `#F4F5F7` |
| 보조 배경 | `bg-soft` | `#F6F7F9` |
| 카드·시트 | `surface` | `#FFFFFF` |
| 성공 기본 | `success` | `#10B981` |
| 성공 텍스트 | `success-text` | `#047857` |
| 성공 테두리 | `success-border` | `#34D399` |
| 성공 배경 | `success-soft` | `#ECFDF5` |
| 주의 기본 (아이콘·배경, 위 글자는 text-primary) | `warning` | `#FACC15` |
| 주의 텍스트 (soft 위 글자) | `warning-text` | `#854D0E` |
| 주의 테두리 | `warning-border` | `#FDE047` |
| 주의 배경 | `warning-soft` | `#FEFCE8` |
| 안내 기본 (아이콘·링크) | `info` | `#4F46E5` |
| 안내 텍스트 (soft 위 글자) | `info-text` | `#3730A3` |
| 안내 테두리 | `info-border` | `#A5B4FC` |
| 안내 배경 | `info-soft` | `#EEF2FF` |
| 비활성 배경 | `disabled-bg` | `#EDEEF0` |
| 비활성 텍스트 | `disabled-text` | `#9AA0A6` |
| 보통 평가 배경 | `rating-neutral-soft` | `#EEF0F2` |
| 비추천 평가 | `rating-negative` | `#C77700` |
| 비추천 평가 배경 | `rating-negative-soft` | `#FFF3E0` |
| 음식점 마크 (내 픽 기록 카드) | `category-food` | `#EA580C` |
| 음식점 마크 배경 | `category-food-soft` | `#FFF1E6` |
| 카페 마크 (내 픽 기록 카드) | `category-cafe` | `#8A5A35` |
| 카페 마크 배경 | `category-cafe-soft` | `#F6EEE7` |

새 색상을 화면에 바로 하드코딩하지 않는다. 반복될 색상이면 `app/globals.css`와 `styles/tokens.ts`를 같은 변경에서 맞춘다. 카카오·네이버 소셜 브랜드색처럼 외부 브랜드가 지정한 색은 예외다.

### 글꼴과 타이포그래피

- 전 화면은 Pretendard Variable을 사용한다.
- 기본 폴백은 Pretendard, Apple system font, Segoe UI, sans-serif 순서다.
- 글자 크기는 아래 10단계만 쓴다. 0.5px 단위(13.5px 등)는 쓰지 않는다(2026-12 정리: 본문·보조의 .5는 한 단계 내림, 제목 17·19·21px은 18·20·22px로 올림). 기준은 `styles/tokens.ts`의 `font.size`다.

| 크기 | 용도 |
|------|------|
| 11px | compact 배지, 탭 레이블, 최소 캡션 |
| 12px | 캡션, 날짜, 보조 정보, 주소 |
| 13px | 메타 정보, 보조 본문, 메뉴 항목 |
| 14px | 본문, 입력 레이블, 칩, 섹션 제목(시트·확인창 안) |
| 15px | 주요 본문, 입력값, 가게 이름 |
| 16px | 큰 버튼(소셜 로그인 등), 강조 본문 |
| 18px | 섹션·패널·시트 제목 |
| 20px | 제목 |
| 22px | 앱바·탭 첫 화면·확인창 제목 (글자 최대) |
| 26~40px | 이모지·프로필 이니셜 같은 표시용만 |

- 모바일과 웹 크기가 같으면 `md:text-[…]`를 따로 적지 않는다.
- 제목은 `font-[800]`, 필요할 때 `tracking-[-0.5px]`를 사용한다. 입력값은 15px, 입력 레이블은 14px semibold다. 캡션과 보조 정보는 11~13px, semibold 또는 bold를 사용한다.
- 줄높이는 5단계만 쓴다. 기준은 `styles/tokens.ts`의 `font.lineHeight`다.

| 클래스 | 값 | 용도 |
|--------|----|------|
| `leading-none` | 1 | 배지, 숫자, 고정 높이 안 한 줄 |
| `leading-snug` | 1.375 | 제목, 두 줄까지 가는 가게 이름 |
| `leading-normal` | 1.5 | 일반 문구. `body` 기본값이라 보통 적지 않는다 |
| `leading-relaxed` | 1.625 | 메모, 설명, 안내 본문 |
| `leading-prose` | 1.75 | 약관 같은 긴 글 전용 (`app/globals.css`의 `--leading-prose`) |

- 예외는 홈 순위 목록 한 줄의 `leading-[22px]` 하나다. 순위 숫자(18px)와 가게 이름(15px)의 줄 높이를 같게 맞춰 숫자가 이름 줄에 오도록 고정한 값이다.
- 한국어는 어절 단위로 줄바꿈한다. `body`에 `word-break: keep-all`, `overflow-wrap: break-word`를 두어 `쌓여/요.`처럼 낱자에서 끊기지 않게 하고, 띄어쓰기 없는 긴 가게 이름은 칸을 넘칠 때만 끊는다.
- 홈의 `맛집 랭킹 → 지역명`과 내 픽의 `내가 기록한 맛집 → 내 픽`처럼 서브타이틀과 타이틀이 한 쌍인 경우 같은 위계와 간격을 유지한다.

### 간격과 모서리

- 간격은 4px 단위를 기본으로 하고 4, 8, 12, 16, 20, 24, 32px를 우선 사용한다.
- 입력과 작은 버튼은 10~14px radius, 카드와 모달은 18~22px radius를 사용한다.
- 모바일 바텀시트 상단 radius는 26px다.
- 칩, 토글, 상태 배지는 `rounded-full`을 사용한다.
- 상태 배지 색은 soft 배경 위에 같은 계열의 text 토큰을 쓴다: 추천 `bg-primary-soft text-primary`, 완료 `bg-success-soft text-success-text`, 주의 `bg-warning-soft text-warning-text`, 안내 `bg-info-soft text-info-text`. `warning`(노랑) 기본색 위에는 흰 글자 대신 text-primary를 쓴다(흰 글자는 대비가 부족하다).

### 상태와 모션

- 기본 포커스는 2px `primary` outline과 2px offset이다.
- 눌림 상태가 있는 공통 버튼은 `scale(0.97)`을 사용한다.
- 기본 진입 모션은 `.nepick-fade-in`: 240ms, 8px 위 이동과 opacity 변화다.
- `prefers-reduced-motion`에서는 진입 모션을 끈다.
- 비활성 상태는 `disabled-bg`, `disabled-text`를 사용하고 그림자를 제거한다.

## 4. 반응형 구조

### 구간

- 모바일: `0~767px`
- 태블릿·웹: `768px 이상`
- 홈 패널: `768~1023px`는 340px, `1024px 이상`은 396px

태블릿은 모바일 전용 화면으로 바꾸지 않는다. `768px`부터 데스크톱 GNB와 좁은 웹 레이아웃을 사용한다. resize가 발생해도 같은 URL과 같은 작업 상태를 유지한다.

### 공통 컨테이너

- `.page-container`: 너비 100%, 높이 `100dvh`, white surface, column flex, overflow hidden
- 모바일 앱 최대 폭: 430px
- 폼 콘텐츠: `.app-content-narrow`, 최대 560px
- 약관 등 읽기 콘텐츠: `.app-content-readable`, 최대 720px
- 고정 액션 바: `.app-fixed-bar`, 최대 560px
- iOS 하단 안전 영역은 `.safe-area-pb` 또는 `.safe-area-pb-lg`를 사용한다.

### 웹 화면의 두 가지 형태

웹(`768px` 이상) 화면은 하는 일에 따라 둘 중 하나를 쓴다. 새 화면을 만들 때도 이 기준으로 고른다.

| 형태 | 쓰는 화면 | 기준 | 구조 |
|---|---|---|---|
| 지도 + 왼쪽 패널 | 홈, 내 픽, 네 픽(목록·게시판) | 가게를 둘러보는 화면 | 오른쪽 지도는 유지하고, 왼쪽 패널 안에서 화면이 바뀐다 (`MapView`) |
| 가운데 한 열 | 기록 추가·수정, 프로필과 하위 화면, 약관 | 입력하거나 설정하는 화면 | 지도 없이 회색 `bg` 위 가운데 흰 카드 (`.app-content-narrow`, `.app-content-readable`) |

- 지도 화면의 지도에는 왼쪽 패널 내용과 관련된 가게만 핀으로 보인다. 홈은 랭킹 가게, 내 픽은 내 기록 가게, 네 픽 게시판은 그 게시판 가게다. 패널과 상관없는 핀을 섞지 않는다.
- 지도 화면이라고 지도를 숨기지 않는다. 같은 형태의 화면끼리 구성이 달라지기 때문이다.
- 화면 크기가 바뀌어도 같은 주소, 같은 작업 상태를 유지한다. 모바일·웹 전환 때문에 다른 주소로 보내지 않는다.

모든 화면에 공통으로 적용하는 규칙:

- **주요 버튼은 아래에 고정한다.** 모바일은 화면 맨 아래(하단 탭이 있으면 그 바로 위), 웹은 지도 화면이면 왼쪽 패널 맨 아래, 한 열 화면이면 카드 폭에 맞춘 하단 고정 바(`.app-fixed-bar`)다. 목록을 내려도 늘 보여야 한다.
- **뒤로가기는 `<` 아이콘이다**(ChevronLeft 24px, 36px 원형 터치 영역). 글자 `뒤로`는 쓰지 않는다.
- **탭 첫 화면 제목**(내 픽·네 픽·프로필)은 모바일 높이 56px, 22px 800이다. 하위 화면 헤더와 높이가 같다.

모바일의 내 픽·프로필과 하위 화면은 흰 배경이다. 태블릿·웹의 폼과 설정 화면은 회색 `bg` 위에 흰 카드가 올라가는 구조다. 콘텐츠 카드 밖에 흰 띠가 생기지 않도록 페이지 배경과 카드 영역을 분리한다.

## 5. 내비게이션과 브랜드

### 데스크톱 GNB

`components/layout/DesktopTopBar.tsx`를 사용한다.

- 높이 64px, white surface, 하단 divider
- 로고는 `/brand/nepick-logo-badge.svg`의 빨간 배지 로고(36px)를 쓴다. 로고 종류와 바뀐 이력은 `docs/brand-history.md`.
- 메뉴는 `홈`, `내 픽`, `네 픽` 순서; 15px, 활성 메뉴는 primary와 weight 800
- 메뉴 좌우 여백은 768~1023px 10px, 1024px 이상 16px다. 768px에서 홈 검색창과 겹치지 않게 하려는 값이다.
- 기록 CTA는 `+ 기록하기`
- 로그인 상태에는 프로필 원형 버튼, 비로그인 상태에는 로그인 버튼을 표시한다.
- `네 픽`, `내 픽`은 줄바꿈하지 않는다.

### 모바일 하단 탭

`components/layout/BottomNav.tsx`를 사용한다.

- 홈, 내 픽, 네 픽, 프로필 네 탭 (이 순서)
- 높이 76px와 safe area
- 아이콘 22px, 레이블 11px bold
- 활성 색은 primary, 비활성 색은 text-muted

로그인·약관·가입처럼 집중이 필요한 인증 단계에서는 현재 페이지 구현의 내비게이션 노출 여부를 유지한다. 임의로 GNB나 탭바를 추가·삭제하지 않는다.

## 6. 공통 컴포넌트

| 컴포넌트 | 구현 규격 |
|---|---|
| `Button` | sm 40px, md 48px, lg 52px. primary, secondary, danger, ghost, kakao variant. 로딩 중 Spinner와 disabled 처리 포함 |
| `Input` | 높이 52px, radius 12px, 1.5px border, 좌우 15px, 값 15px, 레이블 14px semibold |
| `Textarea` | radius 12px, 1.5px border, padding 14px, 값 14px. 글자 수는 필드 아래 우측 정렬 |
| `Chip` | 높이 36px, pill, 1.5px border, 14px. 선택 상태는 primary 배경과 흰 글자 |
| `MoreMenu` | ⋮ 버튼과 펼침 메뉴. 폭 150px, radius 12px, 항목 40px(아이콘 18px + 13px semibold), 위험 동작(`danger`)은 구분선 아래 primary 글자. body에 띄우고 화면 아래쪽이면 위로 열며, 바깥 누름·스크롤·Esc로 닫는다. 네 픽 댓글(`수정하기`·`삭제하기`)과 내 픽 기록 카드(`수정하기`·`주소 복사`·`공유하기`·`삭제하기`), 내 픽 좋아요 행(`메모 수정`·`메모 삭제`·`좋아요 취소`)이 같이 쓴다. 바깥을 눌러 닫을 때도 누름이 뒤의 행까지 가지 않는다. 항목은 쓰는 쪽이 넘기므로 화면마다 메뉴가 다르다. 기록 카드 ⋮는 왼쪽 음수 여백 없이 하트 바로 오른쪽에 붙여 터치 영역이 겹치지 않게 한다(하트 40px + ⋮ 36px, 겹침 0) |
| `Badge` | 추천은 primary-soft, 보통은 neutral-soft, 비추천은 orange 계열. compact는 11px·높이 22px, 기본은 12px·높이 28px. `leading-none`으로 고정 높이 안에서 가운데 맞추고, compact는 한글 글자가 위로 뜨는 만큼 `pt-[1.5px]`로 내려 가게명 글자 중심과 맞춘다(차이 0.25px 이내) |
| `Modal` | `document.body`로 portal 렌더링해 부모 쌓임 맥락에 갇히지 않음. z-index 100. 모바일 dim 0.4, 웹 dim 0.45. 중앙 dialog 최대 380px, radius 20px |
| `Toast` | 화면 하단 중앙, 최대 폭 `100vw - 32px`, radius 14px, 14px semibold. 가장 아래 고정 UI보다 20px 위에 뜬다. 모바일에서 하단 탭 위에 고정 버튼 줄이 더 있으면 `position="above-action-bar"` |
| `Header` | 모바일 56px. 탭 첫 화면(내 픽·네 픽·프로필)의 큰 제목(`size="large"`)도 높이 56px에 제목 22px 800이다(웹도 22px). 웹 콘텐츠 폭 최대 720px. 뒤로가기 아이콘 24px |
| `FloatingRecordButton` | primary pill, `+ 기록`, 13px semibold, `px-4 py-2.5`, hover primary-dark |
| `BottomSheet` | collapsed 88px, half 50%, full 100%, 상단 radius 26px, z-index 30 |

### 아이콘

- 공통 선형 아이콘은 2~2.4px stroke를 기준으로 한다.
- 닫기 버튼은 원형 테두리나 배경 없이 X 아이콘만 보인다. 터치 영역은 40px를 유지한다.
- 음식점과 카페 아이콘은 `RestaurantIcon`, `CafeIcon`을 사용하고 같은 박스 안에서 시각적 크기가 맞아야 한다. `RestaurantIcon`은 18px에서도 읽히도록 갈래 3개인 포크와 날이 보이는 나이프로 그린다(선만, 채움 없음).
- 내 픽 기록 카드의 카테고리 마크(40px 박스)는 음식점 `bg-category-food-soft` + `category-food`(주황), 카페 `bg-category-cafe-soft` + `category-cafe`(브라운)이다. 빨강은 버튼·순위·에러, 노랑·인디고·초록은 상태라서 카테고리에는 쓰지 않는다. 홈 검색 결과 목록(`SearchResultList`)의 34px 아이콘 박스도 같은 카테고리 색을 쓴다. 홈 필터 칩은 선택 상태(빨강)를 보여 주는 컨트롤이라 카테고리 색을 쓰지 않는다(2026-12-10 결정). 음식점 마크(주황)와 비추천 배지(앰버)가 한 카드에 같이 나오지만, 비추를 청회색·진회색으로 바꾸면 보통(회색)과 구분이 안 되어 둘 다 유지한다(2026-12-10 결정).
- 입력 검사 결과 아이콘은 `CircleCheckIcon`(success), `CircleErrorIcon`(primary)을 쓴다. 18px다.
- 아이콘 목록(`components/ui/icons/index.tsx`). 새로 만들기 전에 여기서 먼저 찾는다.

| 아이콘 | 쓰는 곳 |
|---|---|
| `HomeIcon`, `BookmarkIcon`, `TrophyIcon`, `UserIcon` | 하단 탭·GNB (홈, 내 픽, 네 픽, 프로필) |
| `ChevronLeftIcon`, `ChevronRightIcon`, `ChevronDownIcon` | 뒤로가기, 이동 링크, 펼치기 |
| `CloseIcon` | 닫기, 선택 취소 |
| `SearchIcon`, `MapPinIcon`, `CalendarIcon` | 검색, 위치, 날짜 |
| `PlusIcon`, `CameraIcon`, `SendIcon` | 기록 추가, 사진, 댓글 보내기 |
| `EditIcon`, `TrashIcon`, `CopyIcon`, `ShareIcon` | 수정, 삭제, 주소 복사, 공유 (⋮ 메뉴 항목) |
| `MoreVerticalIcon` | ⋮ 더보기 버튼 (`MoreMenu`) |
| `SirenIcon` | 네 픽 댓글 신고 |
| `CheckIcon` | 원 없는 체크. [추천완료] 딱지 |
| `CircleCheckIcon`, `CircleErrorIcon` | 입력 검사 결과 |
| `HeartIcon` | 좋아요(하트). 빈 하트 / `filled` 채운 하트 |
| `MedalIcon` | 1~3위 메달 (네 픽 가게 카드) |
| `RestaurantIcon`, `CafeIcon` | 음식점·카페 카테고리 |
| `BellIcon` | 지금은 화면에서 쓰지 않음 (권한 화면에 주석으로만 남아 있음) |
| `KakaoIcon`, `NaverIcon`, `GoogleIcon`, `NepickLogo` | 소셜 로그인 버튼, 브랜드 로고 |
- 추천 선택의 👍/😐/👎는 현재 제품 표현이므로 유지한다.

### 좋아요(하트)

- 하트는 기록과 별개로 `가보고 싶은 곳` 또는 `또 가고 싶은 찐 맛집`을 표시한다. 가게 하나에 상태 하나라서, 같은 가게면 홈·내 픽·네 픽 어디서든 같은 상태로 보인다.
- `LikeButton`(`features/like/like-button.tsx`): 아이콘 15~20px, 터치 40px, `aria-pressed`와 `좋아요`/`좋아요 취소` 이름. 누를 때마다 두 상태가 바뀐다.
- 상태는 `features/like/like-store.ts` 하나가 앱 전체에 나눠 준다. 내 하트 목록(`store_likes`)을 한 번 받아 두고, 누르면 화면에 먼저 반영한 뒤 저장한다. 저장에 실패하면 되돌리고 `하트를 저장하지 못했어요. 다시 시도해 주세요.` 토스트를 띄운다.

| 상태 | 아이콘 | 색 | square 버튼 |
|------|--------|----|-------------|
| 기본(빈 하트) | `HeartIcon` 선만(stroke 2) | `text-text-tertiary` #9AA0A6 | `border-border` + `bg-surface` |
| 누름(채운 하트) | `HeartIcon filled` 선과 채움 같은 색 | `text-primary` #D32F2F | `border-primary-border` + `bg-primary-soft` |

- 모양은 세 가지다. `round`(기본): 아이콘만, 목록 오른쪽·기록 카드 ⋮ 왼쪽. `square`: 46px 테두리 사각(radius 12px, 누르면 primary-soft 배경 + primary-border), 홈 선택 가게 카드 CTA 왼쪽(H1안). `count`: `[♡ 좋아요 N]` 박스, 네픽지수 배지와 같은 모양으로 네 픽 게시판 가게 카드에서만 쓴다(기본 bg-soft·text-secondary·border, 누름 primary-soft·primary·primary-border, 누르면 0.97로 줄어듦).
- 하트 수는 네 픽에서만 보여 준다(커뮤니티 지표). 홈·내 픽에는 하트만 둔다. 수는 가게 전체 기준(어느 화면에서 눌렀든, 탈퇴한 사람 제외)이고 999까지 숫자, 1000부터 `999+`다.
- 비로그인 사용자가 누르면 기록하기처럼 로그인 안내를 띄운다. 하트 상태는 바뀌지 않는다.
- 놓는 자리는 `docs/like-heart-placement.md`를 본다.

### 폼 규칙

- 필수 표시는 레이블 뒤의 primary `*`만 사용한다. `*필수`로 쓰지 않는다.
- 선택 항목은 레이블 뒤에 `선택`을 붙인다(`ml-1 font-medium text-tertiary`). `components/ui/OptionalMark.tsx`를 쓰고, 네 픽 시트는 `SectionLabel`의 `optional`을 쓴다. `(선택)` 괄호 표기는 쓰지 않는다.
- 한 폼 안의 필수 항목에는 모두 `*`를 붙인다.
- 하드코딩 색상(`#D8DADE` 등) 대신 토큰 클래스를 쓴다.
- 닉네임은 최대 12자, 한줄소개는 최대 100자, 코멘트는 최대 500자다.
- 글자 수는 입력 박스 안이 아니라 바로 아래 우측에 표시한다.
- 시트·확인창 안의 입력 항목 제목은 기록 추가 화면과 같은 14px bold다. 네 픽은 `features/board/section-label.tsx`를 쓴다.
- 토스트와 안내 문구는 한 문장이면 마침표 없이(`댓글을 삭제했어요`), 두 문장이면 마침표를 찍는다(`저장에 실패했어요. 다시 시도해 주세요.`). 서버 라우트가 돌려주는 오류 문구도 같다.
- 제목(빈 화면·오류 화면·확인창 제목)에는 마침표와 느낌표를 쓰지 않는다. 확인창 아래 설명 문단은 문장이므로 마침표를 찍는다(`삭제한 댓글은 복구할 수 없어요.`).
- 사용자에게 보이는 문구는 해요체로 쓴다. 탈퇴 완료 인사처럼 격식이 필요한 문장만 합니다체를 쓴다.
- 보조 용언은 띄어 쓴다(`입력해 주세요`, `남겨 보세요`).
- 말줄임표는 `…` 한 글자를 쓴다(`불러오는 중…`).

#### 용어

| 대상 | 쓰는 말 | 쓰지 않는 말 |
|---|---|---|
| 내 기록 탭과 그 기록 | 내 픽 | 내픽 |
| 사용자가 올린 사진 | 사진 | 이미지 (월간 메뉴판이 만든 공유용 그림은 `이미지`) |
| 기록에 남기는 글 | 코멘트 | 후기 |
| 네 픽 가게 카드 아래 목록의 글 (추천 이유 포함) | 댓글 | 글 |
| 바로 전 달 | 지난달 | 전월 |
| 프로필 정보 바꾸기 | 편집 | 수정 |
| 가게의 픽 수 | `N픽` | `픽 N개` |
| 방문 날짜와 시간 | 방문일시 (날짜+시간 입력 라벨) / 방문 시각 (시간만 고르는 선택기 제목) | |
- 이미지 업로드는 JPEG, PNG, WebP, HEIC, HEIF와 5MB 이하를 허용한다.
- 모바일 CTA는 하단 고정, 웹 CTA는 카드 흐름 안에 배치하는 현재 `actionPlacement` 규칙을 따른다.

## 7. 홈과 지도

관련 구현은 `features/home/MapView.tsx`, `MapOverlay.tsx`, `RankingSheet.tsx`, `SelectedStoreCard.tsx`다.

### 검색과 필터

- 검색 placeholder는 `장소 검색`이다.
- 입력값과 결과가 남아 있으면 이미 focus 상태여도 검색창 클릭으로 결과를 다시 연다.
- 검색 영역 밖 클릭과 Escape로 결과를 닫는다.
- 카테고리는 전체, 음식점, 카페를 제공한다.
- 음식점 세부 카테고리는 현재 노출 상태를 코드에서 확인하고 임의로 복원하지 않는다.

### 랭킹과 지역명

- 기본 서브타이틀은 `맛집 랭킹`, 내 픽 지도 모드는 `내 픽 지도`다.
- 지도 레벨 5 이하는 시·군·구·동, 6~9는 시·군·구를 표시한다.
- 더 넓은 축척은 `현재 보고 있는 지역`으로 표시한다.
- 기본 랭킹은 최대 50개다.
- 순위 1~3은 primary, 이후는 text-tertiary다.
- 랭킹 한 줄은 세 줄로 쌓는다: 가게명(15px bold) / 정보 줄 `음식점 · 거리 · [북마크] N픽` / 주소(12px text-tertiary, 한 줄 말줄임). 순위 숫자는 가게명 줄에 맞춘다.
- 정보 줄은 `components/ui/StoreStatLine.tsx` 하나를 홈 선택 가게 카드와 같이 쓴다. 12px 600 text-secondary, 구분점은 text-muted, 북마크 아이콘 13px는 primary(빨강). 픽 수는 칩으로 만들지 않는다(칩 모양은 네픽지수 배지와 네 픽 좋아요 박스에만 쓴다).
- 하트(`LikeButton` round)는 오른쪽 세로 가운데에 둔다. 하트 수는 보이지 않는다.
- 랭킹 산정과 지도 이동은 화면 전체 지도 bounds가 아니라 사용자에게 실제 보이는 지도 영역을 기준으로 한다.

### 내 픽만 보기

- `내 픽만 보기` 토글은 홈 랭킹에만 둔다. 내 픽 페이지에는 두지 않는다.
- 켜기 전 지도 center와 level을 보관한다.
- 켜면 내 기록의 모든 가게가 실제 가시 영역에 들어오도록 맞춘다.
- 한 곳뿐이면 과도하게 확대하지 않고 최대 level 5 기준으로 위치시킨다.
- 끄면 토글 전 center와 level을 복구한다.
- 픽이 없으면 검색창 focus를 해제한 뒤 안내 모달을 띄운다.

### 지도 축척과 가시 영역

- 카카오맵 기본 level은 3, 최대 줌아웃 level은 13이다.
- 웹 가시 영역 계산에서는 열린 좌측 패널과 상단 UI를 제외한다.
- 모바일에서는 검색 영역과 현재 바텀시트 높이를 제외한다.
- 가게 선택 시 마커와 카드가 동시에 실제 가시 영역 안에 보이도록 pan offset을 적용한다.

### 모바일 바텀시트와 플로팅 버튼

- 시트 기본 높이는 화면의 50%다. 접힘은 88px, 전체는 100%다.
- 기록 버튼은 `+ 기록`이며 랭킹 보기·지도 보기 버튼과 같은 pill 크기와 무게를 사용한다.
- 위치 버튼은 기록 버튼 위에 둔다.
- 시트가 full이면 지도 전용 플로팅 컨트롤을 숨긴다.
- 가게 카드가 열리면 랭킹 보기·지도 보기, 현재 위치, 기록 플로팅 버튼을 숨긴다.
- 닫기는 배경 없는 X 아이콘이다.

### 지도 핀

- 홈 랭킹과 내 픽만 보기 핀은 순위와 상관없이 빨간 물방울 숫자 핀(32×42)이다. 홈 순위는 빨간 숫자를 유지하고, 메달은 네 픽 게시판 안에서만 쓴다.
- 웹 네 픽 게시판 핀은 1~3위만 같은 빨간 물방울 핀의 안쪽 흰 원 자리에 금·은·동 메달(r 9, 숫자 10.5px)을 넣는다. 실루엣과 꼬리 위치가 홈 핀과 같아 같은 지도로 보인다. 4위부터는 빨간 숫자 핀이다(`MapView.tsx`의 `createRankMarker`에 `useMedal`을 넘기는 곳은 `createBoardMarker`뿐).
- 메달 색은 `lib/rank-medal.ts`의 `RANK_MEDAL_COLORS` 한 곳에서 정하고 지도 핀(SVG 문자열)과 카드의 `MedalIcon`이 같이 쓴다. 순위 표현에만 쓰는 금속색이라 `globals.css` 상태 토큰으로 두지 않는다.
- 고른 가게 외의 핀은 50% 투명도로 흐리게 한다. 메달 핀도 같다.

### 선택 가게 카드

- 모바일은 좌우 16px, 하단 20px. 웹은 실제 지도 가시 영역의 중앙에 놓는다.
- 위에서부터 (C안) `네픽지수 배지 줄 + 닫기` → `순위 원 + 가게명(18px 800)` → 정보 줄 `음식점 · [북마크] N픽`(`StoreStatLine`) → 구분선 → `지도핀 아이콘 + 주소 + 복사`(②안) → `하트(square) + 내 픽 추가하기`(H1안) 순서다.
- 순위 원(22px, 흰 숫자)은 1~3위 `bg-primary`, 4위부터 `bg-text-secondary`다. 순위 리스트와 같은 규칙이고, 흰 숫자 대비를 위해 text-tertiary 대신 text-secondary를 쓴다(4.8:1).
- 네픽지수 배지가 없으면 배지 줄을 만들지 않고 `순위 + 가게명` 줄이 맨 윗줄이 되어 닫기를 가진다. 카드 높이는 줄 수만큼 줄어든다. 가게명이 길면 가게명만 말줄임한다.
- 주소는 한 줄 말줄임한다. 주소 줄은 위에 divider 선을 두고 12px 띄운다.
- 주소 복사 성공은 토스트 대신 같은 버튼의 체크 표시와 success-soft 배경으로 알린다.
- 복사 전후 버튼과 카드 높이는 바뀌지 않는다.
- 네픽지수가 1 이상인 게시판이 있으면 맨 윗줄에 `청국장 네픽지수 3` 배지를 2개까지 보이고 나머지는 `외 N`으로 줄인다. 배지가 없거나 불러오지 못하면 줄 자체를 만들지 않는다.
- 네픽지수 배지는 `components/ui/NepickIndexBadge.tsx` 하나를 홈 카드와 네 픽 게시판 카드가 같이 쓴다: `bg-warning-soft text-warning-text` + inset `ring-warning-border`, 앞에 `TrophyIcon` 12px, 11px bold, radius 7px. 빨강은 버튼·순위와 겹쳐 지표에는 쓰지 않는다.
- CTA 문구는 `내 픽 추가하기`다. GNB의 `+ 기록하기`와 구분한다.

## 8. 인증과 비로그인 상태

관련 구현은 `features/auth/AuthGate.tsx`, `LoginPromptHost.tsx`, `app/auth/*`다.

- `/auth/login` 직접 접근은 전체 로그인 페이지를 사용한다.
- 데스크톱 GNB의 로그인 버튼은 현재 페이지 위에 로그인 프롬프트를 연다.
- 보호된 맥락에서 기록하기를 누르면 페이지 이동 전에 로그인 프롬프트를 연다.
- 기록 맥락 제목은 `기록하려면 로그인이 필요해요`, 일반 맥락은 `내 맛집 기록을 시작해요`다.
- 설명은 `3초 만에 로그인하고 나만의 맛집 지도를 만들어 보세요.`다.
- 프롬프트의 `먼저 둘러볼게요`는 홈 탐색으로 돌아간다.
- 소셜 인증 화면에서 인증하지 않고 돌아와도 로딩 상태를 해제하고 다른 버튼과 화면을 다시 사용할 수 있어야 한다.
- 비로그인 모바일 내 픽과 프로필은 상단 페이지 타이틀 없이 white surface의 `AuthGate`를 표시한다.
- AuthGate 문구는 `로그인하고 내 지도를 만들어요`, CTA는 `3초 만에 시작하기`다.
- AuthGate 위 로고는 세로형 로고(`/brand/nepick-logo-transparent.png`) 80px, 웹 88px다. 로그인 시트·로그인 화면과 같은 로고다.

인증 프롬프트는 일반 `Modal`과 레이아웃이 다르다. 모바일은 하단 시트, 웹은 400px 중앙 카드이며, 로고와 텍스트를 좌측 정렬한다. 현재 에셋은 `/brand/nepick-logo-transparent.png`를 사용한다.

가입 프로필 입력의 닉네임은 필수 표시(`*`)를 두고, 소셜 계정 이름(한글·영숫자 2~12자) 또는 `유저` + 아이디 끝 4자리를 미리 채우고 바로 중복 확인한다. `나중에 입력할게요`는 같은 기본 닉네임으로 가입을 마친다.

약관 동의와 프로필 정보 입력은 전체 페이지 흐름을 유지한다. 약관 상세는 공통 읽기 폭과 카드 안에서 렌더링하고, 표는 카드 폭을 넘지 않아야 한다. 법률 문서 번호 목록은 hanging indent를 사용하며 최상위 `1.`, 하위 번호 `1)`, 글머리 기호는 부모 항목 아래로 들여쓴다.

## 9. 기록 추가와 수정

관련 구현은 `RecordForm`, `RecordEditForm`, `StoreSearch`, `ImageUpload`, `RatingSelector`다.

- 모바일과 웹 모두 독립된 full page다. 웹은 데스크톱 GNB 아래 회색 배경과 최대 552px 흰 폼 카드 구조다.
- 생성과 수정 화면의 필드 순서와 공통 규격을 맞춘다.
- 사진, 가게, 방문일시, 추천 여부, 코멘트, 저장 액션을 유지한다.
- 추천 문구는 추천, 보통, 비추천이다.
- 사진 업로드 영역은 높이 96px, radius 13px, 1.5px dashed border다.
- 추천 선택 카드는 높이 88px, radius 15px, 2px border다.
- 저장 CTA는 52px 높이의 공통 버튼을 사용한다.
- 수정 화면 삭제 버튼은 52px 정사각형, primary outline, radius 14px의 휴지통 아이콘 버튼이다. hover는 primary-soft, active는 scale 0.97이다.
- 데스크톱에서 제목 옆이나 콘텐츠 바깥에 흰 영역이 끼지 않도록 폼 페이지 배경을 연속된 `bg`로 유지한다.

## 10. 내 픽

관련 구현은 `ResponsiveMyPickPage`, `Timeline`, `RecordCard`, `MonthFilter`다.

- 모바일에서는 전체 화면 타임라인, `768px` 이상에서는 홈 지도와 좌측 내 픽 패널을 사용한다.
- 모바일 로그인 상태에서만 `내 픽` 헤더를 표시한다. 비로그인 AuthGate 위에는 표시하지 않는다.
- 데스크톱 패널 제목은 `내가 기록한 맛집` 서브타이틀과 `내 픽` 타이틀 구조를 사용한다.
- 상단은 타임라인·월별 토글, `내 픽 추가`, 검색으로 구성한다.
- 토글 줄 오른쪽에 구분선(1px, 16px 높이, border)을 두고 `♥ 좋아요` 칩(같은 칩 모양 + `HeartIcon` 14px, 고르면 채운 하트)을 둔다. 좋아요는 기록이 아니라 가게 목록이라 구분선으로 떼어 둔다.
- 좋아요를 고르면 검색과 월 선택을 숨기고 `좋아요한 가게 N곳`(13px 600 text-secondary)과 좋아요한 가게 목록(`LikedStoreList`)을 최근 누른 순으로 보여 준다. 행(`LikedStoreRow`)은 기록 카드와 같은 카테고리 아이콘(40px, 웹 패널 38px) + `가게명(15px bold, 웹 14px) [북마크] N픽` / 주소(12px 600 text-tertiary, 한 줄 말줄임)다. N픽은 모든 사용자의 기록 수다. 목록 행에는 하트를 두지 않고, 하트 수도 보이지 않는다.
- 가게명 줄 오른쪽에는 늘 ⋮(`MoreMenu`, 기록 카드와 같은 버튼)를 둔다. 메뉴는 메모가 없으면 `메모 추가`, 있으면 `메모 수정` · `메모 삭제`이고, 구분선 아래 빨간 `좋아요 취소`가 있다.
- 메모는 본인만 보는 100자 한 줄이다(`store_likes.memo`). 주소 아래 기록 카드 코멘트와 같은 회색 칸(bg-soft, 13px text-body)으로 보이고, 쓰거나 고칠 때는 그 자리에 네 픽 댓글 수정과 같은 입력칸(`PostTextForm`, `저장` · `취소`, 50자부터 글자 수)이 열린다. 메모 삭제는 `메모를 삭제했어요` 토스트를 띄운다.
- 좋아요 취소는 확인창 없이 바로 목록에서 빼고 `좋아요를 취소했어요` 토스트를 띄운다. 메모도 함께 지워진다. 다른 화면에서 하트를 떼도 목록에서 바로 빠진다.
- 가게를 누르면 모바일은 `/home?store={id}`로 가서 지도에 그 가게 카드를 띄우고, 웹은 오른쪽 지도에 바로 띄운다(`features/home/map-events.ts`). 둘 다 검색 결과를 고른 것처럼 그 가게 핀 하나만 보인다.
- 웹에서 좋아요 목록을 보는 동안 오른쪽 지도에는 내 기록 가게 대신 좋아요한 가게 핀이 보이고, 처음 열 때 모든 핀이 보이게 맞춘다. 타임라인·월별로 돌아가면 내 기록 가게 핀으로 돌아간다(`LIKED_STORES_MAP_EVENT`). 목록에서 좋아요를 하나 떼면 핀만 빠지고 지도는 그대로다.
- 빈 상태는 `아직 좋아요한 가게가 없어요` / `마음에 드는 가게에 하트를 눌러 보세요`다.
- 검색 placeholder는 `맛집 이름, 코멘트 검색`이다.
- `내 픽만 보기` 토글은 이 화면에 추가하지 않는다.
- 기록은 날짜별로 묶고 방문 시간은 카테고리 아이콘 아래 타임라인 영역에 표시한다.
- 첫 3개의 기록 이미지는 eager/high priority, 나머지는 lazy load한다.
- 이미지가 있는 카드에서 코멘트가 한 줄이어도 이미지와 본문 영역의 시각적 높이를 맞춘다.
- 긴 코멘트는 두 줄에서 `line-clamp-2`로 접고, 펼치기 화살표는 글자 아래 여백에 둔다. 다음 줄이 반쯤 비치거나 화살표가 글자와 겹치지 않아야 한다.
- 모바일 목록 끝에는 떠 있는 `+ 기록` 버튼이 마지막 기록을 가리지 않도록 80px 여백을 둔다.
- 메뉴는 수정, 주소 복사, 공유, 삭제를 유지한다. 삭제는 destructive 색으로 분리한다.
- 월 선택 모달은 z-index 100으로 좌측 패널 접기 버튼과 지도 요소보다 위에 표시한다.

## 11. 네 픽

관련 구현은 `features/board`의 `board-list`, `board-view`, `board-store-card`다.

- 화면은 게시판 목록(`/yourpick`)과 게시판(`/yourpick/[slug]`) 두 개뿐이다. 옛 주소 `/nepick`, `/nepick/[slug]`는 `next.config.ts`에서 새 주소로 영구 이동(308)시킨다. 서비스 이름(nepick.kr)과 겹쳐 `nepick.kr/nepick`이 헷갈려서 바꿨다. 코드 폴더(`features/board`)와 API(`/api/board/*`)는 `board`, DB는 주소와 같은 `yourpick_boards`, `yourpick_*`다. 네픽지수(`nepick_index`)와 브랜드 이름이 들어간 것(애니메이션 `nepick-fade-in`, 화면 간 이벤트 `nepick:*`)은 그대로 둔다. 가게별 페이지를 만들지 않고 게시판 한 페이지에서 모든 동작을 한다.
- 목록 헤더는 내 픽·프로필과 같은 큰 제목(`size="large"`)이고, 모바일에서는 아래 구분선이 있다.
- 모바일 목록은 white surface, 게시판은 `bg` 위 흰 카드다.
- 웹(`768px` 이상)은 내 픽처럼 홈 지도와 좌측 사이드바를 쓴다(`app/yourpick/layout.tsx` → `responsive-board-layout.tsx`). 목록과 게시판 모두 사이드바 안에 그리고, 둘 사이를 오가도 지도는 유지된다. 화면은 React 트리의 같은 자리에 두고 웹에서는 DOM만 사이드바 자리(`MapView`의 `onPanelSlotChange`)로 옮기므로, 768px을 넘나들어도 입력 중인 내용이 유지되고 서버 HTML에도 모바일 화면이 들어간다. 목록 패널 머리말은 `네픽러들의 선택` 서브타이틀과 `네 픽` 타이틀, 게시판 패널은 `<`(ChevronLeft 24px, 36px 원형 터치 영역) + 음식 이름 머리말(`panel-header.tsx`)이다. 웹 패널의 뒤로가기는 글자 `뒤로` 대신 이 아이콘 버튼으로 통일한다(내 픽 패널 포함).
- 게시판 목록 카드 첫 줄은 `{음식} 추천 N · 가게 N`(20px 800 이름 옆에 13px white/80 숫자를 글자 아랫선에 맞춤, 999 넘으면 `999+`)이고 오른쪽 끝에 [추천완료] 딱지, 그 아래 `네 픽 피셜 인생 맛집 순위` 문구, 마지막 줄은 `1위 {가게}`(추천이 없으면 `아직 추천이 없어요`)다. 추천은 게시판 전체 추천 합계(가게별 네픽지수의 합), 가게는 게시판에 보이는 가게 수(댓글만 있는 가게 포함)다.
- 게시판 목록 카드는 카드 전체에 음식 사진을 깔고(최소 높이 148px), 아래쪽을 검은 그라데이션으로 덮어 흰 글자를 올린다. 사진이 없으면 text-body → text-primary 그라데이션 배경이다. 웹에서 마우스를 올리면 카드 전체가 살짝 밝아진다(brightness 110%, 사진이 없는 카드도 같다). 사진 출처와 규칙은 `docs/board-photos.md`를 따른다.
- 게시판 카드는 radius 18px, border, padding 16px다. 목록 카드는 테두리 없는 사진 카드다(radius 18px, padding 16px).
- 순위 1~3은 primary, 이후는 text-tertiary다.
- 네픽지수 배지는 홈 카드와 같은 `NepickIndexBadge`(노랑 + 트로피)다. 게시판 가게 카드에서는 메달과 같이 1~3위에만 두고, 4위부터는 배지 줄을 만들지 않는다. 0이면 `muted`로 회색(bg-soft, text-secondary, border 테두리)이다.
- 게시판 가게 순서는 네픽지수(추천한 사람 수) → 하트 수 → 게시판에 올라온 순서다. 하트를 눌러도 바로 다시 줄 세우지 않고, 게시판을 다시 불러올 때 반영된다.
- [추천완료] 딱지는 `picker-badge.tsx`만 사용한다. 글자 없이 20px 원(`bg-success-soft`) 안에 `CheckIcon` 12px(`text-success-text`)만 두고, 화면 읽기와 마우스 툴팁은 `추천완료`다. 빨강(primary)은 추천 CTA·순위·에러와 겹쳐서 이미 끝난 상태는 초록으로 구분한다.
- 글은 최신순이다. 카드에는 최근 댓글 2개까지 보이고(답글은 빼고 `답글 N개 보기`만), 더 있으면 `댓글 N개 모두 보기`로 그 자리에서 펼친다. N은 답글을 포함한 글 수다.
- 탈퇴한 사람의 닉네임은 `탈퇴한 사용자`로 표시한다.
- 글은 닉네임 옆에 12px text-tertiary로 날짜를 표시하고, 닉네임과 글자 아랫선(baseline)을 맞춘다. 올해는 `12.02 (수)`, 다른 해는 `2025.12.02 (화)`다.
- 게시판의 추천 CTA는 `+ 인생 {음식} 맛집 추천하기`(primary), 이미 추천했으면 `다른 가게로 바꾸기`(secondary)다. 모바일·웹 모두 화면 아래에 고정한다. 모바일은 하단 탭 바로 위, 웹은 왼쪽 패널 맨 아래(위 구분선, 좌우 16px)다. 목록을 내려도 늘 보인다.
- 추천하기는 하단 시트(`pick-sheet`)에서 가게를 고르고 이유(200자)를 쓴다. 섹션 제목은 기록 추가 화면과 같은 14px bold + primary `*`다. 설명 문구 `게시판마다 한 곳만 추천할 수 있어요.`는 제목 바로 아래, 스크롤 영역 밖에 둔다. 고른 가게가 내 기록에 없을 때만 가게 선택 아래에 `아직 기록하지 않은 가게라 내 기록에도 오늘 날짜로 저장돼요.`(12px, text-description)를 보인다. 확인하지 못하면 보인다. 시트 제목은 `인생 {음식} 맛집 추천하기`다. 게시판에 올라온 가게 목록이 있을 때만 검색칸 위에 `찾는 가게가 없으면 검색해서 올려 주세요.`(13px text-secondary)를 두고, 목록이 없으면 검색칸만 둔다. `Modal` 시트는 웹에 손잡이가 없으므로 제목 위 24px, 좌우 24px 여백을 둔다(모바일 좌우 20px).
- 가게 선택은 기록 추가 화면과 같은 흐름이다. 고르기 전에는 게시판 가게 목록(검색 결과와 같은 모양)과 `StoreSearch`, 고른 뒤에는 선택한 가게 카드(bg 배경, 위치 아이콘, X로 다시 고르기)만 보인다.
- 고른 가게에 내가 쓴 글이 있으면 이유 칸에 그 글을 미리 채운다. 그대로 보내면 그 글을 다시 쓰고, 고쳐서 보내면 그 글이 고쳐진다. 어느 쪽이든 글 날짜는 그날로 바뀐다.
- 네 픽 확인창은 기존 확인창 규격을 따른다: 제목 `~하시겠어요?`, 14px text-secondary 설명 한 줄, 버튼 간격 10px, `취소` + 동작 이름. 되돌리기 어려운 동작(철회, 삭제, 신고)은 danger 버튼이다.
- 이미 추천한 게시판에서 다른 가게를 고르면 `추천 가게를 바꾸시겠어요?`, 추천 철회는 `추천을 철회하시겠어요?` 확인을 받는다.
- 쓰기 동작은 비로그인이면 로그인 프롬프트를 띄우고, 로그인 뒤 그 게시판으로 돌아온다.
- 가게가 없을 때 빈 상태 문구는 `첫 추천을 기다리고 있어요`다.
- 웹 게시판을 열면 오른쪽 지도에는 그 게시판 가게만 순위 번호 핀으로 보이고, 처음 열 때 모든 핀이 보이게 맞춘다. 카드(버튼·입력칸 밖)를 누르면 지도가 그 가게로 이동하고 나머지 핀은 흐려진다. 핀을 누르면 왼쪽 목록이 그 카드로 스크롤된다. 게시판을 나가면 원래 지도 핀으로 돌아간다(`board-map-events.ts`, `use-board-map-pins.ts`, `use-board-map-sync.ts`). 좌표는 게시판 API의 `storeLocations`로 받는다.
- 가게 카드 왼쪽 순위는 1~3위가 금·은·동 메달(`MedalIcon` 22px, 지도 메달 핀과 같은 모양), 4위부터 18px 800 text-tertiary 숫자다. 화면 읽기 프로그램에는 `순위 N`으로 읽힌다. 순위 칸 폭은 22px로 같다. 메달은 기본 이모지(🥇)에 있는 파란 줄을 빼려고 줄 없는 원형으로 그렸다. 웹 지도의 게시판 핀은 1~3위가 빨간 핀 안 메달, 4위부터 빨간 숫자 핀이다(홈 지도는 메달 없이 빨간 숫자 핀만).
- 가게 카드는 위에서부터 `가게 이름` → `전체 주소`(가게 정보, 도로명 우선, 줄임 없이 줄바꿈) → 지표 박스 줄(6px 위 여백) `[🏆 네픽지수 N]`(1~3위만) + `[♡ 좋아요 N]` 순서다. 첫 줄에는 가게 이름(16px 800)만 두고, 이름이 길면 남는 폭에 맞춰 한 줄 말줄임표(`truncate`)로 줄인다. 카드 오른쪽 맨 위에는 `나도 추천`(primary sm) / 내 추천 가게는 `추천 철회`(secondary sm) 버튼만 둔다. 내 추천 가게는 가게 이름 앞에 📌 이모지(14px, `BOARD_MY_PICK_EMOJI`, 화면 읽기용 `내 추천`)를 둔다. 게시판 질문 아래 `📌 내 추천 {가게} ›` 줄(13px, 터치 44px)은 같은 이모지를 쓰며, 누르면 그 가게 카드로 부드럽게 스크롤한다(모바일은 고정 헤더 아래 68px, 웹 패널은 12px 여백). 웹은 지도도 그 가게로 옮긴다. 이 줄은 고정(sticky)하지 않는다.
- 가게 이름 아래에는 전체 주소(도로명 우선)를 둔다. 말줄임 없이 필요하면 줄을 바꾼다. 좋아요 박스(`LikeButton` count)는 네픽지수 배지와 같은 모양(radius 7px, 11px bold, inset ring, `HeartIcon` 12px)이고 배지 오른쪽 6px 옆에 둔다(4위부터는 혼자). 기본은 bg-soft + text-secondary + border 테두리 + 빈 하트, 누르면 primary-soft + primary + primary-border + 채운 하트다. 박스는 작지만 누르는 영역은 위아래로 넓혀 40px를 넘긴다. 추천하기와 하트는 따로다: 추천해도 하트가 눌리지 않고, 내 추천 가게도 하트를 자유롭게 누르고 뗄 수 있다.
- 댓글 입력칸(44px, 200자, 150자부터 아래 우측에 글자 수)은 가게 정보 바로 아래, 글 목록 위에 늘 보인다. 글이 3개 이상이면 목록 아래 `댓글 N개 모두 보기`로 펼치고, 펼치면 최신 글부터 글 전체(안쪽 스크롤 없음)와 `접기`가 나온다.
- 내 글에는 닉네임 줄 오른쪽에 ⋮ 버튼(`MoreMenu`, 화면 읽기용 이름 `댓글 더보기`)을 두고, 누르면 내 픽 기록 카드와 같은 `MoreMenu`가 `수정하기` / 구분선 / 빨간 `삭제하기` 두 항목으로만 열린다. 남의 글에는 같은 자리에 신고 아이콘 버튼(`SirenIcon` 16px text-tertiary, 터치 44×36px, 화면 읽기용 이름 `신고`)을 두고, 누르면 text-primary로 진해진다(`접기`, `모두 보기` 글자 버튼도 같다). 삭제는 `댓글을 삭제하시겠어요?`, 신고는 `이 댓글을 신고하시겠어요?` 확인을 받는다. 신고 이유는 필수(`*`, 1~200자)이고, 공백만 있으면 `신고` 버튼이 비활성이다.
- 수정은 글 자리에 같은 한 줄 입력칸이 열리고 오른쪽 버튼이 `저장`(글자 버튼, primary), 아래 왼쪽에 `취소`가 있다. 내용이 그대로면 `저장`은 비활성. 고친 글은 날짜 뒤에 `(수정됨)`(12px text-tertiary)을 붙인다. 추천 이유 글을 고쳐도 이미 만들어진 내 픽 기록은 바뀌지 않는다.
- 답글은 한 단계만이다. 글 아래 `답글 달기`(12px bold text-secondary)를 누르면 원 댓글 묶음 끝에 답글 입력칸(`{닉네임}님에게 답글 남기기`, 아래 왼쪽 `취소`)이 열린다. 답글의 `답글 달기`도 원 댓글 묶음에 달고, 남의 답글이면 `@닉네임 `을 앞에 채운다. 답글은 원 댓글 안에 2px divider 왼쪽 선으로 들여 쓰고 오래된 순이다. 답글을 쓰면 카드를 펼쳐 답글이 보이게 한다.
- 답글이 남아 있는 원 댓글을 지우거나 운영자가 숨기면 그 자리에 `삭제된 댓글이에요` / `운영자가 가린 댓글이에요`(13px text-tertiary)만 보이고, 여기에는 답글을 달 수 없다. 답글은 추천 이유로 쓰지 않는다.
- 게시판 목록 맨 아래에는 점선 테두리 버튼 `찾는 음식이 없나요? 음식 제안하기`를 두고, 하단 시트에서 음식 이름(20자)을 받는다.

## 12. 프로필과 하위 화면

- 로그인 프로필은 모바일 white surface, 웹 gray background 위 white card 구조다.
- 프로필 카드에는 이미지, 닉네임, 소셜 제공자, 한줄소개, 기록 통계, 프로필 편집을 표시한다.
- 메뉴의 섹션 제목은 카드 안에 배치한다.
- 현재 섹션은 설정, 고객센터, 약관이며 각 항목과 순서는 `ProfileView.tsx`의 `sections`가 기준이다.
- 로그아웃은 확인 모달을 거친다.
- 회원탈퇴 진입 위치는 현재 프로필 메뉴를 유지하고 UI는 다른 설정 하위 화면과 맞춘다.
- 프로필 편집, 권한 및 알림 설정, 약관 상세, 회원탈퇴, 탈퇴 완료까지 같은 Header·카드·입력 규격을 사용한다.
- 권한 안내 문구는 목록 카드 안에 둔다.
- 권한 상태는 허용 success(`bg-success-soft text-success-text`), 거부 primary, 미설정 neutral 배지를 사용한다.
- 탈퇴 사유는 기본 border/surface, 선택은 primary border와 primary-soft 계열을 사용한다.
- 탈퇴는 사유 선택 후 확인 모달과 확인 체크를 거치는 2단계 흐름이다.

## 13. 접근성과 상호작용 점검

- 아이콘 전용 버튼은 `aria-label`을 제공한다.
- 현재 탭은 `aria-current="page"`, 토글은 `role="switch"`와 `aria-checked`를 사용한다.
- 클릭 가능한 카드에는 키보드 Enter 동작을 제공한다.
- 시각 아이콘보다 터치 영역을 크게 유지한다. 주요 아이콘 버튼은 40px 이상을 기준으로 한다.
- 모달과 드롭다운은 Escape와 바깥 클릭 동작을 현재 컴포넌트 규칙에 맞춘다.
- 로딩 중에는 중복 제출을 막되, OAuth 취소나 오류 뒤에는 반드시 다시 활성화한다.
- 긴 가게명, 주소, 지역명, 작은 높이의 태블릿 화면에서 잘림과 겹침을 확인한다.

## 14. UI 변경 체크리스트

UI 변경 PR에서는 아래 항목을 확인한다.

- [ ] `app/globals.css`, `styles/tokens.ts`, 공통 컴포넌트를 먼저 확인했다.
- [ ] 모바일 390×844 전후에서 탭바, safe area, 고정 CTA가 겹치지 않는다.
- [ ] 태블릿 768×1024 전후에서 모바일 화면으로 라우트가 바뀌지 않는다.
- [ ] 웹 1280px 이상과 높이가 짧은 화면에서 카드와 플로팅 컨트롤이 잘리지 않는다.
- [ ] 로그인·비로그인 상태를 각각 확인했다.
- [ ] 빈 목록, 한 개, 여러 개, 긴 텍스트, 이미지 있음·없음 상태를 확인했다.
- [ ] 검색 드롭다운, 모달, 월 선택기, 바텀시트의 z-index와 바깥 클릭을 확인했다.
- [ ] hover, active, focus-visible, disabled, loading 상태를 확인했다.
- [ ] UI 결정을 바꿨다면 이 문서와 관련 공통 컴포넌트를 같은 PR에서 갱신했다.

## 15. 코드 참조 지도

| 영역 | 기준 파일 |
|---|---|
| 토큰·반응형 | `app/globals.css`, `styles/tokens.ts` |
| 페이지 뼈대 | `components/layout/PageContainer.tsx` |
| 웹 GNB·모바일 탭 | `components/layout/DesktopTopBar.tsx`, `components/layout/BottomNav.tsx` |
| 헤더·버튼·입력 | `components/layout/Header.tsx`, `components/ui/Button.tsx`, `components/ui/Input.tsx`, `components/ui/Textarea.tsx` |
| 모달·토스트 | `components/ui/Modal.tsx`, `components/ui/Toast.tsx` |
| 지도·시트 | `features/home/MapView.tsx`, `features/home/MapOverlay.tsx`, `components/map/BottomSheet.tsx` |
| 홈 랭킹·가게 카드 | `features/home/RankingSheet.tsx`, `features/home/StoreCard.tsx`, `features/home/SelectedStoreCard.tsx` |
| 기록 | `features/record/RecordForm.tsx`, `features/record/RecordEditForm.tsx` |
| 네 픽 | `features/board/board-list.tsx`, `features/board/board-view.tsx`, `features/board/board-store-card.tsx` |
| 내 픽 | `features/mypick/ResponsiveMyPickPage.tsx`, `features/mypick/Timeline.tsx`, `features/mypick/RecordCard.tsx` |
| 프로필 | `features/profile/ProfileView.tsx`, `features/profile/ProfileEditForm.tsx`, `features/profile/PermissionsView.tsx`, `features/profile/WithdrawalView.tsx` |
| 인증 게이트 | `features/auth/AuthGate.tsx`, `features/auth/LoginPromptHost.tsx`, `app/auth/*` |
