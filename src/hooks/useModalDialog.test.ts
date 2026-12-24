import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, cleanup } from '@testing-library/react';
import type { RefObject } from 'react';
import { useModalDialog } from './useModalDialog';

// jsdom은 HTMLDialogElement.showModal/close를 구현하지 않으므로 open 속성만 토글하는 모킹을 쓴다.
const showModal = vi.fn(function (this: HTMLDialogElement) { this.setAttribute('open', ''); });
const close = vi.fn(function (this: HTMLDialogElement) { this.removeAttribute('open'); });

function setup(isOpen: boolean) {
  const dialog = document.createElement('dialog');
  document.body.append(dialog);
  const ref = { current: dialog } as RefObject<HTMLDialogElement>;
  const hook = renderHook(({ open }) => useModalDialog(ref, open), { initialProps: { open: isOpen } });
  return { dialog, hook };
}

describe('useModalDialog', () => {
  beforeEach(() => {
    showModal.mockClear();
    close.mockClear();
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
    document.body.style.overflow = '';
  });

  afterEach(() => {
    cleanup(); // 열린 채 남은 훅이 다음 테스트의 잠금 횟수에 섞이지 않게 한다
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    document.body.innerHTML = '';
    document.body.style.overflow = '';
  });

  it('열리면 모달로 띄우고 배경 스크롤을 잠근다', () => {
    const { dialog } = setup(true);
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('닫힌 상태로 시작하면 열지 않고 스크롤도 잠그지 않는다', () => {
    setup(false);
    expect(showModal).not.toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('');
  });

  it('isOpen이 false가 되면 닫고 스크롤 잠금을 푼다', () => {
    const { dialog, hook } = setup(true);
    hook.rerender({ open: false });
    expect(dialog.open).toBe(false);
    expect(document.body.style.overflow).toBe('');
  });

  it('false에서 true로 바뀌면 그때 열린다', () => {
    const { dialog, hook } = setup(false);
    hook.rerender({ open: true });
    expect(dialog.open).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('이미 열려 있으면 showModal을 다시 호출하지 않는다', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    const ref = { current: dialog } as RefObject<HTMLDialogElement>;
    renderHook(() => useModalDialog(ref, true));
    expect(showModal).not.toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('hidden');
  });

  describe('모달이 겹쳐 열릴 때', () => {
    it('자식만 닫으면 부모가 열려 있는 동안 스크롤 잠금을 유지하고, 마지막이 닫히면 풀린다', () => {
      const parent = setup(true);
      const child = setup(true);
      expect(document.body.style.overflow).toBe('hidden');

      child.hook.rerender({ open: false });
      expect(child.dialog.open).toBe(false);
      expect(document.body.style.overflow).toBe('hidden'); // 부모는 아직 열려 있다

      parent.hook.rerender({ open: false });
      expect(document.body.style.overflow).toBe('');
    });

    it('자식을 언마운트해도 부모의 잠금은 유지된다', () => {
      setup(true);
      const child = setup(true);
      child.hook.unmount();
      expect(document.body.style.overflow).toBe('hidden');
    });

    it('닫힌 모달 인스턴스가 다시 그려져도 열린 모달의 잠금을 풀지 않는다', () => {
      setup(true);
      const closed = setup(false);
      closed.hook.rerender({ open: false });
      expect(document.body.style.overflow).toBe('hidden');
    });

    it('첫 모달이 열리기 전의 overflow 값을 마지막에 복원한다', () => {
      document.body.style.overflow = 'scroll';
      const a = setup(true);
      const b = setup(true);
      a.hook.rerender({ open: false });
      b.hook.rerender({ open: false });
      expect(document.body.style.overflow).toBe('scroll');
    });
  });

  it('열린 채 언마운트되면 닫고 스크롤 잠금을 푼다', () => {
    const { dialog, hook } = setup(true);
    hook.unmount();
    expect(dialog.open).toBe(false);
    expect(document.body.style.overflow).toBe('');
  });

  describe('닫은 뒤의 포커스', () => {
    // 창을 연 버튼과, 창 안에서 포커스를 가진 버튼
    function setupWithFocus() {
      const opener = document.body.appendChild(document.createElement('button'));
      opener.focus();
      const { dialog, hook } = setup(true);
      const inside = dialog.appendChild(document.createElement('button'));
      inside.focus();
      return { opener, dialog, hook };
    }

    it('창이 화면에서 먼저 빠져 포커스가 사라졌으면 창을 연 버튼으로 돌려준다', () => {
      const { opener, dialog, hook } = setupWithFocus();
      dialog.remove(); // React는 화면에서 먼저 빼고 나서 정리 함수를 부른다
      expect(document.activeElement).toBe(document.body);
      hook.unmount();
      expect(document.activeElement).toBe(opener);
    });

    it('그사이 포커스가 다른 곳으로 옮겨 갔으면 건드리지 않는다', () => {
      const { dialog, hook } = setupWithFocus();
      const other = document.body.appendChild(document.createElement('button'));
      dialog.remove();
      other.focus();
      hook.unmount();
      expect(document.activeElement).toBe(other);
    });

    it('창을 연 버튼도 사라졌으면(지우기를 확인한 경우) 오류 없이 넘어간다', () => {
      const { opener, dialog, hook } = setupWithFocus();
      dialog.remove();
      opener.remove();
      expect(() => hook.unmount()).not.toThrow();
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('바깥(backdrop) 클릭', () => {
    function setupWithClose() {
      const onClose = vi.fn();
      const dialog = document.createElement('dialog');
      const inner = document.createElement('div');
      dialog.append(inner);
      document.body.append(dialog);
      const ref = { current: dialog } as RefObject<HTMLDialogElement>;
      const { result } = renderHook(() => useModalDialog(ref, true, onClose));
      const click = (target: Element) => result.current({ target } as unknown as React.MouseEvent<HTMLDialogElement>);
      return { dialog, inner, onClose, click };
    }

    it('dialog 자체(어두운 바깥)를 누르면 onClose를 부른다', () => {
      const { dialog, onClose, click } = setupWithClose();
      click(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('안쪽 내용을 누르면 닫지 않는다', () => {
      const { inner, onClose, click } = setupWithClose();
      click(inner);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('안쪽에서 누르기 시작해 바깥에서 떼면(글을 끌어 고르는 중) 닫지 않고, 바깥에서 누르기 시작하면 닫는다', () => {
      const { dialog, inner, onClose, click } = setupWithClose();
      const press = (target: Element) => target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

      press(inner);
      click(dialog); // 누른 곳과 뗀 곳이 다르면 click은 둘을 함께 감싼 <dialog>에 온다
      expect(onClose).not.toHaveBeenCalled();

      press(dialog);
      click(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('onClose를 안 넘기면 눌러도 아무 일 없다', () => {
      const dialog = document.createElement('dialog');
      document.body.append(dialog);
      const ref = { current: dialog } as RefObject<HTMLDialogElement>;
      const { result } = renderHook(() => useModalDialog(ref, true));
      expect(() => result.current({ target: dialog } as unknown as React.MouseEvent<HTMLDialogElement>)).not.toThrow();
    });
  });
});
