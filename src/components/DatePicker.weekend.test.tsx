// 날짜 선택기 달력의 주말 표시(일요일 빨강·토요일 파랑). 색 자체는 SCSS가 정하고 여기서는 붙는 클래스만 본다.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import DatePicker from './DatePicker';
import DateRangePicker from './DateRangePicker';

// 2026-11-01은 일요일이라 앞 빈칸이 없고, 12월은 화요일에 시작해 빈칸이 둘이다
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-04T10:00:00'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const pickers = [
  { block: 'date-picker', ui: <DatePicker value="" onChange={vi.fn()} /> },
  { block: 'date-range-picker', ui: <DateRangePicker startValue="" endValue="" onChange={vi.fn()} /> },
];

describe.each(pickers)('$block의 주말 표시', ({ block, ui }) => {
  function open() {
    const { container, getByLabelText } = render(ui);
    fireEvent.click(container.querySelector(`.${block}__input`) as HTMLElement);
    const weekend = (el: Element) => (el.classList.contains(`${block}__cell--sun`) ? '일' : '') + (el.classList.contains(`${block}__cell--sat`) ? '토' : '');
    return {
      heads: () => Array.from(container.querySelectorAll(`.${block}__cell--head`), weekend),
      days: () => Array.from(container.querySelectorAll(`.${block}__cell--day`), weekend),
      nextMonth: () => fireEvent.click(getByLabelText('다음 달')),
    };
  }

  // 그 달의 날짜마다 붙어야 할 표시
  const expected = (year: number, month: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({ 0: '일', 6: '토' })[new Date(year, month - 1, i + 1).getDay()] ?? '');

  it('요일 이름은 일요일과 토요일에만 붙는다', () => {
    expect(open().heads()).toEqual(['일', '', '', '', '', '', '토']);
  });

  it('날짜는 달이 바뀌어 첫 요일이 달라져도 실제 요일을 따라간다', () => {
    const picker = open();
    expect(picker.days()).toEqual(expected(2026, 11, 30));
    picker.nextMonth();
    expect(picker.days()).toEqual(expected(2026, 12, 31));
    picker.nextMonth();
    expect(picker.days()).toEqual(expected(2027, 1, 31));
  });
});
