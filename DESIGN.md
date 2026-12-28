---
omd: 0.1
brand: parkchanwung Todo List
bootstrapped_from: toss
bootstrapped_at: 2026-06-15
---

<!-- omd:unresolved: color.primary-intent — Toss UI primary is #3182f6 (blue500). This project uses #0064FF (Toss brand blue) as the UI interactive color. This is intentional: the UI was tuned for a richer, more saturated blue on web canvas. If you want to realign to TDS Mobile canonical, set $main-color: #3182f6 in _variables.scss. -->

# Design System — parkchanwung Todo List

## 1. Visual Theme & Atmosphere

A personal productivity tool built on calm, minimal principles inspired by Toss — the Korean fintech super-app. The canvas is pure white (`#ffffff`) with a light grey surface (`#F2F4F6`) as the page background, creating a clear card-lifts-from-page depth without heavy shadow drama. The primary interactive blue (`#0064FF`) is used exclusively for CTAs, active states, and selection highlights.

The atmosphere is clean and focused. Cards have 16px radius corners and single-layer shadows. Typography runs on Pretendard — Korea's most readable sans-serif — in four weights (400, 500, 600, 700). No decorative elements, no illustrations, no gradients on functional surfaces.

**Key characteristics:**
- Todo Blue (`#0064FF`) as the single interactive accent — all tappable/clickable elements
- Pretendard with Korean-Latin balance, 400/500/600/700 weight discipline
- `#F2F4F6` page background creates depth without shadows on cards
- Priority indicated by left border only (3px colored stripe), not background fills
- Segmented controls use a neutral grey container; the selected button is filled with blue and has white text
- Badges are outline-only: no background fill, thin border, colored text

## 2. Color Palette & Roles

### Primary
- **Todo Blue** (`#0064FF`): Primary interactive color — buttons, links, active tabs, toggle states, focus rings.
- **Blue Hover** (`#0050CC`): Pressed/hover state for blue elements.
- **Blue Light 5** (`#EBF3FF`): Informational surface — subtle tinted backgrounds, notice bars.
- **Blue Light 10** (`#D2E5FF`): Stronger blue tint — active item backgrounds.
- **Blue Light 20** (`#A6C8FF`): Medium blue tint — hover fills, trend chart bars.

### Neutral
- **Dark Charcoal** (`#191F28`): Primary heading text. Warm near-black.
- **Body** (`#191F28`, `--txt-color-base`): Default body text — same value as headings; hierarchy comes from size and weight.
- **Sub** (`#4E5968`, `--color-neutral-text`): Secondary text that must stay readable (maps to Toss grey700).
- **Muted** (`#8B95A1`): Placeholder, caption, secondary labels.
- **Surface** (`#F2F4F6`): Page background.
- **White** (`#FFFFFF`): Card background, input background.

### Border
- **Border Default** (`#E5E8EB`): Card borders, input borders, dividers.
- **Border Strong** (`#D1D6DB`): Emphasized borders, active input outline.

### Semantic
- **Error Red** (`#E52E2C`): Destructive actions, overdue indicators, error states.
- **Success Green** (`#11AE5B`): Completion indicators.
- **Warning Yellow** (`#FFB904`): Medium priority, caution states.

### Text-safe Colors
The colors above are tuned for fills and borders and are too light for small text on a card. Small colored text uses these variables instead; each keeps at least 4.5:1 contrast on the card background in both themes.

| Variable | Light | Dark | Use |
|---|---|---|---|
| `--color-main-text` | `#0057E0` | `#7DB4FF` | Project badge, count badge |
| `--color-danger-text` | `#C92A2A` | `#FF7B7B` | High priority badge, field errors, holiday names |
| `--color-warning-text` | `#8A5B00` | `#FFC94D` | Medium priority badge |
| `--color-success-text` | `#0B7A3F` | `#4CD08A` | Low priority badge |
| `--color-neutral-text` | `#4E5968` | `#C4C9D0` | Task kind badge, empty-state text |

