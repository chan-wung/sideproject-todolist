# todolist 작업 가이드

React 18 + TypeScript + Vite + SCSS로 만든 업무용 투두리스트 PWA입니다. 백엔드 없이 `localStorage`에만 저장합니다. 기능 소개는 `README.md`, 사용자에게 보이는 변경 이력은 `CHANGELOG.md`, 보류 아이디어는 `BACKLOG.md`에 있습니다.

## 명령어
```bash
npm run dev      # 개발 서버
npm run test     # vitest (한 번 실행)
npm run lint     # eslint
npm run build    # tsc -b + vite build (타입 체크 포함)
```
커밋 전에는 `lint`, `test`, `build`를 모두 통과시킵니다.

## 먼저 읽을 규칙
- `.claude/rules/git.md`: 커밋 메시지(`Scope : Message`), 푸시는 사용자 승인 후에만
- `.claude/rules/html.md`: BEM 클래스 네이밍, 시맨틱 태그, 접근성
- `.claude/rules/scss.md`: SCSS 작성·속성 순서 규칙
- 상위 폴더 `D:\wungsGit\CLAUDE.md`: `GEMINI.md`에 적힌 작업은 실행하지 않음

## 참고자료 폴더
- `참고자료/`는 사용자가 **Claude에게 참고용으로 주는 자료**(스크린샷·양식 등)를 넣는 폴더입니다. 사용자가 "이거 봐"처럼 자료를 줄 때는 먼저 이 폴더를 확인합니다.
- **커밋·푸시하지 않습니다.** `.gitignore`에 등록돼 있고, 업무 자료가 섞여 있을 수 있으니 `git add -A`/`git add .` 후에도 스테이징돼 있지 않은지 `git status`로 확인합니다.
- 자료 속 회사·사람 이름은 코드, 테스트, 스냅샷, 문서에 그대로 옮기지 않습니다. 필요하면 가짜 이름으로 바꿉니다.
- 레이아웃 참고: `D:\wungsGit\contract-monitoring`(춘천시 납품 프로젝트)의 사이드바 셸을 **구조·치수만 참고**했습니다. 그 폴더는 읽기 전용으로만 다루고, 코드·로고·폰트·시스템명·문구는 가져오지 않습니다(이 저장소가 공개일 수 있음).
- 주간보고 양식 스크린샷: 엑셀 한 칸(주 단위) 안에 `날짜 + 정기업무` 줄, 빈 줄, `[프로젝트] 내용` 줄들이 여러 줄로 들어갑니다. 주간보고 기능의 출력 형식 기준입니다.

## 코드 구조 (2026-11 리팩터링 이후)
- `src/App.tsx`: 셸 조립(툴바·사이드바·본문), 화면 선택, 토스트. 백업 내보내기·가져오기(검증 → 확인 → 적용 → 저장 결과 확인)는 `hooks/useBackupFlow`가 맡고 App은 각 상태 훅의 내보내기/교체 함수를 모아 넘긴다. **상태(`useTodos`·`useMemos`)는 여기서 들고** 화면에는 props로 내려 줌
- `src/pages/`: 화면 단위. `DashboardPage`(대시보드), `TodoPage`(할 일, 조립만), `CalendarPage`(캘린더), `MemoPage`(메모장), `WeeklyReportPage`(주간보고). 화면 이름·메뉴는 `constants/labels.ts`의 `VIEW_*`, 주소 경로(`/todos`·`/report`, 해시 `#` 없음)로 구분
- `src/components/`
  - `AppNav.tsx`: 화면 전환 메뉴. 폭 1024px 이상은 왼쪽 카드형 사이드바, 미만(태블릿·모바일)은 화면 아래에 고정되는 탭 바(아이콘+이름). 같은 마크업을 CSS로 두 모양으로 바꿈. 사이드바 맨 아래에는 `ProfileMenu`(`placement="nav"`)가 붙는다. 사이드바 접기·펴기 버튼은 메뉴가 아니라서 카드 오른쪽 위 모서리에 걸친 작은 원형 화살표로 둔다(메뉴 목록 안에 넣지 않는다)
  - `ViewLink.tsx`: 다른 화면으로 가는 링크. 진짜 `<a href="/report">`이고 그냥 누를 때만 `navigate()`로 화면을 바꾼다(Ctrl·휠 클릭은 새 탭). **화면 간 링크는 `<a href>`를 직접 쓰지 말고 이걸 쓴다**
  - `PeriodNav.tsx`: 기간(주·달) 이동 막대. 주간보고·캘린더 공용
  - `CalendarMonthView.tsx`·`CalendarTimeGrid.tsx`·`CalendarDayDetail.tsx`: 캘린더의 월 격자 / 주·일 보기(머리글+종일 줄+시간 눈금) / 고른 날 목록. `CalendarPage`는 보기 전환·기준 날짜·범위 계산만 하고 이 셋을 조립한다
  - `PageHead.tsx`: 화면 맨 위 제목 줄. 다섯 화면 공용
  - `SegmentedControl.tsx`: 여럿 중 하나를 고르는 버튼 묶음(완료 상태·마감 조건·정렬 기준·캘린더 보기). 고른 버튼은 파란 면에 흰 글자이고 `aria-pressed`로도 알린다. 같은 묶음에서 따로 켜고 끄는 버튼(`반복만`)은 `SegmentButton`을 자식으로 넣는다
  - `Badge.tsx`: 상태·분류·개수 표시(`Badge`·`PriorityBadge`·`KindBadge`). **배지에는 배경색을 넣지 않는다(연한 색도 안 됨)**. 투명 배경 + 얇은 테두리 + 글자로만 그리고, 누르는 것은 배지가 아니라 버튼으로 만든다
  - `EmptyState.tsx`: 보여 줄 항목이 없을 때의 안내. 아직 없는 것과 검색·필터 때문에 안 보이는 것을 구분하고, 뒤쪽이면 `action`에 조건을 푸는 버튼을 준다
  - `FieldError.tsx`: 입력 칸 바로 아래 오류 문구. 오류 상태와 포커스 이동은 `useFieldErrors`, 칸에 붙이는 속성은 `fieldErrorProps(id, 오류)`가 맡는다
  - `Notice.tsx`: 처리하거나 닫을 때까지 화면에 남는 안내 띠(`Notice`·`NoticeButton`). `BackupReminder`·`StorageNotice`·`UpdateNotice`·주간보고 안내가 쓴다. 잠깐 떴다 사라지는 결과 알림은 토스트다
  - `AppToolbar.tsx`: 상단 툴바(올해 남은 날 D-day + 다크모드 버튼 + 좁은 화면용 프로필 버튼). 1024px 이상에서는 화면 위에 고정(높이 64px). 다크모드 버튼은 모든 폭에서 아이콘만 보이고, 이름은 `aria-label`과 `title`로 준다
  - `ProfileMenu.tsx`: 프로필 버튼 + 드롭다운(이름 입력, 내보내기·가져오기·반복 일정·완료 이력·설정). 1024px 이상은 사이드바 맨 아래(`nav`, 위로 열림·접으면 첫 글자 원형+오른쪽으로 열림), 미만은 툴바 오른쪽 끝(`toolbar`, 둥근 버튼+아래로 열리는 팝업). 두 군데가 같은 값·동작(`ProfileMenuShared`)을 `App`에서 받는다. 메뉴 상자는 닫혀도 DOM에 남긴다(가져오기 파일 입력이 사라지면 안 됨). 다크모드는 여기 없고 툴바에 있다
  - `TodoItem.tsx`: 할 일 카드(조립만 담당). 하위 항목 `TodoItemSubtasks`, 더보기 메뉴 `TodoItemMenu`로 분리됨. 수정은 `onEdit(id)`로 알리기만 한다
  - `TodoEditModal.tsx`: 할 일 수정창. 카드가 아니라 `App`이 `editingTodoId`로 하나만 띄운다(카드 안에 두면 직접 정렬에서 창을 끌 때 카드가 끌린다). 값은 창 안의 `form` 하나로 들고, `toUpdates(form)`을 저장과 '바꾼 내용이 있는지' 판정에 같이 쓴다. 닫는 길(`×`·취소·창 바깥·`Esc`·뒤로 가기)은 모두 `requestClose`로 모여, 바꾼 내용이 있으면 `ConfirmModal`로 묻는다. `Esc`는 `keydown`이 아니라 `<dialog>`의 `cancel`로 받는다(날짜 팝업을 닫는 `Esc`가 창까지 닫지 않게). 이어 누른 `Esc`는 브라우저가 막을 수 없게 창을 닫으므로 `close`에서 다시 연다. 상자에 `overflow`를 걸면 날짜 팝업이 잘리니 `<dialog>`가 스크롤되게 둔다. 버튼은 왼쪽 `수정`·오른쪽 `취소`로 줄을 꽉 채운다(사용자가 정함)
  - `TodoInput.tsx`: 할 일 입력창. 종류를 `연차·휴가`로 고르면 글 입력칸 대신 `LeaveFields`(시각·휴가 이름·사유 칸)가 나오고, 옵션 줄에서는 `우선순위`·`프로젝트`·`반복 주기`가 숨고 `연차 종류` 셀렉트가 들어오며 상세 옵션이 자동으로 펼쳐진다(등록은 우선순위 `medium`·프로젝트 빈 값으로 고정). 수정창(`TodoEditModal`)도 연차이면 같은 칸을 숨긴다. 스크롤로 화면 위에 붙을 때 뒤가 비치지 않도록 `::before`와 배경색 그림자를 깔아 둔다
  - `TodoDateField.tsx`: 할 일 입력창과 수정창이 같이 쓰는 날짜 칸(연차는 날짜 하나 `DatePicker`, 그 밖은 시작일~마감일 `DateRangePicker`)
  - `LeaveFields.tsx`: 연차 입력칸 묶음(연차 종류 셀렉트는 빼고 시각·이름·사유·안내만. 화면만 그리고 값·등록은 `TodoInput`이 가짐)
  - `DatePickerParts.tsx`: `DatePicker`·`DateRangePicker`가 같이 쓰는 입력 칸·월 이동 헤더·요일/날짜 격자(`block` 접두사로 클래스 이름은 각 선택기 그대로). 주말 색은 캘린더와 같이 `weekendMod`로 붙이고, 오늘은 토요일의 파랑과 헷갈리지 않게 숫자 아래 점으로도 표시한다(테두리·배경은 고른 날처럼 보여 쓰지 않는다). 두 선택기의 공통 스타일은 `abstracts/_date-picker-base.scss`의 `date-picker-base` 믹스인
  - `ScrollTopButton.tsx`: 스크롤이 내려가 있을 때만 나오는 `맨 위로` 버튼(스크롤 감지 포함)
  - `icons.tsx`: 인라인 SVG 아이콘 컴포넌트(툴바·메뉴 아이콘 포함, 이모지 대신 쓴다). 일부는 `size`·`className`·`decorative`를 받는다(`size="1em"`이면 글자 크기를 따름). **글자 옆에 붙일 때는 `className="ico-text"`**: 전역 reset이 `svg`를 `display: block`으로 두기 때문에 이 클래스 없이는 줄이 바뀐다
  - `*Modal.tsx`: 모달 계열. 모두 `<dialog>` + `useModalDialog`. 다른 창 위에 뜨는 창(`ConfirmModal`·`CategoryPickerModal`)은 `onCancel`에서 `stopPropagation`한다(React가 `cancel`을 바깥 `<dialog>`까지 올려 `Esc` 한 번에 둘 다 닫힌다). 개발 서버의 StrictMode는 창을 닫았다 다시 여니, `onClose`(네이티브 `close`)를 쓸 때는 `e.currentTarget.open`이면 무시한다
  - `StorageNotice.tsx`: 화면 위 안내 — 저장 실패(내보내기·다시 저장), 읽을 수 없는 저장 데이터(원문 내려받기·보관본 지우기), 다른 탭이 데이터를 바꿈(이 탭 내용으로 계속·다른 탭 내용 불러오기). 상태는 `useStorageStatus`가 `utils/storage.ts`에서 구독한다
  - `UpdateNotice.tsx`: PWA 새 버전이 준비됐을 때의 `지금 새로고침`/`나중에` 안내 (`useUpdateReady`·`utils/pwaUpdate`)
