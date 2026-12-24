import { useRef } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { useKeepInViewport } from './useKeepInViewport';

function Popup() {
  const ref = useRef<HTMLDivElement>(null);
  useKeepInViewport(ref, true);
  return <div ref={ref}>팝업</div>;
}

describe('useKeepInViewport', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    Object.assign(Element.prototype, { scrollIntoView }); // jsdom 미구현
  });
  afterEach(() => {
    cleanup();
    scrollIntoView.mockClear();
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  });

  it('창(<dialog>) 안에서 열린 팝업은 다 보이도록 창을 스크롤한다', () => {
    render(<dialog open><Popup /></dialog>);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });

  it('본문에서 열린 팝업은 화면을 스크롤하지 않는다', () => {
    render(<Popup />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
