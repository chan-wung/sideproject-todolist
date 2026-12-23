interface Props {
  /** 입력 칸과 짝이 되는 id. 칸에는 fieldErrorProps(id, 오류)를 붙인다 */
  id: string;
  text?: string;
}

// 입력 칸 바로 아래에 붙는 오류 문구. 오류가 없으면 아무것도 그리지 않는다.
export default function FieldError({ id, text }: Props) {
  if (!text) return null;
  return <p id={`${id}-error`} className="form-item__error">{text}</p>;
}
