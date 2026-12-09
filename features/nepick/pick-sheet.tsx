"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { NEPICK_POST_MAX_LENGTH } from "@/lib/nepick";
import type { NepickBoardStoreItem, NepickPickResult } from "@/types/database";
import { NepickApiError, pickNepickStore, resolveKakaoStore } from "./api";
import { hasMyRecordFor } from "./my-record-check";
import PickStoreOptions, { boardStoreToChoice, type PickChoice } from "./pick-store-options";
import SectionLabel from "./section-label";
import SwitchConfirm from "./switch-confirm";
import type { NepickMyPost } from "./types";

interface PickSheetProps {
  slug: string;
  foodName: string;
  stores: NepickBoardStoreItem[];
  /** 가게마다 내가 쓴 가장 최근 글. 그 가게를 고르면 이유 칸에 미리 채운다 (고쳐서 보내면 그 글이 고쳐진다) */
  myPosts: NepickMyPost[];
  /** 가게 카드의 "나도 추천"으로 열었을 때 미리 골라 둘 가게 */
  initialStoreId: number | null;
  onClose: () => void;
  onPicked: (result: NepickPickResult) => void;
}

function findMyPost(myPosts: NepickMyPost[], choice: PickChoice | null) {
  if (choice?.kind !== "board") return null;
  return myPosts.find((post) => post.board_store_id === choice.boardStoreId)?.body ?? null;
}

/**
 * 추천하기 시트. 열릴 때마다 새로 그려지도록 부모가 열려 있을 때만 렌더링한다.
 * 이미 추천한 게시판이면 "바꾸시겠어요?" 확인을 받은 뒤에만 바꾼다.
 */
