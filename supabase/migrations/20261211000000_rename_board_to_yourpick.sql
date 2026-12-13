-- ============================================================
-- 네 픽 DB 이름을 board_*에서 yourpick_*로 바꾼다
--
-- 화면 주소가 /yourpick이 되면서 DB 이름도 맞춘다 (주소와 테이블 이름이 달라 헷갈림). 데이터는 그대로이고 이름만 바뀐다.
--
--   규칙    boards → yourpick_boards, 나머지 board_X → yourpick_X
--   테이블  yourpick_boards, yourpick_stores, yourpick_posts, yourpick_picks, yourpick_votes,
--           yourpick_reports, yourpick_suggestions
--   뷰      yourpick_active_picks, yourpick_visible_stores
--   함수    board_X → yourpick_X (board_list → yourpick_list, board_list_stores → yourpick_list_stores 등)
--   그대로  열 이름(board_id, board_store_id 등), 함수가 내는 오류 코드(board_not_found 등,
--           /api/board 응답의 code로 화면이 읽는다), 글쓰기 잠금 키 'nepick:'
--
-- 함수는 이름을 먼저 바꾸고(권한·주석이 그대로 따라온다), 본문에 글자로 적힌 public.board_* 이름만 새 이름으로 고쳐
-- 같은 이름·인자로 CREATE OR REPLACE 한다. 함수의 최신 본문은 20261209000000, 20261210000000의 정의에서
-- public.board_* 이름을 위 규칙으로 바꾼 것과 같다.
--
-- 적용 순서: 20261209000000_rename_nepick_to_board.sql, 20261210000000_board_post_edit_reply.sql 다음.
-- 운영 적용 주의: 이 migration과 yourpick_* 이름을 쓰는 새 코드는 같이 나가야 한다. 둘 사이에는 네 픽 화면이 오류를 낸다.
-- ============================================================

-- 0. 앞 migration이 적용됐는지, 이 migration이 이미 적용되지 않았는지 확인한다
DO $$
BEGIN
  IF to_regclass('public.boards') IS NULL OR to_regprocedure('public.board_edit_post(uuid, bigint, text)') IS NULL THEN
    RAISE EXCEPTION '20261209000000, 20261210000000 migration을 먼저 적용하세요';
  END IF;
  IF to_regclass('public.yourpick_boards') IS NOT NULL THEN
    RAISE EXCEPTION 'yourpick_boards가 이미 있어요. 이 migration이 이미 적용됐는지 확인하세요';
  END IF;
END;
$$;

