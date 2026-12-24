import { useEffect, useRef } from 'react';
import type { MouseEvent, RefObject } from 'react';

// 열린 모달 수와, 첫 모달이 열리기 전의 body overflow 값. 모달이 겹쳐 열려도(설정 위 확인창)
// 자식만 닫았을 때 부모가 아직 열려 있으면 스크롤 잠금을 유지하고, 마지막 모달이 닫힐 때만 원래 값으로 되돌린다.
let openCount = 0;
let savedOverflow = '';

function lockScroll() {
  if (openCount === 0) savedOverflow = document.body.style.overflow;
  openCount += 1;
  document.body.style.overflow = 'hidden';
}

function unlockScroll() {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) document.body.style.overflow = savedOverflow;
}

// 창이 화면에서 먼저 빠지면 브라우저가 포커스를 돌려주지 못해 body에 남는다. 그때 창을 연 버튼으로 돌려준다.
function restoreFocus(opener: Element | null) {
  if (document.activeElement !== document.body) return; // 이미 돌아갔거나 다른 곳으로 옮겨 갔다
  if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
}

// <dialog>를 모달로 열고 닫으면서 배경 스크롤을 잠근다.
// 마운트될 때만 열리는 모달(ConfirmModal 등)은 isOpen에 true를 넘기면 된다.
// 돌려주는 함수를 <dialog onClick>에 달면 어두운 바깥(backdrop)을 눌렀을 때 onClose가 불린다.
export function useModalDialog(dialogRef: RefObject<HTMLDialogElement>, isOpen: boolean, onClose?: () => void) {
  // 글을 끌어 고르다가 어두운 바깥에서 손을 떼도 click은 <dialog>에 온다. 바깥을 누른 것과 구별하려고 누르기 시작한 곳을 기억한다
  const pressedInside = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen) {
      dialog?.close(); // 닫힌 모달은 잠금에 손대지 않는다 (다른 열린 모달의 잠금을 풀면 안 된다)
      return;
    }
    const opener = document.activeElement;
    const rememberPress = (e: Event) => { pressedInside.current = e.target !== dialog; };
    if (dialog && !dialog.open) dialog.showModal();
    dialog?.addEventListener('mousedown', rememberPress);
    lockScroll();
    return () => {
      dialog?.removeEventListener('mousedown', rememberPress);
      unlockScroll();
      if (dialog?.open) dialog.close();
      restoreFocus(opener);
    };
  }, [dialogRef, isOpen]);

  return function handleBackdropClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === dialogRef.current && !pressedInside.current) onClose?.();
  };
}
