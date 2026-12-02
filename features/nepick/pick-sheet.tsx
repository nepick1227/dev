"use client";

import { useCallback, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import type { NepickBoardStoreItem, NepickPickResult } from "@/types/database";
import { NepickApiError, pickNepickStore, resolveKakaoStore } from "./api";
import PickStoreOptions, { type PickChoice } from "./pick-store-options";
import ReusedPostNotice from "./reused-post-notice";
import SwitchConfirm from "./switch-confirm";
import type { NepickMyPost } from "./types";

interface PickSheetProps {
  slug: string;
  foodName: string;
  stores: NepickBoardStoreItem[];
  /** 가게마다 내가 쓴 가장 최근 글. 그 가게를 다시 추천하면 이 글을 추천 이유로 다시 쓴다 */
  myPosts: NepickMyPost[];
  /** 가게 카드의 "내 한 곳으로"로 열었을 때 미리 골라 둘 가게 */
  initialStoreId: number | null;
  onClose: () => void;
  onPicked: (result: NepickPickResult) => void;
}

/**
 * 추천하기 시트. 열릴 때마다 새로 그려지도록 부모가 열려 있을 때만 렌더링한다.
 * 이미 추천한 게시판이면 "바꿀까요?" 확인을 받은 뒤에만 바꾼다.
 */
export default function PickSheet({ slug, foodName, stores, myPosts, initialStoreId, onClose, onPicked }: PickSheetProps) {
  const myPick = stores.find((store) => store.is_my_pick) ?? null;
  const boardStores = stores.filter((store) => !store.is_my_pick);
  const initialStore = boardStores.find((store) => store.store_id === initialStoreId);

  const [choice, setChoice] = useState<PickChoice | null>(
    initialStore
      ? { kind: "board", storeId: initialStore.store_id, name: initialStore.name, area: "" }
      : null
  );
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  // 카카오 검색 가게는 한 번만 등록한다 (바꾸기 확인 뒤 다시 보낼 때 재사용)
  const resolvedRef = useRef<{ kakaoId: string; storeId: number } | null>(null);

  const trimmedReason = reason.trim();
  // 게시판에 있는 가게에 이미 쓴 글이 있으면, 이유를 비워도 그 글이 추천 이유가 된다 (같은 글 중복 방지)
  const chosenBoardStoreId = choice?.kind === "board"
    ? boardStores.find((store) => store.store_id === choice.storeId)?.board_store_id
    : undefined;
  const reusablePost = myPosts.find((post) => post.board_store_id === chosenBoardStoreId) ?? null;
  const hasReason = trimmedReason.length > 0 || reusablePost !== null;
  const canSubmit = choice !== null && hasReason && !isSubmitting;

  const resolveStoreId = useCallback(async (picked: PickChoice) => {
    if (picked.kind === "board") return picked.storeId;
    if (resolvedRef.current?.kakaoId === picked.place.id) return resolvedRef.current.storeId;
    const storeId = await resolveKakaoStore(picked.place);
    resolvedRef.current = { kakaoId: picked.place.id, storeId };
    return storeId;
  }, []);

  const submit = useCallback(async (allowSwitch: boolean) => {
    if (!choice || !hasReason) return;
    setIsSubmitting(true);
    setError("");
    try {
      const storeId = await resolveStoreId(choice);
      if (myPick && !allowSwitch && storeId !== myPick.store_id) {
        setStep("confirm");
        return;
      }
      onPicked(await pickNepickStore(slug, { storeId, reason: trimmedReason, allowSwitch }));
    } catch (submitError) {
      const apiError = submitError instanceof NepickApiError ? submitError : null;
      // 화면을 연 뒤 다른 기기에서 추천한 경우: 서버가 확인을 요구하면 확인창을 띄운다
      if (apiError?.code === "nepick_switch_required") {
        setStep("confirm");
        return;
      }
      if (apiError?.status === 401) {
        onClose();
        openLoginPrompt(`/nepick/${slug}`);
        return;
      }
      setStep("form");
      setError(apiError?.message ?? "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  }, [choice, hasReason, trimmedReason, resolveStoreId, myPick, onPicked, slug, onClose]);

  const handleClose = isSubmitting ? () => {} : onClose;

  if (step === "confirm" && choice) {
    return (
      <SwitchConfirm
        currentName={myPick?.name ?? "이전에 추천한 가게"}
        nextName={choice.name}
        isSubmitting={isSubmitting}
        onBack={() => setStep("form")}
        onConfirm={() => void submit(true)}
      />
    );
  }

  return (
    <Modal
      isOpen
      onClose={handleClose}
      title={`${foodName} 추천하기`}
      footer={
        <div className="flex flex-col gap-2">
          {error && <p className="text-[13px] text-primary" role="alert">{error}</p>}
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={handleClose} disabled={isSubmitting}>
              취소
            </Button>
            <Button className="flex-2" onClick={() => void submit(false)} disabled={!canSubmit} isLoading={isSubmitting}>
              {choice && hasReason ? "추천하기" : "가게와 이유를 입력해 주세요"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="hide-scrollbar -mx-5 flex max-h-[min(60dvh,560px)] flex-col gap-5 overflow-y-auto px-5">
        <p className="-mt-2 text-[13px] leading-normal text-text-secondary">
          이 게시판에서는 한 곳만 추천할 수 있어요. 아직 기록하지 않은 가게면 오늘 날짜로 내 기록에도 저장돼요.
        </p>
        <PickStoreOptions boardStores={boardStores} choice={choice} onChoose={setChoice} />
        {reusablePost && <ReusedPostNotice body={reusablePost.body} />}
        <Textarea
          label={reusablePost ? "추천하는 이유 (선택)" : "추천하는 이유"}
          placeholder={reusablePost ? "새로 쓰면 새 글이 추천 이유가 돼요" : "왜 이 집이 최고인지 알려 주세요"}
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={NEPICK_POST_MAX_LENGTH}
          currentLength={reason.length}
        />
      </div>
    </Modal>
  );
}
