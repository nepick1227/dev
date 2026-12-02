-- ============================================================
-- 네 픽 추천하기: 이미 쓴 글을 추천 이유로 다시 쓰기
--
-- 문제: 추천을 철회한 뒤(또는 다른 가게로 바꿨다가) 같은 가게를 다시 추천하면
--       이유 글을 새로 써야 해서, 같은 사람의 비슷한 글이 그 가게에 두 번 쌓였다.
-- 바꾼 것: p_reason이 비어 있으면 그 가게에 내가 쓴 글 중 가장 최근 글
--          (삭제·숨김 제외)을 추천 이유로 다시 쓴다. 새 글은 만들지 않는다.
--          그런 글이 없으면 지금처럼 nepick_invalid_text로 거절한다.
--          p_reason이 있으면 지금과 똑같이 새 글을 만든다.
-- 그 밖의 동작(바꾸기 확인, 무효 추천, 자동 기록, 추천/비추천 정리)은 20261125010000과 같다.
-- 기존 migration은 수정하지 않는다.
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
  v_post_id bigint;
  v_reused_post boolean := false;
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

  IF public.nepick_clean_text(p_reason) = '' THEN
    -- 이유를 비워 보냈으면 이 가게에 내가 쓴 가장 최근 글을 추천 이유로 다시 쓴다
    SELECT post.id
    INTO v_post_id
    FROM public.nepick_posts AS post
    WHERE post.board_store_id = v_board_store_id
      AND post.user_id = p_user_id
      AND post.deleted_at IS NULL
      AND NOT post.is_hidden
    ORDER BY post.created_at DESC, post.id DESC
    LIMIT 1;

    IF v_post_id IS NULL THEN
      RAISE EXCEPTION 'nepick_invalid_text';
    END IF;
    v_reused_post := true;
  ELSE
    v_post_id := public.nepick_insert_post(p_user_id, v_board_store_id, p_reason);
  END IF;

  DELETE FROM public.nepick_picks AS pick
  WHERE pick.board_id = p_board_id AND pick.user_id = p_user_id;

  INSERT INTO public.nepick_picks (board_id, board_store_id, user_id, reason_post_id)
  VALUES (p_board_id, v_board_store_id, p_user_id, v_post_id);

  -- 내 한 곳으로 고른 가게에는 추천/비추천을 누를 수 없으므로 눌러 둔 것을 지운다
  DELETE FROM public.nepick_votes AS vote
  WHERE vote.board_store_id = v_board_store_id AND vote.user_id = p_user_id;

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
    'reused_post', v_reused_post
  );
END;
$$;

-- 함수 실행 권한: service_role만 (CREATE OR REPLACE는 권한을 유지하지만 명시해 둔다)
REVOKE ALL ON FUNCTION public.nepick_pick_store(uuid, bigint, bigint, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nepick_pick_store(uuid, bigint, bigint, text, boolean) TO service_role;