**Blue Fill** (`--color-main-fill`, `#0064FF` in both themes) is the surface behind white text: selected segment, primary button. Don't use `--color-main` for that — it turns light blue (`#5AA0FF`) in dark mode and white text on it drops to 2.66:1.

### Dark Mode
- Background: `#0D0D0D` | Card: `#1C1C1E` | Border: `rgba(255,255,255,0.25)`
- Blue: `#5AA0FF` | Blue tints: 5% `#0D1F3A` | 10% `#122850` | 20% `#1A3D78`

## 3. Typography Rules

### Font Family
- **Primary**: `"Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`
- **Secondary (brand accent)**: `"GmarketSans"` — used only for special accent text, never body

### Type Scale (Pretendard)

| Role | Size | Weight | Use |
|---|---|---|---|
| App Title | 28px / 2.8rem | 700 | Todo List main heading |
| Section Header | 20px / 2rem | 700 | Section titles, modal headers |
| Card Title | 18px / 1.8rem | 700 | Todo item text |
| Subtitle | 16px / 1.6rem | 600 | Navigation, list headers |
| Body | 14px / 1.4rem | 400 | Standard UI text, descriptions |
| Body Small | 13px / 1.3rem | 500 | Metadata, secondary labels |
| Caption | 12px / 1.2rem | 500 | Timestamps, fine print |
| Badge | 12px / 1.2rem | 600 | Status, category, and count badges |
| Micro | 11px / 1.1rem | 500 | Field labels, compact controls, calendar labels |

### Principles
- **Four weights, full discipline**: 400 (body), 500 (metadata and compact controls), 600 (emphasis, navigation, and badges), 700 (headings and primary actions)
- **Letter spacing**: -0.5px on display headings only; normal elsewhere
- **Line height**: 1.5 for body, 1.3-1.4 for headings
- **rem base**: 10px (`$font_size_base: 10px`) — 1.4rem = 14px

### SCSS mixin usage
Always use `@include font(size, weight)` — never `font-size` or `font-weight` directly:
```scss
@include font(14);           // 1.4rem, Regular 400
@include font(18, "Bold");   // 1.8rem, 700
@include font(13, "Medium"); // 1.3rem, 500
```

## 4. Component Stylings

### Buttons

**Primary (`.btn--main`)**
- Background: `#0064FF`
- Text: `#ffffff`
- Border: none
- Radius: 8px
- Padding: 0 20px
- Font: 14px / 600
- Hover: `darken(#0064FF, 8%)`
- Use: Add todo, confirm actions

**Outline Gray (`.btn--outline-gray`)**
- Background: transparent
- Text, Border(1px): `var(--color-neutral-text)` (다크모드에서는 밝은 회색으로 바뀜)
- Radius: 8px
- Hover, Focus: `#555555` 배경 + 흰 글자
- Use: Cancel, secondary actions

**Size modifiers**: `--sm` (height 34px, 13px), `--lg` (height 52px, 16px)

### Inputs (`.todo-input__field`, `.form-item__input`)
- Height: 45px
- Border: 1px solid `#E5E8EB`
- Radius: 8px
- Padding: 0 15px
- Font: 14px / 400
- Placeholder: `#8B95A1`
- Focus: border `#0064FF`, no box-shadow fill
- Background: `#ffffff`

### Cards (`.todo-item`)
- Background: `#ffffff`
- Border: none (shadow defines edge)
- Border-left: 3px solid (priority color indicator only)
- Radius: 16px
- Padding: 16px 20px
- Shadow: `0 1px 3px rgba(0,0,0,0.05), 0 4px 12px rgba(0,0,0,0.04)`
- Hover shadow: `0 2px 8px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.06)` + `translateY(-1px)`

**Priority left borders:**
- High: `#E52E2C`
- Medium: `#FFB904`
- Low: `#11AE5B`