-- 이름 바꾸기 규칙 (이 migration 안에서만 쓰고 지운다)
--   이름 안의 첫 board_ 또는 boards 하나만 바꾼다: board_stores_board_id_fkey → yourpick_stores_board_id_fkey
CREATE FUNCTION public.__yourpick_rename(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_name ~ '(^|_)boards(_|$)' THEN regexp_replace(p_name, '(^|_)boards(_|$)', '\1yourpick_boards\2')
    ELSE regexp_replace(p_name, '(^|_)board_', '\1yourpick_')
  END;
$$;

-- 1. 테이블과 뷰 (뷰·RLS 정책·제약은 이름이 아니라 대상을 기억하므로 따라 바뀐다)
ALTER TABLE public.boards RENAME TO yourpick_boards;
ALTER TABLE public.board_stores RENAME TO yourpick_stores;
ALTER TABLE public.board_posts RENAME TO yourpick_posts;
ALTER TABLE public.board_picks RENAME TO yourpick_picks;
ALTER TABLE public.board_votes RENAME TO yourpick_votes;
ALTER TABLE public.board_reports RENAME TO yourpick_reports;
ALTER TABLE public.board_suggestions RENAME TO yourpick_suggestions;
ALTER VIEW public.board_active_picks RENAME TO yourpick_active_picks;
ALTER VIEW public.board_visible_stores RENAME TO yourpick_visible_stores;

-- 2. 제약·인덱스·시퀀스·정책 이름
DO $$
DECLARE
  v_row record;
  v_tables text[] := ARRAY['yourpick_boards', 'yourpick_stores', 'yourpick_posts', 'yourpick_picks',
                           'yourpick_votes', 'yourpick_reports', 'yourpick_suggestions'];
BEGIN
  -- 기본키·UNIQUE 제약은 이름을 바꾸면 같은 이름의 인덱스도 함께 바뀐다
  FOR v_row IN
    SELECT con.conrelid::regclass AS rel, con.conname
    FROM pg_constraint AS con
    JOIN pg_class AS rel ON rel.oid = con.conrelid
    WHERE rel.relnamespace = 'public'::regnamespace
      AND rel.relname = ANY (v_tables)
      AND con.conname ~ '(^|_)boards?_'
      AND con.conname NOT LIKE '%yourpick%'
  LOOP
    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I', v_row.rel, v_row.conname, public.__yourpick_rename(v_row.conname));
  END LOOP;

  -- 위에서 제약과 함께 바뀐 인덱스는 이름에 yourpick이 들어가 있어 다시 바꾸지 않는다
  FOR v_row IN
    SELECT idx.relname
    FROM pg_index AS i
    JOIN pg_class AS idx ON idx.oid = i.indexrelid
    JOIN pg_class AS tbl ON tbl.oid = i.indrelid
    WHERE tbl.relnamespace = 'public'::regnamespace
      AND tbl.relname = ANY (v_tables)
      AND idx.relname ~ '(^|_)boards?_'
      AND idx.relname NOT LIKE '%yourpick%'
  LOOP
    EXECUTE format('ALTER INDEX public.%I RENAME TO %I', v_row.relname, public.__yourpick_rename(v_row.relname));
  END LOOP;

  FOR v_row IN
    SELECT relname FROM pg_class
    WHERE relnamespace = 'public'::regnamespace AND relkind = 'S'
      AND relname ~ '(^|_)boards?_' AND relname NOT LIKE '%yourpick%'
  LOOP
    EXECUTE format('ALTER SEQUENCE public.%I RENAME TO %I', v_row.relname, public.__yourpick_rename(v_row.relname));
  END LOOP;

  FOR v_row IN
    SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = ANY (v_tables)
      AND policyname ~ '(^|_)boards?_' AND policyname NOT LIKE '%yourpick%'
  LOOP
    EXECUTE format('ALTER POLICY %I ON public.%I RENAME TO %I', v_row.policyname, v_row.tablename, public.__yourpick_rename(v_row.policyname));
  END LOOP;
END;
$$;

DROP FUNCTION public.__yourpick_rename(text);

-- 3. 함수 이름 (권한 GRANT/REVOKE와 주석은 이름을 바꿔도 그대로 남는다)
DO $$
DECLARE
  v_row record;
BEGIN
  FOR v_row IN
    SELECT oid::regprocedure AS fn, proname FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND proname LIKE 'board\_%'
  LOOP
    EXECUTE format('ALTER FUNCTION %s RENAME TO %I', v_row.fn, 'yourpick_' || substr(v_row.proname, length('board_') + 1));
  END LOOP;
END;
$$;

-- 4. 함수 본문 (search_path가 비어 있어 본문은 모두 public.이름으로 부른다. 그 이름만 바꾼다)
--    오류 코드('board_not_found' 등)와 열 이름(board_store_id 등)은 public.이 붙지 않아 바뀌지 않는다
DO $$
DECLARE
  v_row record;
  v_definition text;
BEGIN
  FOR v_row IN
    SELECT oid FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND proname LIKE 'yourpick\_%'
  LOOP
    v_definition := pg_get_functiondef(v_row.oid);
    v_definition := regexp_replace(v_definition, 'public\.boards\M', 'public.yourpick_boards', 'g');
    v_definition := regexp_replace(v_definition, 'public\.board_', 'public.yourpick_', 'g');
    EXECUTE v_definition;
  END LOOP;
END;
$$;

-- 5. 확인: 옛 이름이 남아 있으면 전체를 되돌린다
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class
    WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'v', 'i', 'S')
      AND relname ~ '(^|_)boards?_' AND relname NOT LIKE '%yourpick%'
  ) THEN
    RAISE EXCEPTION '이름이 board로 남은 테이블·뷰·인덱스·시퀀스가 있어요';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace
      AND (proname LIKE 'board\_%' OR prosrc ~ 'public\.board(s\M|_)')
  ) THEN
    RAISE EXCEPTION '이름이나 본문에 board가 남은 함수가 있어요';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND proname LIKE 'yourpick\_%'
      AND (has_function_privilege('anon', oid, 'execute') OR has_function_privilege('authenticated', oid, 'execute'))
  ) THEN
    RAISE EXCEPTION '브라우저가 실행할 수 있는 yourpick 함수가 있어요';
  END IF;
END;
$$;
