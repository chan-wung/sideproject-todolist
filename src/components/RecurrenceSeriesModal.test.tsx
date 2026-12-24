import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup, screen, within } from '@testing-library/react';
import RecurrenceSeriesModal from './RecurrenceSeriesModal';
import type { RecurrenceSeries } from '../types/todo';

// 반복 일정 창의 종료·재개 확인. 업체·이름은 모두 가상의 값이다.

const SERIES: RecurrenceSeries = {
  id: 'r1', text: '월간 점검표 제출', category: '가나시청', priority: 'medium', frequency: 'monthly',
  anchorDate: '2026-10-23', status: 'active', createdAt: '2026-10-01T09:00:00',
};

function setup(series: Partial<RecurrenceSeries> = {}) {
  const handlers = { onClose: vi.fn(), onAdd: vi.fn(), onUpdate: vi.fn(), onEnd: vi.fn(), onResume: vi.fn(), onDelete: vi.fn() };
  render(<RecurrenceSeriesModal isOpen seriesList={[{ ...SERIES, ...series }]} todos={[]} categories={[]} {...handlers} />);
  return handlers;
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const confirmDialog = () => document.querySelector<HTMLElement>('dialog.confirm-modal');

describe('반복 일정 종료와 재개', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T10:00:00'));
    // jsdom은 showModal/close 미구현 — open 속성만 토글하는 모킹
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
      close(this: HTMLDialogElement) { this.removeAttribute('open'); },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    document.body.style.overflow = '';
  });

  it('종료를 확인하는 버튼은 삭제가 아니라 종료라고 나온다', () => {
    const { onEnd, onDelete } = setup();
    press('종료');
    const buttons = within(confirmDialog()!).getAllByRole('button').map(b => b.textContent);
    expect(buttons).toEqual(['취소', '종료']);

    fireEvent.click(within(confirmDialog()!).getByRole('button', { name: '종료' }));
    expect(onEnd).toHaveBeenCalledWith('r1');
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('종료일이 지난 일정은 종료일을 지울지 먼저 묻고, 취소하면 그대로 둔다', () => {
    const { onResume } = setup({ status: 'ended', endDate: '2026-12-22' });
    press('재개');
    expect(confirmDialog()!.textContent).toContain('종료일(2026.12.22)이 이미 지났습니다.');
    fireEvent.click(within(confirmDialog()!).getByRole('button', { name: '취소' }));
    expect(confirmDialog()).toBeNull();
    expect(onResume).not.toHaveBeenCalled();

    press('재개');
    press('지우고 재개');
    expect(onResume).toHaveBeenCalledWith('r1');
    expect(confirmDialog()).toBeNull();
  });

  it('확인창에서 Esc를 누르면 확인창만 닫히고 반복 일정 창은 남는다', () => {
    const { onClose, onDelete } = setup();
    press('삭제');
    fireEvent(confirmDialog()!, new Event('cancel', { cancelable: true })); // Esc는 가장 위 <dialog>의 cancel로 온다
    expect(confirmDialog()).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it.each([['종료일이 없으면', undefined], ['종료일이 오늘이면', '2026-12-23']])('%s 묻지 않고 바로 재개한다', (_, endDate) => {
    const { onResume } = setup({ status: 'ended', endDate });
    press('재개');
    expect(confirmDialog()).toBeNull();
    expect(onResume).toHaveBeenCalledWith('r1');
  });
});
