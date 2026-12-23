import type { FilterStatus, SortKey, DueScope } from '../types/todo';
import SegmentedControl, { SegmentButton } from './SegmentedControl';
import { RepeatIcon } from './icons';
import { cx } from '../utils/classNames';

interface Props {
  filterStatus: FilterStatus;
  setFilterStatus: (v: FilterStatus) => void;
  filterCategory: string;
  setFilterCategory: (v: string) => void;
  sortKey: SortKey;
  setSortKey: (v: SortKey) => void;
  query: string;
  setQuery: (v: string) => void;
  dueScope: DueScope;
  setDueScope: (v: DueScope) => void;
  recurrenceOnly: boolean;
  setRecurrenceOnly: (v: boolean) => void;
  categories: string[];
  activeCount: number;
  completedCount: number;
  onClearCompleted: () => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  hasTodos: boolean;
  hasSubtasks: boolean;
  allCollapsed: boolean;
  onCollapseAll: () => void;
  onExpandAll: () => void;
}

const STATUS_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'active', label: '진행 중' },
  { value: 'completed', label: '완료' },
];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default', label: '최신순' },
  { value: 'priority', label: '우선순위' },
  { value: 'dueDate', label: '마감일순' },
  { value: 'manual', label: '직접 정렬' },
];

const DUE_OPTIONS: { value: DueScope; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'today', label: '오늘 마감' },
  { value: 'week', label: '이번주 마감' },
  { value: 'overdue', label: '지연' },
];

export default function FilterBar({
  filterStatus,
  setFilterStatus,
  filterCategory,
  setFilterCategory,
  sortKey,
  setSortKey,
  query,
  setQuery,
  dueScope,
  setDueScope,
  recurrenceOnly,
  setRecurrenceOnly,
  categories,
  activeCount,
  completedCount,
  onClearCompleted,
  selectionMode,
  onToggleSelectionMode,
  hasTodos,
  hasSubtasks,
  allCollapsed,
  onCollapseAll,
  onExpandAll,
}: Props) {
  const statusOptions = STATUS_OPTIONS.map(option => option.value === 'active' && activeCount > 0
    ? { ...option, label: <>{option.label}<span className="segmented__count">{activeCount}</span></> }
    : option);

  return (
    <div className="filter-bar">
      <input className="filter-bar__search" type="search" placeholder="검색 (제목·프로젝트)"
        aria-label="할일 검색"
        value={query} onChange={e => setQuery(e.target.value)} />

      <SegmentedControl label="완료 상태" className="filter-bar__tabs" fill options={statusOptions} value={filterStatus} onChange={setFilterStatus} />

      <div className="filter-bar__right">
        <SegmentedControl label="마감 조건" fill options={DUE_OPTIONS} value={dueScope} onChange={setDueScope}>
          <SegmentButton active={recurrenceOnly} onClick={() => setRecurrenceOnly(!recurrenceOnly)}>
            <RepeatIcon className="ico-text" />반복만
          </SegmentButton>
        </SegmentedControl>
        <SegmentedControl label="정렬 기준" fill options={SORT_OPTIONS} value={sortKey} onChange={setSortKey} />
      </div>

      <div className="filter-bar__secondary">
        <div className="filter-bar__secondary-left">
          {categories.length > 1 && (
            <select
              className="filter-bar__category"
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              aria-label="프로젝트 필터"
            >
              <option value="all">전체 프로젝트</option>
              {categories.filter(c => c !== 'all').map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}

          {(hasTodos || selectionMode) && (
            <button
              className={cx('filter-bar__select-btn', selectionMode ? 'filter-bar__select-btn--active' : '')}
              type="button"
              onClick={onToggleSelectionMode}
            >
              {selectionMode ? '선택 취소' : '할일 선택'}
            </button>
          )}

          {hasTodos && hasSubtasks && (
            <button
              className={cx('filter-bar__collapse-btn', allCollapsed ? '' : 'filter-bar__collapse-btn--active')}
              type="button"
              onClick={allCollapsed ? onExpandAll : onCollapseAll}
            >
              {allCollapsed ? '전체 더보기' : '전체 접기'}
            </button>
          )}
        </div>

        {filterStatus === 'completed' && completedCount > 0 && (
          <button
            className="filter-bar__clear-btn"
            type="button"
            onClick={onClearCompleted}
          >
            완료 항목 삭제 ({completedCount})
          </button>
        )}
      </div>
    </div>
  );
}
