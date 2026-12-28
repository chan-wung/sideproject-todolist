import { useState, useRef } from 'react';
import { useDismiss } from '../hooks/useDismiss';
import { useKeepInViewport } from '../hooks/useKeepInViewport';
import { useCalendarMonth } from '../hooks/useCalendarMonth';
import { dateStr, formatFullDate, todayStr } from '../utils/date';
import { PickerTrigger, PickerHeader, PickerGrid } from './DatePickerParts';
import { cx } from '../utils/classNames';
import { weekendMod } from '../utils/calendarClass';

interface Props {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  'aria-labelledby'?: string;
  /** 이 칸 아래에 보이는 오류 문구(FieldError)의 id. 주면 오류 상태로 표시한다 */
  errorId?: string;
}

export default function DatePicker({ value, onChange, placeholder = '마감일 선택', className = '', 'aria-labelledby': ariaLabelledby, errorId }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 현재 달력에 표시할 연/월
  const { year, month, label, blankCount, dayCount, goPrev, goNext } = useCalendarMonth(value);

  useKeepInViewport(dropdownRef, isOpen);
  useDismiss(containerRef, isOpen, () => setIsOpen(false), { focusRef: triggerRef });

  function handleDayClick(day: number) {
    onChange(dateStr(year, month, day));
    setIsOpen(false);
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    onChange('');
    setIsOpen(false);
  }

  // 달력 그리드 생성
  const today = todayStr();
  const days = Array.from({ length: dayCount }).map((_, i) => {
    const day = i + 1;
    const str = dateStr(year, month, day);
    const isSelected = value === str;
    const isToday = today === str;
    
    return (
      <button
        key={day}
        type="button"
        className={cx(
          'date-picker__cell',
          'date-picker__cell--day',
          weekendMod('date-picker__cell', (blankCount + i) % 7),
          isToday ? 'date-picker__cell--today' : '',
          isSelected ? 'date-picker__cell--selected' : '',
        )}
        onClick={() => handleDayClick(day)}
        data-day={day}
        aria-label={formatFullDate(str)}
        aria-pressed={isSelected}
        aria-current={isToday ? 'date' : undefined}
      >
        {day}
      </button>
    );
  });

  return (
    <div className={`date-picker ${className}`} ref={containerRef}>
      <PickerTrigger
        block="date-picker"
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        value={value || <span className="date-picker__placeholder">{placeholder}</span>}
        hasValue={!!value}
        onClear={handleClear}
        buttonRef={triggerRef}
        aria-labelledby={ariaLabelledby}
        errorId={errorId}
      />

      {isOpen && (
        <div ref={dropdownRef} className="date-picker__dropdown" role="dialog" aria-label="날짜 선택">
          <PickerHeader block="date-picker" label={label} onPrev={goPrev} onNext={goNext} />

          <PickerGrid block="date-picker" blankCount={blankCount}>
            {days}
          </PickerGrid>
        </div>
      )}
    </div>
  );
}
