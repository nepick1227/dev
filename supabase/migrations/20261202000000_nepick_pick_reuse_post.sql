-- ============================================================
-- 네 픽 추천하기 보완 (#51 PR 3 QA 반영)
--
-- 1. 다시 추천할 때 글 중복 막기
--    철회한 뒤(또는 다른 가게로 바꿨다가) 같은 가게를 다시 추천하면 이유 글이 새로 쌓였다.
--    이제 그 가게에 내가 쓴 글(삭제·숨김 제외, 가장 최근 것)이 있으면 새 글을 만들지 않고
--    - 이유가 그 글과 같거나 비어 있으면: 그 글을 추천 이유로 다시 쓴다
--    - 이유가 다르면: 그 글의 내용을 새 이유로 고친다
--    어느 쪽이든 그 글의 날짜(created_at)를 지금으로 바꿔 최신 글로 올린다.
-- 2. 내 픽 기록 코멘트 함께 고치기
--    글을 고칠 때, 같은 가게의 내 기록 중 코멘트가 예전 글과 똑같은 기록만 새 이유로 고친다.
--    (네 픽이 자동으로 만든 뒤 손대지 않은 기록. 내 픽에서 직접 쓰거나 고친 기록은 그대로 둔다)
-- 3. 추천하면 그 가게에 추천 버튼(1)도 누른다
--    이전에는 추천하면 눌러 둔 추천/비추천을 지웠다. 이제 추천(1)으로 맞춘다.
--    철회하거나 다른 가게로 바꿔도 추천 버튼은 남는다. 내 추천 가게인 동안은 nepick_set_vote가 막는다.
--
-- 그 밖의 동작(바꾸기 확인, 무효 추천, 자동 기록 생성)은 20261125010000과 같다.
-- 이 파일은 개발 DB에 적용돼 있다.
-- 2번(내 픽 기록 코멘트 함께 고치기)은 20261202010000에서 뺐고,
-- 글 수정 시 작성 제한·신고된 글 보호는 20261202020000에서 더했다. 이 파일은 수정하지 않는다.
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

  IF v_post_id IS NULL THEN
    -- 처음 쓰는 가게: 지금처럼 새 글 (1~200자, 연속 작성 제한)
    v_post_id := public.nepick_insert_post(p_user_id, v_board_store_id, p_reason);
  ELSIF v_reason = '' OR v_reason = v_old_body THEN
    -- 예전 글 그대로: 날짜만 오늘로
    UPDATE public.nepick_posts AS post SET created_at = now() WHERE post.id = v_post_id;
    v_reused_post := true;
  ELSE
    -- 예전 글을 고쳐서: 내용과 날짜를 바꾸고, 손대지 않은 자동 기록의 코멘트도 함께 고친다
    UPDATE public.nepick_posts AS post
    SET body = v_reason, created_at = now()
    WHERE post.id = v_post_id;

    UPDATE public.records AS record
    SET comment = v_reason, updated_at = now()
    WHERE record.user_id = p_user_id
      AND record.store_id = p_store_id
      AND record.comment = v_old_body;

    v_reused_post := true;
    v_edited_post := true;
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
