import { describe, it, expect } from 'vitest';
import { materializeDueOccurrences, registeredMessage, scheduleFrom, upcomingDates, validateRecurrenceSeries } from './recurrence';
import type { RecurrenceSeries, Todo } from '../types/todo';

// 반복 회차를 만드는 규칙. 업체·이름은 모두 가상의 값이다.
// 달력: 2026-12-28(월) … 2027-01-01(금, 신정) / 2027-01-04(월) / 2027-02-08(월)·09(화) 설날 연휴·대체공휴일 / 2027-03-01(월) 삼일절

function series(overrides: Partial<RecurrenceSeries> = {}): RecurrenceSeries {
  return {
    id: 's1', text: '주간 점검', category: '기본', priority: 'medium', frequency: 'weekly',
    anchorDate: '2027-01-04', status: 'active', createdAt: '2026-12-28T09:00:00', ...overrides,
  };
}

function leave(text: string, dueDate: string): Todo {
  return {
    id: `leave-${dueDate}`, text, kind: 'leave', dueDate,
    completed: false, priority: 'medium', category: '기본', createdAt: '2026-12-28T09:00:00',
  };
}

// 앱을 여는 날마다 회차를 만든 결과를 이어 붙인다 (useRecurrenceSeries가 하는 일)
function openOn(days: string[], start: RecurrenceSeries, todos: Todo[] = []) {
  let current = start;
  let list = todos;
  for (const today of days) {
    const { newTodos, nextSeries } = materializeDueOccurrences([current], list, today);
    current = nextSeries[0];
    list = [...list, ...newTodos];
  }
  const made = list.filter(t => t.seriesId === start.id);
  return {
    series: current,
    todos: list,
    dates: made.map(t => t.dueDate),
    periods: made.map(t => (t.startDate ? `${t.startDate}~${t.dueDate}` : t.dueDate)),
  };
}

describe('첫 회차', () => {
  it('기준일이 앞날이어도 바로 만들고, 그날이 와도 또 만들지 않는다', () => {
    const { series: made, dates } = openOn(['2026-12-28'], series());
    expect(dates).toEqual(['2027-01-04']);
    expect(made.lastMaterializedDate).toBe('2027-01-04');

    expect(openOn(['2026-12-28', '2026-12-29', '2027-01-04', '2027-01-05'], series()).dates).toEqual(['2027-01-04']);
    expect(openOn(['2026-12-28', '2027-01-11'], series()).dates).toEqual(['2027-01-04', '2027-01-11']);
  });

  it('미리 만든 첫 회차를 지우거나 완료해 목록에서 뺐으면 그날 되살아나지 않는다', () => {
    const { series: made } = openOn(['2026-12-28'], series());
    expect(openOn(['2027-01-04'], made).dates).toEqual([]);
    expect(openOn(['2027-01-04', '2027-01-11'], made).dates).toEqual(['2027-01-11']);
  });

  it('첫 회차보다 종료일이 앞서면 만들지 않고, 종료한 시리즈도 만들지 않는다', () => {
    expect(openOn(['2026-12-28'], series({ endDate: '2027-01-03' })).dates).toEqual([]);
    expect(openOn(['2026-12-28'], series({ status: 'ended' })).dates).toEqual([]);
  });

  it('이미 도래한 회차가 있으면 그것만 만들고 다음 회차를 앞당기지 않는다', () => {
    expect(openOn(['2026-12-28'], series({ anchorDate: '2026-12-28' })).dates).toEqual(['2026-12-28']);
    expect(openOn(['2026-12-28'], series({ anchorDate: '2026-12-21' })).dates).toEqual(['2026-12-21', '2026-12-28']);
  });

  it('바뀐 것이 없으면 시리즈를 그대로 돌려준다 (창을 오갈 때마다 저장하지 않게)', () => {
    const { series: made } = openOn(['2026-12-28'], series());
    const again = materializeDueOccurrences([made], [], '2026-12-29');
    expect(again.changed).toBe(false);
    expect(again.nextSeries[0]).toBe(made);
  });
});

