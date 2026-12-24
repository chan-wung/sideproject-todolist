import { useId, useRef, useState } from 'react';
import type { SyntheticEvent } from 'react';
import FieldError from './FieldError';
import { fieldErrorProps, useFieldErrors } from '../hooks/useFieldErrors';
import { useModalDialog } from '../hooks/useModalDialog';

interface Props {
  categories: string[];
  value: string;
  onApply: (category: string) => void;
  onClose: () => void;
}

const CUSTOM = '__custom__';

export default function CategoryPickerModal({ categories, value, onApply, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const customId = useId();
  const { ref: listRef, errors, show: showErrors, clear: clearErrors } = useFieldErrors<'custom', HTMLUListElement>();
  const isPreset = categories.includes(value);
  const [selected, setSelected] = useState(isPreset ? value : CUSTOM);
  const [customText, setCustomText] = useState(isPreset ? '' : value);

  const handleBackdropClick = useModalDialog(dialogRef, true, onClose);

  function handleEscape(e: SyntheticEvent) {
    e.stopPropagation(); // 이 창을 띄운 바깥 <dialog>까지 닫히지 않게 한다 (ConfirmModal과 같은 이유)
    onClose();
  }

  function handleApply() {
    const next = selected === CUSTOM ? customText.trim() : selected;
    if (showErrors({ custom: next ? undefined : '프로젝트 이름을 입력해 주세요.' })) return;
    onApply(next);
    onClose();
  }

  return (
    <dialog ref={dialogRef} className="category-picker-modal" aria-labelledby={titleId} onClick={handleBackdropClick} onCancel={handleEscape}>
      <div className="category-picker-modal__container">
        <div className="category-picker-modal__header">
          <h2 className="category-picker-modal__tit" id={titleId}>프로젝트 선택</h2>
          <button type="button" className="category-picker-modal__close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>
        <div className="category-picker-modal__body">
          <ul className="category-picker-modal__list" ref={listRef}>
            {categories.map(c => (
              <li key={c}>
                <label className="form-chk form-chk--radio">
                  <input
                    type="radio"
                    name="category-picker"
                    checked={selected === c}
                    onChange={() => { setSelected(c); clearErrors(); }}
                  />
                  <span className="form-chk__text">{c}</span>
                </label>
              </li>
            ))}
            <li className="category-picker-modal__custom">
              <label className="form-chk form-chk--radio">
                <input
                  type="radio"
                  name="category-picker"
                  checked={selected === CUSTOM}
                  onChange={() => setSelected(CUSTOM)}
                />
                <span className="form-chk__text">직접 입력</span>
              </label>
              <input
                type="text"
                id={customId}
                className="category-picker-modal__custom-field"
                aria-label="새 프로젝트 이름"
                {...fieldErrorProps(customId, errors.custom)}
                placeholder="새 프로젝트"
                value={customText}
                onChange={e => { setCustomText(e.target.value); setSelected(CUSTOM); clearErrors(); }}
                onFocus={() => setSelected(CUSTOM)}
                autoComplete="off"
              />
              <FieldError id={customId} text={errors.custom} />
            </li>
          </ul>
        </div>
        <div className="category-picker-modal__footer">
          <button className="btn btn--outline-gray btn--sm" type="button" onClick={onClose}>취소</button>
          <button className="btn btn--main btn--sm" type="button" onClick={handleApply}>적용</button>
        </div>
      </div>
    </dialog>
  );
}
