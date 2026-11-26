import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

interface SwitchConfirmProps {
  currentName: string;
  nextName: string;
  isSubmitting: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

/** 이미 추천한 게시판에서 다른 가게를 추천할 때 받는 확인 */
export default function SwitchConfirm({ currentName, nextName, isSubmitting, onBack, onConfirm }: SwitchConfirmProps) {
  return (
    <Modal
      isOpen
      variant="dialog"
      title="추천 가게를 바꿀까요?"
      onClose={isSubmitting ? () => {} : onBack}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onBack} disabled={isSubmitting}>
            돌아가기
          </Button>
          <Button fullWidth onClick={onConfirm} isLoading={isSubmitting}>
            바꾸기
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-2 break-keep text-[14px] leading-relaxed text-text-body">
        <p>
          <strong className="font-bold">{currentName}</strong>에 쓴 글은 그대로 남고 추천완료 딱지만 빠져요.
          그 가게의 네픽지수는 1 내려가요.
        </p>
        <p>
          새 추천: <strong className="font-bold">{nextName}</strong>
        </p>
      </div>
    </Modal>
  );
}