- `src/hooks/`
  - `useTodos`: 할 일 상태와 필터·정렬·실행취소·완료 이력. 시리즈와 할 일을 **함께** 바꾸는 작업(승격·삭제·초기화·시작 시 마이그레이션)도 여기 있음
  - `useRecurrenceSeries`: 반복 시리즈 상태·저장·회차 생성·CRUD. `useTodos`가 내부에서 호출함. 화면에서 등록하는 새 시리즈는 `registerSeries`로 넣는다(첫 회차까지 만든다)
  - `useView`: 주소 경로 ↔ 현재 화면(`useSyncExternalStore`, `popstate`+자체 이벤트). `navigate(view)`로 이동, `migrateLegacyHash()`가 옛 `/#/report` 북마크를 `/report`로 바꿈(`main.tsx`에서 호출). 모르는 경로는 기본 화면(할 일)
  - `useStorageStatus`(저장 실패·손상 보관본·다른 탭 변경 구독), `useUpdateReady`(새 버전 준비 여부), `useStableCallbacks`(핸들러 주소 고정, 목록 memo용)
  - `useBackupFlow`: 백업 내보내기·가져오기 흐름(`pendingImport`·`confirmImport`·`exportBackup`·`importFile`)
  - `useCalendarMonth`: 달력에 보이는 달·월 이동·앞 빈칸·일수 (`DatePicker`·`DateRangePicker`가 같이 씀. 캘린더 화면은 `anchor` 날짜 하나로 계산하므로 쓰지 않는다)
  - `useFieldErrors`(폼의 칸별 오류: 저장을 누르면 `show`로 알리고 첫 번째 잘못된 칸으로 포커스, 값을 고치면 `clear`), `useSelection`(선택 모드), `useModalDialog`(열기/닫기·스크롤 잠금·닫은 뒤 포커스 복귀 + 바깥 클릭 닫기 핸들러를 돌려줌. 안에서 누르기 시작해 바깥에서 뗀 것은 바깥 클릭으로 보지 않음), `useKeepInViewport`(날짜 팝업이 화면 옆으로 넘치면 안으로 밀고, 창 안에서는 다 보이게 창을 스크롤), `useDismiss`, `useTheme`(라이트/다크 저장 + `body[data-theme]`), `useDayChange`, `usePersistentState`, `useMemos`, `useWeeklyReports`(주별 보고서 저장본·복사 완료 기록)
  - `useToast`(토스트 상태), `useShareActions`(복사·공유·카카오 공유 실행 + 결과 토스트)
