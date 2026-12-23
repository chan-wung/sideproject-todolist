import { useCallback, useEffect, useRef, useState } from 'react';

/** 칸 이름 → 오류 문구. 문구가 없는(undefined) 칸은 오류가 아니다 */
type FieldErrors<K extends string> = Partial<Record<K, string>>;

/** 오류가 있는 입력 칸에 붙이는 속성. 오류 문구는 같은 id로 <FieldError>가 보여 준다 */
export function fieldErrorProps(id: string, error?: string) {
  return error ? ({ 'aria-invalid': true, 'aria-describedby': `${id}-error` } as const) : {};
}

const hasAny = (errors: object) => Object.values(errors).some(Boolean);

/**
 * 폼의 칸별 오류. 저장을 누르면 show로 오류를 보여 주고(첫 번째 잘못된 칸으로 포커스가 간다),
 * 값을 고치면 clear로 그 칸의 오류만 지운다. ref는 칸들을 감싼 요소에 단다.
 */
export function useFieldErrors<K extends string, E extends HTMLElement = HTMLFormElement>() {
  const ref = useRef<E>(null);
  const [errors, setErrors] = useState<FieldErrors<K>>({});
  const focusNext = useRef(false);

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    // 날짜 칸은 버튼이라 aria-invalid를 쓸 수 없어 data-invalid로 표시한다
    ref.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
  }, [errors]);

  /** 고친 칸의 오류를 지운다. 인자가 없으면 모두 지운다 */
  const clear = useCallback((...names: K[]) => {
    setErrors(current => {
      if (!hasAny(current)) return current; // 지울 것이 없으면 다시 그리지 않는다
      if (names.length === 0) return {};
      const next = { ...current };
      for (const name of names) delete next[name];
      return next;
    });
  }, []);

  /** 오류를 보여 준다. 하나라도 있으면 true를 돌려주니 저장을 멈추면 된다 */
  const show = useCallback((next: FieldErrors<K>): boolean => {
    if (!hasAny(next)) {
      clear();
      return false;
    }
    focusNext.current = true;
    setErrors(next);
    return true;
  }, [clear]);

  return { ref, errors, show, clear };
}
