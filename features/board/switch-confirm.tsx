import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

interface SwitchConfirmProps {
  currentName: string;
  nextName: string;
  isSubmitting: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

/** 이미 추천한 게시판에서 다른 가게를 추천할 때 받는 확인 (기존 확인창 규격: 제목 + 설명 한 줄 + 취소/동작) */
export default function SwitchConfirm({ currentName, nextName, isSubmitting, onBack, onConfirm }: SwitchConfirmProps) {
  return (
    <Modal
      isOpen
      variant="dialog"
      title="추천 가게를 바꾸시겠어요?"
      onClose={isSubmitting ? () => {} : onBack}
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" fullWidth onClick={onBack} disabled={isSubmitting}>
            취소
          </Button>
          <Button fullWidth onClick={onConfirm} isLoading={isSubmitting}>
            바꾸기
          </Button>
        </div>
      }
    >
      <p className="break-keep text-[14px] leading-relaxed text-text-secondary">
        {currentName}에 쓴 댓글은 남고, 추천완료 딱지와 네픽지수는 {nextName}에 새로 붙어요.
      </p>
    </Modal>
  );
}
