import { useMemo, useRef, useState } from 'react';
import type { Todo, CompletionLogEntry } from '../types/todo';
import { useDayChange } from '../hooks/useDayChange';
import { usePersistentState } from '../hooks/usePersistentState';
import EmptyState from '../components/EmptyState';
import PeriodNav from '../components/PeriodNav';
import PageHead from '../components/PageHead';
import { formatReportDate, startOfWeek, todayStr } from '../utils/date';
import { buildWeeklyReport, mergeMissingBlocks, missingReportBlocks, shiftWeek } from '../utils/weeklyReport';

interface Props {
  todos: Todo[];
  completionLog: CompletionLogEntry[];
  onCopy: (text: string, successMessage: string) => Promise<boolean>;
  drafts: Record<string, string>;
  onSaveDraft: (weekStart: string, text: string, generatedText: string) => void;
  onResetDraft: (weekStart: string) => void;
  onMarkCopied: (weekStart: string) => void;
  hasUnreportedLastWeek: boolean;
}

// '2026.11.2' → '11.2'
const monthDay = (dateStr: string) => formatReportDate(dateStr).slice(5);

// 한 주(월~일)에 완료한 일을 주간보고 양식으로 모아 보여 주고, 엑셀 한 칸에 붙여넣을 수 있게 복사한다.
export default function WeeklyReportPage({ todos, completionLog, onCopy, drafts, onSaveDraft, onResetDraft, onMarkCopied, hasUnreportedLastWeek }: Props) {
  const [today, setToday] = useState(todayStr);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(todayStr()));
  // 하위 항목(제목 아래 '- 내용')을 보고서에 함께 넣을지. 고른 값은 기억한다.
  const [includeSubtasks, setIncludeSubtasks] = usePersistentState<boolean>('todolist-pref-report-subtasks', true);

  // 자정이 지나거나 탭으로 돌아오면 '이번 주' 판단을 새로 한다.
  useDayChange(() => setToday(todayStr()));

  const report = useMemo(
    () => buildWeeklyReport({ weekStart, todos, completionLog, includeSubtasks }),
    [weekStart, todos, completionLog, includeSubtasks],
  );

  const currentWeekStart = startOfWeek(today);
  const edited = drafts[weekStart] ?? null;
  const text = edited ?? report.text;
  const isBlank = text.trim() === '';

  // 직접 고친 글에는 그 뒤에 완료한 항목이 자동으로 들어가지 않는다. 제목 줄이 없는 덩어리를 찾아 알려 준다.
  const missing = useMemo(
    () => (edited === null ? null : missingReportBlocks(report, edited)),
    [report, edited],
  );
  const missingBlocks = missing ? [...missing.dateLines, ...missing.projectLines] : [];
  const year = weekStart.slice(0, 4);

  // 복사가 성공한 뒤에만, 복사를 누른 그 주를 보고 완료로 기록한다. 복사하는 동안 다시 누르거나 주를 옮겨도 영향 없다.
  const [copying, setCopying] = useState(false);
  const copyingRef = useRef(false);
  async function handleCopy() {
    if (copyingRef.current) return;
    copyingRef.current = true;
    setCopying(true);
    const target = weekStart;
    try {
      const ok = await onCopy(text, '주간보고를 클립보드에 복사했습니다.');
      if (ok) onMarkCopied(target);
    } catch {
      // 실패 안내는 onCopy가 이미 보여 준다. 미보고 상태는 그대로 둔다.
    } finally {
      copyingRef.current = false;
      setCopying(false);
    }
  }

  function moveWeek(weeks: number) {
    setWeekStart(prev => shiftWeek(prev, weeks));
  }

  function goThisWeek() {
    setWeekStart(currentWeekStart);
  }

  return (
    <main className="weekly-report">
      <PageHead title="주간보고" />

      <div className="weekly-report__box">
        <div className="weekly-report__wrap">
          <PeriodNav
            title={`${year}년 ${report.label}`}
            sub={`${monthDay(report.weekStart)} ~ ${monthDay(report.weekEnd)}`}
            prevLabel="지난주"
            nextLabel="다음주"
            todayLabel="이번 주"
            onPrev={() => moveWeek(-1)}
            onNext={() => moveWeek(1)}
            onToday={goThisWeek}
            todayDisabled={weekStart === currentWeekStart}
          />

          {hasUnreportedLastWeek && (
            <aside className="weekly-report__reminder" role="status">
              지난주 보고할 내용이 아직 복사되지 않았습니다. 지난주로 이동해 내용을 확인하고 텍스트 복사를 눌러 주세요.
            </aside>
          )}

          {missing && edited !== null && missingBlocks.length > 0 && (
            <aside className="weekly-report__missing" role="status">
              <p className="weekly-report__missing-txt">
                직접 고친 글에 없는 완료 항목이 {missingBlocks.length}개 있습니다.
              </p>
              <ul className="weekly-report__missing-list">
                {missingBlocks.map(block => (
                  <li key={block} className="weekly-report__missing-item">{block.split('\n')[0]}</li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn--outline-gray weekly-report__missing-btn"
                onClick={() => onSaveDraft(weekStart, mergeMissingBlocks(edited, missing), report.text)}
              >
                빠진 항목 넣기
              </button>
            </aside>
          )}

          {report.isEmpty && edited === null && (
            <EmptyState inline>
              이 주에 완료한 일이 없습니다. 할 일을 완료하거나, 매주 하는 일은 종류를 “정기 업무”로, 연차는 “연차·휴가”로 등록해 보세요.
            </EmptyState>
          )}

          <div className="weekly-report__tools">
            <label className="form-chk form-chk--checkbox">
              <input
                type="checkbox"
                checked={includeSubtasks}
                onChange={e => setIncludeSubtasks(e.target.checked)}
                disabled={edited !== null}
              />
              <span className="form-chk__text">하위 항목 포함</span>
            </label>
            {edited !== null && (
              <span className="weekly-report__tools-hint">직접 고친 내용이 있어 바꿀 수 없습니다. 먼저 되돌려 주세요.</span>
            )}
          </div>

          <div className="weekly-report__field">
            <label className="screen-out" htmlFor="weekly-report-text">주간보고 내용</label>
            <textarea
              id="weekly-report-text"
              className="weekly-report__textarea"
              value={text}
              onChange={e => onSaveDraft(weekStart, e.target.value, report.text)}
              rows={12}
              spellCheck={false}
            />
          </div>

          <div className="weekly-report__actions">
            <button
              type="button"
              className="btn btn--main"
              onClick={handleCopy}
              disabled={isBlank || copying}
            >
              텍스트 복사
            </button>
            {edited !== null && (
              <button type="button" className="btn btn--outline-gray" onClick={() => onResetDraft(weekStart)} aria-label="이 주의 수동 편집 내용 초기화">
                초기화
              </button>
            )}
          </div>

          <p className="weekly-report__hint">
            엑셀에는 칸을 더블클릭해 편집 상태로 만든 뒤 붙여넣으면 한 칸에 여러 줄로 들어갑니다. 칸을 선택만 하고 붙여넣으면 줄마다 다른 칸으로 나뉠 수 있습니다.
          </p>
        </div>
      </div>
    </main>
  );
}
