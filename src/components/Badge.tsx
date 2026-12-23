import type { ReactNode } from 'react';
import { KIND_LABEL, PRIORITY_LABEL, type Priority } from '../constants/labels';
import type { TodoKind } from '../types/todo';
import { cx } from '../utils/classNames';

/** 배지 색·테두리. 뜻은 항상 글자로 전하고 색은 보조로만 쓴다 */
type BadgeTone = 'neutral' | 'main' | 'danger' | 'warning' | 'success' | 'outline' | 'dashed';

interface Props {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

// 상태·분류·개수를 짧게 보여 주는 표시. 배경색은 넣지 않는다(테두리와 글자만). 누르는 동작이 있으면 배지가 아니라 버튼을 쓴다.
export default function Badge({ tone = 'neutral', className = '', children }: Props) {
  return <span className={cx('badge', tone === 'neutral' ? '' : `badge--${tone}`, className)}>{children}</span>;
}

const PRIORITY_TONE: Record<Priority, BadgeTone> = { high: 'danger', medium: 'warning', low: 'success' };

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>;
}

/** 업무 종류. 프로젝트(파랑)와 헷갈리지 않게 종류는 모두 회색으로 둔다 */
export function KindBadge({ kind }: { kind: TodoKind }) {
  return <Badge>{KIND_LABEL[kind]}</Badge>;
}
