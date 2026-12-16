-- ============================================================
-- 좋아요(하트) 저장, 네 픽 가볼래요·안 가볼래요 제거
--
-- 1. store_likes: 사용자 × 가게(stores.id) 하나에 하트 하나. 홈·내 픽·네 픽 어디서 눌러도 같은 상태다.
--    개인 데이터라 브라우저가 RLS로 본인 행만 읽고 넣고 지운다 (records와 같은 방식).
-- 2. 네 픽 가볼래요(yourpick_votes, value = 1)를 하트로 옮긴다. 게시판이 달라도 같은 가게면 하트 하나다.
--    안 가볼래요(value = -1)는 옮기지 않는다.
-- 3. 네 픽 가게 순서: 네픽지수 → 하트 수(가볼래요 수 대신) → 게시판에 올라온 순서.
--    하트 수는 가게 전체 기준(어느 화면에서 눌렀든)이고, 탈퇴한 사람의 하트는 세지 않는다.
-- 4. 추천하기가 가볼래요를 함께 누르던 동작을 뺀다. 추천하기와 하트는 따로다.
-- 5. yourpick_votes 테이블과 yourpick_set_vote 함수를 지운다.
--
-- 적용 순서: 20261211000000_rename_board_to_yourpick.sql 다음.
-- 운영 적용 주의: 이 migration과 /api/board/boards/[slug]/vote를 지운 새 코드는 같이 나가야 한다.
--                둘 사이에는 네 픽 가게 목록(yourpick_list_stores 응답 열이 바뀜)이 오류를 낸다.
-- ============================================================

-- 0. 앞 migration이 적용됐는지, 이 migration이 이미 적용되지 않았는지 확인한다
DO $$
BEGIN
  IF to_regclass('public.yourpick_votes') IS NULL OR to_regclass('public.yourpick_visible_stores') IS NULL THEN
    RAISE EXCEPTION '20261211000000_rename_board_to_yourpick.sql을 먼저 적용하세요';
  END IF;
  IF to_regclass('public.store_likes') IS NOT NULL THEN
    RAISE EXCEPTION 'store_likes가 이미 있어요. 이 migration이 이미 적용됐는지 확인하세요';
  END IF;
END;
$$;

-- ------------------------------------------------------------
-- 1. 좋아요 테이블과 RLS
-- ------------------------------------------------------------
CREATE TABLE public.store_likes (
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  store_id    bigint NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, store_id)
);

-- 가게별 하트 수 (네 픽 순위)
CREATE INDEX idx_store_likes_store ON public.store_likes(store_id);
-- 내 픽 좋아요 목록 (최근 누른 순)
CREATE INDEX idx_store_likes_user_created ON public.store_likes(user_id, created_at DESC);

ALTER TABLE public.store_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "store_likes_select"
  ON public.store_likes
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "store_likes_insert"
  ON public.store_likes
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "store_likes_delete"
  ON public.store_likes
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- 고칠 일이 없어 UPDATE는 주지 않는다. 비로그인(anon)은 아무것도 못 한다
REVOKE ALL ON TABLE public.store_likes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.store_likes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.store_likes TO service_role;

-- ------------------------------------------------------------
-- 2. 가볼래요 → 하트 (같은 사람이 같은 가게를 여러 게시판에서 눌렀으면 가장 먼저 누른 때로 하나만)
-- ------------------------------------------------------------
INSERT INTO public.store_likes (user_id, store_id, created_at)
SELECT DISTINCT ON (vote.user_id, board_store.store_id)
  vote.user_id,
  board_store.store_id,
  vote.created_at
FROM public.yourpick_votes AS vote
JOIN public.yourpick_stores AS board_store ON board_store.id = vote.board_store_id
WHERE vote.value = 1
ORDER BY vote.user_id, board_store.store_id, vote.created_at
ON CONFLICT (user_id, store_id) DO NOTHING;

-- ------------------------------------------------------------
-- 3. 화면에 보이는 가게와 집계: 가볼래요 수(up_count, vote_score) 대신 하트 수(like_count)
--    열이 바뀌어 CREATE OR REPLACE가 안 되므로 지우고 다시 만든다.
--    이 뷰를 읽는 함수는 모두 LANGUAGE sql/plpgsql 본문이라 뷰를 지워도 함께 지워지지 않는다.
-- ------------------------------------------------------------
DROP VIEW public.yourpick_visible_stores;

-- 지수가 0이고 보이는 글도 없으면 나오지 않는다 (이전과 같음)
CREATE VIEW public.yourpick_visible_stores
WITH (security_invoker = true)
AS
SELECT
  board_store.id,
  board_store.board_id,
  board_store.store_id,
  board_store.created_at,
  picks.nepick_index,
  likes.like_count,
  posts.post_count
