// 할 일 수정창의 동작: 저장하는 값, 칸 구성, 창을 닫는 여러 방법과 닫기 전 확인
import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, fireEvent, cleanup, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import TodoEditModal from './TodoEditModal';
import type { Todo } from '../types/todo';

const TODO: Todo = {
  id: 't1', text: '보고서 작성', completed: false, priority: 'medium', category: '업무', createdAt: '2026-07-01T09:00:00', dueDate: '2099-01-01',
};
const MEMOS = [{ id: 'm1', title: '회의록', content: '' }, { id: 'm2', title: '', content: '' }];

function setup(todo: Partial<Todo> = {}, props: Partial<ComponentProps<typeof TodoEditModal>> = {}) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(<TodoEditModal todo={{ ...TODO, ...todo }} categories={['업무', '개인']} memos={MEMOS} onSave={onSave} onClose={onClose} {...props} />);
  return { onSave, onClose };
}

const editWindow = () => screen.getByRole<HTMLDialogElement>('dialog', { name: '할 일 수정' });
const question = () => screen.queryByRole('dialog', { name: '바꾼 내용을 저장하지 않고 닫을까요?' });
const field = (label: string) => within(editWindow()).getByLabelText<HTMLInputElement>(label);
const write = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(within(editWindow()).getByRole('button', { name }));