describe('기간이 있는 반복', () => {
  const thisWeek = series({ anchorDate: '2027-01-01', spanDays: 4 }); // 12/28(월)~1/1(금)

  it('시작일이 되면 같은 길이의 기간으로 만든다', () => {
    expect(openOn(['2026-12-28'], thisWeek).periods).toEqual(['2026-12-28~2027-01-01']);
    expect(openOn(['2026-12-28', '2027-01-03'], thisWeek).periods).toEqual(['2026-12-28~2027-01-01']);
    expect(openOn(['2026-12-28', '2027-01-03', '2027-01-04', '2027-01-05'], thisWeek).periods)
      .toEqual(['2026-12-28~2027-01-01', '2027-01-04~2027-01-08']);
  });

  it('아직 시작하지 않은 기간이어도 첫 회차는 바로 만든다', () => {
    const nextWeek = series({ anchorDate: '2027-01-08', spanDays: 4 });
    expect(openOn(['2026-12-28'], nextWeek).periods).toEqual(['2027-01-04~2027-01-08']);
    expect(openOn(['2026-12-28', '2027-01-04', '2027-01-11'], nextWeek).periods)
      .toEqual(['2027-01-04~2027-01-08', '2027-01-11~2027-01-15']);
  });

  it('종료일보다 늦게 끝나는 회차는 만들지 않는다', () => {
    expect(openOn(['2026-12-28', '2027-01-04'], { ...thisWeek, endDate: '2027-01-07' }).periods).toEqual(['2026-12-28~2027-01-01']);
    expect(openOn(['2026-12-28', '2027-01-04'], { ...thisWeek, endDate: '2027-01-08' }).periods)
      .toEqual(['2026-12-28~2027-01-01', '2027-01-04~2027-01-08']);
  });

  it('하루짜리로만 반복하는 주기는 기간을 쓰지 않는다 (매주를 매일로 고친 경우)', () => {
    expect(openOn(['2026-12-28'], { ...thisWeek, frequency: 'daily', anchorDate: '2026-12-28' }).periods).toEqual(['2026-12-28']);
    expect(openOn(['2026-12-28'], { ...thisWeek, frequency: 'weeklyFirstWorkday', anchorDate: '2026-12-28' }).periods).toEqual(['2026-12-28']);
  });
});