FROM public.yourpick_stores AS board_store
JOIN public.yourpick_boards AS board
  ON board.id = board_store.board_id AND board.is_active
CROSS JOIN LATERAL (
  SELECT COUNT(*)::integer AS nepick_index
  FROM public.yourpick_active_picks AS pick
  WHERE pick.board_store_id = board_store.id
) AS picks
CROSS JOIN LATERAL (
  SELECT COUNT(*)::integer AS like_count
  FROM public.store_likes AS store_like
  JOIN public.profiles AS profile
    ON profile.id = store_like.user_id AND profile.deleted_at IS NULL
  WHERE store_like.store_id = board_store.store_id
) AS likes
CROSS JOIN LATERAL (
  SELECT COUNT(*)::integer AS post_count
  FROM public.yourpick_posts AS post
  WHERE post.board_store_id = board_store.id
    AND NOT post.is_hidden
    AND post.deleted_at IS NULL
) AS posts
WHERE NOT board_store.is_hidden
  AND (picks.nepick_index > 0 OR posts.post_count > 0);

REVOKE ALL ON public.yourpick_visible_stores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.yourpick_visible_stores TO service_role;

-- ------------------------------------------------------------
-- 4. 읽기 함수
-- ------------------------------------------------------------

-- 게시판 가게 목록: up_count·my_vote 대신 like_count·is_liked. 반환 열이 바뀌어 지우고 다시 만든다
--   원래 정의: 20261209000000_rename_nepick_to_board.sql (board_list_stores)
DROP FUNCTION public.yourpick_list_stores(bigint, uuid);

CREATE FUNCTION public.yourpick_list_stores(p_board_id bigint, p_viewer_id uuid DEFAULT NULL)
RETURNS TABLE (
  board_store_id bigint,
  store_id bigint,
  name text,
  category text,
  subcategory text,
  address text,
  road_address text,
  nepick_index integer,
  like_count integer,
  post_count integer,
  is_my_pick boolean,
  is_liked boolean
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
    visible.like_count,
    visible.post_count,
    EXISTS (
      SELECT 1
      FROM public.yourpick_active_picks AS my_pick
      WHERE my_pick.board_store_id = visible.id AND my_pick.user_id = p_viewer_id
    ),
    EXISTS (
      SELECT 1
      FROM public.store_likes AS my_like
      WHERE my_like.store_id = visible.store_id AND my_like.user_id = p_viewer_id
    )
  FROM public.yourpick_visible_stores AS visible
  JOIN public.stores AS store ON store.id = visible.store_id
  WHERE visible.board_id = p_board_id
  ORDER BY visible.nepick_index DESC, visible.like_count DESC, visible.created_at, visible.id;
$$;

-- 게시판 목록의 1위 가게: 가게 목록과 같은 순서로 고른다
--   원래 정의: 20261209000000_rename_nepick_to_board.sql (board_list)
CREATE OR REPLACE FUNCTION public.yourpick_list()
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
        ORDER BY visible.nepick_index DESC, visible.like_count DESC, visible.created_at, visible.id
      ) AS position
    FROM public.yourpick_visible_stores AS visible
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
  FROM public.yourpick_boards AS board
  LEFT JOIN ranked ON ranked.board_id = board.id AND ranked.position = 1
  LEFT JOIN public.stores AS store ON store.id = ranked.store_id
  WHERE board.is_active
  ORDER BY board.sort_order, board.id;
$$;

