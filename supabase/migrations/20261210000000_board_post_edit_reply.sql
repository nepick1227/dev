-- ============================================================
-- 네 픽 댓글: 수정, 답글(대댓글), 신고 이유 필수
--
-- 1. 댓글 수정: 본인 글만, 삭제·숨김 글은 못 고친다. 고친 시각을 edited_at에 남기고 화면에 "(수정됨)"을 붙인다.
--    신고 뒤에 고쳐도 운영자가 신고 당시 글을 볼 수 있게, 신고할 때 글 내용을 board_reports.post_body에 남긴다.
-- 2. 답글: 한 단계만. 답글에는 답글을 달 수 없다 (화면은 답글의 답글을 원래 댓글 밑에 단다).
--    답글은 추천 이유로 쓰지 않는다 (board_pick_store가 고르는 "이 가게에 내가 쓴 최근 글"에서 뺀다).
--    원 댓글이 삭제·숨김돼도 답글은 남고, 원 댓글 자리는 "삭제된 댓글" 표시로 보여 준다.
-- 3. 신고 이유: 선택 → 필수 (1~200자).
--
-- 운영 적용 주의: board_list_posts의 반환 열이 바뀐다. 이 migration과 새 코드는 같이 나가야 한다.
-- 20261209000000_rename_nepick_to_board.sql 다음에 적용한다.
-- ============================================================

-- ------------------------------------------------------------
-- 1. 열
-- ------------------------------------------------------------
ALTER TABLE public.board_posts
  ADD COLUMN parent_post_id bigint,
  ADD COLUMN edited_at timestamptz,
  -- 답글은 같은 가게의 글에만 달 수 있다 (아래 외래 키가 가리킬 짝)
  ADD CONSTRAINT board_posts_id_board_store_key UNIQUE (id, board_store_id),
  ADD CONSTRAINT board_posts_parent_not_self CHECK (parent_post_id IS NULL OR parent_post_id <> id);

-- 원 댓글 행이 실제로 지워지는 경우(계정 영구 삭제)에는 남의 답글을 지우지 않고 일반 댓글로 남긴다
ALTER TABLE public.board_posts
  ADD CONSTRAINT board_posts_parent_fkey
    FOREIGN KEY (parent_post_id, board_store_id)
    REFERENCES public.board_posts (id, board_store_id)
    ON DELETE SET NULL (parent_post_id);

CREATE INDEX idx_board_posts_parent ON public.board_posts (parent_post_id, created_at, id)
  WHERE parent_post_id IS NOT NULL;

COMMENT ON COLUMN public.board_posts.parent_post_id IS '답글이면 원 댓글 id. 한 단계만 (원 댓글은 답글이 아니다)';
COMMENT ON COLUMN public.board_posts.edited_at IS '본인이 마지막으로 고친 시각. 화면에 (수정됨) 표시';

ALTER TABLE public.board_reports
  ADD COLUMN post_body text;

COMMENT ON COLUMN public.board_reports.post_body IS '신고할 때의 글 내용. 신고 뒤에 글을 고쳐도 운영자가 원래 내용을 본다';

-- 이미 들어온 신고는 지금 글 내용으로 채운다
UPDATE public.board_reports AS report
SET post_body = post.body
FROM public.board_posts AS post
WHERE post.id = report.post_id AND report.post_body IS NULL;

-- ------------------------------------------------------------
-- 2. 함수
-- ------------------------------------------------------------
SET check_function_bodies = false;

-- 글 넣기: 답글이면 p_parent_post_id를 받는다. 인자가 늘어 옛 함수를 지우고 다시 만든다
DROP FUNCTION public.board_insert_post(uuid, bigint, text);

CREATE FUNCTION public.board_insert_post(
  p_user_id uuid,
  p_board_store_id bigint,
  p_body text,
  p_parent_post_id bigint DEFAULT NULL
)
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

  INSERT INTO public.board_posts (board_store_id, user_id, body, parent_post_id)
  VALUES (p_board_store_id, p_user_id, v_body, p_parent_post_id)
  RETURNING id INTO v_post_id;

  RETURN v_post_id;
END;
$$;