- `src/constants/labels.ts`: 우선순위·반복 주기·업무 종류·화면 이름의 라벨과 옵션 목록
- `src/utils/`: `date`(주 계산·기간 저장 모양 `normalizeRange` 포함), `recurrence`(반복 회차의 날짜 `seriesDates`/`upcomingDates`·회차 만들기 `materializeDueOccurrences`), `kind`(`normalizeKind`), `weeklyReport`(주간보고 글 생성), `calendar`(캘린더 기간 항목 `buildCalendarItems`·띠 배치 `layoutWeek`/`layoutMonth`·주·일 보기 `sundayWeekDates`/`layoutTimed`), `calendarClass`(띠·시간 블록 클래스 `itemClass`, 주말 색 `weekendMod`), `holidays`(한국 공휴일 표와 이름 찾기 `holidayName`), `dashboard`(대시보드 숫자), `backup`(백업 파일 내려받기·`readBackupFile`로 읽기·알림 판단), `backupData`(백업 파일 읽기·검증 `parseBackup`), `leave`(연차 제목 만들기·등록 가능 여부 `leaveStatus`·제목에서 시각 읽기 `leaveTimeRange`), `share`(복사·공유와 토스트 문구), `list`(`moveItem`), `storage`(`readStorage`·`writeStorage`), `memoData`(`validateMemos`)·`weeklyReportData`(주간보고 저장 데이터 타입과 `validateWeeklyReportData`)·`todoOps`(없어진 메모의 연결 지우기 `withValidMemoLinks`·`pruneMemoLinksIn`), `todoData`(할 일·완료 이력 검증과 옛 형식 마이그레이션 `validateTodos`·`validateCompletionLog`, `toCompletionLogEntry`), `todoFilter`(`filterTodos`·`sortTodos`), `classNames`(`cx`), `text`(`truncate`)
- **화면 모양**: 각 화면의 맨 위 제목은 그 화면 자신이 공용 `PageHead`(`h1`)로 그린다(앱 공통 헤더는 없음). 제목은 카드 밖(회색 배경 위)에 두고 카드 안에는 넣지 않는다. 본문(`.todo-app`)은 최대 폭 없이 사이드바 옆 공간을 꽉 채운다(`$site_max_width`는 좁은 화면의 메뉴 상자에만 남아 있음). 할 일 화면의 `QuickNav`는 목록 위 가로 칩 줄
- **좁은 화면(1024px 미만)**: 메뉴는 아래 탭 바(`$tabbar_height` 56px, `position: fixed`)라서 본문 아래에 같은 높이의 여백(`.app-shell`의 `padding-bottom`)을 두고, `맨 위로` 버튼과 토스트는 그 위로 띄운다. 이 폭에 쓰는 스타일은 `@include below_shell`
- **겹치는 순서(`z-index`)**: 화면 위에 붙는 할 일 입력 카드·날짜 선택 팝업 100 < 상단 툴바와 좁은 화면의 프로필 메뉴 140 < 사이드바·아래 탭 바 150 < `맨 위로` 200 < 토스트. 화면 위에 뜨는 상자를 새로 만들면 입력 카드(100)보다 위인지 본다(프로필 메뉴가 30이라 입력 카드에 가려 눌리지 않은 적이 있다). **팝업을 품은 카드·목록 항목에 `transform`이나 `opacity`가 걸리면 팝업의 `z-index`가 그 안에서만 통해** 아래 항목에 가리거나, 커서를 따라 번갈아 앞으로 나와 눌리지 않는다. 그래서 할 일 카드는 더보기 메뉴가 열린 동안 `.todo-item:has(.todo-item__menu)`가 둘을 풀고(카드에 새 팝업을 넣으면 여기에 클래스를 더한다), 반복 일정 창은 편집 중인 항목을 흐리게 하지 않는다
- **글자 크기**: 글자는 전부 `@include font(N)` 믹스인을 거치고, PC(1024px 이상)에서는 믹스인이 `$font_scale_pc`(1.125)를 곱한다(본문 16px → 18px). 비율을 바꾸려면 `_variables.scss`의 이 값만 고친다. `font-size`를 직접 쓰지 않는다(배율이 빠짐). 간격·상자 크기(`rem()`)는 배율을 받지 않는다
- **본문 높이**: `#root`(세로 flex, `min-height:100vh`) → `.app-shell` → `.app-shell__content` → `.todo-app` → `.todo-app__view`가 모두 `flex: 1 0 auto`로 남는 높이를 이어받는다. 푸터는 항상 맨 아래이고, 카드형 화면(`.calendar`·`.weekly-report`·`.memo-page`)은 같은 방식으로 카드가 남는 높이를 채운다. 헤더 높이는 `.app-shell`의 `padding-top`(**margin 금지**: body 밖으로 겹쳐 올라가 항상 64px 더 스크롤됨)으로만 둔다. `min-height: 100vh`를 안쪽 요소에 다시 걸지 않는다
- `src/styles/`: `main.scss`가 `abstracts → base → components` 순서로 `@import`. 컴포넌트마다 `components/_이름.scss` 한 파일. 레이아웃 폭 기준은 `$break_shell`(1024px)과 `@include shell`

