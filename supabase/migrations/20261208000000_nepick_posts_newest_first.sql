-- 네 픽 가게 카드의 글을 최신순으로 보여 준다.
-- 접힌 카드의 미리보기(p_per_store)도 가장 최근 글 N개가 되도록 번호 매기는 순서까지 함께 뒤집는다.
-- 인자와 결과 형태는 20261125000000_nepick_boards.sql과 같으므로 권한(GRANT/REVOKE)은 그대로 유지된다.
CREATE OR REPLACE FUNCTION public.nepick_list_posts(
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
    FROM public.nepick_posts AS post
    JOIN public.nepick_visible_board_stores AS visible ON visible.id = post.board_store_id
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
      FROM public.nepick_active_picks AS pick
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