**Pinned card:**
- Border-left: `#0064FF`
- Shadow: `0 1px 3px rgba(#0064FF, 0.12), 0 4px 16px rgba(#0064FF, 0.16)`

### Badges (`Badge`, `PriorityBadge`, `KindBadge`)
- Background: **none** — never a fill, not even a soft tint
- Border: 1px solid, the text color at 35% opacity
- Radius: 100px (pill)
- Padding: 2px 8px
- Font: 12px / 600
- Tones: priority High `danger` / Medium `warning` / Low `success`, project (`category` field) `main`, task kind `neutral`
- `outline` (full-strength border) marks something ended, `dashed` something still to come (upcoming recurrence)
- The text carries the meaning; color only supports it
- A badge is never clickable. If it does something, it is a button
- The count inside a segmented button is a plain bold number, not a badge

### Segmented Controls (`SegmentedControl`)
- Use: pick one of several — status, due range, sort order, calendar view
- Container: `var(--color-tab-bg)` (`rgba(0,0,0,0.07)`, dark `rgba(255,255,255,0.08)`), 10px radius, 3px padding; wraps to the next line on narrow screens
- Button: min-height 34px, 8px radius, 13px / 500
- Unselected: transparent background, body text color
- Selected: `var(--color-main-fill)` background, white text, `0 1px 4px rgba(0,0,0,0.12)` shadow
- The group has an accessible name and every button has `aria-pressed` — selection is never color alone
- Transition: background-color, box-shadow, color

### Empty States (`EmptyState`)
- One sentence saying why it is empty, plus one button out when there is one
- "Nothing registered yet" and "hidden by the current search or filter" are different messages; the second always offers a reset button (`조건 초기화`, `검색 지우기`)
- Page or list: centered, 14px, optional 36px icon. Inside a card or popup (`inline`): one left-aligned 13px line, no padding
- Text: `var(--color-neutral-text)`

### Field Errors (`FieldError` + `useFieldErrors`)
- A rejected save always says why: red border on the field, message right below it, focus on the first wrong field. A button that can't be used yet is `disabled` instead
- Message: 13px / 500, `var(--color-danger-text)`, says what to do (`할 일 내용을 입력해 주세요.`)
- The message disappears as soon as that field is edited
- Exception: the sticky todo input answers with a toast, not a line below the field

### Date Pickers (`DatePicker`, `DateRangePicker`)
- Weekday names and day numbers: Sunday `var(--color-sunday)`, Saturday `var(--color-saturday)`, same as the calendar
- Today: bold number with a 4px dot under it. No ring or fill — those read as the picked day
- Picked day: `var(--color-main-fill)` background with white text, on weekends too

### Notices (`Notice`, `NoticeButton`)
- For messages that stay until handled: backup reminder, storage problems, new version, weekly-report gaps. Short-lived results use a toast
- `main`: Blue Light 5 background, Blue Light 20 border. `danger`: only when data may be lost
- Radius 16px (8px inside a card), buttons 44px high, the recommended action filled

### Modals / Dialogs
- Background: `#ffffff`
- Radius: 16px
- Padding: 28px 24px
- Shadow: `0 20px 60px rgba(0,0,0,0.2)`
- Backdrop: `rgba(0,0,0,0.5)`
- 입력 창(할 일 수정 `TodoEditModal`): 최대 폭 640px, radius 12px. 제목 줄 + 칸(768px 이상 두 칸씩, 미만 한 칸씩) + 버튼 줄. 버튼은 높이 54px로 줄을 반씩 꽉 채우고 **왼쪽이 `수정`, 오른쪽이 `취소`**. 창이 화면보다 길면 창 전체가 스크롤되고 버튼 줄은 화면 아래에 붙어 있음

### Toasts
- Background: `#191F28` (dark charcoal for info) or white with red border for error
- Error toast: white bg, `lighten($red, 25%)` border, red left accent 4px
- Width: fits its text but stays 16px inside both screen edges. Long messages wrap (`keep-all`); the action label never wraps

## 5. Layout Principles