## 데이터 모델 메모
- 업무 종류 `kind`: `task`(일반, `[프로젝트] 내용`) / `routine`(정기, `날짜 + 내용 완료`) / `leave`(연차·휴가, `날짜 + 내용`). 없거나 잘못된 값은 `task`. `Todo`·`RecurrenceSeries`·`CompletionLogEntry`에 모두 있고, 반복 회차와 완료 이력이 이어받음
- **프로젝트(화면 이름) = 코드의 `category`**: 화면 글자는 `프로젝트`(`춘천시청` 같은 이름이 들어가는 칸이라 업무 종류와 헷갈리지 않게 바꿈)지만 저장 필드·타입·함수 이름은 `category` 그대로다(저장 데이터·백업 호환). 화면에 보이는 새 글자는 `프로젝트`로 쓴다
- 연차·휴가의 이름·시각·사유는 `utils/leave.ts`가 **제목 한 줄**(`연차 14:00~15:00 (병원 진료)`)로 합쳐 저장한다(별도 필드 없음). 그래서 목록·완료 이력·백업·주간보고가 그대로 같이 쓴다. 등록은 할 일 입력창(`TodoInput`)에서 종류를 `연차·휴가`로 고르면 나오는 `LeaveFields`로 한다(캘린더는 보기 전용이라 연차를 등록·삭제하지 않는다)
- 기간: `Todo.startDate`(선택)가 있으면 시작일~`dueDate` 기간 업무, 없으면 마감일 하루짜리. `startDate < dueDate`일 때만 저장한다(`validateTodos`가 아니면 버림, `updateTodo`는 날짜 키가 있을 때만 바꿈). 완료 이력에도 `startDate`를 남긴다
- 반복 규칙(`utils/recurrence.ts`): 기준일·회차 날짜·커서(`lastMaterializedDate`)는 모두 **마감일 기준**이다. 매주·매월은 `spanDays`(시작일~마감일 일수, 1~365)만큼의 기간을 되풀이하고 회차를 **시작일에** 만든다(매일·매주 첫 근무일은 하루짜리). 할 일에 고른 기간은 `scheduleFrom`이 규칙으로 바꾸는데, 그 안에 세 번 이상(매일은 두 번) 돌아오면 회차의 길이가 아니라 **반복하는 동안**(`endDate`)으로 본다(1년 기간에 매주를 걸면 1년짜리 카드가 수십 장 생기던 것을 막는다). **커서가 없는 시리즈는 첫 회차를 바로 만든다**(기준일까지 기다리면 등록한 할 일이 사라진 것처럼 보인다). 그래서 커서가 오늘보다 뒤일 수 있고, 앞날 회차는 오늘이 아니라 `pendingFrom`부터 센다. 첫 회차 날이 오기 전에 주기·기준일을 고치면 `reschedule`이 그 카드를 새 날짜로 옮긴다(안 그러면 카드가 둘이 된다). 이미 시작한 회차는 건드리지 않는다
- `매주 첫 근무일`(`weeklyFirstWorkday`)은 월~금 중 공휴일(`holidayName`)과 하루 연차(`dayOffDates`: 연차·기타. 반차·시간 연차는 근무일)를 뺀 첫 날이다. 공휴일 표에 없는 해는 평일이면 근무일로 본다. 커서는 회차를 만들었을 때만 그 주 일요일로 옮긴다(연차를 나중에 넣거나 지워도 한 주에 하나)
- 캘린더는 **모든 항목**을 보여 준다: 할 일(완료 포함)은 `startDate ?? dueDate ?? 등록일` 기간에, 완료 정리된 이력(기간이 없는 옛 이력은 완료한 날)과 반복 예정 회차도 같이. 띠는 날짜 칸 층(`calendar__cells`)과 같은 자리에 겹친 별도 층(`calendar__bars`, `pointer-events: none`)이고 한 주에 3줄까지, 넘치면 **띠 층의 다음 줄**에 `+N`을 놓는다(날짜 칸 안에 두면 세 번째 띠에 가린다). 줄 수는 `layout.lanes`에서 `--calendar-rows`로 넘어가고, 날짜 칸 높이는 띠 층의 높이를 따라가므로 따로 숫자를 맞추지 않는다. `완료한 항목 숨기기` 체크박스(`todolist-pref-calendar-hide-done`)로 완료분을 뺄 수 있다
- 캘린더 보기는 `월/주/일`(`CALENDAR_VIEW_*`, 고른 값은 `todolist-pref-calendar-view`)이고 주는 **일요일 시작**이다. 보고 있는 날짜 `anchor` 하나로 세 보기를 모두 정한다. 주·일 보기의 시간 칸에는 **하루짜리 시간 연차**(제목이 `연차 HH:MM~HH:MM`)만 놓이고 나머지는 모두 `종일` 줄(할 일에는 시각 필드가 없다). 시간 칸 높이는 1시간 `rem(48)` 고정이라 블록 위치는 하루의 분(0~1440)을 %로 계산한다. 일요일은 `--color-sunday`(빨강), 토요일은 `--color-saturday`(파랑) 변수를 쓴다
- 공휴일은 저장 데이터가 아니라 `utils/holidays.ts`의 연도별 표다. 캘린더 세 보기와 고른 날 제목이 `holidayName(날짜)`로 읽어 날짜를 빨갛게 하고(`--holiday` 모디파이어, 토요일 파랑보다 우선) 이름을 붙인다. 일정이 아니므로 `CalendarItem`·띠·일정 개수에는 넣지 않는다. **해마다 할 일**: 6월 말쯤 다음 해 월력요항이 발표되면 표에 한 해를 더하고 `holidays.test.ts`에 발표된 총 공휴일 수를 적어 맞춰 본다(임시공휴일은 공고되면 더한다). `README.md`에 적힌 연도 범위도 고친다. 표에 없는 해를 보면 캘린더가 어느 해까지 있는지 알린다
- 연차·휴가는 날짜(`dueDate`) 필수·반복 불가·시작일 없음·메모 연결 없음(`addTodo`/`updateTodo`가 경계에서 지킨다: 종류를 연차로 바꾸면 시작일·메모 연결을 지우고 반복 승격을 막는다. 이미 지난 날짜로 등록·수정하면 바로 완료 처리). 날짜가 지나면 `useTodos`가 앱 시작·날짜 변경·탭 복귀 때 `completePastLeaves`(`utils/leave.ts`)로 **자동 완료**한다(완료 시각은 그날 23:59:59). 카드(`TodoItem`)는 우선순위·프로젝트·메모 연결 대신 `leaveTypeOf(제목)`으로 읽은 연차 종류를 보여 준다(종류는 따로 저장하지 않고 제목에서 읽음). 완료 이력에도 `dueDate`를 남겨 정리된 연차가 주간보고에서 날짜를 잃지 않게 함
- 백업 가져오기: `handleImportFile`이 `parseBackup`으로 검증만 하고 `pendingImport`에 담아 `ConfirmModal`(구역별 건수, `현재 데이터 내보내기` 보조 버튼)을 띄운다. 확인하면 `flushSync`로 적용해 저장 실패 여부(`getStorageStatus`)를 바로 확인한다. `version`이 `BACKUP_VERSION`보다 크면 거부. `전체 초기화`는 할 일·메모·완료 이력·반복 일정·주간보고를 비우고 설정(테마·이름)은 유지한다
- 메모 연결: `App`의 effect가 메모 id 목록/할 일/반복 시리즈가 바뀔 때 `pruneMemoLinks`로 없어진 메모의 연결을 할 일과 시리즈에서 함께 지운다. 옛 단일 메모(`todolist-memo-content`) 이행은 `useMemos`가 새 키가 없을 때 한 번만 한다
- 저장된 `null`(원문 `'null'`)은 '아직 고른 것이 없음'이라 `readStorage`가 손상으로 보지 않고 기본값으로 돌린다(`usePersistentState<string | null>(key, null)`이 이렇게 저장한다). 예전 버전이 이것을 손상으로 보고 남긴 보관본은 `main.tsx`가 앱을 열 때 `dropEmptyCorruptBackups()`로 지운다
- 여러 탭 충돌(`utils/storage.ts`): `readStorage`/`writeStorage`가 키별로 이 탭이 마지막으로 읽거나 쓴 **원문**(`known`)을 기억하고, 저장 직전 저장소 원문이 다르면(다른 탭이 바꿈. 저장소가 비어 있으면 제외) 쓰지 않고 `blocked`에 최신 값만 보관하며 `staleKeys`로 알린다. 다른 탭의 `storage` 이벤트로도 같은 상태가 된다. `StorageNotice`의 `이 탭 내용으로 계속`(`keepThisTabData`: 저장소 값을 새 기준으로 삼고 보관한 값을 저장)·`다른 탭 내용 불러오기`(새로고침)로 푼다. 새 저장 키나 백업 형식은 만들지 않았다. 한계: 키 단위 감지라서 `todolist-items`와 `todolist-recurrence-series`처럼 여러 키를 함께 바꾸는 작업이 한쪽만 막히면 구역 간 버전이 어긋날 수 있다(안내는 뜬다). 병합·CRDT는 하지 않는다. 테스트에서 상태가 섞이면 `resetStorageTracking()`을 쓴다
- 접근성 규칙: 체크박스·라디오(`.form-chk`)의 실제 입력 칸은 `display: none`이 아니라 `visually-hidden`으로 숨긴다(그래야 `Tab`과 스크린리더가 닿는다. 포커스는 `::before` 점선). 고른 상태는 색으로만 보여 주지 않고 `aria-pressed`(고르는 버튼)나 `aria-current`(지금 보고 있는 것)로도 알린다. 저장을 거부할 때는 말없이 `return`하지 않고 `useFieldErrors`로 이유를 알린다. 팝오버·더보기 메뉴는 `role="menu"`를 쓰지 않고 `aria-expanded` 버튼 + 일반 버튼 묶음이다(`useDismiss(..., { focusRef })`가 Esc로 닫을 때 포커스를 돌려주고 그 Esc가 바깥 `<dialog>`를 닫지 못하게 `preventDefault`한다). 모달 스크롤 잠금은 `useModalDialog`가 열린 모달 수로 관리한다. 날짜 선택기 날짜 칸은 `data-day`·`aria-label`(전체 날짜)·`aria-pressed`·`aria-current`를 달고 `PickerGrid`가 방향키 이동을 맡는다. 순서 이동은 끌기 외에 위/아래 버튼(할 일은 수동 정렬일 때 더보기 메뉴, 하위 항목은 항목 버튼, 메모는 더보기 메뉴)이 `onReorderTodos`/`onReorderSubtasks`/`moveItem`을 재사용한다. 새 입력칸에는 `label` 또는 `aria-label`을 달고(placeholder로 대신하지 않는다), 새 `<dialog>`에는 `useId`로 제목을 `aria-labelledby`로 연결한다
- `이번주 마감` 필터(`isThisWeek`)는 월~일 기준(이번 주에 이미 지난 날 포함)이다
- 주간보고는 하위 항목도 제목 아래에 `- 내용`으로 넣는다(연차는 제외, `하위 항목 포함` 체크박스 `todolist-pref-report-subtasks`로 끔). 같은 제목은 한 덩어리로 합치고 하위 항목은 겹치지 않게 모은다
- 주간보고의 자동 생성 글은 **완료 상태로 남은 할 일 + 완료 이력**에서 그때그때 계산함(`buildWeeklyReport`). 사용자가 직접 고친 글은 주 시작일별로 따로 저장하며, `초기화`를 누르면 저장본을 지움. 고친 주에는 저장본만 보이므로, 자동 글에는 있고 저장본에 제목 줄이 없는 덩어리를 `missingReportBlocks`로 찾아 안내하고 `mergeMissingBlocks`(`빠진 항목 넣기`)로 끼워 넣는다(저장 형식은 그대로). `텍스트 복사`한 주는 완료로 기록해 지난주 미보고 알림에 씀

