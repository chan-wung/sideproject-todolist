import type { Todo, RecurrenceSeries, RecurrenceFrequency } from '../types/todo';
import { addDaysStr, addMonthsClamped, diffDays, endOfWeek, formatDate, formatMonthDayWeekday, nthOccurrence, occurrencesInRange, isValidDateStr, isValidTimestamp, laterOf, startOfWeek, toLocalDateStr } from './date';
import { holidayName } from './holidays';
import { generateId } from './id';
import { normalizeKind } from './kind';
import { leaveTypeOf } from './leave';
import { normalizePriority } from './todoData';
import { DEFAULT_CATEGORY, FREQUENCY_LABEL, FREQUENCY_OPTIONS } from '../constants/labels';

// 매일 반복은 오래 앱을 안 열었을 때 폭주하지 않도록 최근 N일치만 소급 생성한다.
export const DAILY_CATCHUP_DAYS = 14;

export function isRecurrenceFrequency(v: unknown): v is RecurrenceFrequency {
  return typeof v === 'string' && (FREQUENCY_OPTIONS as string[]).includes(v);
}

// 종료일이 이미 지났는지 (종료일 당일까지는 회차가 생긴다)
export function isPastEnd(series: Pick<RecurrenceSeries, 'endDate'>, today: string): boolean {
  return !!series.endDate && series.endDate < today;
}

// ── 회차의 날짜 ──

type Schedule = Pick<RecurrenceSeries, 'frequency' | 'anchorDate' | 'spanDays' | 'endDate' | 'lastMaterializedDate'>;

const NO_DAYS_OFF: ReadonlySet<string> = new Set();

// 하루를 통째로 쉬는 날(연차, 병가 같은 기타 휴가). 반차·시간 연차는 일하는 날이라 넣지 않는다.
export function dayOffDates(todos: Todo[]): Set<string> {
  const isDayOff = (t: Todo) => normalizeKind(t.kind) === 'leave' && ['annual', 'custom'].includes(leaveTypeOf(t.text));
  return new Set(todos.filter(isDayOff).map(t => t.dueDate).filter((d): d is string => !!d));
}

// 그 주(월요일부터) 평일 중 공휴일도 쉬는 날도 아닌 첫 날. 한 주를 모두 쉬면 없다.
function firstWorkday(monday: string, daysOff: ReadonlySet<string>): string | undefined {
  return [0, 1, 2, 3, 4].map(n => addDaysStr(monday, n)).find(d => !holidayName(d) && !daysOff.has(d));
}

// 기간을 되풀이할 수 있는 주기인지. 매일·매주 첫 근무일은 하루짜리로만 반복한다.
const allowsSpan = (frequency: RecurrenceFrequency) => frequency === 'weekly' || frequency === 'monthly';

// 회차마다 시작일에서 마감일까지의 일수 (하루짜리면 0)
export function spanOf(series: Pick<RecurrenceSeries, 'frequency' | 'spanDays'>): number {
  return allowsSpan(series.frequency) ? series.spanDays ?? 0 : 0;
}

// 회차가 시작하는 날 = 목록에 생기는 날. 하루짜리면 마감일과 같다.
export function occurrenceStart(series: Pick<RecurrenceSeries, 'frequency' | 'spanDays'>, dueDate: string): string {
  return addDaysStr(dueDate, -spanOf(series));
}

// from~to 안의 회차 날짜(마감일). 기준일 전과 종료일 뒤는 넣지 않는다.
export function seriesDates(series: Schedule, from: string, to: string, daysOff: ReadonlySet<string> = NO_DAYS_OFF): string[] {
  const { frequency, anchorDate, endDate } = series;
  const last = endDate && endDate < to ? endDate : to;
  if (frequency !== 'weeklyFirstWorkday') return occurrencesInRange(anchorDate, frequency, from, last);
  return occurrencesInRange(startOfWeek(anchorDate), 'weekly', startOfWeek(from), last)
    .map(monday => firstWorkday(monday, daysOff))
    .filter((d): d is string => !!d && d >= from && d >= anchorDate && d <= last);
}