### Spacing (8px base unit)
- xs: 4px | sm: 8px | md: 12px | base: 16px | lg: 20px | xl: 24px | xxl: 32px

### Container
- 앱 셸: 폭 **1024px 이상**(`$break_shell`)은 왼쪽 카드형 사이드바(폭 276px, 접으면 100px) + 위에 고정되는 툴바(높이 64px) + 본문. 본문(`.todo-app`)은 최대 폭 없이 사이드바 옆 공간을 꽉 채운다. 1024px 미만은 사이드바 대신 화면 아래에 고정되는 탭 바(높이 56px)이고 본문 아래에 같은 높이의 여백을 둔다
- 헤더 높이는 `.app-shell`의 `padding-top`으로만 둔다 (margin 금지)
- 각 화면의 제목(`h1`)은 그 화면이 공용 `PageHead`로 카드 밖(회색 배경 위)에 그린다
- 카드형 화면(캘린더·주간보고·메모장)은 남는 높이를 카드가 채운다
- Card gap: 8px between todo items

### Horizontal padding
- App content: 16-20px
- Card internal: 20px horizontal

### Depth philosophy
Cards sit on `#F2F4F6` grey. White cards on grey background creates natural depth. Shadow is minimal — trust comes from clarity, not elevation drama.

## 6. Depth & Elevation

| Level | Treatment | Use |
|---|---|---|
| Flat | No shadow | Page background, inline text |
| Subtle | `0 1px 3px rgba(0,0,0,0.05)` | Resting cards |
| Standard | `0 2px 8px rgba(0,0,0,0.08)` | Input form, elevated cards |
| Elevated | `0 4px 12px rgba(0,0,0,0.12)` | Scroll-top button, dropdowns |
| Modal | `0 20px 60px rgba(0,0,0,0.20)` | Dialogs, sidebars |

No colored shadows except for pinned items (blue tinted) and destructive elements (red tinted).

## 7. Do's and Don'ts

### Do
- Use `#0064FF` for all interactive elements — only where user can click
- Use `border-left: 3px solid` for priority — never background color on resting cards
- Use `rgba(0,0,0,0.07)` grey for segmented control containers
- Use `var(--color-main-fill)` + white text for the selected button of a segmented control
- Use `var(--color-*-text)` for small colored text such as badges and field errors
- Use the shared parts (`Badge`, `SegmentedControl`, `EmptyState`, `FieldError`, `Notice`) before writing new markup
- Use Pretendard 400/500/600/700 only
- Use `@include font()` mixin — never raw `font-size` / `font-weight`
- Use `var(--color-white)`, `var(--color-bg)` CSS vars for dark mode support
- Use `$main-color` SCSS var for blue; avoid hardcoding `#0064FF` in components

### Don't
- Don't give a badge a background color — no fill, no soft tint; border + text only
- Don't put white text on `var(--color-main)` — it is light blue in dark mode; use `var(--color-main-fill)`
- Don't use `--color-main-5` blue tint as tab/sort container backgrounds — use grey `rgba(0,0,0,0.07)`
- Don't add box-shadow to resting state borders — choose one: border OR shadow
- Don't use `!important` except in utility classes
- Don't add background fills to todo cards for priority — left border only
- Don't use `font-size` or `font-weight` directly in SCSS components
- Don't use GmarketSans for body/UI text — Pretendard only for UI
- Don't add decorative elements: no gradients, illustrations, or multi-color palettes
- Don't use `border-left-width: 4px` on cards — use 3px

## 8. Responsive Behavior

### Breakpoints
| Name | Width | Changes |
|---|---|---|
| Mobile | < 768px | Single column, reduced padding, bottom tab bar |
| Tablet | 768px–1023px | Side-by-side groups possible, bottom tab bar |
| Desktop shell | ≥ 1024px | Sidebar + fixed toolbar, content fills the remaining width, PC font scale ×1.125 |

