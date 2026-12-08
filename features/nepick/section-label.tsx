import OptionalMark from "@/components/ui/OptionalMark";

interface SectionLabelProps {
  children: string;
  /** 입력칸 id. 있으면 <label>로 연결한다 */
  htmlFor?: string;
  /** 필수 항목이면 이름 뒤에 primary `*` */
  required?: boolean;
  /** 선택 항목이면 이름 뒤에 '선택' */
  optional?: boolean;
}

/** 네 픽 시트·확인창의 입력 항목 제목. 기록 추가 화면(RecordForm)과 같은 14.5px bold 규격 */
export default function SectionLabel({ children, htmlFor, required = false, optional = false }: SectionLabelProps) {
  const className = "mb-[9px] block text-[14.5px] font-bold text-text-primary";
  const content = (
    <>
      {children}
      {required && <span className="ml-1 text-primary">*</span>}
      {optional && <OptionalMark />}
    </>
  );
  return htmlFor ? <label htmlFor={htmlFor} className={className}>{content}</label> : <p className={className}>{content}</p>;
}
