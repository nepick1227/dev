# 네 픽 게시판 카드 사진과 시작 게시판

게시판 목록 카드는 카드 전체에 음식 사진을 깔고 그 위에 글자를 올린다. 사진은 `public/board-photos/{게시판 주소}.webp`에 두고, `features/board/board-photos.ts`에 주소를 등록해야 보인다. 사진이 없는 게시판은 어두운 기본 배경을 쓴다.

## 사진 규칙

- 상업적으로 쓸 수 있는 사진만 쓴다. Unsplash는 **Unsplash License**만 쓰고, 유료인 **Unsplash+**는 쓰지 않는다.
- 사람 얼굴, 가게 간판·로고, 브랜드 포장, 글자가 보이는 사진은 쓰지 않는다.
- 1200×560 WebP(품질 68)로 자르고 줄인다. 한 장에 150KB를 넘기지 않는다.
- 사진을 바꾸거나 추가하면 아래 표를 함께 고친다.

## 지금 쓰는 사진 (2026-11-26 다운로드, 임시 선택)

| 게시판 | 파일 | 원본 | 작가 | 라이선스 |
|---|---|---|---|---|
| 김밥 | `gimbap.webp` | [unsplash.com/photos/WQzf-T7gCHA](https://unsplash.com/photos/WQzf-T7gCHA) | Devi Puspita Amartha Yahya | Unsplash License |
| 떡볶이 | `tteokbokki.webp` | [unsplash.com/photos/w_2vlvTgk7E](https://unsplash.com/photos/a-bowl-of-food-with-a-spoon-in-it-w_2vlvTgk7E) | Marcin Skalij | Unsplash License |
| 짬뽕 | `jjamppong.webp` | [unsplash.com/photos/TWSi2lukfSU](https://unsplash.com/photos/spicy-korean-noodle-soup-TWSi2lukfSU) | rawkkim | Unsplash License |
| 김치찌개 | `kimchi-jjigae.webp` | [unsplash.com/photos/1_SenAyTAXg](https://unsplash.com/photos/close-up-of-spicy-korean-stew-with-tofu-and-scallions-1_SenAyTAXg) | rawkkim | Unsplash License |
| 돈가스 | `donkatsu.webp` | [unsplash.com/photos/fvGOeiYaza4](https://unsplash.com/photos/three-breaded-cutlets-with-shredded-cabbage-and-lemon-fvGOeiYaza4) | Zhang Ziyu | Unsplash License |
| 햄버거 | `hamburger.webp` | [unsplash.com/photos/F_xGk7V0Xbc](https://unsplash.com/photos/close-up-photography-of-burger-with-patty-and-slice-cheese-F_xGk7V0Xbc) | Erik Odiin | Unsplash License |

### 팀이 직접 준비한 사진 (2026-12-09 추가)

| 게시판 | 파일 | 출처 | 비고 |
|---|---|---|---|
| 제육볶음 | `jeyuk-bokkeum.webp` | 팀 제공 | 음식이 가운데 오도록 1200×560으로 자름 |
| 백반 | `baekban.webp` | 팀 제공 | 〃 |
| 순댓국 | `sundaeguk.webp` | 팀 제공 | 〃 |
| 짜장면 | `jjajangmyeon.webp` | 팀 제공 | 〃 |

원본 오른쪽 아래에 AI 이미지 생성 도구 표시(✦)가 있었다. 자르면서 화면에서는 빠졌다. 실제 가게 사진처럼 보이지 않게 게시판 배경으로만 쓴다.

### 다른 후보 (Unsplash License)

| 게시판 | 원본 | 메모 |
|---|---|---|
| 김밥 | [unsplash.com/photos/M1M9PVArnlE](https://unsplash.com/photos/person-picking-sushi-using-chopsticks-M1M9PVArnlE) | 젓가락 든 손이 보임, 얼굴 없음 |
| 떡볶이 | [unsplash.com/photos/n-E0XNnGc-Q](https://unsplash.com/photos/cooked-food-with-green-vegetable-on-white-ceramic-bowl-n-E0XNnGc-Q) | 라볶이에 가까움 |
| 돈가스 | [unsplash.com/photos/ONXNR9pBQlA](https://unsplash.com/photos/tonkatsu-pork-cutlets-with-miso-soup-ONXNR9pBQlA) | 반찬과 소스병이 함께 보임 |

## 시작 게시판 10개 (운영자가 Supabase SQL Editor에서 실행)

엠브레인 「2024 직장인 점심식사 및 구내식당 관련 인식조사」를 참고한 순서다. 이미 있는 주소는 이름과 순서만 맞추고, 꺼 둔 게시판(`is_active = false`)은 다시 켜지 않는다.

`food_name`도 중복이 안 되므로, 먼저 아래 쿼리로 같은 음식 이름이 다른 주소로 이미 있는지 확인한다. 결과가 나오면 그 행의 이름이나 주소를 먼저 정리한 뒤 실행한다. 그대로 실행하면 오류가 나서 10개 모두 들어가지 않는다.

```sql
SELECT slug, food_name FROM public.yourpick_boards
WHERE food_name IN ('제육볶음','김치찌개','돈가스','짜장면','햄버거','백반','짬뽕','김밥','떡볶이','순댓국')
  AND slug NOT IN ('jeyuk-bokkeum','kimchi-jjigae','donkatsu','jjajangmyeon','hamburger','baekban','jjamppong','gimbap','tteokbokki','sundaeguk');
```

```sql
INSERT INTO public.yourpick_boards (slug, food_name, sort_order) VALUES
  ('jeyuk-bokkeum', '제육볶음', 10),
  ('kimchi-jjigae', '김치찌개', 20),
  ('donkatsu',      '돈가스',   30),
  ('jjajangmyeon',  '짜장면',   40),
  ('hamburger',     '햄버거',   50),
  ('baekban',       '백반',     60),
  ('jjamppong',     '짬뽕',     70),
  ('gimbap',        '김밥',     80),
  ('tteokbokki',    '떡볶이',   90),
  ('sundaeguk',     '순댓국',  100)
ON CONFLICT (slug) DO UPDATE
  SET food_name = EXCLUDED.food_name,
      sort_order = EXCLUDED.sort_order;
```

개발 DB의 시험용 게시판 `cheonggukjang`(청국장)은 위 목록에 없다. 운영 DB에는 넣지 않고, 개발 DB에서 내리려면 `is_active`를 끈다.
