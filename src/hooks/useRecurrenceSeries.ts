import { useState, useEffect, useCallback, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { Todo, RecurrenceSeries, RecurrenceFrequency, TodoKind } from '../types/todo';
import { addDaysStr, laterOf, todayStr } from '../utils/date';
import { dayOffDates, hasStarted, isPastEnd, materializeDueOccurrences, spanOf, validateRecurrenceSeries } from '../utils/recurrence';
import { generateId } from '../utils/id';
import { normalizeKind } from '../utils/kind';
import { readStorage, writeStorage } from '../utils/storage';
import { useDayChange } from './useDayChange';
import { DEFAULT_CATEGORY } from '../constants/labels';
import { SERIES_KEY } from '../constants/storageKeys';

const SERIES_STORAGE_KEY = SERIES_KEY;

// 반복 시리즈 상태와 저장, 도래한 회차 생성(materialize), 시리즈 규칙 CRUD.
// 회차는 할 일 목록에 추가되므로 todos의 최신값(ref)과 setTodos를 받는다.
// 시리즈와 할 일을 함께 바꾸는 작업(승격·삭제·초기화·앱 시작 마이그레이션)은 useTodos가 맡는다.
export function useRecurrenceSeries(
  todosRef: MutableRefObject<Todo[]>,
  setTodos: Dispatch<SetStateAction<Todo[]>>,
) {
  const [recurrenceSeries, setRecurrenceSeries] = useState<RecurrenceSeries[]>(() => readStorage(SERIES_STORAGE_KEY, validateRecurrenceSeries, []));
  const recurrenceSeriesRef = useRef(recurrenceSeries);
  recurrenceSeriesRef.current = recurrenceSeries;

  useEffect(() => { writeStorage(SERIES_STORAGE_KEY, recurrenceSeries); }, [recurrenceSeries]);

  // materializeDueOccurrences 결과를 상태에 반영하는 공통 처리.
  // alwaysPersistSeries: 방금 새 시리즈를 추가해 목록 자체가 이미 바뀐 경우 true
  //   (종료일이 첫 회차보다 앞서 만들 회차가 없어도 시리즈는 저장돼야 함).
  const applyMaterialize = useCallback((seriesList: RecurrenceSeries[], alwaysPersistSeries = false) => {
    const { newTodos, nextSeries, changed } = materializeDueOccurrences(seriesList, todosRef.current, todayStr());
    if (changed || alwaysPersistSeries) setRecurrenceSeries(nextSeries);
    // 같은 회차(seriesId + dueDate)는 한 번만 넣는다. focus·visibility·자정 알림이 잇따라 와도 중복 생성되지 않는다.
    if (newTodos.length > 0) {
      setTodos(prev => {
        const fresh = newTodos.filter(n => !prev.some(t => t.seriesId === n.seriesId && t.dueDate === n.dueDate));
        return fresh.length > 0 ? [...fresh, ...prev] : prev;
      });
    }
    return nextSeries;
  }, [todosRef, setTodos]);

  // 자정이 지나거나 탭으로 돌아오면 그동안 도래한 회차를 만든다.
  useDayChange(() => applyMaterialize(recurrenceSeriesRef.current));

  // 탭은 그대로 두고 다른 프로그램에 다녀온 때에도 점검한다 (이때는 창의 focus만 온다).
  useEffect(() => {
    const check = () => applyMaterialize(recurrenceSeriesRef.current);
    window.addEventListener('focus', check);
    return () => window.removeEventListener('focus', check);
  }, [applyMaterialize]);

  // 새 시리즈를 목록에 넣고, 도래한 회차와 첫 회차를 만든 뒤의 시리즈를 돌려준다.
  function registerSeries(series: RecurrenceSeries): RecurrenceSeries {
    const next = applyMaterialize([...recurrenceSeries, series], true);
    return next[next.length - 1];
  }

  function addRecurrenceSeries(input: {
    text: string;
    category: string;
    priority: Todo['priority'];
    frequency: RecurrenceFrequency;
    anchorDate: string;
    spanDays?: number;
    endDate?: string;
    kind?: TodoKind;
  }): RecurrenceSeries | undefined {
    const text = input.text.trim();
    if (!text || !input.anchorDate) return;
    return registerSeries({
      id: generateId(),
      text,
      category: input.category.trim() || DEFAULT_CATEGORY,
      priority: input.priority,
      frequency: input.frequency,
      anchorDate: input.anchorDate,
      spanDays: input.spanDays,
      endDate: input.endDate || undefined,
      kind: normalizeKind(input.kind),
      status: 'active',
      createdAt: new Date().toISOString(),
    });
  }

  // 시리즈 규칙을 수정한다. 주기·기준일이 바뀌면 이후 회차 계산이 달라지도록 커서를 되감는다.
  // 이미 시작한 회차(Todo)와 회차의 내용은 건드리지 않는다.
  function updateRecurrenceSeries(
    id: string,
    updates: Partial<Pick<RecurrenceSeries, 'text' | 'category' | 'priority' | 'frequency' | 'anchorDate' | 'endDate' | 'kind'>>
  ) {
    const current = recurrenceSeries.find(s => s.id === id);
    if (!current) return;
    const next: RecurrenceSeries = {
      ...current,
      ...updates,
      endDate: 'endDate' in updates ? (updates.endDate || undefined) : current.endDate,
    };
    const scheduleChanged = next.frequency !== current.frequency || next.anchorDate !== current.anchorDate;
    const saved = scheduleChanged ? reschedule(current, next) : next;
    setRecurrenceSeries(prev => prev.map(s => (s.id === id ? saved : s)));
  }

  // 주기·기준일이 바뀐 시리즈의 커서를 다시 정한다.
  function reschedule(current: RecurrenceSeries, next: RecurrenceSeries): RecurrenceSeries {
    const today = todayStr();
    const todos = todosRef.current;
    // 첫 회차 날이 오기 전에 규칙을 고치면, 미리 만들어 둔 첫 회차를 새 날짜로 옮긴다. 그대로 두면 옛 날짜와 새 날짜에 하나씩 남는다.
    const waiting = hasStarted(current, today, dayOffDates(todos))
      ? undefined
      : todos.find(t => t.seriesId === current.id && !t.completed && (t.startDate ?? t.dueDate ?? '') > today);
    if (waiting) {
      const others = todos.filter(t => t !== waiting);
      const { newTodos, nextSeries } = materializeDueOccurrences([{ ...next, status: 'active', lastMaterializedDate: undefined }], others, today);
      const latest = newTodos[newTodos.length - 1];
      if (latest) {
        const { startDate, dueDate } = latest;
        setTodos(prev => prev.map(t => (t.id === waiting.id ? { ...t, startDate, dueDate } : t)));
      }
      return nextSeries[0];
    }
    // 오늘까지는 이미 채워진 것으로 보고, 앞으로의 회차만 새 규칙으로 생성한다.
    return {
      ...next,
      lastMaterializedDate: addDaysStr(today, spanOf(next)),
      status: isPastEnd(next, today) ? 'ended' : 'active', // 종료일이 지났으면 어차피 다음 점검 때 종료된다
    };
  }

  // 시리즈를 종료한다. 이후 회차 생성만 멈추고, 이미 만들어진 미완료 회차는 그대로 둔다.
  function endRecurrenceSeries(id: string) {
    setRecurrenceSeries(prev => prev.map(s =>
      s.id === id ? { ...s, status: 'ended' } : s
    ));
  }

  // 시리즈를 다시 시작한다. 쉬는 동안 지나간 회차는 만들지 않는다.
  // 종료일이 이미 지났으면 지운다. 그대로 두면 다음 점검 때 말없이 다시 종료된다.
  function resumeRecurrenceSeries(id: string) {
    const today = todayStr();
    setRecurrenceSeries(prev => prev.map(s => s.id !== id ? s : {
      ...s,
      status: 'active',
      lastMaterializedDate: laterOf(addDaysStr(today, spanOf(s)), s.lastMaterializedDate ?? ''),
      endDate: isPastEnd(s, today) ? undefined : s.endDate,
    }));
  }

  function exportRecurrenceSeries(): RecurrenceSeries[] { return recurrenceSeries; }

  function importRecurrenceSeries(valid: RecurrenceSeries[]): boolean {
    setRecurrenceSeries(valid);
    return true;
  }

  return {
    recurrenceSeries,
    setRecurrenceSeries,
    registerSeries,
    addRecurrenceSeries,
    updateRecurrenceSeries,
    endRecurrenceSeries,
    resumeRecurrenceSeries,
    exportRecurrenceSeries,
    importRecurrenceSeries,
  };
}
