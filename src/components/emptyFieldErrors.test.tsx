import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import CategoryPickerModal from './CategoryPickerModal';
import RecurrenceSeriesModal from './RecurrenceSeriesModal';
import TodoEditModal from './TodoEditModal';
import TodoItem from './TodoItem';
import type { RecurrenceSeries, Todo } from '../types/todo';

// 꼭 채워야 하는 칸을 비운 채 저장하면: 저장하지 않고, 칸 아래에 이유를 보여 주고, 그 칸으로 포커스를 옮긴다.
// 업체·이름은 모두 가상의 값이다.

const NOW = '2026-12-23T10:00:00'; // 수요일

// 칸에 연결된 설명(aria-describedby)의 글. 스크린리더가 칸 이름 뒤에 이어 읽는다
const descriptions = (field: HTMLElement) =>
  (field.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).map(id => document.getElementById(id)?.textContent);

describe('빈칸으로 저장할 때의 안내', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    // jsdom은 showModal/close 미구현 — open 속성만 토글하는 모킹
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
      close(this: HTMLDialogElement) { this.removeAttribute('open'); },
    });
    Object.assign(Element.prototype, { scrollIntoView: vi.fn() }); // 창 안에서 날짜 팝업을 열 때 쓴다
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    document.body.style.overflow = '';
  });

  describe('반복 일정 창', () => {
    const TEXT_ERROR = '반복할 할 일 내용을 입력해 주세요.';
    const DATE_ERROR = '기준일을 선택해 주세요.';
    const SERIES: RecurrenceSeries = {
      id: 'r1', text: '월간 점검표 제출', category: '가나시청', priority: 'medium', frequency: 'monthly',
      anchorDate: '2026-12-23', status: 'active', createdAt: '2026-12-01T09:00:00',
    };

    function setup(seriesList: RecurrenceSeries[] = []) {
      const handlers = { onClose: vi.fn(), onAdd: vi.fn(), onUpdate: vi.fn(), onEnd: vi.fn(), onResume: vi.fn(), onDelete: vi.fn() };
      const props: ComponentProps<typeof RecurrenceSeriesModal> = { isOpen: true, seriesList, todos: [], categories: [], ...handlers };
      return { ...render(<RecurrenceSeriesModal {...props} />), ...handlers, props };
    }

    const submit = () => fireEvent.click(screen.getByRole('button', { name: '반복 일정 추가' }));
    const textField = () => screen.getByRole('textbox', { name: '반복할 할 일 내용' });
    const dateField = () => screen.getByRole('button', { name: '기준일' });

    it('내용과 기준일이 모두 비면 둘 다 알리고 첫 번째 빈칸으로 간다', () => {
      const { onAdd } = setup();
      submit();

      expect(onAdd).not.toHaveBeenCalled();
      expect(textField().getAttribute('aria-invalid')).toBe('true');
      expect(descriptions(textField())).toEqual([TEXT_ERROR]);
      expect(descriptions(dateField())).toContain(DATE_ERROR);
      expect(document.activeElement).toBe(textField());
    });

    it('고친 칸의 안내만 사라지고, 다시 누르면 남은 빈칸으로 간다', () => {
      const { onAdd } = setup();
      submit();
      fireEvent.change(textField(), { target: { value: '주간 회의 자료' } });

      expect(screen.queryByText(TEXT_ERROR)).toBeNull();
      expect(textField().hasAttribute('aria-invalid')).toBe(false);
      expect(screen.getByText(DATE_ERROR)).toBeTruthy();

      submit();
      expect(onAdd).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(dateField());
    });

    it('빈칸을 모두 채우면 안내가 사라지고 등록된다', () => {
      const { onAdd } = setup();
      submit();
      fireEvent.change(textField(), { target: { value: '주간 회의 자료' } });
      fireEvent.click(dateField());
      fireEvent.click(within(screen.getByRole('dialog', { name: '날짜 선택' })).getByRole('button', { name: '2026년 12월 24일 목요일' }));

      expect(screen.queryByText(DATE_ERROR)).toBeNull();
      expect(descriptions(dateField())).toEqual(['2026-12-24']); // 고른 날짜가 칸 이름 뒤에 읽힌다

      submit();
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ text: '주간 회의 자료', anchorDate: '2026-12-24' }));
      expect(screen.queryByText(TEXT_ERROR)).toBeNull(); // 등록하며 비운 칸을 오류로 보지 않는다
    });

    it('편집에서 내용을 비우면 저장하지 않고 알리며, 취소했다가 다시 열면 안내가 남지 않는다', () => {
      const { onUpdate } = setup([SERIES]);
      const editField = () => screen.getByRole('textbox', { name: '반복 일정 내용' });
      fireEvent.click(screen.getByRole('button', { name: '편집' }));
      fireEvent.change(editField(), { target: { value: '   ' } });
      fireEvent.click(screen.getByRole('button', { name: '저장' }));

      expect(onUpdate).not.toHaveBeenCalled();
      expect(descriptions(editField())).toEqual([TEXT_ERROR]);
      expect(document.activeElement).toBe(editField());

      fireEvent.click(screen.getByRole('button', { name: '취소' }));
      fireEvent.click(screen.getByRole('button', { name: '편집' }));
      expect(screen.queryByText(TEXT_ERROR)).toBeNull();
    });

    it('창을 닫았다가 열면 안내가 남지 않는다', () => {
      const { rerender, props } = setup();
      submit();
      rerender(<RecurrenceSeriesModal {...props} isOpen={false} />);
      rerender(<RecurrenceSeriesModal {...props} isOpen />);
      expect(screen.queryByText(TEXT_ERROR)).toBeNull();
      expect(screen.queryByText(DATE_ERROR)).toBeNull();
    });
  });

  describe('할 일 카드와 수정창', () => {
    const SUB_ERROR = '하위 항목 내용을 입력해 주세요.';
    const TODO: Todo = {
      id: 't1', text: '보고서 작성', completed: false, priority: 'medium', category: '업무', createdAt: '2026-12-01T09:00:00',
      subtasks: [{ id: 's1', text: '자료 수집', completed: false }],
    };

    function setup() {
      const handlers = {
        onToggleSelect: vi.fn(), onToggleSubtasksCollapsed: vi.fn(), onToggle: vi.fn(), onDelete: vi.fn(), onPin: vi.fn(),
        onCopy: vi.fn(), onShare: vi.fn(), onKakaoShare: vi.fn(), onDuplicate: vi.fn(), onEdit: vi.fn(),
        onAddSubtask: vi.fn(), onToggleSubtask: vi.fn(), onDeleteSubtask: vi.fn(), onUpdateSubtask: vi.fn(), onReorderSubtasks: vi.fn(), onOpenMemo: vi.fn(),
      };
      render(<TodoItem todo={TODO} memos={[]} {...handlers} />);
      return handlers;
    }

    it('수정창에서 내용을 비우고 저장하면 이유를 알리고, 다시 쓰면 안내가 사라진다', () => {
      const onSave = vi.fn();
      render(<TodoEditModal todo={TODO} categories={[]} memos={[]} onSave={onSave} onClose={vi.fn()} />);
      const field = screen.getByRole('textbox', { name: '내용' });
      fireEvent.change(field, { target: { value: '  ' } });
      fireEvent.click(screen.getByRole('button', { name: '수정' }));

      expect(onSave).not.toHaveBeenCalled();
      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(descriptions(field)).toEqual(['할 일 내용을 입력해 주세요.']);
      expect(document.activeElement).toBe(field);

      fireEvent.change(field, { target: { value: '보고서 마무리' } });
      expect(field.hasAttribute('aria-invalid')).toBe(false);
      expect(screen.queryByText('할 일 내용을 입력해 주세요.')).toBeNull();
    });

    it('하위 항목을 빈 채로 추가하면 이유를 알리고, 쓰지 않고 칸을 떠나면 안내를 거둔다', () => {
      const { onAddSubtask } = setup();
      const field = screen.getByRole('textbox', { name: '새 하위 항목 내용' });
      fireEvent.click(screen.getByRole('button', { name: '하위 항목 추가' }));

      expect(onAddSubtask).not.toHaveBeenCalled();
      expect(descriptions(field)).toEqual([SUB_ERROR]);
      expect(document.activeElement).toBe(field);

      fireEvent.blur(field);
      expect(screen.queryByText(SUB_ERROR)).toBeNull();
    });

    it('하위 항목을 빈 값으로 고치면 저장하지 않고 이유를 알린다', () => {
      const { onUpdateSubtask } = setup();
      fireEvent.click(screen.getByRole('button', { name: '하위 항목 수정' }));
      const field = screen.getByRole('textbox', { name: '하위 항목 수정' });
      fireEvent.change(field, { target: { value: ' ' } });
      fireEvent.click(screen.getByRole('button', { name: '저장' }));

      expect(onUpdateSubtask).not.toHaveBeenCalled();
      expect(descriptions(field)).toEqual([SUB_ERROR]);
      expect(document.activeElement).toBe(field);
    });
  });

  describe('프로젝트 선택 창', () => {
    const ERROR = '프로젝트 이름을 입력해 주세요.';

    function setup() {
      const handlers = { onApply: vi.fn(), onClose: vi.fn() };
      render(<CategoryPickerModal categories={['업무', '개인']} value="" {...handlers} />);
      return handlers;
    }
    const apply = () => fireEvent.click(screen.getByRole('button', { name: '적용' }));

    it('직접 입력을 비우고 적용하면 창을 닫지 않고 이유를 알린다', () => {
      const { onApply, onClose } = setup();
      apply();

      const field = screen.getByRole('textbox', { name: '새 프로젝트 이름' });
      expect(onApply).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(descriptions(field)).toEqual([ERROR]);
      expect(document.activeElement).toBe(field);
    });

    it('목록에서 고르면 안내가 사라지고 그대로 적용된다', () => {
      const { onApply, onClose } = setup();
      apply();
      fireEvent.click(screen.getByRole('radio', { name: '개인' }));
      expect(screen.queryByText(ERROR)).toBeNull();

      apply();
      expect(onApply).toHaveBeenCalledWith('개인');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
