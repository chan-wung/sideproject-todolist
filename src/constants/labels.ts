import type { Todo, RecurrenceFrequency, TodoKind } from '../types/todo';

export type Priority = Todo['priority'];

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: '높음',
  medium: '보통',
  low: '낮음',
};

// 셀렉트·버튼 목록에 쓰는 표시 순서
export const PRIORITY_OPTIONS: Priority[] = ['high', 'medium', 'low'];

// 목록을 정렬할 때의 순서 (작을수록 앞)
export const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

// 프로젝트를 따로 정하지 않은 항목에 들어가는 값
export const DEFAULT_CATEGORY = '기본';

export const FREQUENCY_LABEL: Record<RecurrenceFrequency, string> = {
  daily: '매일',
  weekly: '매주',
  weeklyFirstWorkday: '매주 첫 근무일',
  monthly: '매월',
};

export const FREQUENCY_OPTIONS: RecurrenceFrequency[] = ['daily', 'weekly', 'weeklyFirstWorkday', 'monthly'];

export const KIND_LABEL: Record<TodoKind, string> = {
  task: '일반 업무',
  routine: '정기 업무',
  leave: '연차·휴가',
};

export const KIND_OPTIONS: TodoKind[] = ['task', 'routine', 'leave'];

// 할 일 입력창에서 연차·휴가를 등록할 때 고르는 종류
export type LeaveType = 'annual' | 'am' | 'pm' | 'hourly' | 'custom';

export const LEAVE_TYPES: { id: LeaveType; label: string }[] = [
  { id: 'annual', label: '연차' },
  { id: 'am', label: '오전 반차' },
  { id: 'pm', label: '오후 반차' },
  { id: 'hourly', label: '시간 연차' },
  { id: 'custom', label: '기타' },
];

export const LEAVE_TYPE_LABEL = Object.fromEntries(LEAVE_TYPES.map(t => [t.id, t.label])) as Record<LeaveType, string>;

// 화면 전환 메뉴(사이드바·아래 탭 바). 주소(/todos)와 1:1로 대응한다.
export type View = 'dashboard' | 'todos' | 'calendar' | 'memo' | 'report';

export const VIEW_LABEL: Record<View, string> = {
  dashboard: '대시보드',
  todos: '할 일',
  calendar: '캘린더',
  memo: '메모장',
  report: '주간보고',
};

export const VIEW_OPTIONS: View[] = ['dashboard', 'todos', 'calendar', 'memo', 'report'];
export const DEFAULT_VIEW: View = 'todos';

// 캘린더 보기 (월·주·일)
export type CalendarView = 'month' | 'week' | 'day';
export const CALENDAR_VIEW_LABEL: Record<CalendarView, string> = { month: '월', week: '주', day: '일' };
export const CALENDAR_VIEW_OPTIONS: CalendarView[] = ['month', 'week', 'day'];
