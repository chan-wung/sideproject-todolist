import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import TodoList from './TodoList';

// 목록이 비었을 때: 왜 비었는지에 맞는 문구를 보여 주고, 조건 때문이면 한 번에 풀 수 있게 한다.
function setup(props: Partial<ComponentProps<typeof TodoList>>) {
  const handlers = {
    onOpenMemo: vi.fn(), onToggle: vi.fn(), onDelete: vi.fn(), onPin: vi.fn(), onCopy: vi.fn(), onShare: vi.fn(), onKakaoShare: vi.fn(),
    onDuplicate: vi.fn(), onUpdate: vi.fn(), onAddSubtask: vi.fn(), onToggleSubtask: vi.fn(), onDeleteSubtask: vi.fn(),
    onToggleSubtasksCollapsed: vi.fn(), onUpdateSubtask: vi.fn(), onReorderSubtasks: vi.fn(), onReorderTodos: vi.fn(), onResetFilters: vi.fn(),
  };
  render(<TodoList todos={[]} filterStatus="active" sortKey="default" categories={[]} memos={[]} {...handlers} {...props} />);
  return handlers;
}

const message = () => screen.getByRole('status').textContent;
const resetButton = () => screen.queryByRole('button', { name: '조건 초기화' });

describe('TodoList 빈 화면 안내', () => {
  afterEach(cleanup);

  it('등록된 할 일이 하나도 없으면 추가를 권한다 (모두 완료했냐고 묻지 않는다)', () => {
    setup({ hasTodos: false, filterStatus: 'active' });
    expect(message()).toBe('할 일이 없어요. 새로운 할 일을 추가해 보세요!');
    expect(resetButton()).toBeNull();
  });

  it('조건 없이 비었으면 완료 상태 탭에 맞는 문구를 보여 준다', () => {
    setup({ hasTodos: true, filterStatus: 'active' });
    expect(message()).toBe('진행 중인 항목이 없어요. 모두 완료했나요?');
    expect(resetButton()).toBeNull();
    cleanup();

    setup({ hasTodos: true, filterStatus: 'completed' });
    expect(message()).toBe('완료된 항목이 없어요.');
  });

  it('검색·필터 때문에 비었으면 그렇다고 알리고 조건을 풀 수 있게 한다', () => {
    const { onResetFilters } = setup({ hasTodos: true, filtered: true });
    expect(message()).toBe('조건에 맞는 할 일이 없어요.');
    fireEvent.click(resetButton()!);
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });

  it('할 일이 하나도 없으면 조건이 걸려 있어도 조건 탓으로 말하지 않는다', () => {
    setup({ hasTodos: false, filtered: true });
    expect(message()).toBe('할 일이 없어요. 새로운 할 일을 추가해 보세요!');
    expect(resetButton()).toBeNull();
  });
});
