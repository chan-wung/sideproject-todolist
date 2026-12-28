const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function parseLocalDate(dateStr: string): Date {
  if (dateStr.includes('T')) {
    return new Date(dateStr);
  }
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    return new Date(y, m, d);
  }
  return new Date(dateStr);
}

// 'YYYY-MM-DD' 모양이면서 달력에 실제로 있는 날짜인지 (2026-02-30, 0000-invalid 같은 값은 false)
export function isValidDateStr(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

// 날짜·시각 문자열(ISO 등)이 실제로 읽히는 시각인지
export function isValidTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value));
}

export function isOverdue(dueDate?: string): boolean {
  if (!dueDate) return false;
  return parseLocalDate(dueDate) < new Date(new Date().toDateString());
}
export function isToday(dueDate?: string): boolean {
  if (!dueDate) return false;
  return parseLocalDate(dueDate).toDateString() === new Date().toDateString();
}
// 마감일이 이번 주(월요일~일요일, 주간보고·대시보드와 같은 기준)에 드는지. 이번 주에 이미 지난 날도 포함한다.
export function isThisWeek(dueDate?: string): boolean {
  if (!dueDate) return false;
  const day = toLocalDateStr(dueDate);
  const weekStart = startOfWeek(todayStr());
  return day >= weekStart && day <= endOfWeek(weekStart);
}
export function formatDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

// from에서 to까지 며칠 뒤인지 (to가 앞서면 음수). 날짜 문자열 'YYYY-MM-DD' 기준이라 시간대·서머타임에 흔들리지 않는다.
export function diffDays(from: string, to: string): number {
  return Math.round((parseLocalDate(to).getTime() - parseLocalDate(from).getTime()) / MS_PER_DAY);
}

// 스크린리더용 전체 날짜 이름: '2026년 11월 6일 금요일'
export function formatFullDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;
}

// '2026-11-04' → '11월 4일 (수)'
export function formatMonthDayWeekday(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

// 주간보고 날짜 표기: 0을 붙이지 않는다 (예: 2026.11.2)
export function formatReportDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}

