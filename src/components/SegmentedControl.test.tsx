import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup, screen, within } from '@testing-library/react';
import SegmentedControl, { SegmentButton } from './SegmentedControl';

const OPTIONS = [
  { value: 'month', label: '월' },
  { value: 'week', label: '주' },
  { value: 'day', label: '일' },
] as const;

// [버튼 글자, 눌린 상태] 목록. 스크린리더는 눌린 상태(aria-pressed)로 무엇을 골랐는지 안다
const states = (group: HTMLElement) =>
  within(group).getAllByRole('button').map(button => [button.textContent, button.getAttribute('aria-pressed')]);

describe('SegmentedControl', () => {
  afterEach(cleanup);

  it('묶음에 이름이 있고, 고른 버튼만 눌린 상태다', () => {
    render(<SegmentedControl label="보기 방식" options={OPTIONS} value="week" onChange={vi.fn()} />);
    expect(states(screen.getByRole('group', { name: '보기 방식' }))).toEqual([['월', 'false'], ['주', 'true'], ['일', 'false']]);
  });

  it('버튼을 누르면 그 값을 알린다', () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="보기 방식" options={OPTIONS} value="week" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '일' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('day');
  });

  it('따로 켜고 끄는 버튼은 고른 값과 상관없이 자기 상태를 갖는다', () => {
    const onChange = vi.fn();
    const onToggle = vi.fn();
    render(
      <SegmentedControl label="마감 조건" options={OPTIONS} value="month" onChange={onChange}>
        <SegmentButton active onClick={onToggle}>반복만</SegmentButton>
      </SegmentedControl>,
    );
    expect(states(screen.getByRole('group', { name: '마감 조건' }))).toEqual([['월', 'true'], ['주', 'false'], ['일', 'false'], ['반복만', 'true']]);

    fireEvent.click(screen.getByRole('button', { name: '반복만' }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });
});
