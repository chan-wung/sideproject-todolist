import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useState, useRef } from 'react';
import { useRecurrenceSeries } from './useRecurrenceSeries';
import type { RecurrenceSeries, Todo } from '../types/todo';

// useTodos가 하는 것처럼 todos 상태·ref를 만들어 넘겨 useRecurrenceSeries만 따로 검증한다.
function setup() {
  return renderHook(() => {
    const [todos, setTodos] = useState<Todo[]>([]);
    const todosRef = useRef(todos);
    todosRef.current = todos;
    const series = useRecurrenceSeries(todosRef, setTodos);
    return { todos, setTodos, ...series };
  });
}

const base = { text: '주간 점검', category: '기본', priority: 'medium' as const, frequency: 'weekly' as const };

describe('useRecurrenceSeries', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-10T10:00:00'));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('기준일이 오늘이면 시리즈를 저장하고 첫 회차를 만든다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10' }); });

    expect(result.current.recurrenceSeries).toHaveLength(1);
    expect(result.current.todos.map(t => t.dueDate)).toEqual(['2026-07-10']);
    expect(JSON.parse(localStorage.getItem('todolist-recurrence-series')!)).toHaveLength(1);
  });

  it('기준일이 미래여도 첫 회차를 바로 만들고, 등록한 시리즈를 돌려준다', () => {
    const { result } = setup();
    let added: RecurrenceSeries | undefined;
    act(() => { added = result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-20' }); });

    expect(result.current.recurrenceSeries).toEqual([added]);
    expect(result.current.todos.map(t => t.dueDate)).toEqual(['2026-07-20']);

    vi.setSystemTime(new Date('2026-07-20T09:00:00'));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.todos).toHaveLength(1);
  });

  it('첫 회차보다 종료일이 앞서면 회차 없이 시리즈만 저장한다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-20', endDate: '2026-07-15' }); });
    expect(result.current.recurrenceSeries).toHaveLength(1);
    expect(result.current.todos).toHaveLength(0);
  });

  it('글자가 비었거나 기준일이 없으면 만들지 않는다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, text: '   ', anchorDate: '2026-07-10' }); });
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '' }); });
    expect(result.current.recurrenceSeries).toHaveLength(0);
  });

  it('주기를 바꾸면 오늘까지 채워진 것으로 보고 다시 활성화한다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10' }); });
    const id = result.current.recurrenceSeries[0].id;
    act(() => { result.current.endRecurrenceSeries(id); });
    expect(result.current.recurrenceSeries[0].status).toBe('ended');

    act(() => { result.current.updateRecurrenceSeries(id, { frequency: 'monthly' }); });
    const s = result.current.recurrenceSeries[0];
    expect(s.frequency).toBe('monthly');
    expect(s.status).toBe('active');
    expect(s.lastMaterializedDate).toBe('2026-07-10');
  });

  it('주기·기준일이 그대로면 상태와 커서를 건드리지 않고, 종료일은 비우면 지운다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10', endDate: '2026-12-31' }); });
    const id = result.current.recurrenceSeries[0].id;
    const before = result.current.recurrenceSeries[0].lastMaterializedDate;

    act(() => { result.current.updateRecurrenceSeries(id, { text: '이름만 변경', endDate: '' }); });
    const s = result.current.recurrenceSeries[0];
    expect(s.text).toBe('이름만 변경');
    expect(s.endDate).toBeUndefined();
    expect(s.lastMaterializedDate).toBe(before);
  });

  describe('첫 회차 날이 오기 전에 규칙을 고치면', () => {
    const focusOn = (day: string) => {
      vi.setSystemTime(new Date(`${day}T09:00:00`));
      act(() => { window.dispatchEvent(new Event('focus')); });
    };

    it('미리 만든 회차를 새 날짜로 옮기고, 카드에 적어 둔 내용은 그대로 둔다', () => {
      const { result } = setup();
      act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-20' }); });
      act(() => { result.current.setTodos(prev => prev.map(t => ({ ...t, text: '카드에서 고친 이름' }))); });
      const { id } = result.current.recurrenceSeries[0];
      act(() => { result.current.updateRecurrenceSeries(id, { anchorDate: '2026-07-21' }); });

      expect(result.current.todos.map(t => [t.text, t.dueDate])).toEqual([['카드에서 고친 이름', '2026-07-21']]);
      focusOn('2026-07-21');
      expect(result.current.todos).toHaveLength(1); // 옛 날짜와 새 날짜에 하나씩 생기지 않는다
      focusOn('2026-07-28');
      expect(result.current.todos.map(t => t.dueDate).sort()).toEqual(['2026-07-21', '2026-07-28']);
    });

    it('첫 근무일로 바꾸면 그 주의 첫 근무일로 옮긴다', () => {
      const { result } = setup();
      act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-15' }); }); // 수요일. 7/17(금)은 제헌절
      act(() => { result.current.updateRecurrenceSeries(result.current.recurrenceSeries[0].id, { frequency: 'weeklyFirstWorkday' }); });
      expect(result.current.todos.map(t => t.dueDate)).toEqual(['2026-07-20']); // 기준일 뒤로 처음 오는 월요일
    });

    it('새 종료일이 첫 회차보다 앞서면 카드의 날짜를 바꾸지 않는다', () => {
      const { result } = setup();
      act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-20' }); });
      act(() => { result.current.updateRecurrenceSeries(result.current.recurrenceSeries[0].id, { anchorDate: '2026-07-21', endDate: '2026-07-18' }); });
      expect(result.current.todos.map(t => t.dueDate)).toEqual(['2026-07-20']);
    });
  });

  it('이미 시작한 시리즈는 규칙을 고쳐도 목록의 회차를 옮기지 않는다 (뒤로 미뤄 둔 회차 포함)', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10' }); });
    act(() => { result.current.setTodos(prev => prev.map(t => ({ ...t, dueDate: '2026-07-13' }))); });
    act(() => { result.current.updateRecurrenceSeries(result.current.recurrenceSeries[0].id, { anchorDate: '2026-07-21' }); });
    expect(result.current.todos.map(t => t.dueDate)).toEqual(['2026-07-13']);
  });

  it('기간이 있는 시리즈의 기준일을 바꿔도 진행 중인 기간에 회차를 또 만들지 않는다', () => {
    const { result } = setup();
    // 7/6(월)~7/10(금) 매주
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10', spanDays: 4 }); });
    act(() => { result.current.updateRecurrenceSeries(result.current.recurrenceSeries[0].id, { anchorDate: '2026-07-14' }); }); // 7/10(금)~7/14(화)로
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.todos.map(t => [t.startDate, t.dueDate])).toEqual([['2026-07-06', '2026-07-10']]);

    vi.setSystemTime(new Date('2026-07-17T09:00:00'));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.todos.map(t => [t.startDate, t.dueDate])).toEqual([['2026-07-17', '2026-07-21'], ['2026-07-06', '2026-07-10']]);
  });

  it('첫 회차가 오기 전에 종료했다 재개해도 지운 첫 회차가 되살아나지 않는다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-20' }); });
    const { id } = result.current.recurrenceSeries[0];
    act(() => { result.current.setTodos([]); });
    act(() => { result.current.endRecurrenceSeries(id); });
    act(() => { result.current.resumeRecurrenceSeries(id); });

    vi.setSystemTime(new Date('2026-07-20T09:00:00'));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.todos).toEqual([]);
  });

  it('종료한 시리즈를 재개하면 활성이 되고 커서가 오늘로 간다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10' }); });
    const id = result.current.recurrenceSeries[0].id;
    act(() => { result.current.endRecurrenceSeries(id); });

    vi.setSystemTime(new Date('2026-08-01T09:00:00'));
    act(() => { result.current.resumeRecurrenceSeries(id); });
    const s = result.current.recurrenceSeries[0];
    expect(s.status).toBe('active');
    expect(s.lastMaterializedDate).toBe('2026-08-01');
  });

  it('종료일이 지난 시리즈를 재개하면 종료일을 지워, 창으로 돌아와도 말없이 다시 종료되지 않는다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10', endDate: '2026-07-20' }); });
    const id = result.current.recurrenceSeries[0].id;
    vi.setSystemTime(new Date('2026-08-01T09:00:00'));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.recurrenceSeries[0].status).toBe('ended');

    act(() => { result.current.resumeRecurrenceSeries(id); });
    vi.setSystemTime(new Date('2026-08-07T09:00:00')); // 다음 회차 날
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.recurrenceSeries[0].status).toBe('active');
    expect(result.current.recurrenceSeries[0].endDate).toBeUndefined();
    expect(result.current.todos.map(t => t.dueDate)).toContain('2026-08-07');
  });

  it('종료일이 남아 있거나 오늘이면 재개해도 종료일을 그대로 둔다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10', endDate: '2026-08-01' }); });
    const id = result.current.recurrenceSeries[0].id;
    act(() => { result.current.endRecurrenceSeries(id); });

    vi.setSystemTime(new Date('2026-08-01T09:00:00'));
    act(() => { result.current.resumeRecurrenceSeries(id); });
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.recurrenceSeries[0]).toMatchObject({ status: 'active', endDate: '2026-08-01' });
  });

  it('종료일이 지난 시리즈는 주기를 바꿔도 종료 상태로 남고, 종료일까지 바꾸면 다시 시작한다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10', endDate: '2026-07-20' }); });
    const id = result.current.recurrenceSeries[0].id;
    vi.setSystemTime(new Date('2026-08-01T09:00:00'));
    act(() => { window.dispatchEvent(new Event('focus')); });

    act(() => { result.current.updateRecurrenceSeries(id, { frequency: 'monthly' }); });
    expect(result.current.recurrenceSeries[0].status).toBe('ended');
    act(() => { result.current.updateRecurrenceSeries(id, { frequency: 'weekly', endDate: '2026-12-31' }); });
    expect(result.current.recurrenceSeries[0].status).toBe('active');
  });

  it('창이 다시 활성화되면 새로 도래한 회차를 만든다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10' }); });
    expect(result.current.todos).toHaveLength(1);

    vi.setSystemTime(new Date('2026-07-17T09:00:00'));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current.todos.map(t => t.dueDate).sort()).toEqual(['2026-07-10', '2026-07-17']);
  });

  it('export/import로 시리즈 목록을 주고받는다', () => {
    const { result } = setup();
    act(() => { result.current.addRecurrenceSeries({ ...base, anchorDate: '2026-07-10' }); });
    const exported = result.current.exportRecurrenceSeries();

    act(() => { result.current.importRecurrenceSeries([]); });
    expect(result.current.recurrenceSeries).toHaveLength(0);
    act(() => { result.current.importRecurrenceSeries(exported); });
    expect(result.current.recurrenceSeries).toHaveLength(1);
  });
});