describe('매주 첫 근무일', () => {
  const weekStart = (monday: string, lastSunday: string) =>
    series({ frequency: 'weeklyFirstWorkday', anchorDate: monday, lastMaterializedDate: lastSunday });
  const january = weekStart('2026-12-28', '2027-01-03'); // 1/4 주를 아직 만들지 않은 상태

  it('보통은 월요일이고, 월요일이 공휴일이면 그다음 평일이다', () => {
    expect(upcomingDates(weekStart('2027-02-01', '2027-01-31'), '2027-01-31', 5))
      .toEqual(['2027-02-01', '2027-02-10', '2027-02-15', '2027-02-22', '2027-03-02']);
  });

  it('쉬는 월요일에는 만들지 않고, 첫 근무일이 되면 그 주에 한 번만 만든다', () => {
    const february = weekStart('2026-12-28', '2027-02-07');
    expect(openOn(['2027-02-08', '2027-02-09'], february).dates).toEqual([]);
    expect(openOn(['2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-14'], february).dates).toEqual(['2027-02-10']);
    expect(openOn(['2027-02-10', '2027-02-15'], february).dates).toEqual(['2027-02-10', '2027-02-15']);
  });

  it('하루 연차·병가는 쉬는 날로, 반차·시간 연차는 일하는 날로 본다', () => {
    const madeWith = (text: string) => openOn(['2027-01-04', '2027-01-05'], january, [leave(text, '2027-01-04')]).dates;
    for (const dayOff of ['연차', '연차 (개인 사정)', '병가']) expect(madeWith(dayOff), dayOff).toEqual(['2027-01-05']);
    for (const working of ['오전 반차', '오후 반차 (병원)', '연차 09:00~11:00']) expect(madeWith(working), working).toEqual(['2027-01-04']);
  });

  it('만든 뒤에 그날을 연차로 넣어도 같은 주에 또 만들지 않는다', () => {
    const made = openOn(['2027-01-04'], january);
    const withLeave = [...made.todos, leave('연차', '2027-01-04')];
    expect(openOn(['2027-01-05', '2027-01-08'], made.series, withLeave).dates).toEqual(['2027-01-04']);
  });

  it('쉬려던 날의 연차를 나중에 지워도 그 주 회차가 빠지지 않는다', () => {
    const monday = leave('연차', '2027-01-04');
    const off = openOn(['2027-01-04', '2027-01-05'], january, [monday, leave('연차', '2027-01-05')]);
    expect(off.dates).toEqual([]);
    expect(openOn(['2027-01-06'], off.series, [monday]).dates).toEqual(['2027-01-05']);
  });

  it('한 주를 모두 쉬면 그 주는 건너뛴다', () => {
    const week = ['04', '05', '06', '07', '08'].map(d => leave('연차', `2027-01-${d}`));
    expect(openOn(['2027-01-04', '2027-01-08', '2027-01-10', '2027-01-11'], january, week).dates).toEqual(['2027-01-11']);
  });

  it('오래 열지 않았으면 놓친 주마다 하나씩 만든다', () => {
    expect(openOn(['2027-02-17'], weekStart('2026-12-28', '2027-01-31')).dates).toEqual(['2027-02-01', '2027-02-10', '2027-02-15']);
  });

  it('주중에 등록하면 이미 지난 첫 근무일은 만들지 않고 다음 주 것을 바로 만든다', () => {
    const wednesday = series({ frequency: 'weeklyFirstWorkday', anchorDate: '2026-12-30' });
    expect(openOn(['2026-12-30'], wednesday).dates).toEqual(['2027-01-04']);
    expect(openOn(['2026-12-30', '2027-01-04', '2027-01-05', '2027-01-11'], wednesday).dates).toEqual(['2027-01-04', '2027-01-11']);
  });

  it('공휴일 자료가 없는 해에는 평일이면 근무일로 본다', () => {
    expect(upcomingDates(weekStart('2028-12-25', '2028-12-31'), '2028-12-31', 1)).toEqual(['2029-01-01']); // 월요일인 신정
  });
});

