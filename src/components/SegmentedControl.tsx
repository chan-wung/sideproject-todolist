import type { ReactNode } from 'react';
import { cx } from '../utils/classNames';

interface SegmentButtonProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** 묶음 안의 버튼 하나. SegmentedControl 안에 따로 넣으면 다른 버튼과 상관없이 켜고 끄는 버튼이 된다 (예: 반복만) */
export function SegmentButton({ active, onClick, children }: SegmentButtonProps) {
  return (
    <button
      type="button"
      className={cx('segmented__btn', active ? 'segmented__btn--active' : '')}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

interface Props<T extends string> {
  /** 스크린리더가 읽는 묶음 이름 */
  label: string;
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  /** 좁은 화면(768px 이하)에서 줄 너비를 꽉 채운다 */
  fill?: boolean;
  className?: string;
  /** 같은 묶음에 두는, 따로 켜고 끄는 SegmentButton */
  children?: ReactNode;
}

// 여럿 중 하나를 고르는 버튼 묶음 (필터·정렬·보기 방식). 고른 상태는 색뿐 아니라 aria-pressed로도 알린다.
export default function SegmentedControl<T extends string>({ label, options, value, onChange, fill, className = '', children }: Props<T>) {
  return (
    <div className={cx('segmented', fill ? 'segmented--fill' : '', className)} role="group" aria-label={label}>
      {options.map(option => (
        <SegmentButton key={option.value} active={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </SegmentButton>
      ))}
      {children}
    </div>
  );
}
