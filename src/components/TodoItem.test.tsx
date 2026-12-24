// 할 일 카드의 렌더 결과와 동작을 고정하는 특성화 테스트. 리팩터링으로 깨지면 코드를 고친다.
// 수정창의 동작은 TodoEditModal.test.tsx에서 본다.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import type { ComponentProps } from 'react';
import TodoItem from './TodoItem';
import type { Todo } from '../types/todo';
import type { Memo } from '../types/memo';

type Props = ComponentProps<typeof TodoItem>;

const MEMOS: Memo[] = [
  { id: 'm1', title: '회의록', content: '' },
  { id: 'm2', title: '', content: '' },
];

const SUBTASKS: NonNullable<Todo['subtasks']> = [
  { id: 's1', text: '자료 수집', completed: true },
  { id: 's2', text: '초안 작성', completed: false },
  { id: 's3', text: '검토 요청', completed: false },
];

function makeTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: 't1',
    text: '보고서 작성',
    completed: false,
    priority: 'medium',
    category: '업무',
    createdAt: '2026-07-01T09:00:00',
    dueDate: '2099-01-01',
    ...overrides,
  };
}

function setup(todoOverrides: Partial<Todo> = {}, propOverrides: Partial<Props> = {}) {
  const handlers = {
    onToggleSelect: vi.fn(),
    onToggleSubtasksCollapsed: vi.fn(),
    onToggle: vi.fn(),
    onDelete: vi.fn(),
    onPin: vi.fn(),
    onCopy: vi.fn(),
    onShare: vi.fn(),
    onKakaoShare: vi.fn(),
    onDuplicate: vi.fn(),
    onEdit: vi.fn(),
    onAddSubtask: vi.fn(),
    onToggleSubtask: vi.fn(),
    onDeleteSubtask: vi.fn(),
    onUpdateSubtask: vi.fn(),
    onReorderSubtasks: vi.fn(),
    onOpenMemo: vi.fn(),
  };
  const todo = makeTodo(todoOverrides);
  const props: Props = { todo, memos: MEMOS, ...handlers, ...propOverrides };
  const utils = render(<TodoItem {...props} />);
  return { ...utils, todo, handlers };
}

const q = <T extends Element = HTMLElement>(root: ParentNode, selector: string) => root.querySelector(selector) as T;