## 중복을 다시 만들지 않기
같은 일을 하는 코드를 새로 쓰기 전에 아래를 먼저 씁니다.

| 하려는 일 | 쓸 것 |
|---|---|
| 모달 열기/닫기 + 스크롤 잠금 + 바깥 클릭 닫기 | `useModalDialog(ref, isOpen, onClose)`가 돌려주는 핸들러를 `<dialog onClick>`에 |
| 메뉴·팝오버 바깥 클릭/Esc 닫기 | `useDismiss(ref, open, onClose, { escape })` |
| 오늘 날짜 상태(자정·탭 복귀 때 저절로 바뀜) | `useToday()` |
| 자정·탭 복귀 때 다른 일 하기 | `useDayChange(callback)` |
| 모달 `<dialog>`의 바탕 스타일(화면 덮기·가운데 정렬·뒤 배경) | `@include modal-dialog` |
| 프로젝트를 안 정했을 때의 값 `'기본'`, 우선순위 정렬 순서 | `labels.ts`의 `DEFAULT_CATEGORY`, `PRIORITY_ORDER` |
| 우선순위·반복 주기 라벨, `<option>` 목록 | `constants/labels.ts` |
| 복사·공유 결과 토스트 문구 | `share.ts`의 `copyFeedback`/`shareFeedback`/`kakaoFeedback` |
| 배열 항목 순서 이동 | `moveItem` |
| localStorage 쓰기 / 검증해서 읽기 | `writeStorage` / `readStorage(key, parse, fallback)` |
| 할 일·완료 이력 검증·마이그레이션 | `utils/todoData.ts`(`validateTodos` 등). `hooks`에서 가져오지 않는다 |
| 메모 타입·검증 / 주간보고 저장 데이터 타입·검증 | `types/memo.ts`·`utils/memoData.ts` / `utils/weeklyReportData.ts` (훅 파일에서 가져오지 않는다) |
| 할 일 목록 필터·정렬 | `utils/todoFilter.ts`의 `filterTodos`/`sortTodos` |
| 토스트 띄우기, 복사·공유 실행 | `useToast`, `useShareActions(showToast)` |
| 조건부 클래스 이름 잇기 | `utils/classNames.ts`의 `cx(...)` (`[...].filter(Boolean).join(' ')`를 쓰지 않는다) |
| 글이 길면 줄여서(`…`) 보이기 | `utils/text.ts`의 `truncate(text, max)` |
| 날짜 선택기의 입력 칸·헤더·격자 / 공통 스타일 | `DatePickerParts` / `@include date-picker-base` |
| 글자 바로 옆 작은 아이콘 | `icons.tsx` 아이콘 + `className="ico-text"` |
| `'all'` 없는 프로젝트(`category`) 목록 | `useTodos`의 `categoryOptions` |
| 업무 종류 이름·`<option>` 목록, 값 정규화 | `KIND_LABEL`/`KIND_OPTIONS`, `normalizeKind` |
| 화면 이름·메뉴 목록 | `labels.ts`의 `VIEW_LABEL`/`VIEW_OPTIONS`, 현재 화면은 `useView` |
| 다른 화면으로 가는 링크·이동 | `ViewLink`(링크), `navigate(view)`(코드에서 이동). `location.hash`·`<a href="#/…">`를 쓰지 않는다 |
| 시작일~마감일 입력·저장 모양 | `TodoDateField`(입력 칸), `date.ts`의 `normalizeRange`(하나만 고르거나 같은 날이면 마감일만 저장) |
| 주 시작(월요일)·로컬 날짜·`2026.11.2`·`11.2` 표기, 기간 안의 날짜인지 | `date.ts`의 `startOfWeek`/`toLocalDateStr`/`formatReportDate`/`formatMonthDot`/`isInRange` |
| 달력 칸(월 이동·빈칸·일수), 칸의 날짜 문자열 | `useCalendarMonth`, `date.ts`의 `dateStr` |
| 주·달 이동 막대 | `PeriodNav` |
| 화면 맨 위 제목 줄 | `PageHead` (제목 + 옆에 붙는 보조 정보) |
| 여럿 중 하나를 고르는 버튼 묶음 | `SegmentedControl` (따로 켜고 끄는 버튼은 자식으로 `SegmentButton`) |
| 상태·분류·개수 배지 | `Badge`/`PriorityBadge`/`KindBadge` (배경색을 넣지 않는다) |
| 빈 목록·검색 결과 없음 안내 | `EmptyState` (조건 때문이면 `action`에 초기화 버튼) |
| 입력 칸의 오류 안내 | `useFieldErrors` + `fieldErrorProps` + `FieldError` |
| 화면에 남는 안내 띠 | `Notice`/`NoticeButton` (잠깐 뜨는 결과는 토스트) |
| 흰 글자를 얹는 파란 면 / 배지·오류의 작은 글자색 | `--color-main-fill` / `--color-main-text`·`--color-danger-text` 등 `--color-*-text` (`--color-main`은 다크모드에서 밝은 파랑이라 흰 글자가 안 읽힌다) |
| 저장된 시각(ISO)이 어느 날인지 | `date.ts`의 `toLocalDateStr(iso)`. `iso.slice(0, 10)`은 UTC 날짜라 한국에서 오전 9시 전이 전날이 된다 |
| 백업 파일 읽기·검증(가져오기) | `utils/backupData.ts`의 `parseBackup` (검증 실패면 아무것도 적용하지 않음) |
| 백업 파일 내려받기, 백업 알림 판단 | `utils/backup.ts`의 `downloadBackup`/`backupReminder`, 상태는 `useBackupReminder` |
| 연차 제목(이름·시각·사유) 만들기, 같은 연차인지·등록 가능한지 판별 | `utils/leave.ts`의 `composeLeaveText`/`isSameLeave`/`leaveStatus` |
| 캘린더 항목·띠 배치 | `utils/calendar.ts`의 `buildCalendarItems`/`itemsOnDate`/`layoutMonth` |
| 한 주(7칸)의 띠 배치 / 일요일 시작 주의 날짜들 / 시간 칸 배치 | `layoutWeek` / `sundayWeekDates` / `layoutTimed` (`utils/calendar.ts`) |
| 일요일 빨강·토요일 파랑 | `weekendMod(block, 요일)` + `--color-sunday`/`--color-saturday` (색을 직접 쓰지 않는다) |
| 공휴일인지, 공휴일 이름 | `utils/holidays.ts`의 `holidayName(날짜)` (날짜를 화면 코드에 직접 적지 않는다) |
| 반복 회차의 날짜(범위 안 / 다음 몇 개), 회차의 시작일 | `utils/recurrence.ts`의 `seriesDates`/`upcomingDates`, `occurrenceStart` (`occurrencesInRange`를 직접 쓰면 기간·커서·첫 근무일이 빠진다) |
| 하루를 통째로 쉬는 날 / 두 날짜 중 늦은 날 / `2026.12.28 ~ 2027.01.01` 표기 | `recurrence.ts`의 `dayOffDates(todos)` / `date.ts`의 `laterOf` / `formatDateRange` |
| 툴바·메뉴 아이콘 | `icons.tsx`(이모지를 쓰지 않는다) |
| `transition` 여러 속성 | `@include transition(color background-color)` (공백으로 이은 한 인자, 쉼표 나열 금지) |
| 특정 폭(1024px) 이상에서만 적용하는 스타일 | `@include shell` (폭 값을 직접 쓰지 않음) |
| 1024px 미만(태블릿·모바일)에서만 적용하는 스타일 | `@include below_shell` |
| 768px 이하에서만 적용하는 스타일 | `@include below_tab` (`@media (max-width: $break_tab)`를 직접 쓰지 않음) |
| 글자 크기 | `@include font(N)` (PC 배율 `$font_scale_pc`가 자동 적용됨) |
| 화면에서만 숨기고 스크린리더에는 남기기 | `.screen-out` 클래스, SCSS에서는 `@include visually-hidden` |