-- ------------------------------------------------------------
-- 5. 추천하기: 가볼래요를 함께 누르던 부분만 뺀다. 나머지는 그대로
--   원래 정의: 20261210000000_board_post_edit_reply.sql (board_pick_store)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.yourpick_pick_store(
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
  v_reason text := public.yourpick_clean_text(p_reason);
  v_post_id bigint;
  v_old_body text;
  v_reused_post boolean := false;
  v_edited_post boolean := false;
  v_record_created boolean := false;
BEGIN
  PERFORM public.yourpick_begin_write(p_user_id);

  IF NOT EXISTS (
    SELECT 1 FROM public.yourpick_boards AS board WHERE board.id = p_board_id AND board.is_active
  ) THEN
    RAISE EXCEPTION 'board_not_found';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.stores AS store WHERE store.id = p_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  INSERT INTO public.yourpick_stores (board_id, store_id, created_by)
  VALUES (p_board_id, p_store_id, p_user_id)
  ON CONFLICT (board_id, store_id) DO NOTHING;

  SELECT board_store.id, board_store.is_hidden
  INTO v_board_store_id, v_is_hidden
  FROM public.yourpick_stores AS board_store
  WHERE board_store.board_id = p_board_id AND board_store.store_id = p_store_id;

  IF v_is_hidden THEN
    RAISE EXCEPTION 'board_store_hidden';
  END IF;

  -- 운영자가 가게나 추천 이유를 숨겨 지수에서 빠진 추천은 확인 없이 새 추천으로 바꾼다.
  SELECT pick.board_store_id, NOT board_store.is_hidden AND NOT reason_post.is_hidden
  INTO v_previous_id, v_previous_is_effective
  FROM public.yourpick_picks AS pick
  JOIN public.yourpick_stores AS board_store ON board_store.id = pick.board_store_id
  JOIN public.yourpick_posts AS reason_post ON reason_post.id = pick.reason_post_id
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

  -- 이 가게에 내가 쓴 가장 최근 일반 댓글 (화면이 이유 칸에 미리 채워 주는 글과 같은 기준, 답글 제외)
  SELECT post.id, post.body
  INTO v_post_id, v_old_body
  FROM public.yourpick_posts AS post
  WHERE post.board_store_id = v_board_store_id
    AND post.user_id = p_user_id
    AND post.parent_post_id IS NULL
    AND post.deleted_at IS NULL
    AND NOT post.is_hidden
  ORDER BY post.created_at DESC, post.id DESC
  LIMIT 1;

  -- 신고가 들어온 글은 내용과 날짜를 그대로 두고 새 글을 만든다
  IF v_post_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.yourpick_reports AS report WHERE report.post_id = v_post_id
  ) THEN
    v_post_id := NULL;
  END IF;

  IF v_post_id IS NULL THEN
    -- 새 글 (1~200자, 연속 작성 제한)
    v_post_id := public.yourpick_insert_post(p_user_id, v_board_store_id, p_reason);
  ELSE
    -- 예전 글을 다시 쓰거나 고쳐도 날짜가 오늘로 올라가므로 새 글과 같은 작성 제한을 확인한다
    IF (
      SELECT COUNT(*) FILTER (WHERE post.created_at > now() - interval '1 minute') >= 5
        OR COUNT(*) >= 50
      FROM public.yourpick_posts AS post
      WHERE post.user_id = p_user_id AND post.created_at > now() - interval '24 hours'
    ) THEN
      RAISE EXCEPTION 'board_rate_limited';
    END IF;

    IF v_reason = '' OR v_reason = v_old_body THEN
      -- 예전 글 그대로: 날짜만 오늘로
      UPDATE public.yourpick_posts AS post SET created_at = now() WHERE post.id = v_post_id;
      v_reused_post := true;
    ELSE
      -- 예전 글을 고쳐서: 글 내용과 날짜만 바꾼다. 이미 만들어진 내 픽 기록은 건드리지 않는다
      UPDATE public.yourpick_posts AS post
      SET body = v_reason, created_at = now()
      WHERE post.id = v_post_id;

      v_reused_post := true;
      v_edited_post := true;
    END IF;
  END IF;

  DELETE FROM public.yourpick_picks AS pick
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  INSERT INTO public.yourpick_picks (board_id, board_store_id, user_id, reason_post_id)
  VALUES (p_board_id, v_board_store_id, p_user_id, v_post_id);

  -- 이 가게에 내 기록이 없을 때만 자동으로 남긴다
  IF NOT EXISTS (
    SELECT 1
    FROM public.records AS record
    WHERE record.user_id = p_user_id AND record.store_id = p_store_id
  ) THEN
    INSERT INTO public.records (user_id, store_id, recommendation, comment, visited_at)
    SELECT p_user_id, p_store_id, 'recommend', post.body, now()
    FROM public.yourpick_posts AS post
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

-- ------------------------------------------------------------
-- 6. 가볼래요·안 가볼래요 지우기
-- ------------------------------------------------------------
DROP FUNCTION public.yourpick_set_vote(uuid, bigint, integer);
DROP TABLE public.yourpick_votes;

-- ------------------------------------------------------------
-- 7. 권한: 네 픽 함수는 브라우저(anon, authenticated)는 막고 서버(service_role)만
-- ------------------------------------------------------------
DO $$
DECLARE
  v_function text;
BEGIN
  FOREACH v_function IN ARRAY ARRAY[
    'public.yourpick_list_stores(bigint, uuid)',
    'public.yourpick_list()',
    'public.yourpick_pick_store(uuid, bigint, bigint, text, boolean)'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_function);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_function);
  END LOOP;
END;
$$;

-- 8. 확인: 함수 본문에 투표 테이블이 남아 있으면 전체를 되돌린다
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc
    WHERE pronamespace = 'public'::regnamespace
      AND prosrc ~ '\m(yourpick_votes|vote_score|up_count)\M'
  ) THEN
    RAISE EXCEPTION '투표(yourpick_votes, vote_score, up_count)를 읽는 함수가 남아 있어요';
  END IF;
END;
$$;