// 연도를 뺀 짧은 표기: '2026-11-02' → '11.2'
export function formatMonthDot(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

// from부터 to까지(양 끝 포함) 안의 날짜인지. 날짜가 없으면 아니다
export function isInRange(date: string | undefined, from: string, to: string): boolean {
  return !!date && date >= from && date <= to;
}

// '2026.12.28 ~ 2027.01.01'. 시작일이 없으면 하루만 적는다
export function formatDateRange(startDate: string | undefined, dueDate: string): string {
  return startDate ? `${formatDate(startDate)} ~ ${formatDate(dueDate)}` : formatDate(dueDate);
}

export function formatTime(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatYmd(y: number, m1: number, d: number): string {
  return `${y}-${String(m1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// 연·월(month0: 0=1월)·일을 'YYYY-MM-DD'로 (달력 칸의 날짜 문자열)
export function dateStr(year: number, month0: number, day: number): string {
  return formatYmd(year, month0 + 1, day);
}

export function todayStr(): string {
  const d = new Date();
  return formatYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// 날짜·시각 문자열(UTC 'Z' 포함)을 로컬 기준 날짜(YYYY-MM-DD)로 바꾼다. 해석할 수 없으면 ''.
export function toLocalDateStr(value: string): string {
  const d = parseLocalDate(value);
  if (Number.isNaN(d.getTime())) return '';
  return formatYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// 그 날이 속한 주의 월요일 (일요일은 그 주의 마지막 날이다)
export function startOfWeek(value: string): string {
  const d = parseLocalDate(value);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // 월=0 … 일=6
  return formatYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// 주의 시작(월요일)에서 그 주의 일요일
export function endOfWeek(weekStart: string): string {
  return addDaysStr(weekStart, 6);
}

// 주 라벨: 월요일이 속한 달의 N번째 월요일 → 'N주' (예: 2026-11-02 → '11월 1주', 2026-10-26 → '10월 4주')
export function weekOfMonthLabel(weekStart: string): string {
  const d = parseLocalDate(weekStart);
  return `${d.getMonth() + 1}월 ${Math.ceil(d.getDate() / 7)}주`;
}

// 기간 칸에서 고른 두 날짜를 할 일에 저장할 모양으로 바꾼다.
// - 하나만 골랐거나 같은 날이면 마감일 하루짜리(dueDate만).
// - 서로 다르면 앞선 날이 startDate, 뒤선 날이 dueDate. 순서가 뒤집혀 들어와도 바로잡는다.
export function normalizeRange(start: string, end: string): { startDate?: string; dueDate?: string } {
  if (!start && !end) return {};
  if (!start || !end || start === end) return { dueDate: end || start };
  return start < end ? { startDate: start, dueDate: end } : { startDate: end, dueDate: start };
}

// 해당 연·월(month0: 0=1월)의 마지막 날짜(28~31)
export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

// dateStr에 n일을 더한 날짜 문자열. n은 음수 가능.
export function addDaysStr(dateStr: string, n: number): string {
  const base = parseLocalDate(dateStr);
  base.setDate(base.getDate() + n);
  return formatYmd(base.getFullYear(), base.getMonth() + 1, base.getDate());
}

// dateStr에 n개월을 더하되, 대상 월에 그 날짜가 없으면 말일로 맞춘다.
// (예: 2026-01-31 +1개월 → 2026-02-28, 다음 달로 넘치지 않음)
export function addMonthsClamped(dateStr: string, n: number): string {
  const parts = dateStr.split('-');
  const y = parseInt(parts[0], 10);
  const m0 = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const total = y * 12 + m0 + n;
  const ny = Math.floor(total / 12);
  const nm0 = ((total % 12) + 12) % 12;
  const nd = Math.min(d, daysInMonth(ny, nm0));
  return formatYmd(ny, nm0 + 1, nd);
}

// anchorDate를 기준으로 n번째 회차 날짜(n=0이면 anchorDate 자신).
export function nthOccurrence(anchorDate: string, frequency: 'daily' | 'weekly' | 'monthly', n: number): string {
  if (frequency === 'daily') return addDaysStr(anchorDate, n);
  if (frequency === 'weekly') return addDaysStr(anchorDate, n * 7);
  return addMonthsClamped(anchorDate, n);
}

// n번째 회차부터 대략적으로 탐색을 시작할 인덱스 추정치 (넉넉하게 이전으로 잡아 while 루프가 채워 나감).
function estimateStartIndex(anchorDate: string, frequency: 'daily' | 'weekly' | 'monthly', fromDate: string): number {
  if (fromDate <= anchorDate) return 0;
  const a = parseLocalDate(anchorDate);
  const f = parseLocalDate(fromDate);
  const dayDiff = Math.floor((f.getTime() - a.getTime()) / MS_PER_DAY);
  if (frequency === 'daily') return Math.max(0, dayDiff - 1);
  if (frequency === 'weekly') return Math.max(0, Math.floor(dayDiff / 7) - 1);
  const monthDiff = (f.getFullYear() - a.getFullYear()) * 12 + (f.getMonth() - a.getMonth());
  return Math.max(0, monthDiff - 1);
}

// [fromDate, toDate] 범위에 드는 회차 날짜 목록 (오름차순). anchorDate 이전은 포함하지 않음.
export function occurrencesInRange(
  anchorDate: string,
  frequency: 'daily' | 'weekly' | 'monthly',
  fromDate: string,
  toDate: string,
  maxCount = 500
): string[] {
  const result: string[] = [];
  if (toDate < anchorDate || toDate < fromDate) return result;
  let n = estimateStartIndex(anchorDate, frequency, fromDate);
  // 추정치가 너무 앞서 있을 수 있으니 fromDate 위로 올라올 때까지 전진
  while (result.length < maxCount) {
    const d = nthOccurrence(anchorDate, frequency, n);
    if (d > toDate) break;
    if (d >= fromDate && d >= anchorDate) result.push(d);
    n++;
  }
  return result;
}

// 미리보기용: fromDate 이후로 다가오는 회차 count개.
export function upcomingOccurrences(
  anchorDate: string,
  frequency: 'daily' | 'weekly' | 'monthly',
  fromDate: string,
  count: number,
  endDate?: string
): string[] {
  const result: string[] = [];
  let n = estimateStartIndex(anchorDate, frequency, fromDate);
  let guard = 0;
  while (result.length < count && guard < 5000) {
    guard++;
    const d = nthOccurrence(anchorDate, frequency, n);
    n++;
    if (d < fromDate || d < anchorDate) continue;
    if (endDate && d > endDate) break;
    result.push(d);
  }
  return result;
}

export interface YearProgress {
  year: number;
  daysLeft: number;
  percent: number;
  totalDays: number;
}

// 올해 남은 날(오늘 제외, 12/31이면 0)과 경과율(0~100, 정수 내림)
export function yearProgress(now: Date = new Date()): YearProgress {
  const year = now.getFullYear();
  const today = new Date(year, now.getMonth(), now.getDate());
  const start = new Date(year, 0, 1);
  const nextStart = new Date(year + 1, 0, 1);
  const totalDays = Math.round((nextStart.getTime() - start.getTime()) / MS_PER_DAY);
  const passed = Math.round((today.getTime() - start.getTime()) / MS_PER_DAY) + 1;
  return {
    year,
    daysLeft: totalDays - passed,
    percent: Math.floor((passed / totalDays) * 100),
    totalDays,
  };
}