-- 답글 쓰기: 원 댓글이 보이는 일반 댓글이어야 한다. 답글의 가게는 원 댓글의 가게를 따른다
CREATE FUNCTION public.board_add_reply(p_user_id uuid, p_parent_post_id bigint, p_body text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_board_store_id bigint;
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  SELECT parent.board_store_id
  INTO v_board_store_id
  FROM public.board_posts AS parent
  WHERE parent.id = p_parent_post_id
    AND parent.parent_post_id IS NULL
    AND NOT parent.is_hidden
    AND parent.deleted_at IS NULL;

  IF v_board_store_id IS NULL OR NOT public.board_store_is_visible(v_board_store_id) THEN
    RAISE EXCEPTION 'board_post_not_found';
  END IF;

  RETURN public.board_insert_post(p_user_id, v_board_store_id, p_body, p_parent_post_id);
END;
$$;

-- 댓글 수정: 본인 글, 삭제·숨김 아님, 가게가 열려 있을 때. 내용이 같으면 아무것도 바꾸지 않는다.
-- 추천 이유 글을 고쳐도 이미 만들어진 내 픽 기록은 건드리지 않는다 (board_pick_store와 같은 기준)
CREATE FUNCTION public.board_edit_post(p_user_id uuid, p_post_id bigint, p_body text)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_body text := public.board_clean_text(p_body);
  v_old_body text;
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF char_length(v_body) NOT BETWEEN 1 AND 200 THEN
    RAISE EXCEPTION 'board_invalid_text';
  END IF;

  SELECT post.body
  INTO v_old_body
  FROM public.board_posts AS post
  WHERE post.id = p_post_id
    AND post.user_id = p_user_id
    AND post.deleted_at IS NULL
    AND NOT post.is_hidden
    AND public.board_store_is_writable(post.board_store_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'board_post_not_found';
  END IF;

  IF v_old_body = v_body THEN
    RETURN;
  END IF;

  UPDATE public.board_posts AS post
  SET body = v_body, edited_at = now()
  WHERE post.id = p_post_id;
END;
$$;

-- 글 목록: 답글 정보(parent_post_id, reply_count), 고친 시각, 지워진 원 댓글 자리(removed)를 더한다.
--   p_per_store가 있으면(접힌 카드 미리보기) 가게마다 최신 일반 댓글 몇 개만, 답글은 빼고 reply_count로만 알린다.
--   없으면 일반 댓글은 최신순, 답글은 원 댓글 바로 뒤에 오래된 순으로 준다.
--   원 댓글이 삭제·숨김돼도 보이는 답글이 있으면 내용 없이 자리만 준다 (removed = 'deleted' | 'hidden').
DROP FUNCTION public.board_list_posts(bigint, uuid, bigint, integer);

CREATE FUNCTION public.board_list_posts(
  p_board_id bigint,
  p_viewer_id uuid DEFAULT NULL,
  p_board_store_id bigint DEFAULT NULL,
  p_per_store integer DEFAULT NULL
)
RETURNS TABLE (
  post_id bigint,
  board_store_id bigint,
  parent_post_id bigint,
  nickname text,
  body text,
  is_picker boolean,
  is_mine boolean,
  removed text,
  reply_count integer,
  created_at timestamptz,
  edited_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH visible_posts AS (
    SELECT post.*
    FROM public.board_posts AS post
    JOIN public.board_visible_stores AS visible ON visible.id = post.board_store_id
    WHERE visible.board_id = p_board_id
      AND (p_board_store_id IS NULL OR visible.id = p_board_store_id)
  ),
  replies AS (
    SELECT reply.*
    FROM visible_posts AS reply
    WHERE reply.parent_post_id IS NOT NULL
      AND NOT reply.is_hidden
      AND reply.deleted_at IS NULL
  ),
  reply_counts AS (
    SELECT replies.parent_post_id AS id, COUNT(*)::integer AS reply_count
    FROM replies
    GROUP BY replies.parent_post_id
  ),
  top_level AS (
    SELECT
      post.*,
      COALESCE(reply_counts.reply_count, 0) AS reply_count,
      CASE
        WHEN post.is_hidden THEN 'hidden'
        WHEN post.deleted_at IS NOT NULL THEN 'deleted'
      END AS removed,
      ROW_NUMBER() OVER (
        PARTITION BY post.board_store_id
        ORDER BY post.created_at DESC, post.id DESC
      ) AS position
    FROM visible_posts AS post
    LEFT JOIN reply_counts ON reply_counts.id = post.id
    WHERE post.parent_post_id IS NULL
      AND ((NOT post.is_hidden AND post.deleted_at IS NULL) OR reply_counts.reply_count > 0)
  ),
  shown_top AS (
    SELECT * FROM top_level
    WHERE p_per_store IS NULL OR top_level.position <= p_per_store
  ),
  listed AS (
    SELECT
      top.id, top.board_store_id, NULL::bigint AS parent_post_id, top.user_id, top.body,
      top.removed, top.reply_count, top.created_at, top.edited_at,
      top.position AS top_position, 0 AS reply_position
    FROM shown_top AS top
    UNION ALL
    SELECT
      reply.id, reply.board_store_id, reply.parent_post_id, reply.user_id, reply.body,
      NULL, 0, reply.created_at, reply.edited_at,
      top.position,
      ROW_NUMBER() OVER (PARTITION BY reply.parent_post_id ORDER BY reply.created_at, reply.id)
    FROM replies AS reply
    JOIN shown_top AS top ON top.id = reply.parent_post_id
    WHERE p_per_store IS NULL
  )
  SELECT
    item.id,
    item.board_store_id,
    item.parent_post_id,
    CASE WHEN item.removed IS NULL AND profile.deleted_at IS NULL THEN profile.nickname END,
    CASE WHEN item.removed IS NULL THEN item.body ELSE '' END,
    item.removed IS NULL AND EXISTS (
      SELECT 1
      FROM public.board_active_picks AS pick
      WHERE pick.board_store_id = item.board_store_id
        AND pick.user_id = item.user_id
    ),
    item.removed IS NULL AND item.user_id IS NOT DISTINCT FROM p_viewer_id,
    item.removed,
    item.reply_count,
    item.created_at,
    CASE WHEN item.removed IS NULL THEN item.edited_at END
  FROM listed AS item
  JOIN public.profiles AS profile ON profile.id = item.user_id
  ORDER BY item.board_store_id, item.top_position, item.reply_position;
$$;

-- 추천: 추천 이유로 다시 쓰는 "이 가게에 내가 쓴 최근 글"에서 답글을 뺀다. 나머지는 그대로
--   원래 정의: 20261209000000_rename_nepick_to_board.sql (board_pick_store)
CREATE OR REPLACE FUNCTION public.board_pick_store(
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

  -- 이 가게에 내가 쓴 가장 최근 일반 댓글 (화면이 이유 칸에 미리 채워 주는 글과 같은 기준, 답글 제외)
  SELECT post.id, post.body
  INTO v_post_id, v_old_body
  FROM public.board_posts AS post
  WHERE post.board_store_id = v_board_store_id
    AND post.user_id = p_user_id
    AND post.parent_post_id IS NULL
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

-- 신고: 이유 필수(1~200자). 글 신고는 그때의 글 내용을 같이 남긴다
--   원래 정의: 20261209000000_rename_nepick_to_board.sql (board_report)
CREATE OR REPLACE FUNCTION public.board_report(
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
  v_reason text := COALESCE(public.board_clean_text(p_reason), '');
  v_post_body text;
BEGIN
  PERFORM public.board_begin_write(p_user_id);

  IF num_nonnulls(p_board_store_id, p_post_id) <> 1 THEN
    RAISE EXCEPTION 'board_invalid_report';
  END IF;

  IF v_reason = '' THEN
    RAISE EXCEPTION 'board_report_reason_required';
  END IF;

  IF char_length(v_reason) > 200 THEN
    RAISE EXCEPTION 'board_invalid_text';
  END IF;

  IF p_board_store_id IS NOT NULL AND NOT public.board_store_is_visible(p_board_store_id) THEN
    RAISE EXCEPTION 'board_store_not_found';
  END IF;

  IF p_post_id IS NOT NULL THEN
    SELECT post.body
    INTO v_post_body
    FROM public.board_posts AS post
    WHERE post.id = p_post_id
      AND NOT post.is_hidden
      AND post.deleted_at IS NULL
      AND public.board_store_is_writable(post.board_store_id);

    IF NOT FOUND THEN
      RAISE EXCEPTION 'board_post_not_found';
    END IF;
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

  INSERT INTO public.board_reports (reporter_id, board_store_id, post_id, reason, post_body)
  VALUES (p_user_id, p_board_store_id, p_post_id, v_reason, v_post_body);
END;
$$;

RESET check_function_bodies;

-- ------------------------------------------------------------
-- 3. 권한: 브라우저(anon, authenticated)는 막고 서버(service_role)만
-- ------------------------------------------------------------
DO $$
DECLARE
  v_function text;
BEGIN
  FOREACH v_function IN ARRAY ARRAY[
    'public.board_insert_post(uuid, bigint, text, bigint)',
    'public.board_add_reply(uuid, bigint, text)',
    'public.board_edit_post(uuid, bigint, text)',
    'public.board_list_posts(bigint, uuid, bigint, integer)',
    'public.board_pick_store(uuid, bigint, bigint, text, boolean)',
    'public.board_report(uuid, bigint, bigint, text)'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_function);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_function);
  END LOOP;
END;
$$;
