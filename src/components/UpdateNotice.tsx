import Notice, { NoticeButton } from './Notice';

interface Props {
  onApply: () => void;
  onLater: () => void;
}

// 새 버전이 준비됐을 때 화면 위에 보여 주는 안내.
export default function UpdateNotice({ onApply, onLater }: Props) {
  return (
    <Notice
      actions={
        <>
          <NoticeButton main onClick={onApply}>지금 새로고침</NoticeButton>
          <NoticeButton onClick={onLater}>나중에</NoticeButton>
        </>
      }
    >
      새 버전이 준비되었습니다. 새로고침하면 아직 등록하지 않은 입력은 사라지니, 쓰던 내용은 먼저 등록하거나 저장한 뒤 적용하세요.
    </Notice>
  );
}
