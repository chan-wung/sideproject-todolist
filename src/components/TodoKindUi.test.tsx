// 업무 종류(kind) 선택 화면의 동작: 입력창, 카드 배지, 수정창
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup, within } from '@testing-library/react';
import TodoEditModal from './TodoEditModal';
import TodoInput from './TodoInput';
import TodoItem from './TodoItem';
import type { Todo } from '../types/todo';

function makeTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: 't1',
    text: '보고서 작성',
    completed: false,
    priority: 'medium',
    category: '업무',
    createdAt: '2026-07-01T09:00:00',
    ...overrides,
  };
}

function renderItem(todo: Todo) {
  const noop = vi.fn();
  return render(
    <TodoItem
      todo={todo}
      memos={[]}
      onToggle={noop} onDelete={noop} onPin={noop} onCopy={noop} onShare={noop} onKakaoShare={noop}
      onDuplicate={noop} onEdit={noop} onAddSubtask={noop} onToggleSubtask={noop}
      onDeleteSubtask={noop} onUpdateSubtask={noop} onReorderSubtasks={noop}
      onToggleSubtasksCollapsed={noop} onOpenMemo={noop}
    />,
  );
}

describe('TodoInput 종류 선택', () => {
  afterEach(() => cleanup());

  function renderInput() {
    const onAdd = vi.fn();
    const utils = render(<TodoInput onAdd={onAdd} categories={[]} />);
    return { ...utils, onAdd };
  }

  function typeAndSubmit(utils: ReturnType<typeof renderInput>, text: string) {
    fireEvent.change(utils.getByPlaceholderText(/크게 할 일을 입력하세요/), { target: { value: text } });
    fireEvent.click(utils.getByRole('button', { name: '추가' }));
  }

  it('종류를 안 고르면 일반 업무로 추가한다', () => {
    const utils = renderInput();
    typeAndSubmit(utils, '일반 업무');
    expect(utils.onAdd).toHaveBeenCalledWith('일반 업무', 'medium', '', '', 'none', 'task', '');
  });

  it('기간 칸에서 시작일과 마감일을 고르면 둘 다 넘기고, 하루만 고르면 마감일만 넘긴다', () => {
    const utils = renderInput();
    const pick = (day: string) => fireEvent.click(within(utils.container.querySelector('.date-range-picker__dropdown') as HTMLElement).getByRole('button', { name: new RegExp(`월 ${day}일`) }));
    const openPicker = () => fireEvent.click(utils.getByRole('button', { name: '기간' }));

    openPicker();
    pick('10');
    pick('20');
    typeAndSubmit(utils, '기간 업무');
    const [, , due, , , , start] = utils.onAdd.mock.calls[0];
    expect(start < due).toBe(true);
    expect(start.endsWith('-10')).toBe(true);
    expect(due.endsWith('-20')).toBe(true);

    openPicker();
    pick('15');
    pick('15');
    typeAndSubmit(utils, '하루 업무');
    const [, , due2, , , , start2] = utils.onAdd.mock.calls[1];
    expect(due2.endsWith('-15')).toBe(true);
    expect(start2).toBe('');
  });

  it('기간과 반복 주기를 함께 고르면 시작일도 넘긴다', () => {
    const utils = renderInput();
    fireEvent.click(utils.getByRole('button', { name: '기간' }));
    const popup = within(utils.container.querySelector('.date-range-picker__dropdown') as HTMLElement);
    for (const day of ['10', '14']) fireEvent.click(popup.getByRole('button', { name: new RegExp(`월 ${day}일`) }));
    fireEvent.change(utils.getByLabelText('반복 주기'), { target: { value: 'weekly' } });
    typeAndSubmit(utils, '매주 하는 업무');
    const [, , due, , recurrence, , start] = utils.onAdd.mock.calls[0];
    expect(recurrence).toBe('weekly');
    expect([start.slice(-3), due.slice(-3)]).toEqual(['-10', '-14']);
  });

  it('정기 업무를 고르면 그 종류로 추가한다', () => {
    const utils = renderInput();
    fireEvent.change(utils.getByLabelText('종류'), { target: { value: 'routine' } });
    typeAndSubmit(utils, '바이러스 검사');
    expect(utils.onAdd).toHaveBeenCalledWith('바이러스 검사', 'medium', '', '', 'none', 'routine', '');
  });

  it('연차·휴가는 날짜가 없으면 추가하지 않고 안내한다', () => {
    const utils = renderInput();
    fireEvent.change(utils.getByLabelText('종류'), { target: { value: 'leave' } });
    fireEvent.click(utils.getByRole('button', { name: '추가' })); // 연차 모드에는 글 입력칸이 없다
    expect(utils.onAdd).not.toHaveBeenCalled();
    expect(utils.getByText('연차·휴가는 날짜를 선택해 주세요.')).toBeTruthy();
  });

  it('연차·휴가를 고르면 반복 주기 칸이 아예 사라진다', () => {
    const utils = renderInput();
    expect(utils.queryByLabelText('반복 주기')).not.toBeNull();
    fireEvent.change(utils.getByLabelText('종류'), { target: { value: 'leave' } });
    expect(utils.queryByLabelText('반복 주기')).toBeNull();
  });
});

