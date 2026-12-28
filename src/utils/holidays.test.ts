import { describe, it, expect } from 'vitest';
import { holidayName, hasHolidayData } from './holidays';
import { addDaysStr } from './date';

function daysOf(year: number): string[] {
  const days: string[] = [];
  for (let d = `${year}-01-01`; d <= `${year}-12-31`; d = addDaysStr(d, 1)) days.push(d);
  return days;
}

const isSunday = (date: string) => new Date(`${date}T00:00:00`).getDay() === 0;

describe('holidayName', () => {
  it.each([
    ['2026-12-25', '성탄절'],
    ['2027-02-06', '설날 연휴'],
    ['2027-02-07', '설날'],
    ['2027-02-09', '설날 대체공휴일'],
    ['2026-06-03', '전국동시지방선거일'],
    ['2025-01-27', '임시공휴일'],
    ['2025-05-05', '어린이날 · 부처님오신날'], // 두 공휴일이 겹친 날은 이름을 함께 적는다
  ])('%s → %s', (date, name) => {
    expect(holidayName(date)).toBe(name);
  });

  it('공휴일이 아닌 날은 이름이 없다', () => {
    expect(holidayName('2026-12-28')).toBeUndefined();
    expect(holidayName('2027-06-07')).toBeUndefined(); // 현충일(6.6)은 일요일과 겹쳐도 대체공휴일이 없다
  });

  it('노동절과 제헌절은 2026년부터 공휴일이다', () => {
    expect([holidayName('2025-05-01'), holidayName('2025-07-17')]).toEqual([undefined, undefined]);
    expect([holidayName('2026-05-01'), holidayName('2026-07-17')]).toEqual(['노동절', '제헌절']);
    expect([holidayName('2027-05-01'), holidayName('2027-07-17')]).toEqual(['노동절', '제헌절']);
  });

  // 월력요항에는 그해의 총 공휴일 수(일요일 포함, 겹친 날은 한 번)가 적혀 있다. 그 수와 맞춰 빠지거나 잘못 적은 날을 잡는다.
  it.each([
    [2024, 69], // 68일 + 국군의 날 임시공휴일
    [2025, 70], // 68일 + 임시공휴일(1.27) + 대통령 선거일
    [2026, 72], // 70일 + 발표 뒤에 공휴일이 된 노동절·제헌절
    [2027, 72],
  ])('%i년의 공휴일은 일요일을 더해 모두 %i일이다', (year, total) => {
    expect(daysOf(year).filter(date => isSunday(date) || holidayName(date))).toHaveLength(total);
  });

  it('자료가 없는 해는 날짜가 같은 공휴일도 알려 주지 않는다', () => {
    expect(holidayName('2099-01-01')).toBeUndefined();
  });
});

describe('hasHolidayData', () => {
  it('두 날짜가 모두 자료가 있는 해일 때만 참이다', () => {
    expect(hasHolidayData('2026-12-27', '2027-01-02')).toBe(true);
    expect(hasHolidayData('2023-12-31', '2024-01-06')).toBe(false);
    expect(hasHolidayData('2099-01-01', '2099-01-31')).toBe(false);
  });
});
