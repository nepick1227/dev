-- ============================================================
-- 네 픽 추천하기: 예전 글을 다시 쓰거나 고칠 때도 작성 제한·신고 확인 (#59 리뷰 반영)
--
-- 20261202010000은 같은 가게에 쓴 예전 글이 있으면 nepick_insert_post를 거치지 않고
-- 그 글의 내용과 날짜를 바로 바꿨다. 그래서
--   - 연속 작성 제한(1분 5개, 24시간 50개)을 건너뛰고 철회·추천을 반복해 글을 계속 맨 위로 올릴 수 있었고
--   - 신고가 들어온 글의 내용이 바뀌어 운영자가 신고된 원래 내용을 볼 수 없었다.
-- 이제
--   - 신고가 하나라도 들어온 글은 다시 쓰지도 고치지도 않고 새 글을 만든다 (nepick_insert_post)
--   - 예전 글을 다시 쓰거나 고칠 때도 nepick_insert_post와 같은 작성 제한을 확인한다
-- 나머지 동작은 20261202010000과 같다.
-- ============================================================

CREATE OR REPLACE FUNCTION public.nepick_pick_store(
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
  v_reason text := public.nepick_clean_text(p_reason);
  v_post_id bigint;
  v_old_body text;
  v_reused_post boolean := false;
  v_edited_post boolean := false;
  v_record_created boolean := false;
BEGIN
  PERFORM public.nepick_begin_write(p_user_id);

  IF NOT EXISTS (
    SELECT 1 FROM public.nepick_boards AS board WHERE board.id = p_board_id AND board.is_active
  ) THEN
    RAISE EXCEPTION 'nepick_board_not_found';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.stores AS store WHERE store.id = p_store_id) THEN
    RAISE EXCEPTION 'nepick_store_not_found';
  END IF;

  INSERT INTO public.nepick_board_stores (board_id, store_id, created_by)
  VALUES (p_board_id, p_store_id, p_user_id)
  ON CONFLICT (board_id, store_id) DO NOTHING;

  SELECT board_store.id, board_store.is_hidden
  INTO v_board_store_id, v_is_hidden
  FROM public.nepick_board_stores AS board_store
  WHERE board_store.board_id = p_board_id AND board_store.store_id = p_store_id;

  IF v_is_hidden THEN
    RAISE EXCEPTION 'nepick_store_hidden';
  END IF;

  -- 운영자가 가게나 추천 이유를 숨겨 지수에서 빠진 추천은 확인 없이 새 추천으로 바꾼다.
  SELECT pick.board_store_id, NOT board_store.is_hidden AND NOT reason_post.is_hidden
  INTO v_previous_id, v_previous_is_effective
  FROM public.nepick_picks AS pick
  JOIN public.nepick_board_stores AS board_store ON board_store.id = pick.board_store_id
  JOIN public.nepick_posts AS reason_post ON reason_post.id = pick.reason_post_id
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  IF v_previous_id = v_board_store_id AND v_previous_is_effective THEN
    RAISE EXCEPTION 'nepick_already_picked';
  END IF;

  IF v_previous_id IS NOT NULL
    AND v_previous_id <> v_board_store_id
    AND v_previous_is_effective
    AND NOT COALESCE(p_allow_switch, false) THEN
    RAISE EXCEPTION 'nepick_switch_required';
  END IF;

  IF char_length(v_reason) > 200 THEN
    RAISE EXCEPTION 'nepick_invalid_text';
  END IF;

  -- 이 가게에 내가 쓴 가장 최근 글 (화면이 이유 칸에 미리 채워 주는 글과 같은 기준)
  SELECT post.id, post.body
  INTO v_post_id, v_old_body
  FROM public.nepick_posts AS post
  WHERE post.board_store_id = v_board_store_id
    AND post.user_id = p_user_id
    AND post.deleted_at IS NULL
    AND NOT post.is_hidden
  ORDER BY post.created_at DESC, post.id DESC
  LIMIT 1;

  -- 신고가 들어온 글은 내용과 날짜를 그대로 두고 새 글을 만든다
  IF v_post_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.nepick_reports AS report WHERE report.post_id = v_post_id
  ) THEN
    v_post_id := NULL;
  END IF;

  IF v_post_id IS NULL THEN
    -- 새 글 (1~200자, 연속 작성 제한)
    v_post_id := public.nepick_insert_post(p_user_id, v_board_store_id, p_reason);
  ELSE
    -- 예전 글을 다시 쓰거나 고쳐도 날짜가 오늘로 올라가므로 새 글과 같은 작성 제한을 확인한다
    IF (
      SELECT COUNT(*) FILTER (WHERE post.created_at > now() - interval '1 minute') >= 5
        OR COUNT(*) >= 50
      FROM public.nepick_posts AS post
      WHERE post.user_id = p_user_id AND post.created_at > now() - interval '24 hours'
    ) THEN
      RAISE EXCEPTION 'nepick_rate_limited';
    END IF;

    IF v_reason = '' OR v_reason = v_old_body THEN
      -- 예전 글 그대로: 날짜만 오늘로
      UPDATE public.nepick_posts AS post SET created_at = now() WHERE post.id = v_post_id;
      v_reused_post := true;
    ELSE
      -- 예전 글을 고쳐서: 글 내용과 날짜만 바꾼다. 이미 만들어진 내 픽 기록은 건드리지 않는다
      UPDATE public.nepick_posts AS post
      SET body = v_reason, created_at = now()
      WHERE post.id = v_post_id;

      v_reused_post := true;
      v_edited_post := true;
    END IF;
  END IF;

  DELETE FROM public.nepick_picks AS pick
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  INSERT INTO public.nepick_picks (board_id, board_store_id, user_id, reason_post_id)
  VALUES (p_board_id, v_board_store_id, p_user_id, v_post_id);

  -- 추천하면 그 가게에 추천 버튼(1)도 누른다. 비추천(-1)을 눌러 뒀으면 추천으로 바꾼다
  INSERT INTO public.nepick_votes (board_store_id, user_id, value)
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
    FROM public.nepick_posts AS post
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

-- 함수 실행 권한: service_role만 (CREATE OR REPLACE는 권한을 유지하지만 명시해 둔다)
REVOKE ALL ON FUNCTION public.nepick_pick_store(uuid, bigint, bigint, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nepick_pick_store(uuid, bigint, bigint, text, boolean) TO service_role;