## 테스트와 안전장치
- **`TodoItem.test.tsx`는 스냅샷 기반 동작 고정 테스트**입니다(`__snapshots__/`). 마크업을 일부러 바꾼 경우에만 diff를 검토한 뒤 `npx vitest run -u`로 갱신합니다. 의도하지 않았는데 깨졌다면 리팩터링 실수이니 코드를 고칩니다.
- **`src/styles/badge.test.ts`는 배지 규칙을 지키는 테스트**입니다. `main.scss`를 컴파일해 배지·개수 클래스에 배경이 없는지, 배지 글자와 파란 면 위 흰 글자의 대비가 라이트·다크 모두 4.5:1 이상인지 봅니다. 배지에 덧붙이는 클래스를 새로 만들면 `BADGE_SELECTOR`에 넣습니다.
- **SCSS에서 `&--a` 안에 `:not(&--b)`를 쓰지 않습니다.** `&`가 이미 `블록__칸--a`라서 `블록__칸--a--b`라는 없는 클래스로 컴파일됩니다(날짜 선택기의 고른 날짜가 hover에서 안 보이던 원인). 이때는 클래스 이름을 그대로 적습니다.
- SCSS 파일을 나누거나 옮길 때는 전후 CSS를 비교합니다: `npx sass --quiet --no-source-map src/styles/main.scss > 파일.css` 후 `cmp`. 같아야 합니다. 믹스인으로 묶어 규칙 **순서만** 바뀌는 경우에는 `cmp` 대신 규칙 집합(선택자·`@media`·선언)이 같은지 비교합니다. `main.scss`의 `@import` 순서가 곧 캐스케이드 순서입니다. (`scss.md`는 `@use`를 언급하지만 이 프로젝트는 아직 `@import`를 씁니다.)
- 날짜에 의존하는 테스트는 `vi.useFakeTimers()` + `vi.setSystemTime(...)`으로 날짜를 고정하고, 끝나면 `vi.useRealTimers()`로 되돌립니다. 테스트 데이터의 회사·업체 이름은 가짜 이름을 씁니다(`참고자료` 규칙).
- 저장 데이터와의 호환을 깨지 않습니다. 키: `todolist-items`, `todolist-recurrence-series`, `todolist-memos-array`, `todolist-completion-log` 등(백업 알림용 `todolist-last-backup`, `todolist-backup-snooze`는 백업 파일에 들어가지 않는 설정값). 불러올 때는 `validate*`·`migrateTodo`를 거칩니다.

## 환경 주의 (Windows)
- vitest `globals`가 꺼져 있어서 Testing Library의 `cleanup()`을 `afterEach`에서 직접 호출해야 합니다.
- jsdom에는 `dialog.showModal()/close()`가 없어서 테스트에서 모킹합니다(`useModalDialog.test.ts`, `TodoItem.test.tsx` 참고).
- `core.autocrlf=true`라서 `LF will be replaced by CRLF` 경고는 정상입니다. 파일을 줄 단위로 자를 때 Git Bash의 `sed`는 `\r`을 지우니 `head`/`tail`을 씁니다.
- PowerShell에서 `npm`·`git`의 stderr 출력은 `NativeCommandError`처럼 보여도 실패가 아닌 경우가 많습니다. 결과 줄과 종료 코드로 판단합니다.
- `bash.exe.stackdump`는 Git Bash가 비정상 종료될 때 프로젝트 루트에 생기는 덤프 파일입니다. `.gitignore`에 있어 커밋되지는 않지만, **푸시할 때 프로젝트 안에 있으면 삭제**합니다.
- Bash 도구의 heredoc으로 파이썬 스크립트를 넘길 때 역슬래시 두 개가 하나로 풀려 들어갑니다(`'\n'`을 쓰려면 `chr(92)`로 만들기). 길거나 따옴표가 많은 스크립트가 `unexpected EOF` 셸 오류를 내면 파일 쓰기 도구로 스크립트 파일을 만들어 실행합니다.
- 화면 확인용 데이터를 브라우저 `localStorage`에 넣을 때는 **먼저 기존 값을 백업**합니다. 해시만 바꿔 이동하면 앱이 메모리의 옛 상태를 다시 저장소에 써서 넣은 데이터를 덮어쓸 수 있으니, 데이터를 넣은 뒤에는 주소를 바꿔 새로 불러옵니다. 끝나면 넣은 값을 지웁니다.
- 개발 서버를 띄웠다면 **그 포트의 프로세스만** 종료합니다. `taskkill /IM chrome.exe`처럼 Chrome 전체를 끄지 않습니다.

