import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, SyntheticEvent } from 'react';
import { DEFAULT_CATEGORY, PRIORITY_LABEL, PRIORITY_OPTIONS, FREQUENCY_LABEL, FREQUENCY_OPTIONS, KIND_LABEL, KIND_OPTIONS } from '../constants/labels';
import type { Todo, TodoKind, TodoUpdates } from '../types/todo';
import type { Memo } from '../types/memo';
import { normalizeKind, kindAllowsRecurrence, kindRequiresDate, dueDateLabel } from '../utils/kind';
import { cx } from '../utils/classNames';
import { isImeComposing } from '../utils/ime';
import { fieldErrorProps, useFieldErrors } from '../hooks/useFieldErrors';
import { useModalDialog } from '../hooks/useModalDialog';
import CategoryPickerModal from './CategoryPickerModal';
import ConfirmModal from './ConfirmModal';
import EmptyState from './EmptyState';
import FieldError from './FieldError';
import TodoDateField from './TodoDateField';
import { RepeatIcon } from './icons';

interface Props {
  todo: Todo;
  /** 이미 쓰고 있는 프로젝트 이름들. 칩(넓은 화면)이나 선택 창(좁은 화면)으로 제안한다 */
  categories: string[];
  memos: Memo[];
  onSave: (updates: TodoUpdates) => void;
  /** 저장하지 않고 닫을 때. 바꾼 내용이 있으면 이 창이 먼저 물어본 뒤에 부른다 */
  onClose: () => void;
}

interface EditForm {
  text: string;
  kind: TodoKind;
  priority: Todo['priority'];
  startDate: string;
  dueDate: string;
  recurrence: Todo['recurrence'];
  category: string;
  memoIds: string[];
}

function formOf(todo: Todo): EditForm {
  return {
    text: todo.text,
    kind: normalizeKind(todo.kind),
    priority: todo.priority,
    startDate: todo.startDate ?? '',
    dueDate: todo.dueDate ?? '',
    recurrence: todo.recurrence || 'none',
    category: todo.category,
    memoIds: todo.memoIds ?? [],
  };
}

// 입력값을 저장할 모양으로 바꾼다. 저장할 때와, 닫기 전에 바꾼 내용이 있는지 볼 때 같이 쓴다.
function toUpdates(form: EditForm): TodoUpdates {
  const isLeave = form.kind === 'leave';
  const recurrence = kindAllowsRecurrence(form.kind) && form.recurrence !== 'none' ? form.recurrence : undefined;
  return {
    text: form.text.trim(),
    kind: form.kind,
    priority: isLeave ? 'medium' : form.priority, // 연차·휴가는 우선순위·프로젝트를 쓰지 않아 기본값으로 저장한다
    category: isLeave ? DEFAULT_CATEGORY : form.category.trim() || DEFAULT_CATEGORY,
    // 연차는 하루 기준이라 시작일을 지운다. 새로 반복을 지정하는 경우도 마감일 기준이라 쓰지 않는다.
    startDate: !isLeave && !recurrence && form.startDate ? form.startDate : undefined,
    dueDate: form.dueDate || undefined,
    recurrence,
    memoIds: form.memoIds.length > 0 ? form.memoIds : undefined,
  };
}