// 아직 만들지 않은 회차를 찾기 시작할 날(마감일 기준): 오늘 이미 시작한 회차와 커서까지는 만든 것으로 본다.
export function pendingFrom(series: Schedule, today: string): string {
  return addDaysStr(laterOf(addDaysStr(today, spanOf(series)), series.lastMaterializedDate ?? ''), 1);
}

// 앞으로 만들어질 회차의 마감일 count개.
export function upcomingDates(series: Schedule, today: string, count: number, daysOff?: ReadonlySet<string>): string[] {
  const from = laterOf(pendingFrom(series, today), series.anchorDate);
  return seriesDates(series, from, addMonthsClamped(from, count + 1), daysOff).slice(0, count); // 매월도 count개가 들어가는 범위
}

// 회차를 만든 뒤의 커서. '매주 첫 근무일'은 그 주를 끝낸 것으로 본다: 나중에 연차를 넣거나 지워 첫 근무일이 바뀌어도 한 주에 하나만 생긴다.
export function cursorAfter(frequency: RecurrenceFrequency, dueDate: string): string {
  return frequency === 'weeklyFirstWorkday' ? endOfWeek(startOfWeek(dueDate)) : dueDate;
}

// 1년을 넘거나 정수가 아닌 값은 버리고 하루짜리로 본다.
function normalizeSpan(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 365 ? v : undefined;
}

// 할 일에 고른 기간을 반복 규칙으로 바꾼다.
// - 보통은 한 회차의 길이다. 매주·매월은 같은 길이로 되풀이하고, 매주 첫 근무일은 시작일부터 센다.
// - 그 안에 여러 번 돌아오는 긴 기간(1년에 매주, 며칠에 매일)은 '그동안 되풀이'로 보고 하루짜리로 만든다. 지나간 회차는 뺀다.
export function scheduleFrom(
  frequency: RecurrenceFrequency, startDate: string, dueDate: string, today: string,
): Pick<RecurrenceSeries, 'anchorDate' | 'spanDays' | 'endDate'> {
  const due = dueDate || today;
  const start = startDate && startDate < due ? startDate : due;
  const cycle = frequency === 'weeklyFirstWorkday' ? 'weekly' : frequency;
  if (due >= nthOccurrence(start, cycle, frequency === 'daily' ? 1 : 2)) {
    const [anchorDate = due] = seriesDates({ frequency, anchorDate: start }, laterOf(start, today), due);
    return { anchorDate, endDate: due };
  }
  return allowsSpan(frequency) ? { anchorDate: due, spanDays: normalizeSpan(diffDays(start, due)) } : { anchorDate: start };
}

// 첫 회차가 시작했는지. 아직이면 목록에는 미리 만들어 둔 첫 회차만 있다.
export function hasStarted(series: Schedule, today: string, daysOff?: ReadonlySet<string>): boolean {
  return seriesDates(series, series.anchorDate, addDaysStr(today, spanOf(series)), daysOff).length > 0;
}

// 반복을 등록했을 때의 안내. 규칙은 할 일 목록에 보이지 않으니 다음 회차가 언제 생기는지 알려 준다.
export function registeredMessage(series: RecurrenceSeries, todos: Todo[], today: string): string {
  const [next] = upcomingDates(series, today, 1, dayOffDates(todos));
  const until = series.endDate ? `${formatDate(series.endDate)}까지 ` : '';
  const registered = `${until}${FREQUENCY_LABEL[series.frequency]} 반복으로 등록했습니다.`;
  return next ? `${registered} 다음 회차는 ${formatMonthDayWeekday(occurrenceStart(series, next))}에 저절로 생깁니다.` : registered;
}

// ── 회차 만들기 ──

// 시리즈로부터 특정 마감일의 회차(Todo) 하나를 만든다.
export function makeTodoFromSeries(series: RecurrenceSeries, dueDate: string): Todo {
  const startDate = occurrenceStart(series, dueDate);
  return {
    id: generateId(),
    text: series.text,
    completed: false,
    priority: series.priority,
    startDate: startDate < dueDate ? startDate : undefined,
    dueDate,
    category: series.category,
    createdAt: new Date().toISOString(),
    subtasks: series.subtasksTemplate && series.subtasksTemplate.length > 0
      ? series.subtasksTemplate.map(t => ({ id: generateId(), text: t, completed: false }))
      : undefined,
    memoIds: series.memoIds && series.memoIds.length > 0 ? [...series.memoIds] : undefined,
    seriesId: series.id,
    kind: normalizeKind(series.kind),
  };
}