describe('TodoEditModal', () => {
  beforeEach(() => {
    // jsdom은 showModal/close 미구현. 브라우저처럼 닫은 뒤에 close 이벤트가 따로 오는 것까지 흉내 낸다
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
      close(this: HTMLDialogElement) {
        this.removeAttribute('open');
        queueMicrotask(() => this.dispatchEvent(new Event('close')));
      },
    });
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  describe('저장', () => {
    it('고친 값을 정리해서 넘긴다', () => {
      const { onSave } = setup();
      write('내용', '  수정된 제목  ');
      write('우선순위', 'high');
      write('프로젝트', '개인');
      write('반복 주기', 'weekly');
      press('수정');

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onSave).toHaveBeenCalledWith({
        text: '수정된 제목',
        priority: 'high',
        dueDate: '2099-01-01',
        category: '개인',
        recurrence: 'weekly',
        memoIds: undefined,
        kind: 'task',
      });
    });

    it('프로젝트를 비우면 "기본"으로 저장한다', () => {
      const { onSave } = setup();
      write('프로젝트', '   ');
      press('수정');
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ category: '기본' }));
    });

    it('반복 주기를 새로 정하면 마감일 기준이라 시작일은 저장하지 않는다', () => {
      const { onSave } = setup({ startDate: '2098-12-28' });
      press('수정');
      expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ startDate: '2098-12-28' }));
      write('반복 주기', 'weekly');
      press('수정');
      expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ startDate: undefined, dueDate: '2099-01-01' }));
    });

    it('내용·프로젝트 칸의 Enter는 저장이고, Shift+Enter는 줄바꿈이라 저장하지 않는다', () => {
      const { onSave } = setup();
      fireEvent.keyDown(field('내용'), { key: 'Enter', shiftKey: true });
      expect(onSave).not.toHaveBeenCalled();
      fireEvent.keyDown(field('내용'), { key: 'Enter' });
      expect(onSave).toHaveBeenCalledTimes(1);
      fireEvent.keyDown(field('프로젝트'), { key: 'Enter' });
      expect(onSave).toHaveBeenCalledTimes(2);
    });

    it('연결 메모를 켜고 끌 수 있고, 모두 끄면 memoIds를 비운다', () => {
      const { onSave } = setup({ memoIds: ['m1'] });
      const memos = within(screen.getByRole('group', { name: '연결 메모' }));
      fireEvent.click(memos.getByRole('checkbox', { name: '제목 없음' }));
      press('수정');
      expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ memoIds: ['m1', 'm2'] }));

      memos.getAllByRole('checkbox').forEach(box => fireEvent.click(box));
      press('수정');
      expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ memoIds: undefined }));
    });
  });

  describe('칸', () => {
    it('열면 내용 칸의 글 끝에서 바로 이어 쓸 수 있다', () => {
      setup();
      expect(document.activeElement).toBe(field('내용'));
      expect(field('내용').selectionStart).toBe('보고서 작성'.length);
    });

    it('아래 버튼은 왼쪽이 수정, 오른쪽이 취소다', () => {
      setup();
      const buttons = editWindow().querySelectorAll('.todo-edit-modal__footer button');
      expect(Array.from(buttons, button => button.textContent)).toEqual(['수정', '취소']);
    });

    it('메모가 없으면 안내 문구를 보여 준다', () => {
      setup({}, { memos: [] });
      expect(screen.getByText('메모 없음')).toBeTruthy();
    });

    it('반복 시리즈 회차는 반복 주기를 고르는 대신 안내 문구를 보여 준다', () => {
      setup({ seriesId: 'series-1' });
      expect(screen.queryByRole('combobox', { name: /반복 주기/ })).toBeNull();
      expect(screen.getByText(/반복 일정에 속한 회차입니다/)).toBeTruthy();
    });

    it('프로젝트 추천 버튼을 누르면 입력값이 바뀐다', () => {
      setup();
      const suggest = screen.getByRole('button', { name: '개인' });
      expect(suggest.getAttribute('aria-pressed')).toBe('false');
      fireEvent.click(suggest);
      expect(suggest.getAttribute('aria-pressed')).toBe('true');
      expect(field('프로젝트').value).toBe('개인');
    });

    it('프로젝트 선택 창에서 고르고 적용하면 입력값이 바뀐다', () => {
      const { onClose } = setup();
      press('프로젝트 선택');
      const picker = document.querySelector('dialog.category-picker-modal') as HTMLElement;
      fireEvent.click(within(picker).getByLabelText('개인'));
      fireEvent.click(within(picker).getByText('적용'));

      expect(document.querySelector('dialog.category-picker-modal')).toBeNull();
      expect(field('프로젝트').value).toBe('개인');
      expect(onClose).not.toHaveBeenCalled();
    });

    it('프로젝트가 하나도 없으면 추천 버튼과 선택 버튼을 보여 주지 않는다', () => {
      setup({}, { categories: [] });
      expect(editWindow().querySelector('.todo-edit-modal__suggest')).toBeNull();
      expect(screen.queryByRole('button', { name: '프로젝트 선택' })).toBeNull();
    });
  });

  describe('닫기', () => {
    const WAYS: [string, () => void][] = [
      ['× 버튼', () => press('닫기')],
      ['취소 버튼', () => press('취소')],
      ['창 바깥', () => { fireEvent.mouseDown(editWindow()); fireEvent.click(editWindow()); }],
      ['Esc·뒤로 가기', () => { fireEvent(editWindow(), new Event('cancel', { cancelable: true })); }],
    ];

    it.each(WAYS)('바꾼 내용이 없으면 %s(으)로 바로 닫는다', (_, close) => {
      const { onClose } = setup();
      close();
      expect(question()).toBeNull();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it.each(WAYS)('바꾼 내용이 있으면 %s(으)로 닫기 전에 물어보고, 계속 수정하면 쓰던 글이 남는다', (_, close) => {
      const { onClose } = setup();
      write('내용', '고치던 글');
      close();
      expect(onClose).not.toHaveBeenCalled();

      fireEvent.click(within(question()!).getByRole('button', { name: '계속 수정' }));
      expect(question()).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
      expect(field('내용').value).toBe('고치던 글');
    });

    it('물어본 창에서 닫기를 고르면 저장하지 않고 닫는다', () => {
      const { onSave, onClose } = setup();
      write('우선순위', 'high');
      press('취소');
      fireEvent.click(within(question()!).getByRole('button', { name: '닫기' }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSave).not.toHaveBeenCalled();
    });

    it('고쳤다가 원래대로 되돌리면 묻지 않는다', () => {
      const { onClose } = setup();
      write('내용', '고치던 글');
      write('내용', '보고서 작성');
      press('취소');
      expect(question()).toBeNull();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // Esc를 이어 누르면 브라우저는 막을 수 없는 cancel을 보내고 창을 스스로 닫는다
    async function closeByBrowser() {
      expect(fireEvent(editWindow(), new Event('cancel'))).toBe(true);
      expect(question()).toBeNull();
      editWindow().close();
      await act(async () => {});
    }

    it('브라우저가 창을 닫아 버려도, 바꾼 내용이 있으면 다시 열고 물어본다', async () => {
      const { onClose } = setup();
      write('내용', '고치던 글');
      await closeByBrowser();
      expect(editWindow().open).toBe(true);
      expect(question()).not.toBeNull();
      expect(onClose).not.toHaveBeenCalled();
      expect(field('내용').value).toBe('고치던 글');
    });

    it('브라우저가 창을 닫았는데 바꾼 내용이 없으면 닫은 것으로 알린다', async () => {
      const { onClose } = setup();
      await closeByBrowser();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // 개발 서버의 StrictMode는 effect를 한 번 되돌렸다 다시 실행해서, 창이 닫혔다 열리고 close 이벤트가 뒤늦게 온다
    it('StrictMode에서도 열린 창이 저절로 닫히지 않는다', async () => {
      const onClose = vi.fn();
      render(<StrictMode><TodoEditModal todo={TODO} categories={[]} memos={[]} onSave={vi.fn()} onClose={onClose} /></StrictMode>);
      await act(async () => {});
      expect(editWindow().open).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
    });
  });
});
