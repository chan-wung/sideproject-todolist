import type { ReactNode } from 'react';
import { cx } from '../utils/classNames';

interface NoticeButtonProps {
  /** 권하는 동작이면 채운 버튼으로 보여 준다 */
  main?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

export function NoticeButton({ main, onClick, children }: NoticeButtonProps) {
  return (
    <button type="button" className={cx('notice__btn', main ? 'notice__btn--main' : '')} onClick={onClick}>
      {children}
    </button>
  );
}

interface Props {
  /** danger는 데이터를 잃을 수 있는 문제에만 쓴다 */
  tone?: 'main' | 'danger';
  /** 바로 읽어 줘야 하는 문제는 alert, 그 밖의 안내는 status */
  role?: 'status' | 'alert';
  /** 카드 안에 넣는 모양 */
  inline?: boolean;
  /** 오른쪽(좁으면 아래)에 놓이는 NoticeButton들 */
  actions?: ReactNode;
  children: ReactNode;
}

// 사용자가 처리하거나 닫을 때까지 화면에 남아 있는 안내 띠. 잠깐 떴다 사라지는 결과 알림은 Toast를 쓴다.
export default function Notice({ tone = 'main', role = 'status', inline, actions, children }: Props) {
  return (
    <aside className={cx('notice', tone === 'danger' ? 'notice--danger' : '', inline ? 'notice--inline' : '')} role={role}>
      <div className="notice__txt">{children}</div>
      {actions && <div className="notice__actions">{actions}</div>}
    </aside>
  );
}