`@include shell`(≥1024px), `@include below_shell`(<1024px), `@include below_tab`(≤768px)만 쓰고 폭 값을 직접 쓰지 않는다. 글자는 모두 `@include font(N)`을 거치며 PC(≥1024px)에서는 `$font_scale_pc`(1.125)가 곱해진다(본문 16px → 18px). 간격·상자 크기(`rem()`)는 배율을 받지 않는다.

### Sticky Behavior
- Todo input: `position: sticky; top: 16px; z-index: 100` (≥1024px에서는 고정 툴바 아래인 `top: 80px`)
- Scroll-top button: 스크롤이 내려가 있을 때만(`window.scrollY > 0`) 나타나고, 좁은 화면에서는 아래 탭 바 위로 띄운다

## 9. Agent Prompt Guide

### Quick Color Reference
- Primary CTA: `#0064FF`
- CTA Hover: `#0050CC`
- Page Background: `#F2F4F6`
- Card Background: `#FFFFFF`
- Heading text: `#191F28`
- Body text: `#191F28` (use `var(--txt-color-base)`)
- Caption / muted: `#8B95A1`
- Placeholder: `#8B95A1`
- Border: `#E5E8EB`
- Priority High: `#E52E2C` | Medium: `#FFB904` | Low: `#11AE5B`

### SCSS Variables in `_variables.scss`
```scss
$main-color: #0064FF;
$main-color5:  #EBF3FF;
$main-color10: #D2E5FF;
$main-color20: #A6C8FF;
$font_color: #191F28;
$font_form_color: #8B95A1;
$border_color: #E5E8EB;
```

### File Structure
```
src/styles/
  abstracts/  _variables.scss, _mixins.scss, _icons.scss, _icons_new.scss, _date-picker-base.scss
  base/       _reset.scss, _typography.scss, _accessibility.scss, _utilities.scss, _custom-scroll.scss
  components/ 컴포넌트마다 한 파일: _app-shell, _app-nav, _toolbar, _profile-menu, _page-head,
              _todo-app, _todo-input, _todo-item, _todo-edit-modal, _todo-list, _filter-bar, _bulk-bar, _due-summary, _quick-nav,
              _calendar, _calendar-time, _dashboard, _memo-page, _weekly-report, _period-nav,
              _date-picker, _date-range-picker, _form, _form-chk, _button, _toast,
              _settings-modal, _confirm-modal, _completion-log-modal, _recurrence-series-modal, _category-picker-modal,
              _badge, _segmented, _empty-state, _notice, _leave-fields, _app-footer
  main.scss   (@import 순서가 곧 캐스케이드 순서: abstracts → base → components. 이 프로젝트는 아직 @use가 아니라 @import를 쓴다)
```

### Example component patterns
- Todo card: white bg, `border-left: 3px solid $priority-color`, `border-radius: 16px`, shadow subtle
- Selected segment: `var(--color-main-fill)` + white text on a `rgba(0,0,0,0.07)` grey container, `box-shadow: 0 1px 4px rgba(0,0,0,0.12)`
- Badge: no background, 1px border, `border-radius: 100px`, `padding: 2px 8px`, 12px/600

## 10. Voice & Tone

Calm, direct, practical. This is a tool used in real work — voice reflects that: short Korean labels, no emoji in task text, no hype copy. Errors explain exactly what went wrong and what to do. Empty states offer one action.

| Context | Tone |
|---|---|
| Button labels | Short Korean verb (`추가`, `저장`, `삭제`) |
| Placeholder | Guiding, not demanding (`예: 업무, 개인...`) |
| Error / toast | Specific one-line message, no `오류가 발생했습니다` |
| Empty state | One sentence why, one action button |
| Confirmation | Question form + `삭제할까요?`, not `정말 삭제하시겠습니까?` |

## 11. Brand Narrative

<!-- omd:limitation Reference §11 requires project-specific facts. Replace before shipping; do not fabricate. -->

