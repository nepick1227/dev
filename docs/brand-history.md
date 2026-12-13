# 네픽 로고·아이콘 변경 이력

화면에서 쓰는 로고와 앱 아이콘이 언제 어떻게 바뀌었는지 남깁니다. 지운 파일은 아래 `git show` 명령으로 다시 꺼낼 수 있습니다.

## 지금 쓰는 것 (2026-12-11 기준)

| 종류 | 파일 | 쓰는 곳 |
|------|------|---------|
| 배지 로고 | `public/brand/nepick-logo-badge.svg` (빨강 사각 + 흰 포크·네픽) | PC 상단바 36px (`DesktopTopBar`) |
| 세로형 로고 | `public/brand/nepick-logo-transparent.png` (빨간 포크 + 검정 네픽, 투명 960px) | 로그인·가입·약관 112px, 인증 오류 80px (`NepickLogo`), 로그인 시트 64px (`LoginPromptHost`), 로그인 유도 화면 80px·웹 88px (`AuthGate`) |
| 파비콘 | `app/favicon.ico` (16·32·48px) | 브라우저 탭. 배지 로고 |
| 앱 아이콘 | `app/icon.png` (512px, 둥근 모서리 투명) | 브라우저·manifest. 배지 로고 |
| 애플 아이콘 | `app/apple-icon.png` (180px, 모서리까지 빨강) | iOS 홈 화면. iOS가 직접 둥글게 자르므로 투명 모서리 없이 꽉 채움 |
| maskable 아이콘 | `public/brand/nepick-icon-maskable-512.png` (512px, 모서리까지 빨강, 로고 90%) | Android 설치 아이콘 (`site.webmanifest`) |
| 공유 이미지 | `public/og-image.png` (1200×630) | 링크 공유 미리보기. 옛 포크·베이지 그림이지만 유지하기로 함 (2026-12-11) |

## 바뀐 순서

| 날짜 | 커밋 | 바뀐 것 |
|------|------|---------|
| 2026-04-11 | 8940eff | Next.js 기본 파일(`next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`)과 기본 파비콘으로 시작 |
| 2026-06-07 | 582ab3e | 빨간 지도핀 안 포크 로고 `public/logo.png`, `logo_256.png` 추가 |
| 2026-07-05 | 3fd1d52 | 베이지 바탕 포크 심볼로 파비콘·앱 아이콘·애플 아이콘·OG 이미지 정비. `brand/nepick-symbol.svg`, `nepick-symbol-512.png`, `nepick-logo.svg`, `nepick-favicon-source.png` 추가 |
| 2026-07-11 | 1462c54 | 로그인 화면에 세로형 로고 `nepick-logo-transparent.png` |
| 2026-09-23 | ec35fd6 | 디자인 개편. 포크 심볼 `nepick-fork.svg`, 워드마크 `nepick-wordmark.svg` 추가, 상단바·로그인 유도 화면에 포크 심볼 |
| 2026-09-23 | 4728f0d | PC 상단바 로고를 빨간 배지 로고(`nepick-logo-badge.svg`, `.png`)로 교체 |
| 2026-12-11 | 이 변경 | 로그인 유도 화면(AuthGate)을 포크 심볼 → 세로형 로고로. 파비콘·앱 아이콘·애플 아이콘·maskable 아이콘을 베이지 포크 → 배지 로고로. 쓰지 않는 로고·기본 파일 14개 삭제 |

## 2026-12-11에 지운 파일

| 파일 | 모양 | 다시 꺼내기 |
|------|------|-------------|
| `public/brand/nepick-fork.svg` | 빨간 포크 심볼 | `git show ec35fd6:public/brand/nepick-fork.svg` |
| `public/brand/nepick-wordmark.svg` | 포크 + NEPICK 글자 | `git show ec35fd6:public/brand/nepick-wordmark.svg` |
| `public/brand/nepick-symbol.svg` | 베이지 바탕 포크 심볼 | `git show 3fd1d52:public/brand/nepick-symbol.svg` |
| `public/brand/nepick-symbol-512.png` | 위 심볼 512px (옛 maskable 아이콘) | `git show 3fd1d52:public/brand/nepick-symbol-512.png` |
| `public/brand/nepick-logo.svg` | 베이지 바탕 포크 + 네픽 | `git show 3fd1d52:public/brand/nepick-logo.svg` |
| `public/brand/nepick-favicon-source.png` | 옛 파비콘 원본 2000px | `git show 3fd1d52:public/brand/nepick-favicon-source.png` |
| `public/brand/nepick-logo-badge.png` | 배지 로고 1024px 원본 (새 아이콘을 만든 원본) | `git show 4728f0d:public/brand/nepick-logo-badge.png` |
| `public/logo.png`, `public/logo_256.png` | 빨간 지도핀 + 포크 | `git show 582ab3e:public/logo.png` |
| `public/next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg` | Next.js 기본 파일 | `git show 8940eff:public/next.svg` |

옛 파비콘·앱 아이콘(베이지 포크)은 `git show 3fd1d52:app/icon.png`, `git show 3fd1d52:app/apple-icon.png`, `git show c8e70dc:app/favicon.ico`로 꺼낼 수 있습니다.

`public/add_mypick.svg`는 로고가 아니라 예전 버튼 그림이라 이번에 지우지 않았습니다(코드에서 쓰지 않음).
