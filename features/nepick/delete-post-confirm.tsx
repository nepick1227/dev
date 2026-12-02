import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

interface DeletePostConfirmProps {
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 내 글 삭제 확인 (기존 기록 삭제 확인창과 같은 규격) */
export default function DeletePostConfirm({ isSubmitting, onCancel, onConfirm }: DeletePostConfirmProps) {
  return (
    <Modal
      isOpen
      variant="dialog"
      title="댓글을 삭제하시겠어요?"
      onClose={isSubmitting ? () => {} : onCancel}
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" fullWidth onClick={onCancel} disabled={isSubmitting}>
            취소
          </Button>
          <Button variant="danger" fullWidth onClick={onConfirm} isLoading={isSubmitting}>
            삭제
          </Button>
        </div>
      }
    >
      <p className="break-keep text-[14px] leading-relaxed text-text-secondary">삭제한 댓글은 복구할 수 없어요.</p>
    </Modal>
  );
}
