import { useState } from 'react';
import { todayStr } from '../utils/date';
import { useDayChange } from './useDayChange';

// 오늘 날짜('YYYY-MM-DD'). 자정이 지나거나 탭으로 돌아오면 새로 읽는다.
export function useToday(): string {
  const [today, setToday] = useState(todayStr);
  useDayChange(() => setToday(todayStr()));
  return today;
}