// 할 일 수정창. 열릴 때(마운트) todo의 값으로 칸을 채우고, 저장하지 않은 내용이 있으면 닫기 전에 물어본다.
export default function TodoEditModal({ todo, categories, memos, onSave, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const textId = `${id}-text`;
  const [initialForm] = useState(() => formOf(todo));
  const [form, setForm] = useState(initialForm);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const { ref: bodyRef, errors, show: showErrors, clear: clearErrors } = useFieldErrors<'text', HTMLDivElement>();

  // 연차·휴가는 우선순위·프로젝트·반복·메모 연결이 쓰이지 않아 칸을 숨긴다
  const isLeave = form.kind === 'leave';
  const needsDate = kindRequiresDate(form.kind) && !form.dueDate;
  const isDirty = JSON.stringify(toUpdates(form)) !== JSON.stringify(toUpdates(initialForm));

  const handleBackdropClick = useModalDialog(dialogRef, true, requestClose);

  // 내용 칸의 글 끝에서 시작한다. showModal()이 포커스를 첫 버튼(닫기)으로 가져가므로 창을 연 다음에 옮겨야 한다
  useEffect(() => {
    const field = textRef.current;
    field?.focus();
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);

  function patch(changes: Partial<EditForm>) {
    setForm(current => ({ ...current, ...changes }));
  }

  function toggleMemo(memoId: string) {
    setForm(current => ({
      ...current,
      memoIds: current.memoIds.includes(memoId) ? current.memoIds.filter(x => x !== memoId) : [...current.memoIds, memoId],
    }));
  }

  function handleSave() {
    if (needsDate) return; // 이유는 안내 문구로 이미 보여 주고 있다
    if (showErrors({ text: form.text.trim() ? undefined : '할 일 내용을 입력해 주세요.' })) return;
    onSave(toUpdates(form));
  }

  // 내용·프로젝트 칸의 Enter는 저장이고 Shift+Enter는 줄바꿈이다. 한글 조합 중 Enter는 글자를 확정하는 키라 거른다
  function handleEnter(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== 'Enter' || e.shiftKey || isImeComposing(e)) return;
    e.preventDefault();
    handleSave();
  }

  // 닫는 길(닫기·취소 버튼, 창 바깥, Esc, 휴대폰의 뒤로 가기)은 모두 여기로 모인다
  function requestClose() {
    if (isDirty) setIsConfirmOpen(true);
    else onClose();
  }

  function handleCancel(e: SyntheticEvent<HTMLDialogElement>) {
    if (!e.cancelable) return; // 이어서 누른 Esc는 막을 수 없다. 창이 닫힌 뒤 handleNativeClose가 이어받는다
    e.preventDefault();
    requestClose();
  }

  // 브라우저가 스스로 창을 닫은 경우. 쓰던 내용이 있으면 다시 열고 물어본다.
  // 그냥 두면 창은 안 보이는데 뒤 화면은 스크롤이 잠긴 채로 남는다
  function handleNativeClose(e: SyntheticEvent<HTMLDialogElement>) {
    if (e.currentTarget.open) return; // 닫힌 뒤 이미 다시 열렸다
    if (isDirty) {
      e.currentTarget.showModal();
      textRef.current?.focus(); // 확인창을 닫으면 돌아올 자리
    }
    requestClose();
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        className="todo-edit-modal"
        aria-labelledby={`${id}-title`}
        onCancel={handleCancel}
        onClose={handleNativeClose}
        onClick={handleBackdropClick}
      >
        <div className="todo-edit-modal__container">
          <div className="todo-edit-modal__header">
            <h2 className="todo-edit-modal__tit" id={`${id}-title`}>할 일 수정</h2>
            <button type="button" className="todo-edit-modal__close" onClick={requestClose} aria-label="닫기">
              <span aria-hidden="true">&times;</span>
            </button>
          </div>

          <div className="todo-edit-modal__body" ref={bodyRef}>
            <div className="todo-edit-modal__field todo-edit-modal__field--wide">
              <label className="todo-edit-modal__label" htmlFor={textId}>내용</label>
              <textarea
                ref={textRef}
                id={textId}
                className="todo-edit-modal__text"
                {...fieldErrorProps(textId, errors.text)}
                value={form.text}
                onChange={e => { patch({ text: e.target.value }); clearErrors('text'); }}
                onKeyDown={handleEnter}
                rows={3}
              />
              <FieldError id={textId} text={errors.text} />
            </div>

            <label className="todo-edit-modal__field">
              <span className="todo-edit-modal__label">종류</span>
              <select className="todo-edit-modal__select" value={form.kind} onChange={e => patch({ kind: e.target.value as TodoKind })}>
                {KIND_OPTIONS.map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
              </select>
            </label>

            {!isLeave && (
              <label className="todo-edit-modal__field">
                <span className="todo-edit-modal__label">우선순위</span>
                <select
                  className={`todo-edit-modal__select todo-edit-modal__select--${form.priority}`}
                  value={form.priority}
                  onChange={e => patch({ priority: e.target.value as Todo['priority'] })}
                >
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                </select>
              </label>
            )}

            <div className="todo-edit-modal__field">
              <span className="todo-edit-modal__label" id={`${id}-date`}>{dueDateLabel(form.kind)}</span>
              <TodoDateField
                kind={form.kind}
                startDate={form.startDate}
                dueDate={form.dueDate}
                onChange={patch}
                aria-labelledby={`${id}-date`}
              />
            </div>

            {!isLeave && (
              <>
                {todo.seriesId ? (
                  <div className="todo-edit-modal__field">
                    <span className="todo-edit-modal__label">반복 주기</span>
                    <p className="todo-edit-modal__hint">
                      <RepeatIcon className="ico-text" />반복 일정에 속한 회차입니다. 주기 변경·종료는 프로필 메뉴의 “반복 일정”에서 하세요.
                    </p>
                  </div>
                ) : (
                  <label className="todo-edit-modal__field">
                    <span className="todo-edit-modal__label">반복 주기</span>
                    <select className="todo-edit-modal__select" value={form.recurrence} onChange={e => patch({ recurrence: e.target.value as Todo['recurrence'] })}>
                      <option value="none">없음</option>
                      {FREQUENCY_OPTIONS.map(f => <option key={f} value={f}>{FREQUENCY_LABEL[f]}</option>)}
                    </select>
                  </label>
                )}

                <div className="todo-edit-modal__field todo-edit-modal__field--wide">
                  <label className="todo-edit-modal__label" htmlFor={`${id}-category`}>프로젝트</label>
                  <input
                    id={`${id}-category`}
                    type="text"
                    className="todo-edit-modal__input"
                    value={form.category}
                    onChange={e => patch({ category: e.target.value })}
                    onKeyDown={handleEnter}
                    autoComplete="off"
                  />
                  {categories.length > 0 && (
                    <>
                      <div className="todo-edit-modal__suggest">
                        {categories.map(c => (
                          <button
                            key={c}
                            type="button"
                            className={cx('todo-edit-modal__suggest-btn', form.category === c ? 'todo-edit-modal__suggest-btn--active' : '')}
                            aria-pressed={form.category === c}
                            onClick={() => patch({ category: c })}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                      <button type="button" className="todo-edit-modal__picker-btn" onClick={() => setIsPickerOpen(true)}>
                        프로젝트 선택
                      </button>
                    </>
                  )}
                </div>

                <div className="todo-edit-modal__field todo-edit-modal__field--wide" role="group" aria-labelledby={`${id}-memo`}>
                  <span className="todo-edit-modal__label" id={`${id}-memo`}>연결 메모</span>
                  {memos.length > 0 ? (
                    <div className="todo-edit-modal__memo-list">
                      {memos.map(m => (
                        <label key={m.id} className="form-chk form-chk--checkbox">
                          <input type="checkbox" checked={form.memoIds.includes(m.id)} onChange={() => toggleMemo(m.id)} />
                          <span className="form-chk__text">{m.title || '제목 없음'}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <EmptyState inline>메모 없음</EmptyState>
                  )}
                </div>
              </>
            )}

            {needsDate && (
              <p className="todo-edit-modal__hint todo-edit-modal__hint--wide" role="alert">연차·휴가는 날짜를 선택해야 저장할 수 있습니다.</p>
            )}
          </div>

          <div className="todo-edit-modal__footer">
            <button type="button" className="btn btn--main todo-edit-modal__btn" onClick={handleSave} disabled={needsDate}>수정</button>
            <button type="button" className="btn btn--outline-gray todo-edit-modal__btn" onClick={requestClose}>취소</button>
          </div>
        </div>
      </dialog>

      {isPickerOpen && (
        <CategoryPickerModal
          categories={categories}
          value={form.category}
          onApply={category => patch({ category })}
          onClose={() => setIsPickerOpen(false)}
        />
      )}
      {isConfirmOpen && (
        <ConfirmModal
          message="바꾼 내용을 저장하지 않고 닫을까요?"
          confirmLabel="닫기"
          cancelLabel="계속 수정"
          onConfirm={onClose}
          onCancel={() => setIsConfirmOpen(false)}
        />
      )}
    </>
  );
}