describe('upcomingDates (다음 예정)', () => {
  it('오늘까지의 회차와 미리 만들어 둔 회차를 빼고 그다음부터 센다', () => {
    expect(upcomingDates(series({ anchorDate: '2026-12-28', lastMaterializedDate: '2026-12-28' }), '2026-12-28', 3))
      .toEqual(['2027-01-04', '2027-01-11', '2027-01-18']);
    expect(upcomingDates(series({ lastMaterializedDate: '2027-01-04' }), '2026-12-28', 2)).toEqual(['2027-01-11', '2027-01-18']);
  });

  it('매월 반복은 말일을 맞추고, 종료일 뒤로는 넣지 않는다', () => {
    const monthly = series({ frequency: 'monthly', anchorDate: '2026-12-31', lastMaterializedDate: '2026-12-31' });
    expect(upcomingDates(monthly, '2026-12-31', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
    expect(upcomingDates({ ...monthly, endDate: '2027-02-28' }, '2026-12-31', 3)).toEqual(['2027-01-31', '2027-02-28']);
  });

  it('기준일이 먼 앞날이면 기준일부터 센다', () => {
    expect(upcomingDates(series({ anchorDate: '2028-03-06' }), '2026-12-28', 2)).toEqual(['2028-03-06', '2028-03-13']);
  });

  it('기간이 있으면 이미 시작한 회차는 빼고 마감일로 센다', () => {
    expect(upcomingDates(series({ anchorDate: '2027-01-01', spanDays: 4 }), '2026-12-28', 2)).toEqual(['2027-01-08', '2027-01-15']);
  });

  it('등록해 둔 하루 연차를 피해 간다', () => {
    const daysOff = new Set(['2027-01-04']);
    const first = series({ frequency: 'weeklyFirstWorkday', anchorDate: '2026-12-28', lastMaterializedDate: '2027-01-03' });
    expect(upcomingDates(first, '2026-12-28', 2, daysOff)).toEqual(['2027-01-05', '2027-01-11']);
  });
});

describe('scheduleFrom (고른 기간 → 반복 규칙)', () => {
  it.each([
    ['weekly', '2026-12-28', '2027-01-01', { anchorDate: '2027-01-01', spanDays: 4 }],
    ['weekly', '2026-12-28', '2027-01-10', { anchorDate: '2027-01-10', spanDays: 13 }],
    ['monthly', '2027-01-04', '2027-01-06', { anchorDate: '2027-01-06', spanDays: 2 }],
    ['weeklyFirstWorkday', '2026-12-28', '2027-01-01', { anchorDate: '2026-12-28' }],
    ['weekly', '', '2027-01-04', { anchorDate: '2027-01-04' }],
    ['weekly', '', '', { anchorDate: '2026-12-28' }],
  ] as const)('%s, %s~%s', (frequency, startDate, dueDate, expected) => {
    expect(scheduleFrom(frequency, startDate, dueDate, '2026-12-28')).toEqual(expected);
  });

  // 1년 기간에 매주를 걸었을 때 1년짜리 할 일이 매주 하나씩 겹쳐 쌓이면 안 된다
  it.each([
    ['weekly', '2027-01-04', '2027-12-31', '2027-01-04'],
    ['weekly', '2026-12-28', '2027-01-11', '2026-12-28'], // 월요일이 세 번
    ['monthly', '2027-01-25', '2027-12-31', '2027-01-25'],
    ['weeklyFirstWorkday', '2027-01-01', '2027-12-31', '2027-01-04'], // 1/1(금)이 든 주의 첫 근무일은 지났다
    ['daily', '2026-12-28', '2026-12-29', '2026-12-28'],
  ] as const)('기간 안에 여러 번 돌아오면 그 기간 동안만 하루짜리로 되풀이한다: %s, %s~%s', (frequency, startDate, dueDate, anchorDate) => {
    expect(scheduleFrom(frequency, startDate, dueDate, '2026-12-28')).toEqual({ anchorDate, endDate: dueDate });
  });

  it('이미 시작한 긴 기간이면 지나간 회차는 빼고, 시작일의 요일을 지킨다', () => {
    // 1/5(월)에 시작, 오늘은 12/30(수)
    expect(scheduleFrom('weekly', '2026-01-05', '2027-06-30', '2026-12-30')).toEqual({ anchorDate: '2027-01-04', endDate: '2027-06-30' });
  });
});

describe('등록 안내', () => {
  const message = (over: Partial<RecurrenceSeries>) => registeredMessage(series({ anchorDate: '2026-12-28', lastMaterializedDate: '2026-12-28', ...over }), [], '2026-12-28');

  it('다음 회차가 언제 생기는지 알리고, 기간이 있으면 시작일로 알린다', () => {
    expect(message({})).toBe('매주 반복으로 등록했습니다. 다음 회차는 1월 4일 (월)에 저절로 생깁니다.');
    expect(message({ anchorDate: '2027-01-01', spanDays: 4 })).toContain('다음 회차는 1월 4일 (월)에');
  });

  it('끝나는 날이 있으면 언제까지인지 함께 알리고, 남은 회차가 없으면 다음 회차는 적지 않는다', () => {
    expect(message({ endDate: '2027-12-31' })).toBe('2027.12.31까지 매주 반복으로 등록했습니다. 다음 회차는 1월 4일 (월)에 저절로 생깁니다.');
    expect(message({ endDate: '2027-01-01' })).toBe('2027.01.01까지 매주 반복으로 등록했습니다.');
  });
});

describe('저장된 시리즈 읽기', () => {
  const read = (over: Record<string, unknown>) => validateRecurrenceSeries([{ ...series(), ...over }])?.[0];

  it('기간 길이와 새 주기를 그대로 읽는다', () => {
    expect(read({ spanDays: 4 })?.spanDays).toBe(4);
    expect(read({ frequency: 'weeklyFirstWorkday' })?.frequency).toBe('weeklyFirstWorkday');
  });

  it('쓸 수 없는 기간 길이는 버리고 하루짜리로 본다', () => {
    for (const spanDays of [0, -1, 1.5, 366, 1e9, '4', null]) expect(read({ spanDays })?.spanDays, String(spanDays)).toBeUndefined();
  });
});
