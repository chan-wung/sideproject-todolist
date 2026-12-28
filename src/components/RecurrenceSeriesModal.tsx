import { useEffect, useId, useRef, useState } from 'react';
import { fieldErrorProps, useFieldErrors } from '../hooks/useFieldErrors';
import { useModalDialog } from '../hooks/useModalDialog';
import { DEFAULT_CATEGORY, PRIORITY_LABEL, PRIORITY_OPTIONS, FREQUENCY_LABEL, FREQUENCY_OPTIONS, KIND_LABEL, KIND_OPTIONS } from '../constants/labels';
import type { Todo, RecurrenceSeries, RecurrenceFrequency, TodoKind } from '../types/todo';
import { normalizeKind, kindAllowsRecurrence } from '../utils/kind';
import { dayOffDates, isPastEnd, occurrenceStart, upcomingDates } from '../utils/recurrence';
import { formatDate, formatDateRange, todayStr } from '../utils/date';
import Badge, { KindBadge, PriorityBadge } from './Badge';
import ConfirmModal from './ConfirmModal';
import DatePicker from './DatePicker';
import EmptyState from './EmptyState';
import FieldError from './FieldError';
import { RepeatIcon } from './icons';
import { cx } from '../utils/classNames';

interface SeriesInput {
  text: string;
  category: string;
  priority: Todo['priority'];
  frequency: RecurrenceFrequency;
  anchorDate: string;
  endDate?: string;
  kind: TodoKind;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  seriesList: RecurrenceSeries[];
  todos: Todo[];
  categories: string[];
  onAdd: (input: SeriesInput) => void;
  onUpdate: (id: string, updates: Partial<Pick<RecurrenceSeries, 'text' | 'category' | 'priority' | 'frequency' | 'anchorDate' | 'endDate' | 'kind'>>) => void;
  onEnd: (id: string) => void;
  onResume: (id: string) => void;
  onDelete: (id: string) => void;
}

const CAT_DATALIST_ID = 'recurrence-cat-options';

const EMPTY_ADD: SeriesInput = {
  text: '',
  category: '',
  priority: 'medium',
  frequency: 'monthly',
  anchorDate: '',
  kind: 'task',
};

// 추가·저장에 꼭 필요한데 비어 있는 칸과 그 안내 문구
function missingFields(form: SeriesInput) {
  return {
    text: form.text.trim() ? undefined : '반복할 할 일 내용을 입력해 주세요.',
    anchorDate: form.anchorDate ? undefined : '기준일을 선택해 주세요.',
  };
}

