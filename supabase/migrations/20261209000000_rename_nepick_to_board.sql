-- ============================================================
-- 네 픽 DB 이름을 nepick_*에서 board_*로 바꾼다
--
-- 화면 주소를 /nepick에서 /board로 바꾸면서(nepick.kr/nepick이 서비스 이름과 겹쳐 헷갈림)
-- DB·API·코드 이름도 board로 맞춘다. 데이터는 그대로이고 이름만 바뀐다.
--
--   테이블  nepick_boards → boards, nepick_board_stores → board_stores,
--           nepick_posts / picks / votes / reports / suggestions → board_posts / picks / votes / reports / suggestions
--   뷰      nepick_active_picks → board_active_picks, nepick_visible_board_stores → board_visible_stores
--   함수    nepick_list_boards → board_list, nepick_list_board_stores → board_list_stores,
--           nepick_board_store_is_visible/writable → board_store_is_visible/writable, 나머지 nepick_X → board_X
--   오류    nepick_X → board_X (nepick_board_not_found → board_not_found)
--   그대로  nepick_index(네픽지수), top_nepick_index 컬럼 이름은 서비스 용어라 두고,
--           글쓰기 잠금 키 'nepick:'도 그대로 둔다
--
-- 인덱스·제약·시퀀스·RLS 정책 이름도 같은 규칙으로 바꾼다.
-- 함수 본문은 이름을 글자로 저장하므로 테이블 이름을 바꾸면 깨진다. 그래서 옛 함수를 지우고
-- 최신 정의(아래 '원래 정의' 주석의 파일)를 새 이름으로 다시 만든다. 동작은 바뀌지 않는다.
--
-- 운영 적용 주의: 이 migration과 새 코드(/api/board, board_* 호출)는 같이 나가야 한다.
-- 둘 사이에는 네 픽 화면이 오류를 낸다. 배포 직전에 적용하고 바로 배포한다.
-- ============================================================

-- 0. 새 이름이 이미 있으면 멈춘다
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class
    WHERE relnamespace = 'public'::regnamespace
      AND relname IN ('boards', 'board_stores', 'board_posts', 'board_picks', 'board_votes',
                      'board_reports', 'board_suggestions', 'board_active_picks', 'board_visible_stores')
  ) THEN
    RAISE EXCEPTION '새 이름의 테이블·뷰가 이미 있어요. 이 migration이 이미 적용됐는지 확인하세요';
  END IF;
END;
$$;

-- 1. 옛 함수를 지운다 (본문이 옛 테이블 이름을 가리키므로 다시 만든다)
--    nepick_clean_text는 테이블 CHECK 제약이 쓰고 있어 지울 수 없다. 본문에 테이블 이름이 없으니 이름만 바꾼다
ALTER FUNCTION public.nepick_clean_text(text) RENAME TO board_clean_text;

DO $$
DECLARE
  v_function regprocedure;
BEGIN
  FOR v_function IN
    SELECT oid::regprocedure FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace AND proname LIKE 'nepick\_%'
  LOOP
    EXECUTE format('DROP FUNCTION %s', v_function);
  END LOOP;
END;
$$;

-- 2. 테이블과 뷰 (뷰 정의는 이름이 아니라 대상을 기억하므로 따라 바뀐다)
ALTER TABLE public.nepick_boards RENAME TO boards;
ALTER TABLE public.nepick_board_stores RENAME TO board_stores;
ALTER TABLE public.nepick_posts RENAME TO board_posts;
ALTER TABLE public.nepick_picks RENAME TO board_picks;
ALTER TABLE public.nepick_votes RENAME TO board_votes;
ALTER TABLE public.nepick_reports RENAME TO board_reports;
ALTER TABLE public.nepick_suggestions RENAME TO board_suggestions;
ALTER VIEW public.nepick_active_picks RENAME TO board_active_picks;
ALTER VIEW public.nepick_visible_board_stores RENAME TO board_visible_stores;