## 알려진 상태
- **실기기 미확인**: 모바일 PWA와 카카오톡 공유는 직접 눌러 확인하지 못했습니다.
- **작성 중 내용 보존 범위**: 할 일 입력창은 글을 쓰는 동안 자기 안에서만 값을 들고(`TodoInput`의 `draft`), 등록할 때와 화면을 옮겨 입력창이 사라질 때만 `App`의 `todoDraft`에 맡긴다(키마다 App 상태를 바꾸면 카드 수백 장이 다시 그려져 느려졌다). 데이터 초기화는 `resetToken`을 올려 열려 있는 입력창도 비운다. 화면을 옮겨도, 하위 항목 입력(`TodoItemSubtasks`의 `subText`)은 수정창을 열었다 닫아도 남습니다. 수정창에 쓰던 내용은 닫기 전에 물어봅니다. 새로고침, 필터·정렬로 카드가 목록에서 사라지는 경우는 보존 대상이 아니고, 데이터 초기화 때는 입력창 초안도 비웁니다. 한글 조합 중 Enter는 `utils/ime.ts`의 `isImeComposing`으로 거릅니다(실제 Windows 한글 IME·모바일 입력은 아직 직접 확인하지 못했습니다).
- **엑셀 붙여넣기**: 주간보고는 `텍스트 복사` 하나뿐이다. 따옴표로 감싸 한 칸에 넣는 `엑셀 칸에 복사` 방식은 실제로 써 보니 맞지 않아 빼고 `toExcelCell`도 지웠다. 엑셀 칸을 더블클릭한 편집 상태에서 붙여넣어 한 칸에 들어가는지는 아직 확인하지 못했다.
- **화면 확인 범위**: 다크모드와 좁은 화면(폭 390px·700px·820px·1042px 프레임)에서 할 일·캘린더·주간보고·대시보드·메모장과 아래 탭 바·툴바를 눈으로 확인했다. 실제 휴대폰·태블릿 기기, 주소창이 접히는 모바일 브라우저(탭 바 위치)는 확인하지 못했다.
- **반복 일정 창의 날짜 팝업**: 화면 높이가 900px보다 낮으면 목록 칸(`.recurrence-modal__body`)이 팝업(약 366px)보다 낮아서, 아래쪽 항목을 편집할 때 팝업 윗부분부터 보이고 뒷날짜는 목록을 더 내려야 한다. 고치려면 수정창처럼 목록 칸 대신 `<dialog>`가 스크롤되게 바꾼다.
- **실행 파일(`투두리스트_실행.bat`)**: 한글이 든 배치 파일은 콘솔 코드 페이지에 따라 줄이 깨져 읽히므로(원본도 이 환경에서 깨짐) `.bat`은 ASCII 몇 줄만 두고 모든 로직과 한글 안내는 `scripts/launch.ps1`(UTF-8 **BOM 필수**)에 있다. `scripts/check-port.ps1`·`open-when-ready.ps1`은 ASCII만 쓴다(PowerShell 5.1이 BOM 없는 UTF-8을 잘못 읽음). 포트는 5173 고정(`--strictPort`), 다른 프로그램이 쓰면 종료하지 않고 안내한다. 확인한 경로: 포트 점유(다른 앱)·이미 실행 중·새로 시작·재실행 감지. 확인하지 못한 경로: Node 없음/`npm install` 실패 메시지, 바로가기에서 다른 작업 폴더로 실행(`.bat`의 `cd /d "%~dp0"`), 실제 더블클릭 시 브라우저 열림.
- **PWA**: `registerType: 'prompt'`라서 새 서비스 워커는 `UpdateNotice`에서 사용자가 `지금 새로고침`을 고를 때만 적용된다(`main.tsx`의 `registerSW`→`utils/pwaUpdate`). 글꼴 12개(약 1MB씩)는 precache하지 않고 `app-fonts` 런타임 캐시(CacheFirst, 최대 16개·1년)로 쓰인 것만 저장한다. 오프라인에서 `/report` 같은 경로는 서비스 워커의 `index.html` 내비게이션 폴백이 처리한다(빌드 산출물 `dist/sw.js`에서 확인). 오프라인 재시작은 e2e로, 새 서비스 워커로의 전환(안내 → `지금 새로고침` → 새 버전, 저장 데이터 유지)은 2026-12-28 배포 때 시험용 Chrome 프로필로 확인했다(자동화하지 않음).
- **배포(Vercel)**: `main`에 푸시하면 `utils/kakao.ts`의 `SHARE_LINK_URL` 주소로 자동 배포된다. 주소가 `/report`처럼 경로 방식이라 루트의 `vercel.json`이 **점(`.`)이 없는 경로**를 `index.html`로 돌려준다(없으면 직접 열거나 새로고침할 때 404). 점이 있는 경로는 파일로 보고 없으면 404로 둔다(없어진 글꼴 주소에 `index.html`이 200으로 나가면 서비스 워커가 그것을 글꼴로 1년간 저장할 수 있다). 그래서 화면 주소에는 점을 넣지 않는다. 다른 호스팅으로 옮기면 같은 설정이 필요하다. 개발 서버·`vite preview`는 기본으로 된다.
- **글자 배율**: PC(1024px 이상)만 1.125배로 키웠다. 상자 높이가 `rem()`으로 고정된 곳은 글자가 커져도 높이는 그대로라, 새 UI를 만들 때 PC 폭에서 글자가 넘치지 않는지 본다.
- **브라우저 통합 테스트(e2e)**: `npm run e2e`(Playwright, `e2e/app.spec.ts` 28건). 빌드한 앱을 `vite preview`(포트 4173, 개발 서버 5173과 겹치지 않음)로 띄우고 **설치된 Chrome**(`channel: 'chrome'`)을 헤드리스로 쓴다(브라우저를 내려받지 않음). 확인하는 흐름: 추가→새로고침→삭제, 완료, 키보드(`Tab`·`Space`)만으로 완료, 화면 이동 중 입력 보존, 한글 조합 중 Enter(CDP `Input.imeSetComposition`; 실제 IME와 달리 Enter가 삼켜지지 않아 줄바꿈이 남는 것은 테스트 한계이고 "등록되지 않음"만 본다), 백업 내보내기→저장소 비우기→가져오기, 서비스 워커 오프라인 재시작과 `/report` 직접 접속, 같은 컨텍스트 두 탭의 실제 `storage` 이벤트 충돌, 320px 기간 팝업, 동작 줄이기, 멀쩡한 데이터에 손상 안내가 안 뜨는지, 캘린더 `+N`이 띠에 안 가리는지(칸·띠 위치 측정), 공휴일 이름이 칸 안에서 띠·개수와 안 겹치는지(320~1280px), 좁은 화면 프로필 메뉴 항목이 눌리는지, 고른 날짜에 커서를 올려도 배경이 그대로인지, 날짜 선택기의 주말 색과 고른 주말 날짜의 흰 글자, 카드의 더보기 메뉴와 반복 일정 항목의 날짜 팝업이 아래 항목에 가리지 않고 눌리는지(깜빡임을 놓치지 않게 커서를 세워 두고 프레임마다 봄), 할 일 수정창(1280×640·320×568에서 날짜 팝업의 모든 날짜가 보이고 저장되는지, `Esc` 이어 누르기, 끌어 고르다 바깥에서 놓기, 닫은 뒤 포커스), 아래 탭 바의 지난주 보고 알림 점이 자기 탭 안에 있는지, 기간에 매주를 걸면 바로 보이고 다음 주에 같은 길이로 생기는지, 320px에서 긴 토스트가 화면 안에 있고 버튼이 눌리는지. 색을 잴 때는 `el.getAnimations()`가 끝나기를 기다린다(전환이 끝나기 전에 읽으면 바뀌기 전 색이 나와 버그를 놓친다). 단위 테스트(vitest)는 `e2e/**`를 읽지 않는다. 아직 자동화하지 않은 것: 모바일 화면, 실제 OS IME, 새 서비스 워커로의 전환(`UpdateNotice`), 실제 클립보드·카카오 공유. 선택자는 같은 글이 빠른 이동 칩과 카드에 함께 있어 `.todo-item__txt`로 좁힌다.
- **성능 측정(T14, 2026-11)**: 측정 방법은 빌드한 앱을 `vite preview`로 띄우고 설치된 Chrome(헤드리스)에서, 가짜 데이터(할 일 1,000개 중 700개 진행 중·메모 100개·완료 이력 500개)를 저장소에 넣은 뒤 키 입력→두 번째 프레임까지(`rAF` 2회)를 재는 것이다(측정 하한은 프레임 두 번 ≈ 33~66ms). 결과(중앙값, 3회 일관): 할 일 입력창 타이핑 66~82ms → **32ms**, 카드 완료 토글 95~100ms → **66ms**, 메모 타이핑 32ms(하한), 캘린더 다음 달·주 보기 전환 66ms(하한), 첫 카드까지 약 0.76~1.0초(카드 700장을 한 번에 그림, 가상화는 하지 않음). 함수 단위(1,000개): 지난주 보고 계산 1.1ms, 필터+정렬 0.2ms, 할 일 직렬화 0.4ms, 메모 100개 직렬화 0.2ms → **병목이 아니어서 손대지 않았다**(메모 입력 시 직렬화·App 재렌더, `App`의 지난주 보고 계산, 캘린더 주·일 보기의 월 배치 계산 모두 해당). 적용한 것: ① 입력 초안을 `TodoInput` 안에서 들고 있다가 등록·언마운트 때만 App에 넘김, ② `TodoItem`·`TodoList`를 `React.memo`로 감싸고 App이 목록 핸들러를 `useStableCallbacks`로 주소 고정해 넘김, ③ `useTodos`의 `filteredTodos`·`categories`를 입력이 같으면 같은 배열로 유지. **규칙: 목록 카드에 새 props를 넘길 때는 주소가 안정적인지 본다.** 핸들러는 `listHandlers`(`useStableCallbacks`)에 넣고, 렌더마다 새로 만드는 객체·배열·인라인 함수를 넘기면 memo가 깨진다(수동 정렬의 `onMoveUp`/`onMoveDown`은 인라인이라 수동 정렬에서는 memo 효과가 없다). `src/App.render.test.tsx`가 이를 지킨다.
- **글꼴 결정(T14)**: 첫 방문 전송 4.5MB 중 4.39MB가 Pretendard 4개 굵기(400·500·600·700, 각 약 1.1MB, 압축 안 된 woff)다. GmarketSans 3개(약 2.6MB)는 `.main-font`·`--font-main`에만 걸려 있고 어디서도 쓰이지 않아 한 번도 내려받지 않는다(빌드 크기만 차지, 지우지 않았다). 이 앱은 내 PC의 localhost로 쓰면 전송 비용이 사실상 없고 PWA가 쓰인 글꼴을 캐시하므로 woff2 변환·서브셋은 하지 않았다. 외부에 배포하게 되면 woff2 변환(라이선스·한글 글리프 확인 필요)과 `unicode-range` 분할을 먼저 검토한다. `_icons_new.scss`는 함수 442개(출력 없음)와 데모용 `.icon` 블록 하나뿐이라 CSS에 거의 영향이 없어 분리하지 않았다(`@import → @use` 전환과 함께 보류).
- **테스트 격리·CI**: 렌더하는 테스트 파일은 모두 `afterEach(cleanup)`을 갖고(훅 테스트 포함), fake timer는 `useRealTimers`, `vi.spyOn`은 `restoreAllMocks`로 되돌린다. `npx vitest run --sequence.shuffle.files --sequence.shuffle.tests --sequence.seed=N`으로 섞어 돌려도 통과해야 한다(시드 1~3 확인). 여러 탭/저장 상태를 건드리는 테스트는 `resetStorageTracking()`을 쓴다. `.github/workflows/ci.yml`이 push(main)·PR마다 `check`(`npm ci` → lint → test → build)와 `e2e`(`npm run e2e`) 두 작업을 돌린다(Node 22, 배포·비밀키 없음, 실제 러너에서 통과하는 것을 확인했다). 테스트 경고 중 `Both esbuild and oxc options were set`·`esbuild option ... deprecated`는 `@vitejs/plugin-react`(Vite 5용)가 vitest 하위 Vite 8에서 내는 설정 경고이고, `Not implemented: navigation to another Document`는 jsdom이 링크 이동을 구현하지 않아서 나는 메시지다. 둘 다 실패가 아니다.
- **통합 테스트**: `src/App.test.tsx`가 백업 가져오기(확인·취소·버전 거부)·전체 초기화·메모 연결 정리를, `src/App.flows.test.tsx`가 백업 내보내기→가져오기 왕복(다섯 구역)과 주간보고 복사 성공/실패 기록을 앱 전체로 확인한다. `<dialog>`의 `showModal`/`close`를 모킹하고 `vi.useFakeTimers({ shouldAdvanceTime: true })`를 쓴다.
- **반복 일정 재개**: 종료일이 지난 시리즈(`utils/recurrence.ts`의 `isPastEnd`)는 다음 점검 때 저절로 종료되므로, `재개`는 종료일을 지우고 다시 시작한다. 화면에서는 지우기 전에 확인창으로 묻는다. `ConfirmModal`의 확인 버튼 기본 글자는 `삭제`이니 지우는 일이 아니면 `confirmLabel`을 꼭 준다.
- **작은 동작 차이**: 반복 회차 카드에서 종류를 바꾸면 그 회차만 바뀌고 시리즈 종류는 그대로입니다. 이전 완료 이력의 연차는 `dueDate`가 없어 주간보고에 들어가지 않습니다. `매주 첫 근무일`의 첫 회차는 미리 만들어지므로, 그 뒤에 그날 연차를 넣어도 카드의 날짜는 그대로입니다(다음 회차부터 피함). 반복 일정 창에는 기간의 길이를 바꾸는 칸이 없습니다(할 일로 다시 등록).
- **진행 상태**: 처음 계획한 1~6단계(대시보드, 캘린더, 백업 알림 포함)와, 그 뒤의 개선 계획(`plans.md`의 T01~T15)을 구현했고, 2026-11 재검수(8절)에서 나온 R01~R10도 수정했습니다(손상 원문 보호·중복 ID 등 검증, 저장 결과 판정·연결 키 저장 순서, 하위 항목 Undo, 320px 팝업·동작 줄이기). 각 작업에서 확인하지 못한 것은 이 '알려진 상태'와 해당 항목에 적어 두었습니다. 남은 것은 아래 보류 항목, 실기기·실제 OS IME 확인입니다.
- **시작 화면**: 메뉴 맨 위는 `대시보드`지만 처음 열리는 화면(`DEFAULT_VIEW`)은 `할 일`입니다. 바꾸려면 `labels.ts`의 `DEFAULT_VIEW`를 고칩니다.
- **보류한 작업**: `@import → @use` 전환, `_icons_new.scss`(약 2,700줄) 분리. 두 가지 모두 급하지 않음.

## 작업 흐름
1. 기능 작업을 마칩니다.
2. 커밋 전에 **직전 변경분만이 아니라 코드베이스 전체**에서 리팩터링할 곳이 있는지 점검합니다.
3. 리팩터링은 기능 커밋과 섞지 않고 별도 `refactor` 커밋으로 나눕니다. 큰 구조 변경은 **동작 고정 테스트를 먼저 커밋**한 뒤 진행합니다.
4. `git status`·`git diff`로 의도한 파일만 바뀌었는지 요약 보고하고, 푸시는 사용자 승인을 받은 뒤에 합니다. 푸시 직전에 프로젝트 루트에 `bash.exe.stackdump`가 있으면 지웁니다.
5. 사용자에게 보이는 변경만 `CHANGELOG.md`(`YY.MM.DD` 헤더)에 적습니다. 순수 리팩터링은 적지 않습니다.