export interface MaterializeResult {
  newTodos: Todo[];
  nextSeries: RecurrenceSeries[];
  changed: boolean;
}

// active 시리즈들을 훑어, 오늘(today)까지 도래한 회차 중 아직 없는 것을 생성한다.
// - 이전 회차 완료 여부와 무관하게, 예정일(기간이 있으면 시작일)이 되면 만든다.
// - 아직 하나도 만든 적이 없는 시리즈는 첫 회차를 앞당겨 만든다.
// - 같은 seriesId + dueDate 조합이 이미 있으면 건너뛴다.
// - endDate를 지나면 시리즈를 'ended'로 전환한다.
export function materializeDueOccurrences(
  seriesList: RecurrenceSeries[],
  todos: Todo[],
  today: string
): MaterializeResult {
  const newTodos: Todo[] = [];
  const daysOff = dayOffDates(todos);
  let changed = false;

  const nextSeries = seriesList.map((series): RecurrenceSeries => {
    if (series.status !== 'active') return series;

    let scanEnd = addDaysStr(today, spanOf(series));
    if (series.endDate && series.endDate < scanEnd) scanEnd = series.endDate;

    let from = series.lastMaterializedDate
      ? addDaysStr(series.lastMaterializedDate, 1)
      : series.anchorDate;
    const hasDaysToScan = from <= scanEnd;
    if (series.frequency === 'daily') from = laterOf(from, addDaysStr(today, -(DAILY_CATCHUP_DAYS - 1)));

    const dates = seriesDates(series, from, scanEnd, daysOff);
    if (dates.length === 0 && !series.lastMaterializedDate) dates.push(...upcomingDates(series, today, 1, daysOff));

    for (const d of dates) {
      const isSame = (t: Todo) => t.seriesId === series.id && t.dueDate === d;
      if (!todos.some(isSame) && !newTodos.some(isSame)) newTodos.push(makeTodoFromSeries(series, d));
    }

    // '매주 첫 근무일'은 회차를 만들었을 때만 커서를 옮긴다. 쉬는 월요일에 옮기면, 화요일 연차를 나중에 지웠을 때 그 주가 빠진다.
    let cursor = series.lastMaterializedDate;
    if (dates.length > 0) cursor = cursorAfter(series.frequency, dates[dates.length - 1]);
    if (hasDaysToScan && series.frequency !== 'weeklyFirstWorkday') cursor = scanEnd;

    const ended = isPastEnd(series, today);
    if (cursor === series.lastMaterializedDate && !ended) return series;
    changed = true;
    return { ...series, lastMaterializedDate: cursor, status: ended ? 'ended' : 'active' };
  });

  return { newTodos, nextSeries, changed };
}

export interface MigrateResult {
  todos: Todo[];
  series: RecurrenceSeries[];
  changed: boolean;
}