-- 이름 바꾸기 규칙 (3번에서만 쓰고 지운다)
CREATE FUNCTION public.__board_rename(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT replace(replace(replace(replace(p_name,
    'nepick_visible_board_stores', 'board_visible_stores'),
    'nepick_board_stores', 'board_stores'),
    'nepick_boards', 'boards'),
    'nepick_', 'board_');
$$;

-- 3. 제약·인덱스·시퀀스·정책 이름
DO $$
DECLARE
  v_row record;
  v_tables text[] := ARRAY['boards', 'board_stores', 'board_posts', 'board_picks', 'board_votes', 'board_reports', 'board_suggestions'];
BEGIN
  -- 기본키·UNIQUE 제약은 이름을 바꾸면 같은 이름의 인덱스도 함께 바뀐다
  FOR v_row IN
    SELECT con.conrelid::regclass AS rel, con.conname
    FROM pg_constraint AS con
    JOIN pg_class AS rel ON rel.oid = con.conrelid
    WHERE rel.relnamespace = 'public'::regnamespace
      AND rel.relname = ANY (v_tables)
      AND con.conname LIKE '%nepick\_%'
  LOOP
    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I', v_row.rel, v_row.conname, public.__board_rename(v_row.conname));
  END LOOP;

  FOR v_row IN
    SELECT relname FROM pg_class
    WHERE relnamespace = 'public'::regnamespace AND relkind IN ('i', 'S') AND relname LIKE '%nepick\_%'
  LOOP
    EXECUTE format('ALTER %s public.%I RENAME TO %I',
      CASE WHEN (SELECT relkind FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relname = v_row.relname) = 'S'
        THEN 'SEQUENCE' ELSE 'INDEX' END,
      v_row.relname, public.__board_rename(v_row.relname));
  END LOOP;

  FOR v_row IN
    SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = ANY (v_tables) AND policyname LIKE '%nepick\_%'
  LOOP
    EXECUTE format('ALTER POLICY %I ON public.%I RENAME TO %I', v_row.policyname, v_row.tablename, public.__board_rename(v_row.policyname));
  END LOOP;
END;
$$;

DROP FUNCTION public.__board_rename(text);

-- 4. 함수 (최신 정의를 새 이름으로. board_clean_text는 1번에서 이름만 바꿨다)
--    서로 부르는 함수가 있어 만드는 순서와 상관없게 본문 검사를 잠시 끈다 (pg_dump와 같은 방식)
SET check_function_bodies = false;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_add_post)
CREATE FUNCTION public.board_add_post(p_user_id uuid, p_board_store_id bigint, p_body text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF NOT public.board_store_is_visible(p_board_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  RETURN public.board_insert_post(p_user_id, p_board_store_id, p_body);
END;
$$;

-- 원래 정의: 20261125000000_nepick_boards.sql (nepick_begin_write)
CREATE FUNCTION public.board_begin_write(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'board_authentication_required';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('nepick:' || p_user_id::text, 0));

  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    WHERE profile.id = p_user_id
      AND profile.deleted_at IS NULL
      AND btrim(COALESCE(profile.nickname, '')) <> ''
  ) THEN
    RAISE EXCEPTION 'board_profile_inactive';
  END IF;
END;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_board_store_is_visible)
CREATE FUNCTION public.board_store_is_visible(p_board_store_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT public.board_store_is_writable(p_board_store_id)
    AND (
      EXISTS (
        SELECT 1
        FROM public.board_posts AS post
        WHERE post.board_store_id = p_board_store_id
          AND NOT post.is_hidden
          AND post.deleted_at IS NULL
      )
      OR EXISTS (
        SELECT 1
        FROM public.board_active_picks AS pick
        WHERE pick.board_store_id = p_board_store_id
      )
    );
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_board_store_is_writable)
CREATE FUNCTION public.board_store_is_writable(p_board_store_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.board_stores AS board_store
    JOIN public.boards AS board ON board.id = board_store.board_id
    WHERE board_store.id = p_board_store_id
      AND NOT board_store.is_hidden
      AND board.is_active
  );
$$;

-- 원래 정의: 20261125000000_nepick_boards.sql (nepick_delete_post)
CREATE FUNCTION public.board_delete_post(p_user_id uuid, p_post_id bigint)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  UPDATE public.board_posts AS post
  SET deleted_at = now()
  WHERE post.id = p_post_id
    AND post.user_id = p_user_id
    AND post.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'board_post_not_found';
  END IF;
