import type { ReactNode } from 'react';
import { cx } from '../utils/classNames';

interface Props {
  /** 카드·팝업 안에 들어가는 한 줄 안내 (여백 없이 왼쪽 정렬) */
  inline?: boolean;
  icon?: ReactNode;
  /** 검색·필터처럼 사용자가 조건을 바꿔서 비게 된 자리. 스크린리더에도 바뀐 것을 알린다 */
  live?: boolean;
  /** 빈 상태에서 벗어나는 버튼 (예: 조건 초기화) */
  action?: ReactNode;
  children: ReactNode;
}

// 보여 줄 항목이 없을 때의 안내. 왜 비었는지 쓰고, 벗어날 방법이 있으면 버튼을 함께 준다.
export default function EmptyState({ inline, icon, live, action, children }: Props) {
  return (
    <div className={cx('empty-state', inline ? 'empty-state--inline' : '')}>
      {icon && <span className="empty-state__icon" aria-hidden="true">{icon}</span>}
      <p className="empty-state__txt" role={live ? 'status' : undefined}>{children}</p>
      {action}
    </div>
  );
}
