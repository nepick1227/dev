import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

interface WithdrawConfirmProps {
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 추천 철회 확인 (기존 확인창 규격: 제목 + 설명 한 줄 + 취소/동작) */
export default function WithdrawConfirm({ isSubmitting, onCancel, onConfirm }: WithdrawConfirmProps) {
  return (
    <Modal
      isOpen
      variant="dialog"
      title="추천을 철회하시겠어요?"
      onClose={isSubmitting ? () => {} : onCancel}
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" fullWidth onClick={onCancel} disabled={isSubmitting}>
            취소
          </Button>
          <Button variant="danger" fullWidth onClick={onConfirm} isLoading={isSubmitting}>
            철회
          </Button>
        </div>
      }
    >
      <p className="break-keep text-[14px] leading-relaxed text-text-secondary">
        쓴 댓글은 남고, 추천완료 딱지와 네픽지수만 빠져요.
      </p>
    </Modal>
  );
}