export default function PickSheet({ slug, foodName, stores, myPosts, initialStoreId, onClose, onPicked }: PickSheetProps) {
  const myPick = stores.find((store) => store.is_my_pick) ?? null;
  const boardStores = stores.filter((store) => !store.is_my_pick);

  const [choice, setChoice] = useState<PickChoice | null>(() => {
    const initialStore = boardStores.find((store) => store.store_id === initialStoreId);
    return initialStore ? boardStoreToChoice(initialStore) : null;
  });
  const [reason, setReason] = useState(() => findMyPost(myPosts, choice) ?? "");
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  // 오류가 아닌 안내 (예전에 쓴 댓글을 불러왔을 때)
  const [notice, setNotice] = useState("");
  // 미리 채운 글. 사용자가 고치지 않았으면 다른 가게를 고를 때 비우거나 바꾼다
  const prefilledRef = useRef(reason);
  // 카카오 검색 가게는 한 번만 등록한다 (바꾸기 확인 뒤 다시 보낼 때 재사용)
  const resolvedRef = useRef<{ kakaoId: string; storeId: number } | null>(null);

  // 고른 가게가 내 기록에 없으면 "내 기록에도 저장돼요"를 보여 준다. 어떤 가게를 확인한 결과인지 함께 둔다
  const [recordCheck, setRecordCheck] = useState<{ choice: PickChoice; isNew: boolean } | null>(null);
  useEffect(() => {
    if (!choice) return;
    let ignore = false;
    hasMyRecordFor(choice)
      .then((hasRecord) => {
        if (!ignore) setRecordCheck({ choice, isNew: !hasRecord });
      })
      .catch(() => {
        // 확인하지 못하면 안내를 보여 준다 (모르고 기록이 생기는 것보다 낫다)
        if (!ignore) setRecordCheck({ choice, isNew: true });
      });
    return () => {
      ignore = true;
    };
  }, [choice]);
  const willCreateRecord = choice !== null && recordCheck?.choice === choice && recordCheck.isNew;

  const trimmedReason = reason.trim();
  const canSubmit = choice !== null && trimmedReason.length > 0 && !isSubmitting;

  const changeChoice = useCallback((next: PickChoice | null) => {
    setChoice(next);
    setError("");
    setNotice("");
    const myPost = findMyPost(myPosts, next);
    const isUntouched = reason === prefilledRef.current || reason.trim() === "";
    if (!isUntouched) return; // 직접 쓴 이유는 지우지 않는다
    setReason(myPost ?? "");
    prefilledRef.current = myPost ?? "";
  }, [myPosts, reason]);

  const resolveStoreId = useCallback(async (picked: PickChoice) => {
    if (picked.kind === "board") return picked.storeId;
    if (resolvedRef.current?.kakaoId === picked.place.id) return resolvedRef.current.storeId;
    const storeId = await resolveKakaoStore(picked.place);
    resolvedRef.current = { kakaoId: picked.place.id, storeId };
    return storeId;
  }, []);

  const submit = useCallback(async (allowSwitch: boolean) => {
    if (!choice || !trimmedReason) return;
    setIsSubmitting(true);
    setError("");
    setNotice("");
    try {
      const storeId = await resolveStoreId(choice);
      // 검색으로 고른 가게가 이미 게시판에 있고 예전에 쓴 글이 있으면, 그 글을 보여 준 뒤에만 고친다
      if (choice.kind === "kakao") {
        const boardStore = boardStores.find((store) => store.store_id === storeId);
        const boardChoice = boardStore ? boardStoreToChoice(boardStore) : null;
        const oldBody = findMyPost(myPosts, boardChoice);
        if (boardChoice && oldBody !== null && oldBody !== trimmedReason) {
          setChoice(boardChoice);
          setReason(oldBody);
          prefilledRef.current = oldBody;
          setNotice("이 가게에 예전에 쓴 댓글이 있어서 불러왔어요. 고쳐서 다시 추천해 주세요.");
          return;
        }
      }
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
  }, [choice, trimmedReason, resolveStoreId, boardStores, myPosts, myPick, onPicked, slug, onClose]);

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
      title={`인생 ${foodName} 맛집 추천하기`}
      footer={
        <div className="flex flex-col gap-2">
          {error && <p className="text-[13px] text-primary" role="alert">{error}</p>}
          {!error && notice && <p className="text-[13px] text-text-secondary" role="status">{notice}</p>}
          <div className="flex gap-2.5">
            <Button variant="secondary" className="w-20 shrink-0 whitespace-nowrap" onClick={handleClose} disabled={isSubmitting}>
              취소
            </Button>
            <Button className="min-w-0 flex-1 whitespace-nowrap" onClick={() => void submit(false)} disabled={!canSubmit} isLoading={isSubmitting}>
              {canSubmit || isSubmitting ? "추천하기" : "가게와 이유를 입력해 주세요"}
            </Button>
          </div>
        </div>
      }
    >
      {/* 설명은 스크롤 영역 밖에 둬서 잘리지 않게 한다 */}
      <p className="-mt-1 mb-4 text-[13px] leading-normal text-text-secondary">
        게시판마다 한 곳만 추천할 수 있어요.
      </p>
      <div className="hide-scrollbar -mx-5 flex md:-mx-6 max-h-[min(55dvh,520px)] flex-col gap-6 overflow-y-auto px-5 pb-1 md:px-6">
        <section>
          <SectionLabel required>가게 선택</SectionLabel>
          <PickStoreOptions
            boardStores={boardStores}
            choice={choice}
            onChoose={changeChoice}
            onClear={() => changeChoice(null)}
          />
          {/* 내 기록에 없는 가게를 골랐을 때만 */}
          {willCreateRecord && (
            <p className="mt-2 text-[12.5px] leading-normal text-text-description">
              아직 기록하지 않은 가게라 내 기록에도 오늘 날짜로 저장돼요.
            </p>
          )}
        </section>
        <section>
          <SectionLabel htmlFor="nepick-pick-reason" required>추천하는 이유</SectionLabel>
          <Textarea
            id="nepick-pick-reason"
            placeholder="왜 이 집이 최고인지 알려 주세요"
            rows={4}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={NEPICK_POST_MAX_LENGTH}
            currentLength={reason.length}
          />
        </section>
      </div>
    </Modal>
  );
}