// 반복 시리즈 추가 폼과 인라인 편집 폼이 공유하는 입력 필드 묶음 (주기/기준일/우선순위/프로젝트, 선택적으로 종료일).
function SeriesFields({ value, onChange, showEndDate, anchorError }: {
  value: SeriesInput;
  onChange: (patch: Partial<SeriesInput>) => void;
  showEndDate?: boolean;
  anchorError?: string;
}) {
  const anchorId = useId();
  const endId = useId();
  // 반복할 수 없는 종류(연차·휴가)는 고르지 못하게 한다 (이미 그 종류로 저장된 옛 시리즈만 예외로 보여 준다).
  const kindOptions = KIND_OPTIONS.filter(k => kindAllowsRecurrence(k) || k === value.kind);

  return (
    <>
      <label className="recurrence-modal__field">
        <span className="recurrence-modal__field-label">종류</span>
        <select
          className="recurrence-modal__select"
          value={value.kind}
          onChange={e => onChange({ kind: e.target.value as TodoKind })}
        >
          {kindOptions.map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
      </label>
      <label className="recurrence-modal__field">
        <span className="recurrence-modal__field-label">주기</span>
        <select
          className="recurrence-modal__select"
          value={value.frequency}
          onChange={e => onChange({ frequency: e.target.value as RecurrenceFrequency })}
        >
          {FREQUENCY_OPTIONS.map(f => <option key={f} value={f}>{FREQUENCY_LABEL[f]}</option>)}
        </select>
      </label>
      <div className="recurrence-modal__field recurrence-modal__field--date">
        <span className="recurrence-modal__field-label" id={anchorId}>기준일</span>
        <DatePicker
          value={value.anchorDate}
          onChange={v => onChange({ anchorDate: v })}
          placeholder="기준일 선택"
          aria-labelledby={anchorId}
          errorId={anchorError ? `${anchorId}-error` : undefined}
        />
        <FieldError id={anchorId} text={anchorError} />
      </div>
      <label className="recurrence-modal__field">
        <span className="recurrence-modal__field-label">우선순위</span>
        <select
          className="recurrence-modal__select"
          value={value.priority}
          onChange={e => onChange({ priority: e.target.value as Todo['priority'] })}
        >
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
        </select>
      </label>
      <label className="recurrence-modal__field">
        <span className="recurrence-modal__field-label">프로젝트</span>
        <input
          type="text"
          className="recurrence-modal__input"
          placeholder="예: 업무"
          value={value.category}
          onChange={e => onChange({ category: e.target.value })}
          list={CAT_DATALIST_ID}
          autoComplete="off"
        />
      </label>
      {showEndDate && (
        <div className="recurrence-modal__field recurrence-modal__field--date">
          <span className="recurrence-modal__field-label" id={endId}>종료일 (선택)</span>
          <DatePicker value={value.endDate ?? ''} onChange={v => onChange({ endDate: v })} placeholder="종료일 선택" aria-labelledby={endId} />
        </div>
      )}
    </>
  );
}

export default function RecurrenceSeriesModal({ isOpen, onClose, seriesList, todos, categories, onAdd, onUpdate, onEnd, onResume, onDelete }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const addTextId = useId();
  const editTextId = useId();
  const [addForm, setAddForm] = useState<SeriesInput>(EMPTY_ADD);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<SeriesInput>(EMPTY_ADD);
  const [confirm, setConfirm] = useState<{ type: 'end' | 'delete' | 'resume'; series: RecurrenceSeries } | null>(null);

  const { ref: addRef, errors: addErrors, show: showAddErrors, clear: clearAddErrors } = useFieldErrors<'text' | 'anchorDate'>();
  const { ref: editRef, errors: editErrors, show: showEditErrors, clear: clearEditErrors } = useFieldErrors<'text' | 'anchorDate', HTMLDivElement>();

  const handleBackdropClick = useModalDialog(dialogRef, isOpen, onClose);

  // 닫힐 때 입력 중이던 폼 상태를 초기화한다.
  useEffect(() => {
    if (!isOpen) {
      setEditingId(null);
      setAddForm(EMPTY_ADD);
      clearAddErrors();
    }
  }, [isOpen, clearAddErrors]);

  if (!isOpen) return null;

  const today = todayStr();
  const daysOff = dayOffDates(todos);

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (showAddErrors(missingFields(addForm))) return;
    onAdd(addForm);
    setAddForm(EMPTY_ADD);
  }

  function startEdit(s: RecurrenceSeries) {
    setEditingId(s.id);
    clearEditErrors();
    setEditForm({
      text: s.text,
      category: s.category,
      priority: s.priority,
      frequency: s.frequency,
      anchorDate: s.anchorDate,
      endDate: s.endDate ?? '',
      kind: normalizeKind(s.kind),
    });
  }

  function saveEdit() {
    if (!editingId || showEditErrors(missingFields(editForm))) return;
    onUpdate(editingId, {
      text: editForm.text.trim(),
      category: editForm.category.trim() || DEFAULT_CATEGORY,
      priority: editForm.priority,
      frequency: editForm.frequency,
      anchorDate: editForm.anchorDate,
      endDate: editForm.endDate || undefined,
      kind: editForm.kind,
    });
    setEditingId(null);
  }

  const activeSeries = seriesList.filter(s => s.status === 'active');
  const endedSeries = seriesList.filter(s => s.status === 'ended');
  const ordered = [...activeSeries, ...endedSeries];

  return (
    <dialog ref={dialogRef} className="recurrence-modal" aria-labelledby={titleId} onCancel={onClose} onClick={handleBackdropClick}>
      <div className="recurrence-modal__container">
        <div className="recurrence-modal__header">
          <h2 className="recurrence-modal__tit" id={titleId}>반복 일정</h2>
          <button type="button" className="recurrence-modal__close" onClick={onClose} aria-label="닫기">
            <span aria-hidden="true">&times;</span>
          </button>
        </div>

        <datalist id={CAT_DATALIST_ID}>
          {categories.map(c => <option key={c} value={c} />)}
        </datalist>

        <form className="recurrence-modal__add" ref={addRef} onSubmit={handleAddSubmit}>
          <div className="recurrence-modal__add-row">
            <input
              type="text"
              id={addTextId}
              className="recurrence-modal__input"
              placeholder="반복할 할 일 내용"
              value={addForm.text}
              onChange={e => { setAddForm(f => ({ ...f, text: e.target.value })); clearAddErrors('text'); }}
              aria-label="반복할 할 일 내용"
              {...fieldErrorProps(addTextId, addErrors.text)}
            />
            <FieldError id={addTextId} text={addErrors.text} />
          </div>
          <div className="recurrence-modal__add-row recurrence-modal__add-row--fields">
            <SeriesFields
              value={addForm}
              onChange={patch => { setAddForm(f => ({ ...f, ...patch })); if (patch.anchorDate) clearAddErrors('anchorDate'); }}
              anchorError={addErrors.anchorDate}
            />
          </div>
          <div className="recurrence-modal__add-row recurrence-modal__add-row--submit">
            <button type="submit" className="recurrence-modal__add-btn">반복 일정 추가</button>
          </div>
        </form>

        <div className="recurrence-modal__body">
          {ordered.length === 0 ? (
            <EmptyState>등록된 반복 일정이 없습니다. 위에서 추가하거나, 할 일을 만들 때 반복 주기를 지정하세요.</EmptyState>
          ) : (
            <ul className="recurrence-modal__list">
              {ordered.map(s => {
                const instanceCount = todos.filter(t => t.seriesId === s.id).length;
                const upcoming = s.status === 'active'
                  ? upcomingDates(s, today, 3, daysOff)
                  : [];
                const isEditing = editingId === s.id;
                const kind = normalizeKind(s.kind);

                // 편집하는 동안에는 흐리게 하지 않는다. opacity가 걸리면 날짜 선택 팝업이 이 항목 안에 갇혀 아래 항목에 가린다
                return (
                  <li key={s.id} className={cx('recurrence-modal__item', s.status === 'ended' && !isEditing ? 'recurrence-modal__item--ended' : '')}>
                    {isEditing ? (
                      <div className="recurrence-modal__edit" ref={editRef}>
                        <div className="recurrence-modal__field">
                          <input
                            type="text"
                            id={editTextId}
                            className="recurrence-modal__input"
                            value={editForm.text}
                            onChange={e => { setEditForm(f => ({ ...f, text: e.target.value })); clearEditErrors('text'); }}
                            aria-label="반복 일정 내용"
                            {...fieldErrorProps(editTextId, editErrors.text)}
                          />
                          <FieldError id={editTextId} text={editErrors.text} />
                        </div>
                        <div className="recurrence-modal__edit-fields">
                          <SeriesFields
                            value={editForm}
                            onChange={patch => { setEditForm(f => ({ ...f, ...patch })); if (patch.anchorDate) clearEditErrors('anchorDate'); }}
                            showEndDate
                            anchorError={editErrors.anchorDate}
                          />
                        </div>
                        <div className="recurrence-modal__edit-actions">
                          <button type="button" className="recurrence-modal__btn recurrence-modal__btn--primary" onClick={saveEdit}>저장</button>
                          <button type="button" className="recurrence-modal__btn" onClick={() => setEditingId(null)}>취소</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="recurrence-modal__item-main">
                          <p className="recurrence-modal__item-text">{s.text}</p>
                          <div className="recurrence-modal__item-meta">
                            {kind !== 'task' && <KindBadge kind={kind} />}
                            <Badge><RepeatIcon className="ico-text" />{FREQUENCY_LABEL[s.frequency]}</Badge>
                            <PriorityBadge priority={s.priority} />
                            {s.category && <Badge tone="main">{s.category}</Badge>}
                            <Badge>기준일 {formatDate(s.anchorDate)}</Badge>
                            {s.endDate && <Badge>종료 {formatDate(s.endDate)}</Badge>}
                            <Badge>생성된 회차 {instanceCount}개</Badge>
                            {s.status === 'ended' && <Badge tone="outline">종료됨</Badge>}
                          </div>
                          <p className="recurrence-modal__upcoming">
                            {s.status === 'ended'
                              ? '이 반복은 종료되어 더 이상 회차가 생성되지 않습니다.'
                              : upcoming.length > 0
                                ? <>다음 예정: {upcoming.map(d => formatDateRange(occurrenceStart(s, d), d)).join(' · ')}</>
                                : '예정된 회차가 없습니다.'}
                          </p>
                        </div>
                        <div className="recurrence-modal__item-actions">
                          <button type="button" className="recurrence-modal__btn" onClick={() => startEdit(s)}>편집</button>
                          {s.status === 'active' ? (
                            <button type="button" className="recurrence-modal__btn" onClick={() => setConfirm({ type: 'end', series: s })}>종료</button>
                          ) : (
                            <button type="button" className="recurrence-modal__btn" onClick={() => isPastEnd(s, today) ? setConfirm({ type: 'resume', series: s }) : onResume(s.id)}>재개</button>
                          )}
                          <button type="button" className="recurrence-modal__btn recurrence-modal__btn--danger" onClick={() => setConfirm({ type: 'delete', series: s })}>삭제</button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {confirm?.type === 'end' && (
        <ConfirmModal
          message="이 반복 일정을 종료할까요? 이후 회차는 생성되지 않지만, 이미 만들어진 미완료 회차는 목록에 그대로 남습니다."
          confirmLabel="종료"
          confirmTone="main"
          onConfirm={() => { onEnd(confirm.series.id); setConfirm(null); }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm?.type === 'resume' && (
        <ConfirmModal
          message={`종료일(${formatDate(confirm.series.endDate ?? '')})이 이미 지났습니다. 종료일을 지우고 다시 반복할까요? 정해 둔 날까지만 반복하려면 취소한 뒤, 편집에서 종료일을 바꾸고 재개하세요.`}
          confirmLabel="지우고 재개"
          confirmTone="main"
          onConfirm={() => { onResume(confirm.series.id); setConfirm(null); }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm?.type === 'delete' && (
        <ConfirmModal
          message="이 반복 일정 규칙을 삭제할까요? 이미 생성된 회차 할 일은 유지되고 반복 연결만 끊깁니다."
          onConfirm={() => { onDelete(confirm.series.id); setConfirm(null); }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </dialog>
  );
}
