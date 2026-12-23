// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';

// 화면에 쓰이는 CSS(main.scss를 컴파일한 결과)로 배지 규칙을 지킨다.
//  1) 배지와 개수 표시에는 배경색을 넣지 않는다 (연한 색도 안 된다)
//  2) 배지 글자는 라이트·다크 모두 배경과 대비 4.5:1 이상이다
const css = compile(fileURLToPath(new URL('./main.scss', import.meta.url)), {
  silenceDeprecations: ['import', 'global-builtin', 'color-functions'],
}).css.replace(/@charset[^;]*;|\/\*[\s\S]*?\*\//g, ''); // 선택자 앞에 붙는 @charset과 주석은 뺀다

const rules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g), ([, selector, body]) => ({ selector: selector.trim(), body }));

// 배지(.badge와 그 변형), 배지에 덧붙는 클래스, 버튼 안의 개수
const BADGE_SELECTOR = /\.(badge(--[\w-]+)?|segmented__count|calendar__count|memo-page__item-count)(?![\w-])/;

// :root 또는 다크모드 블록에 선언된 CSS 변수
function variables(selector: string): Record<string, string> {
  const bodies = rules.filter(rule => rule.selector.split(/\s*,\s*/).includes(selector)).map(rule => rule.body);
  return Object.fromEntries(bodies.flatMap(body => Array.from(body.matchAll(/(--[\w-]+):\s*([^;]+);?/g), ([, name, value]) => [name, value.trim()])));
}

function luminance(hex: string): number {
  const full = hex.length === 4 ? hex.replace(/[\da-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const LIGHT = variables(':root');
const DARK = { ...LIGHT, ...variables('[data-theme=dark]') };

describe('배지 스타일', () => {
  it('배지와 개수 표시에는 배경이 없다', () => {
    const badgeRules = rules.filter(rule => BADGE_SELECTOR.test(rule.selector));
    expect(badgeRules.length).toBeGreaterThan(5); // 클래스 이름이 바뀌어 아무것도 검사하지 않는 일을 막는다
    const withBackground = badgeRules.filter(rule => /(^|[\s;])background(-color|-image)?\s*:/.test(rule.body));
    expect(withBackground.map(rule => rule.selector)).toEqual([]);
  });

  it.each([['라이트', LIGHT], ['다크', DARK]])('%s: 배지 글자색은 놓이는 배경과 대비 4.5:1 이상이다', (_, theme) => {
    const texts = ['--color-main-text', '--color-danger-text', '--color-warning-text', '--color-success-text', '--color-neutral-text'];
    const backgrounds = ['--color-white', '--color-bg', '--color-main-5']; // 카드 / 캘린더 아래 상세 / 대시보드 강조 카드
    const low = texts.flatMap(text => backgrounds
      .map(background => ({ pair: `${text} on ${background}`, ratio: contrast(theme[text], theme[background]) }))
      .filter(({ ratio }) => !(ratio >= 4.5))); // 값을 못 읽어 NaN이어도 걸리게 한다
    expect(low).toEqual([]);
  });

  it.each([['라이트', LIGHT], ['다크', DARK]])('%s: 고른 버튼의 흰 글자는 파란 면과 대비 4.5:1 이상이다', (_, theme) => {
    expect(contrast(theme['--color-on-accent'], theme['--color-main-fill'])).toBeGreaterThanOrEqual(4.5);
  });
});