END;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_insert_post)
CREATE FUNCTION public.board_insert_post(p_user_id uuid, p_board_store_id bigint, p_body text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_body text := public.board_clean_text(p_body);
  v_post_id bigint;
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF NOT public.board_store_is_writable(p_board_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  IF char_length(v_body) NOT BETWEEN 1 AND 200 THEN
    RAISE EXCEPTION 'board_invalid_text';
  END IF;

  IF (
    SELECT COUNT(*) FILTER (WHERE post.created_at > now() - interval '1 minute') >= 5
      OR COUNT(*) >= 50
    FROM public.board_posts AS post
    WHERE post.user_id = p_user_id AND post.created_at > now() - interval '24 hours'
  ) THEN
    RAISE EXCEPTION 'board_rate_limited';
  END IF;

  INSERT INTO public.board_posts (board_store_id, user_id, body)
  VALUES (p_board_store_id, p_user_id, v_body)
  RETURNING id INTO v_post_id;

  RETURN v_post_id;
END;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_list_board_stores)
CREATE FUNCTION public.board_list_stores(p_board_id bigint, p_viewer_id uuid DEFAULT NULL)
RETURNS TABLE (
  board_store_id bigint,
  store_id bigint,
  name text,
  category text,
  subcategory text,
  address text,
  road_address text,
  nepick_index integer,
  up_count integer,
  post_count integer,
  is_my_pick boolean,
  my_vote smallint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    visible.id,
    store.id,
    store.name,
    store.category,
    store.subcategory,
    store.address,
    store.road_address,
    visible.nepick_index,
    visible.up_count,
    visible.post_count,
    EXISTS (
      SELECT 1
      FROM public.board_active_picks AS my_pick
      WHERE my_pick.board_store_id = visible.id AND my_pick.user_id = p_viewer_id
    ),
    COALESCE(my_vote.value, 0::smallint)
  FROM public.board_visible_stores AS visible
  JOIN public.stores AS store ON store.id = visible.store_id
  LEFT JOIN public.board_votes AS my_vote
    ON my_vote.board_store_id = visible.id AND my_vote.user_id = p_viewer_id
  WHERE visible.board_id = p_board_id
  ORDER BY visible.nepick_index DESC, visible.vote_score DESC, visible.created_at, visible.id;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_list_boards)
CREATE FUNCTION public.board_list()
RETURNS TABLE (
  board_id bigint,
  slug text,
  food_name text,
  store_count integer,
  pick_count integer,
  top_store_name text,
  top_nepick_index integer
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH ranked AS (
    SELECT
      visible.board_id,
      visible.store_id,
      visible.nepick_index,
      COUNT(*) OVER board_window AS store_count,
      SUM(visible.nepick_index) OVER board_window AS pick_count,
      ROW_NUMBER() OVER (
        PARTITION BY visible.board_id
        ORDER BY visible.nepick_index DESC, visible.vote_score DESC, visible.created_at, visible.id
      ) AS position
    FROM public.board_visible_stores AS visible
    WINDOW board_window AS (PARTITION BY visible.board_id)
  )
  SELECT
    board.id,
    board.slug,
    board.food_name,
    COALESCE(ranked.store_count, 0)::integer,
    COALESCE(ranked.pick_count, 0)::integer,
    CASE WHEN ranked.nepick_index > 0 THEN store.name END,
    CASE WHEN ranked.nepick_index > 0 THEN ranked.nepick_index END
  FROM public.boards AS board
  LEFT JOIN ranked ON ranked.board_id = board.id AND ranked.position = 1
  LEFT JOIN public.stores AS store ON store.id = ranked.store_id
  WHERE board.is_active
  ORDER BY board.sort_order, board.id;
$$;

-- 원래 정의: 20261208000000_nepick_posts_newest_first.sql (nepick_list_posts)
CREATE FUNCTION public.board_list_posts(
  p_board_id bigint,
  p_viewer_id uuid DEFAULT NULL,
  p_board_store_id bigint DEFAULT NULL,
  p_per_store integer DEFAULT NULL
)
RETURNS TABLE (
  post_id bigint,
  board_store_id bigint,
  nickname text,
  body text,
  is_picker boolean,
  is_mine boolean,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH numbered AS (
    SELECT
      post.id,
      post.board_store_id,
      post.user_id,
      post.body,
      post.created_at,
      ROW_NUMBER() OVER (
        PARTITION BY post.board_store_id
        ORDER BY post.created_at DESC, post.id DESC
      ) AS position
    FROM public.board_posts AS post
    JOIN public.board_visible_stores AS visible ON visible.id = post.board_store_id
    WHERE visible.board_id = p_board_id
      AND (p_board_store_id IS NULL OR visible.id = p_board_store_id)
      AND NOT post.is_hidden
      AND post.deleted_at IS NULL
  )
  SELECT
    numbered.id,
    numbered.board_store_id,
    CASE WHEN profile.deleted_at IS NULL THEN profile.nickname END,
    numbered.body,
    EXISTS (
      SELECT 1
      FROM public.board_active_picks AS pick
      WHERE pick.board_store_id = numbered.board_store_id
        AND pick.user_id = numbered.user_id
    ),
    numbered.user_id IS NOT DISTINCT FROM p_viewer_id,
    numbered.created_at
  FROM numbered
  JOIN public.profiles AS profile ON profile.id = numbered.user_id
  WHERE p_per_store IS NULL OR numbered.position <= p_per_store
  ORDER BY numbered.board_store_id, numbered.created_at DESC, numbered.id DESC;
$$;

-- 원래 정의: 20261125000000_nepick_boards.sql (nepick_list_store_badges)
CREATE FUNCTION public.board_list_store_badges(p_store_id bigint)
RETURNS TABLE (slug text, food_name text, nepick_index integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT board.slug, board.food_name, visible.nepick_index
  FROM public.board_visible_stores AS visible
  JOIN public.boards AS board ON board.id = visible.board_id
  WHERE visible.store_id = p_store_id AND visible.nepick_index > 0
  ORDER BY visible.nepick_index DESC, board.sort_order, board.id;
$$;

-- 원래 정의: 20261202020000_nepick_pick_edit_guard.sql (nepick_pick_store)
CREATE FUNCTION public.board_pick_store(
  p_user_id uuid,
  p_board_id bigint,
  p_store_id bigint,
  p_reason text,
  p_allow_switch boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_board_store_id bigint;
  v_is_hidden boolean;
  v_previous_id bigint;
  v_previous_is_effective boolean;
  v_reason text := public.board_clean_text(p_reason);
  v_post_id bigint;
  v_old_body text;
  v_reused_post boolean := false;
  v_edited_post boolean := false;
  v_record_created boolean := false;
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF NOT EXISTS (
    SELECT 1 FROM public.boards AS board WHERE board.id = p_board_id AND board.is_active
  ) THEN
    RAISE EXCEPTION 'board_not_found';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.stores AS store WHERE store.id = p_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  INSERT INTO public.board_stores (board_id, store_id, created_by)
  VALUES (p_board_id, p_store_id, p_user_id)
  ON CONFLICT (board_id, store_id) DO NOTHING;

  SELECT board_store.id, board_store.is_hidden
  INTO v_board_store_id, v_is_hidden
  FROM public.board_stores AS board_store
  WHERE board_store.board_id = p_board_id AND board_store.store_id = p_store_id;

  IF v_is_hidden THEN
    RAISE EXCEPTION 'board_store_hidden';
  END IF;

  -- 운영자가 가게나 추천 이유를 숨겨 지수에서 빠진 추천은 확인 없이 새 추천으로 바꾼다.
  SELECT pick.board_store_id, NOT board_store.is_hidden AND NOT reason_post.is_hidden
  INTO v_previous_id, v_previous_is_effective
  FROM public.board_picks AS pick
  JOIN public.board_stores AS board_store ON board_store.id = pick.board_store_id
  JOIN public.board_posts AS reason_post ON reason_post.id = pick.reason_post_id
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  IF v_previous_id = v_board_store_id AND v_previous_is_effective THEN
    RAISE EXCEPTION 'board_already_picked';
  END IF;

  IF v_previous_id IS NOT NULL
    AND v_previous_id <> v_board_store_id
    AND v_previous_is_effective
    AND NOT COALESCE(p_allow_switch, false) THEN
    RAISE EXCEPTION 'board_switch_required';
  END IF;

  IF char_length(v_reason) > 200 THEN
    RAISE EXCEPTION 'board_invalid_text';
  END IF;

  -- 이 가게에 내가 쓴 가장 최근 글 (화면이 이유 칸에 미리 채워 주는 글과 같은 기준)
  SELECT post.id, post.body
  INTO v_post_id, v_old_body
  FROM public.board_posts AS post
  WHERE post.board_store_id = v_board_store_id
    AND post.user_id = p_user_id
    AND post.deleted_at IS NULL
    AND NOT post.is_hidden
  ORDER BY post.created_at DESC, post.id DESC
  LIMIT 1;

  -- 신고가 들어온 글은 내용과 날짜를 그대로 두고 새 글을 만든다
  IF v_post_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.board_reports AS report WHERE report.post_id = v_post_id
  ) THEN
    v_post_id := NULL;
  END IF;

  IF v_post_id IS NULL THEN
    -- 새 글 (1~200자, 연속 작성 제한)
    v_post_id := public.board_insert_post(p_user_id, v_board_store_id, p_reason);
  ELSE
    -- 예전 글을 다시 쓰거나 고쳐도 날짜가 오늘로 올라가므로 새 글과 같은 작성 제한을 확인한다
    IF (
      SELECT COUNT(*) FILTER (WHERE post.created_at > now() - interval '1 minute') >= 5
        OR COUNT(*) >= 50
      FROM public.board_posts AS post
      WHERE post.user_id = p_user_id AND post.created_at > now() - interval '24 hours'
    ) THEN
      RAISE EXCEPTION 'board_rate_limited';
    END IF;

    IF v_reason = '' OR v_reason = v_old_body THEN
      -- 예전 글 그대로: 날짜만 오늘로
      UPDATE public.board_posts AS post SET created_at = now() WHERE post.id = v_post_id;
      v_reused_post := true;
    ELSE
      -- 예전 글을 고쳐서: 글 내용과 날짜만 바꾼다. 이미 만들어진 내 픽 기록은 건드리지 않는다
      UPDATE public.board_posts AS post
      SET body = v_reason, created_at = now()
      WHERE post.id = v_post_id;

      v_reused_post := true;
      v_edited_post := true;
    END IF;
  END IF;

  DELETE FROM public.board_picks AS pick
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  INSERT INTO public.board_picks (board_id, board_store_id, user_id, reason_post_id)
  VALUES (p_board_id, v_board_store_id, p_user_id, v_post_id);

  -- 추천하면 그 가게에 추천 버튼(1)도 누른다. 비추천(-1)을 눌러 뒀으면 추천으로 바꾼다
  INSERT INTO public.board_votes (board_store_id, user_id, value)
  VALUES (v_board_store_id, p_user_id, 1)
  ON CONFLICT (board_store_id, user_id) DO UPDATE SET value = 1;

  -- 이 가게에 내 기록이 없을 때만 자동으로 남긴다
  IF NOT EXISTS (
    SELECT 1
    FROM public.records AS record
    WHERE record.user_id = p_user_id AND record.store_id = p_store_id
  ) THEN
    INSERT INTO public.records (user_id, store_id, recommendation, comment, visited_at)
    SELECT p_user_id, p_store_id, 'recommend', post.body, now()
    FROM public.board_posts AS post
    WHERE post.id = v_post_id;
    v_record_created := true;
  END IF;

  RETURN jsonb_build_object(
    'board_store_id', v_board_store_id,
    'post_id', v_post_id,
    'previous_board_store_id', v_previous_id,
    'record_created', v_record_created,
    'reused_post', v_reused_post,
    'edited_post', v_edited_post
  );
END;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_report)
CREATE FUNCTION public.board_report(
  p_user_id uuid,
  p_board_store_id bigint,
  p_post_id bigint,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_reason text := NULLIF(public.board_clean_text(p_reason), '');
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF num_nonnulls(p_board_store_id, p_post_id) <> 1 THEN
    RAISE EXCEPTION 'board_invalid_report';
  END IF;

  IF char_length(v_reason) > 200 THEN
    RAISE EXCEPTION 'board_invalid_text';
  END IF;

  IF p_board_store_id IS NOT NULL AND NOT public.board_store_is_visible(p_board_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  IF p_post_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.board_posts AS post
    WHERE post.id = p_post_id
      AND NOT post.is_hidden
      AND post.deleted_at IS NULL
      AND public.board_store_is_writable(post.board_store_id)
  ) THEN
    RAISE EXCEPTION 'board_post_not_found';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.board_reports AS report
    WHERE report.reporter_id = p_user_id
      AND (report.board_store_id = p_board_store_id OR report.post_id = p_post_id)
  ) THEN
    RAISE EXCEPTION 'board_already_reported';
  END IF;

  IF (
    SELECT COUNT(*) >= 20
    FROM public.board_reports AS report
    WHERE report.reporter_id = p_user_id AND report.created_at > now() - interval '24 hours'
  ) THEN
    RAISE EXCEPTION 'board_rate_limited';
  END IF;

  INSERT INTO public.board_reports (reporter_id, board_store_id, post_id, reason)
  VALUES (p_user_id, p_board_store_id, p_post_id, v_reason);
END;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_set_vote)
CREATE FUNCTION public.board_set_vote(p_user_id uuid, p_board_store_id bigint, p_value integer)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF p_value IS NULL OR p_value NOT IN (1, 0, -1) THEN
    RAISE EXCEPTION 'board_invalid_vote';
  END IF;

  IF NOT public.board_store_is_visible(p_board_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  -- 무효가 된 추천은 막지 않는다. 취소(0)는 언제나 할 수 있다
  -- (무효일 때 눌러 둔 뒤 운영자가 숨김을 풀면 추천과 투표가 함께 남을 수 있다)
  IF p_value <> 0 AND EXISTS (
    SELECT 1
    FROM public.board_active_picks AS pick
    WHERE pick.board_store_id = p_board_store_id AND pick.user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'board_vote_on_my_pick';
  END IF;

  IF p_value = 0 THEN
    DELETE FROM public.board_votes AS vote
    WHERE vote.board_store_id = p_board_store_id AND vote.user_id = p_user_id;
  ELSE
    INSERT INTO public.board_votes (board_store_id, user_id, value)
    VALUES (p_board_store_id, p_user_id, p_value)
    ON CONFLICT (board_store_id, user_id) DO UPDATE SET value = EXCLUDED.value;
  END IF;
END;
$$;

-- 원래 정의: 20261125010000_nepick_review_fixes.sql (nepick_suggest_food)
CREATE FUNCTION public.board_suggest_food(p_user_id uuid, p_food_name text, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_food_name text := public.board_clean_text(p_food_name);
  v_reason text := NULLIF(public.board_clean_text(p_reason), '');
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF char_length(v_food_name) NOT BETWEEN 1 AND 20 OR char_length(v_reason) > 200 THEN
    RAISE EXCEPTION 'board_invalid_text';
  END IF;

  IF (
    SELECT COUNT(*) >= 5
    FROM public.board_suggestions AS suggestion
    WHERE suggestion.user_id = p_user_id AND suggestion.created_at > now() - interval '24 hours'
  ) THEN
    RAISE EXCEPTION 'board_rate_limited';
  END IF;

  INSERT INTO public.board_suggestions (user_id, food_name, reason)
  VALUES (p_user_id, v_food_name, v_reason);
END;
$$;

-- 원래 정의: 20261125000000_nepick_boards.sql (nepick_unpick)
CREATE FUNCTION public.board_unpick(p_user_id uuid, p_board_id bigint)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  DELETE FROM public.board_picks AS pick
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  RETURN FOUND;
END;
$$;

RESET check_function_bodies;

-- 5. 권한: 브라우저(anon, authenticated)는 실행할 수 없고 service_role만 실행한다
DO $$
DECLARE
  v_function text;
BEGIN
  FOREACH v_function IN ARRAY ARRAY[
    'public.board_add_post(uuid, bigint, text)',
    'public.board_begin_write(uuid)',
    'public.board_store_is_visible(bigint)',
    'public.board_store_is_writable(bigint)',
    'public.board_clean_text(text)',
    'public.board_delete_post(uuid, bigint)',
    'public.board_insert_post(uuid, bigint, text)',
    'public.board_list_stores(bigint, uuid)',
    'public.board_list()',
    'public.board_list_posts(bigint, uuid, bigint, integer)',
    'public.board_list_store_badges(bigint)',
    'public.board_pick_store(uuid, bigint, bigint, text, boolean)',
    'public.board_report(uuid, bigint, bigint, text)',
    'public.board_set_vote(uuid, bigint, integer)',
    'public.board_suggest_food(uuid, text, text)',
    'public.board_unpick(uuid, bigint)'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_function);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_function);
  END LOOP;
END;
$$;