describe('TodoItem 종류 배지', () => {
  afterEach(() => cleanup());

  it('일반 업무에는 종류 배지가 없고, 정기 업무·연차에는 있다', () => {
    const task = renderItem(makeTodo());
    expect(within(task.container).queryByText(/^(일반 업무|정기 업무|연차·휴가)$/)).toBeNull();
    cleanup();

    const routine = renderItem(makeTodo({ kind: 'routine' }));
    expect(within(routine.container).getByText('정기 업무')).toBeTruthy();
    cleanup();

    const leave = renderItem(makeTodo({ kind: 'leave', dueDate: '2026-11-04' }));
    expect(within(leave.container).getByText('연차·휴가')).toBeTruthy();
  });

  it('연차 카드는 우선순위·프로젝트·메모 연결 대신 연차 종류를 보여 준다', () => {
    const { container, queryByText, getByText } = renderItem(makeTodo({ kind: 'leave', text: '오전 반차 (병원)', category: '기본', dueDate: '2026-11-04' }));
    expect(getByText('오전 반차')).toBeTruthy();
    expect(queryByText('기본')).toBeNull();
    expect(queryByText('보통')).toBeNull();
    expect(container.querySelector('.todo-item__memo-link')).toBeNull();
    cleanup();

    const task = renderItem(makeTodo({ category: '춘천시청' }));
    expect(task.getByText('춘천시청')).toBeTruthy();
    expect(task.getByText('보통')).toBeTruthy();
    expect(task.container.querySelector('.todo-item__memo-link')).not.toBeNull();
  });

  it('시작일이 있는 카드는 기간으로, 없는 카드는 마감일로 보여 준다', () => {
    const range = renderItem(makeTodo({ startDate: '2099-01-01', dueDate: '2099-01-05' }));
    expect(range.getByText(/기간: 2099\.01\.01 ~ 2099\.01\.05/)).toBeTruthy();
    cleanup();
    const single = renderItem(makeTodo({ dueDate: '2099-01-05' }));
    expect(single.getByText(/마감일: 2099\.01\.05/)).toBeTruthy();
  });
});

describe('TodoEditModal 종류 선택', () => {
  beforeEach(() => {
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
      close(this: HTMLDialogElement) { this.removeAttribute('open'); },
    });
  });
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  function renderEdit(todo: Todo) {
    const onSave = vi.fn();
    const utils = render(<TodoEditModal todo={todo} categories={['업무']} memos={[]} onSave={onSave} onClose={vi.fn()} />);
    const saveButton = () => utils.getByRole('button', { name: '수정' }) as HTMLButtonElement;
    return { ...utils, onSave, saveButton };
  }

  it('기간을 지우고 저장하면 시작일과 마감일이 함께 지워진다', () => {
    const { getByRole, saveButton, onSave } = renderEdit(makeTodo({ startDate: '2099-01-01', dueDate: '2099-01-05' }));
    fireEvent.click(getByRole('button', { name: '초기화' }));
    fireEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startDate: undefined, dueDate: undefined }));
  });

  it('종류를 바꿔 저장하면 kind가 담긴다', () => {
    const { getByLabelText, saveButton, onSave } = renderEdit(makeTodo({ dueDate: '2099-01-01' }));
    fireEvent.change(getByLabelText('종류'), { target: { value: 'routine' } });
    fireEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ kind: 'routine' }));
  });

  it('연차·휴가는 날짜가 없으면 이유를 알리고 저장을 막는다 (Enter로도 저장되지 않는다)', () => {
    const { getByLabelText, getByRole, saveButton, onSave } = renderEdit(makeTodo());
    fireEvent.change(getByLabelText('종류'), { target: { value: 'leave' } });
    expect(saveButton().disabled).toBe(true);
    expect(getByRole('alert').textContent).toContain('날짜');
    fireEvent.keyDown(getByLabelText('내용'), { key: 'Enter' });
    expect(onSave).not.toHaveBeenCalled();
  });

  it('연차·휴가를 고르면 우선순위·프로젝트·반복 주기·연결 메모 칸이 사라지고 기본값으로 저장된다', () => {
    const { getByLabelText, queryByLabelText, saveButton, onSave } = renderEdit(makeTodo({ priority: 'high', category: '가나시청', dueDate: '2099-01-01' }));
    const hidden = ['우선순위', '프로젝트', '반복 주기', '연결 메모'];
    hidden.forEach(label => expect(queryByLabelText(label), label).not.toBeNull());
    fireEvent.change(getByLabelText('종류'), { target: { value: 'leave' } });
    hidden.forEach(label => expect(queryByLabelText(label), label).toBeNull());
    fireEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ kind: 'leave', priority: 'medium', category: '기본', recurrence: undefined }));
  });
});