// 레거시 데이터(할 일에 recurrence가 직접 박혀 있고 sourceId로 체인이 연결된 형태)를
// RecurrenceSeries + seriesId 구조로 1회 전환한다. 이미 seriesId가 있는 항목은 건드리지 않는다.
export function migrateLegacyRecurrence(todos: Todo[], series: RecurrenceSeries[]): MigrateResult {
  const hasLegacy = todos.some(
    t => t.recurrence && t.recurrence !== 'none' && !t.seriesId
  );
  if (!hasLegacy) return { todos, series, changed: false };

  const byId = new Map(todos.map(t => [t.id, t]));
  const nextSeries: RecurrenceSeries[] = [...series];
  const idToSeriesId = new Map<string, string>();

  for (const root of todos) {
    if (!root.recurrence || root.recurrence === 'none' || root.seriesId) continue;
    if (idToSeriesId.has(root.id)) continue;
    // 체인의 뿌리 = sourceId가 없거나, 그 부모가 목록에 없는 항목
    const isRoot = !root.sourceId || !byId.has(root.sourceId);
    if (!isRoot) continue;

    // sourceId 링크를 따라 자손을 모은다
    const chain: Todo[] = [root];
    let grew = true;
    while (grew) {
      grew = false;
      for (const c of todos) {
        if (c.seriesId || idToSeriesId.has(c.id)) continue;
        if (chain.includes(c)) continue;
        if (c.sourceId && chain.some(m => m.id === c.sourceId)) {
          chain.push(c);
          grew = true;
        }
      }
    }

    const dueDates = chain.map(m => m.dueDate).filter((d): d is string => !!d).sort();
    const anchorDate = root.dueDate || toLocalDateStr(root.createdAt ?? '') || dueDates[0];
    if (!anchorDate) continue;

    const sid = generateId();
    nextSeries.push({
      id: sid,
      text: root.text,
      category: root.category,
      priority: root.priority,
      frequency: root.recurrence,
      anchorDate,
      subtasksTemplate: root.subtasks && root.subtasks.length > 0
        ? root.subtasks.map(s => s.text)
        : undefined,
      memoIds: root.memoIds && root.memoIds.length > 0 ? [...root.memoIds] : undefined,
      kind: normalizeKind(root.kind),
      status: 'active',
      lastMaterializedDate: dueDates.length > 0 ? dueDates[dueDates.length - 1] : undefined,
      createdAt: new Date().toISOString(),
    });
    for (const m of chain) idToSeriesId.set(m.id, sid);
  }

  if (idToSeriesId.size === 0) return { todos, series, changed: false };

  const migratedTodos = todos.map(t => {
    const sid = idToSeriesId.get(t.id);
    if (!sid) return t;
    // 레거시 반복 필드는 걷어내고 seriesId로만 연결
    const rest = { ...t };
    delete rest.recurrence;
    delete rest.sourceId;
    delete rest.recurrenceGenerated;
    rest.seriesId = sid;
    return rest;
  });

  return { todos: migratedTodos, series: nextSeries, changed: true };
}

export function validateRecurrenceSeries(incoming: unknown): RecurrenceSeries[] | null {
  if (!Array.isArray(incoming)) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ok = incoming.every((o: any) =>
    o && typeof o.id === 'string' && typeof o.text === 'string' &&
    isRecurrenceFrequency(o.frequency) && isValidDateStr(o.anchorDate)
  );
  if (!ok) return null;
  if (new Set(incoming.map((o: { id: string }) => o.id)).size !== incoming.length) return null; // ID 중복은 몰래 줄이지 않고 거부
  // 날짜·시각은 없으면 옛 데이터로 보지만, 있는데 달력에 없는 값이면 회차가 조용히 안 만들어지므로 거부한다
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const datesOk = incoming.every((o: any) =>
    (o.endDate === undefined || isValidDateStr(o.endDate)) &&
    (o.lastMaterializedDate === undefined || isValidDateStr(o.lastMaterializedDate)) &&
    (o.createdAt === undefined || isValidTimestamp(o.createdAt))
  );
  if (!datesOk) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return incoming.map((o: any) => ({
    id: o.id,
    text: o.text,
    category: typeof o.category === 'string' ? o.category : DEFAULT_CATEGORY,
    priority: normalizePriority(o.priority),
    frequency: o.frequency,
    anchorDate: o.anchorDate,
    spanDays: normalizeSpan(o.spanDays),
    subtasksTemplate: Array.isArray(o.subtasksTemplate)
      ? o.subtasksTemplate.filter((s: unknown) => typeof s === 'string')
      : undefined,
    memoIds: Array.isArray(o.memoIds)
      ? o.memoIds.filter((m: unknown) => typeof m === 'string')
      : undefined,
    endDate: o.endDate,
    kind: normalizeKind(o.kind),
    status: o.status === 'ended' ? 'ended' : 'active',
    lastMaterializedDate: o.lastMaterializedDate,
    createdAt: o.createdAt ?? new Date().toISOString(),
  }));
}
