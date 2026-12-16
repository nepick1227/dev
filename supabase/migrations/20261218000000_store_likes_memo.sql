-- ============================================================
-- 좋아요(하트) 메모
--
-- 내 픽 좋아요 목록에서 가게마다 메모(1~100자)를 남긴다. "왜 저장했는지"를 다녀오기 전에 적는 용도.
-- 본인만 본다: store_likes의 select 정책이 본인 행만 허용하고, 네 픽 함수는 memo를 내보내지 않는다.
-- 좋아요를 취소하면(행 삭제) 메모도 같이 지워진다.
--
-- 적용 순서: 20261217000000_store_likes.sql 다음.
-- ============================================================

DO $$
BEGIN
  IF to_regclass('public.store_likes') IS NULL THEN
    RAISE EXCEPTION '20261217000000_store_likes.sql을 먼저 적용하세요';
  END IF;
END;
$$;

-- 비우면 NULL로 저장한다 (빈 글·공백만 있는 글은 받지 않는다)
ALTER TABLE public.store_likes
  ADD COLUMN memo text
  CONSTRAINT store_likes_memo_length
  CHECK (memo IS NULL OR (char_length(btrim(memo)) >= 1 AND char_length(memo) <= 100));

-- 본인 행의 메모만 고친다. user_id·store_id·created_at은 열 권한을 주지 않아 바꿀 수 없다
CREATE POLICY "store_likes_update"
  ON public.store_likes
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

GRANT UPDATE (memo) ON TABLE public.store_likes TO authenticated;