[FILL IN: parkchanwung의 개인 프로젝트. 회사 업무와 개인 할 일을 동시에 관리하기 위한 생산성 도구. 시작 시점, 핵심 thesis 한 문장 추가 권장.]

## 12. Principles

1. **UI Blue is interaction-only.** `#0064FF` appears where the user can click. Never on decorative borders, illustrations, or headings.
2. **Priority speaks through the left border.** The 3px left stripe is the only priority signal on resting cards. No background fills for priority on default state.
3. **The selected option is solid blue.** Tab and sort containers stay neutral grey; only the selected button is filled (`--color-main-fill` + white text), so the current choice reads at a glance in both themes.
4. **One shadow per surface.** Cards have shadow; borders removed. Inputs have borders; shadow removed. Never both.
5. **Dark mode via CSS variables.** All colors reference `var(--color-*)` or `var(--txt-color-*)`. Never hardcode hex in components.
6. **Font via mixin only.** `@include font(size, weight)` everywhere — no raw `font-size` or `font-weight` in component SCSS.
7. **Accessibility first.** Buttons always have `type="button"`. Icon-only buttons always have `aria-label`. Decorative content has `aria-hidden="true"`. Custom checkboxes and radios keep the real input visually hidden, never `display: none`, so the keyboard can reach it.
8. **Badges have no background.** Transparent, thin border, colored text — everywhere in the app.

## 13. Personas

<!-- omd:limitation Reference §13 requires project-specific personas. Replace before shipping; do not fabricate. -->

[FILL IN: 실제 사용 시나리오 기반 페르소나 추가 권장. 예: 회사 업무 목록 관리하는 개발자, 개인 일정 추적하는 직장인 등]

## 14. States

| State | Treatment |
|---|---|
| **Empty (no todos)** | 아이콘 + 한 줄 안내 (`var(--color-neutral-text)`)로 할 일 추가를 권함. 일러스트/이미지 없음 |
| **Empty (filtered)** | `조건에 맞는 할 일이 없어요.` + `조건 초기화` 버튼. 검색어·마감·프로젝트·반복 조건만 풀고 완료 상태 탭은 그대로 둠 |
| **Error (field)** | 칸 바로 아래 오류 문구 + 빨간 테두리, 첫 번째 잘못된 칸으로 포커스. 누를 수 있는 저장 버튼이 말없이 무시하는 일은 없게 함 |
| **Loading** | 없음 — localStorage는 동기 읽기, 로딩 상태 불필요 |
| **Error (import)** | 토스트 메시지로 구체적 실패 이유 표시 |
| **Completed item** | `opacity: 0.65`, 텍스트에 `line-through`. 고의적으로 흐리게 — 완료된 것은 뒤로 물러남 |
| **Overdue item** | `background: lighten($red, 46%)`, `border-left: $red` — 경고 없이 조용하게 강조 |
| **Pinned item** | `border-left: $main-color`, 파란 tinted shadow — 같은 카드, 다른 아우라 |
| **Disabled** | `opacity: 0.5`, `pointer-events: none` |

## 15. Motion & Easing

| Token | Duration | Use |
|---|---|---|
| instant | 0ms | Checkbox toggles |
| fast | 150ms | Hover, focus ring |
| standard | 250ms | Card hover lift, tab switch |
| slow | 350ms | Scroll-top button fade, modal open |

**Easing**: `ease` (all.3s) as default via `@include transition()`. No spring/bounce except scroll-top button `translateY(-2px)` on hover.

**Scroll-top button**: `position: fixed; right: 24px; bottom: 24px`. Appears when the page is scrolled down (`window.scrollY > 0`, scroll listener — no `IntersectionObserver`). Hover: `translateY(-2px)` + darker blue.

**Card hover**: `translateY(-1px)` + shadow increase over 250ms `ease`.

`base/_reset.scss`에 `@media (prefers-reduced-motion: reduce)` 공통 규칙이 있어 전환·애니메이션·부드러운 스크롤을 사실상 끈다(개별 컴포넌트에서 다시 켜지 않는다).