describe('TodoItem', () => {
  beforeEach(() => {
    // jsdom은 showModal/close 미구현 — open 속성만 토글하는 모킹 (ConfirmModal용)
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
      close(this: HTMLDialogElement) { this.removeAttribute('open'); },
    });
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    document.body.style.overflow = '';
  });

  describe('렌더 스냅샷', () => {
    it('기본 보기 모드', () => {
      const { container } = setup();
      expect(container).toMatchSnapshot();
    });

    it('완료 + 고정', () => {
      const { container } = setup({ completed: true, pinned: true });
      expect(container).toMatchSnapshot();
    });

    it('기한 초과', () => {
      const { container } = setup({ dueDate: '2020-01-01', priority: 'high' });
      expect(container).toMatchSnapshot();
    });

    it('하위 항목 + 연결 메모 + 반복 시리즈 소속', () => {
      const { container } = setup({ subtasks: SUBTASKS, memoIds: ['m1', 'm2'], seriesId: 'series-1' });
      expect(container).toMatchSnapshot();
    });

    it('하위 항목 접힘 + 레거시 반복 배지', () => {
      const { container } = setup({ subtasks: SUBTASKS, subtasksCollapsed: true, recurrence: 'weekly', priority: 'low' });
      expect(container).toMatchSnapshot();
    });

    it('선택 모드(선택됨) + 수동 정렬', () => {
      const { container } = setup({}, { selectionMode: true, isSelected: true, manualSort: true });
      expect(container).toMatchSnapshot();
    });

    it('더보기 메뉴 열림', () => {
      const utils = setup();
      fireEvent.click(utils.getByLabelText('더보기'));
      expect(utils.container).toMatchSnapshot();
    });

  });

  describe('카드 동작', () => {
    it('완료 체크박스는 onToggle(id)를 호출한다', () => {
      const { container, handlers } = setup();
      fireEvent.click(q(container, '.todo-item__check input'));
      expect(handlers.onToggle).toHaveBeenCalledWith('t1');
    });

    it('고정 버튼은 onPin(id)를 호출한다', () => {
      const { getByLabelText, handlers } = setup();
      fireEvent.click(getByLabelText('상단 고정'));
      expect(handlers.onPin).toHaveBeenCalledWith('t1');
    });

    it('고정된 항목의 버튼 라벨은 고정 해제다', () => {
      const { getByLabelText } = setup({ pinned: true });
      expect(getByLabelText('고정 해제')).toBeTruthy();
    });

    it('연결된 메모 버튼은 onOpenMemo(memoId)를 호출한다', () => {
      const { getByText, handlers } = setup({ memoIds: ['m1'] });
      fireEvent.click(getByText('회의록'));
      expect(handlers.onOpenMemo).toHaveBeenCalledWith('m1');
    });

    it('제목이 비어 있는 메모는 "제목 없음"으로 표시한다', () => {
      const { getByText } = setup({ memoIds: ['m2'] });
      expect(getByText('제목 없음')).toBeTruthy();
    });

    it('삭제된 메모를 가리키는 id는 표시하지 않는다', () => {
      const { container } = setup({ memoIds: ['missing'] });
      expect(container.querySelectorAll('.todo-item__memo-link:not(.todo-item__memo-link--empty)').length).toBe(0);
    });

    it.each([
      ['수정', []],
      ['메모 연결', []],
      ['메모 추가 연결', ['m1']],
    ])('"%s" 버튼은 onEdit(id)를 호출한다', (label, memoIds) => {
      const { getByLabelText, handlers } = setup({ memoIds });
      fireEvent.click(getByLabelText(label));
      expect(handlers.onEdit).toHaveBeenCalledWith('t1');
    });

    it('선택 모드에서 체크박스는 onToggleSelect(id)를 호출한다', () => {
      const { container, handlers } = setup({}, { selectionMode: true });
      fireEvent.click(q(container, '.todo-item__select input'));
      expect(handlers.onToggleSelect).toHaveBeenCalledWith('t1');
    });

    it('하위 항목 접기 버튼은 onToggleSubtasksCollapsed(id)를 호출한다', () => {
      const { container, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(q(container, '.todo-item__sub-toggle'));
      expect(handlers.onToggleSubtasksCollapsed).toHaveBeenCalledWith('t1');
    });
  });

  describe('더보기 메뉴', () => {
    it('열면 4개 항목이 보이고 aria-expanded가 바뀐다', () => {
      const { container, getByLabelText } = setup();
      const btn = getByLabelText('더보기');
      expect(btn.getAttribute('aria-expanded')).toBe('false');
      fireEvent.click(btn);
      expect(btn.getAttribute('aria-expanded')).toBe('true');
      expect(Array.from(container.querySelectorAll('.todo-item__menu-item')).map(el => el.textContent)).toEqual(['클립보드에 복사', '공유', '카카오톡 공유', '할 일 복사']);
    });

    it.each([
      ['클립보드에 복사', 'onCopy', true],
      ['공유', 'onShare', true],
      ['카카오톡 공유', 'onKakaoShare', true],
      ['할 일 복사', 'onDuplicate', false],
    ] as const)('"%s" 선택 시 %s를 호출하고 메뉴를 닫는다', (label, handlerName, withTodo) => {
      const { container, getByLabelText, getByText, handlers, todo } = setup();
      fireEvent.click(getByLabelText('더보기'));
      fireEvent.click(getByText(label));
      expect(handlers[handlerName]).toHaveBeenCalledWith(withTodo ? todo : 't1');
      expect(container.querySelector('.todo-item__menu')).toBeNull();
    });

    it('바깥을 누르면 닫힌다', () => {
      const { container, getByLabelText } = setup();
      fireEvent.click(getByLabelText('더보기'));
      fireEvent.mouseDown(document.body);
      expect(container.querySelector('.todo-item__menu')).toBeNull();
    });

    it('메뉴 안쪽을 눌러서는 닫히지 않는다', () => {
      const { container, getByLabelText } = setup();
      fireEvent.click(getByLabelText('더보기'));
      fireEvent.mouseDown((container.querySelector('.todo-item__menu') as HTMLElement));
      expect((container.querySelector('.todo-item__menu') as HTMLElement)).toBeTruthy();
    });

    it('Esc로 닫힌다', () => {
      const { container, getByLabelText } = setup();
      fireEvent.click(getByLabelText('더보기'));
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(container.querySelector('.todo-item__menu')).toBeNull();
    });

    it('더보기 버튼을 다시 누르면 닫힌다', () => {
      const { container, getByLabelText } = setup();
      fireEvent.click(getByLabelText('더보기'));
      fireEvent.click(getByLabelText('더보기'));
      expect(container.querySelector('.todo-item__menu')).toBeNull();
    });
  });

  describe('삭제 확인', () => {
    it('삭제 버튼을 누르면 확인 창이 뜨고, 확인하면 onDelete(id)를 호출한다', () => {
      const { getByLabelText, container, handlers } = setup();
      fireEvent.click(getByLabelText('삭제'));
      expect(q(document.body, 'dialog.confirm-modal').hasAttribute('open')).toBe(true);
      expect(q(document.body, '.confirm-modal__msg').textContent).toBe('"보고서 작성" 을(를) 삭제할까요?');
      fireEvent.click(q(document.body, '.confirm-modal__delete-btn'));
      expect(handlers.onDelete).toHaveBeenCalledWith('t1');
      expect(container.querySelector('dialog.confirm-modal')).toBeNull();
    });

    it('취소하면 onDelete를 호출하지 않고 창이 닫힌다', () => {
      const { getByLabelText, getByText, container, handlers } = setup();
      fireEvent.click(getByLabelText('삭제'));
      fireEvent.click(getByText('취소'));
      expect(handlers.onDelete).not.toHaveBeenCalled();
      expect(container.querySelector('dialog.confirm-modal')).toBeNull();
    });

    it('긴 제목은 20자까지만 보여 준다', () => {
      const { getByLabelText } = setup({ text: '가'.repeat(25) });
      fireEvent.click(getByLabelText('삭제'));
      expect(q(document.body, '.confirm-modal__msg').textContent).toBe(`"${'가'.repeat(20)}…" 을(를) 삭제할까요?`);
    });
  });

  describe('하위 항목', () => {
    it('입력 후 Enter로 추가하고 입력창을 비운다', () => {
      const { getByPlaceholderText, handlers } = setup();
      const input = getByPlaceholderText('하위 항목 추가') as HTMLInputElement;
      fireEvent.change(input, { target: { value: '새 하위 항목' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(handlers.onAddSubtask).toHaveBeenCalledWith('t1', '새 하위 항목');
      expect(input.value).toBe('');
    });

    it('추가 버튼으로도 추가하며, 빈 입력은 추가하지 않는다', () => {
      const { getByPlaceholderText, getByLabelText, handlers } = setup();
      fireEvent.click(getByLabelText('하위 항목 추가'));
      expect(handlers.onAddSubtask).not.toHaveBeenCalled();

      fireEvent.change(getByPlaceholderText('하위 항목 추가'), { target: { value: '버튼으로 추가' } });
      fireEvent.click(getByLabelText('하위 항목 추가'));
      expect(handlers.onAddSubtask).toHaveBeenCalledWith('t1', '버튼으로 추가');
    });

    it('체크박스는 onToggleSubtask(todoId, subId)를 호출한다', () => {
      const { container, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(container.querySelectorAll('.todo-item__sub-chk')[1]);
      expect(handlers.onToggleSubtask).toHaveBeenCalledWith('t1', 's2');
    });

    it('삭제 버튼은 onDeleteSubtask(todoId, subId)를 호출한다', () => {
      const { getAllByLabelText, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(getAllByLabelText('서브태스크 삭제')[2]);
      expect(handlers.onDeleteSubtask).toHaveBeenCalledWith('t1', 's3');
    });

    it('수정 버튼 → 입력 → Enter로 onUpdateSubtask를 호출하고 편집을 마친다', () => {
      const { container, getAllByLabelText, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(getAllByLabelText('하위 항목 수정')[0]);
      const input = q<HTMLInputElement>(container, '.todo-item__sub-edit input');
      expect(input.value).toBe('자료 수집');

      fireEvent.change(input, { target: { value: '자료 정리' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(handlers.onUpdateSubtask).toHaveBeenCalledWith('t1', 's1', '자료 정리');
      expect(q(container, '.todo-item__sub-edit')).toBeNull();
    });

    it('수정 중 Esc 또는 취소 버튼으로 취소한다', () => {
      const { container, getAllByLabelText, getByLabelText, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(getAllByLabelText('하위 항목 수정')[0]);
      fireEvent.keyDown(q(container, '.todo-item__sub-edit input'), { key: 'Escape' });
      expect(q(container, '.todo-item__sub-edit')).toBeNull();

      fireEvent.click(getAllByLabelText('하위 항목 수정')[1]);
      fireEvent.click(getByLabelText('취소'));
      expect(q(container, '.todo-item__sub-edit')).toBeNull();
      expect(handlers.onUpdateSubtask).not.toHaveBeenCalled();
    });

    it('수정 중 저장 버튼으로 저장한다', () => {
      const { container, getAllByLabelText, getByLabelText, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(getAllByLabelText('하위 항목 수정')[1]);
      fireEvent.change(q(container, '.todo-item__sub-edit input'), { target: { value: '초안 보완' } });
      fireEvent.click(getByLabelText('저장'));
      expect(handlers.onUpdateSubtask).toHaveBeenCalledWith('t1', 's2', '초안 보완');
    });

    it('빈 값으로는 저장되지 않고 편집 상태가 유지된다', () => {
      const { container, getAllByLabelText, handlers } = setup({ subtasks: SUBTASKS });
      fireEvent.click(getAllByLabelText('하위 항목 수정')[0]);
      const input = q(container, '.todo-item__sub-edit input');
      fireEvent.change(input, { target: { value: '  ' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(handlers.onUpdateSubtask).not.toHaveBeenCalled();
      expect(q(container, '.todo-item__sub-edit')).toBeTruthy();
    });

    it('드래그로 순서를 바꾸면 onReorderSubtasks(todoId, from, to)를 호출한다', () => {
      const { container, handlers } = setup({ subtasks: SUBTASKS });
      const rows = container.querySelectorAll('.todo-item__subtask');

      fireEvent.dragStart(rows[0]);
      fireEvent.dragOver(rows[2]);
      expect(rows[2].classList.contains('todo-item__subtask--drag-over')).toBe(true);
      fireEvent.drop(rows[2]);

      expect(handlers.onReorderSubtasks).toHaveBeenCalledWith('t1', 0, 2);
      expect(rows[2].classList.contains('todo-item__subtask--drag-over')).toBe(false);
    });

    it('같은 위치에 놓거나 드래그가 취소되면 호출하지 않는다', () => {
      const { container, handlers } = setup({ subtasks: SUBTASKS });
      const rows = container.querySelectorAll('.todo-item__subtask');

      fireEvent.dragStart(rows[1]);
      fireEvent.drop(rows[1]);
      fireEvent.dragStart(rows[0]);
      fireEvent.dragEnd(rows[0]);
      fireEvent.drop(rows[2]);
      expect(handlers.onReorderSubtasks).not.toHaveBeenCalled();
    });

    it('수정 중인 행은 드래그할 수 없다', () => {
      const { container, getAllByLabelText } = setup({ subtasks: SUBTASKS });
      fireEvent.click(getAllByLabelText('하위 항목 수정')[0]);
      const rows = container.querySelectorAll('.todo-item__subtask');
      expect(rows[0].getAttribute('draggable')).toBe('false');
      expect(rows[1].getAttribute('draggable')).toBe('true');
    });
  });
});
