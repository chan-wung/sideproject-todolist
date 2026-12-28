import { test, expect, type Locator, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

// 실제 브라우저에서 확인하는 핵심 흐름. 데이터는 모두 가상의 값이고, 테스트마다 새 브라우저 컨텍스트(빈 저장소)로 시작한다.

const todoField = (page: Page) => page.getByRole('textbox', { name: '할 일 내용' })

const todo = (page: Page, text: string) => page.locator('.todo-item__txt', { hasText: text })

// 문서 가로 폭이 화면 폭을 넘지 않는다. 실패하면 화면 밖으로 나간 요소를 메시지에 보여 준다 (환경마다 글꼴이 달라 원인을 바로 알 수 있게).
async function expectNoHorizontalOverflow(page: Page, width: number) {
  const { scrollWidth, offenders } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    offenders: Array.from(document.querySelectorAll('body *'))
      .filter(el => el.getBoundingClientRect().right > window.innerWidth + 0.5)
      .slice(0, 6)
      .map(el => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 50)} right=${Math.round(el.getBoundingClientRect().right)}`),
  }))
  expect(scrollWidth, `넘친 요소: ${offenders.join(' | ')}`).toBeLessThanOrEqual(width)
}

async function addTodo(page: Page, text: string) {
  await todoField(page).fill(text)
  await todoField(page).press('Enter')
  await expect(todo(page, text)).toBeVisible()
}

test.describe('할 일 CRUD와 새로고침', () => {
  test('추가한 할 일은 새로고침해도 남고, 삭제하면 사라진다', async ({ page }) => {
    await page.goto('/todos')
    await addTodo(page, 'E2E 보고서 작성')

    await page.reload()
    await expect(todo(page, 'E2E 보고서 작성')).toBeVisible()

    await page.getByRole('button', { name: '삭제', exact: true }).first().click()
    await page.locator('dialog.confirm-modal').getByRole('button', { name: '삭제' }).click()
    await expect(todo(page, 'E2E 보고서 작성')).toHaveCount(0)

    await page.reload()
    await expect(todo(page, 'E2E 보고서 작성')).toHaveCount(0)
  })

  test('완료하면 진행 중 목록에서 빠지고 새로고침해도 유지된다', async ({ page }) => {
    await page.goto('/todos')
    await addTodo(page, 'E2E 완료할 일')
    await page.locator('.todo-item__check').first().click()
    await expect(todo(page, 'E2E 완료할 일')).toHaveCount(0) // 기본 필터는 진행 중

    await page.reload()
    await expect(todo(page, 'E2E 완료할 일')).toHaveCount(0)
  })
})

test.describe('키보드 조작', () => {
  test('마우스 없이 Tab과 Space로 할 일을 완료하고, 지금 있는 체크박스가 점선으로 보인다', async ({ page }) => {
    await page.goto('/todos')
    await addTodo(page, 'E2E 키보드 업무')
    const checkbox = page.getByRole('checkbox', { name: '완료: E2E 키보드 업무' })

    // 입력창에서 출발해 Tab만으로 체크박스에 닿는다
    for (let i = 0; i < 40 && !(await checkbox.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab')
    await expect(checkbox).toBeFocused()
    expect(await checkbox.evaluate(el => getComputedStyle(el.nextElementSibling!, '::before').outlineStyle)).toBe('dashed')

    await page.keyboard.press('Space')
    await expect(todo(page, 'E2E 키보드 업무')).toHaveCount(0) // 기본 필터는 진행 중
  })
})

test.describe('쓰던 글 보존', () => {
  test('할 일 입력창에 쓰던 글은 다른 화면에 다녀와도 남는다', async ({ page }) => {
    await page.goto('/todos')
    await todoField(page).fill('쓰다 만 글')

    await page.getByRole('link', { name: '메모장' }).first().click()
    await expect(page).toHaveURL(/\/memo$/)
    await page.getByRole('link', { name: '할 일' }).first().click()

    await expect(todoField(page)).toHaveValue('쓰다 만 글')
  })
})

test.describe('한글 입력(IME)', () => {
  test('조합 중 Enter는 등록하지 않고, 확정한 뒤 Enter는 등록한다', async ({ page }) => {
    await page.goto('/todos')
    await todoField(page).click()
    const cdp = await page.context().newCDPSession(page)

    await cdp.send('Input.imeSetComposition', { text: '한', selectionStart: 1, selectionEnd: 1 })
    await page.keyboard.press('Enter') // 조합 중
    await expect(page.locator('.todo-list__item')).toHaveCount(0)

    // 실제 IME는 조합 중 Enter를 삼키지만 CDP로 흉내 낸 Enter는 줄바꿈이 남는다. 여기서는 "등록되지 않는다"만 본다.
    await todoField(page).fill('한') // 조합이 끝난 상태
    await page.keyboard.press('Enter')
    await expect(page.locator('.todo-list__item')).toHaveCount(1)
  })
})

test.describe('백업 왕복', () => {
  test('내보낸 파일을 저장소를 비운 뒤 가져오면 할 일이 돌아온다', async ({ page }, testInfo) => {
    await page.goto('/todos')
    await addTodo(page, 'E2E 백업 업무')

    const profile = page.locator('.profile-menu--nav')
    await profile.getByTitle('프로필 메뉴').click()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      profile.getByRole('button', { name: '내보내기', exact: true }).click(),
    ])
    const file = testInfo.outputPath('backup.json')
    await download.saveAs(file)
    expect(JSON.parse(readFileSync(file, 'utf-8')).todos).toHaveLength(1)

    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(todo(page, 'E2E 백업 업무')).toHaveCount(0)

    await page.locator('input[type="file"]').first().setInputFiles(file)
    const dialog = page.locator('dialog.confirm-modal')
    await expect(dialog).toContainText('할 일 1건')
    await dialog.getByRole('button', { name: '가져오기' }).click()

    await expect(todo(page, 'E2E 백업 업무')).toBeVisible()
    await page.reload()
    await expect(todo(page, 'E2E 백업 업무')).toBeVisible()
  })
})

test.describe('오프라인 재시작', () => {
  test('한 번 접속한 뒤에는 오프라인에서도 앱이 열리고 직접 주소도 열린다', async ({ page, context }) => {
    await page.goto('/todos')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload() // 서비스 워커가 화면을 맡게 한다
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await addTodo(page, 'E2E 오프라인 업무')

    await context.setOffline(true)
    await page.reload()
    await expect(todo(page, 'E2E 오프라인 업무')).toBeVisible()

    await page.goto('/report') // 경로로 바로 들어가도 index.html로 처리된다
    await expect(page.getByRole('heading', { name: '주간보고', level: 1 })).toBeVisible()
  })
})

test.describe('두 탭 충돌', () => {
  test('한 탭이 데이터를 바꾸면 다른 탭은 덮어쓰지 않고 안내를 띄운다', async ({ context }) => {
    const a = await context.newPage()
    const b = await context.newPage()
    await a.goto('/todos')
    await b.goto('/todos')

    await addTodo(a, 'E2E A탭 업무')

    // B는 같은 저장소의 변경을 실제 storage 이벤트로 알게 된다
    await expect(b.getByText(/다른 탭\(또는 창\)에서 데이터가 바뀌었습니다/)).toBeVisible()
    await b.getByRole('button', { name: '다른 탭 내용 불러오기' }).click()
    await expect(todo(b, 'E2E A탭 업무')).toBeVisible()
    await expect(b.getByText(/다른 탭\(또는 창\)에서 데이터가 바뀌었습니다/)).toHaveCount(0)
  })

  test('이 탭의 내용으로 계속하면 안내가 사라지고 이후 저장된다', async ({ context }) => {
    const a = await context.newPage()
    const b = await context.newPage()
    await a.goto('/todos')
    await b.goto('/todos')

    await addTodo(a, 'E2E A탭 업무')
    await expect(b.getByText(/다른 탭\(또는 창\)에서 데이터가 바뀌었습니다/)).toBeVisible()

    await b.getByRole('button', { name: '이 탭 내용으로 계속' }).click()
    await expect(b.getByText(/다른 탭\(또는 창\)에서 데이터가 바뀌었습니다/)).toHaveCount(0)
    await addTodo(b, 'E2E B탭 업무')

    await b.reload()
    await expect(todo(b, 'E2E B탭 업무')).toBeVisible()
  })

  test('편집 없이 이 탭의 내용으로 계속해도 새로고침 뒤 이 탭 내용이 남는다', async ({ context }) => {
    const a = await context.newPage()
    const b = await context.newPage()
    await a.goto('/todos')
    await b.goto('/todos')
    await addTodo(a, 'E2E 먼저 쓴 탭 업무') // 이 탭(b)은 비어 있는 채로 알림만 받는다
    await expect(b.getByText(/다른 탭\(또는 창\)에서 데이터가 바뀌었습니다/)).toBeVisible()

    await b.getByRole('button', { name: '이 탭 내용으로 계속' }).click() // 추가 편집 없이 선택
    await expect(b.getByText(/다른 탭\(또는 창\)에서 데이터가 바뀌었습니다/)).toHaveCount(0)

    await b.reload()
    await expect(todo(b, 'E2E 먼저 쓴 탭 업무')).toHaveCount(0) // 이 탭의 내용(빈 목록)이 저장됐다
  })
})

test.describe('저장 데이터 안내', () => {
  test('할 일이 멀쩡하면 다시 열어도 손상 안내가 없고, 예전 버전이 잘못 남긴 보관본도 사라진다', async ({ page }) => {
    await page.goto('/todos')
    await addTodo(page, 'E2E 멀쩡한 업무')
    await page.evaluate(() => localStorage.setItem('todolist-corrupt:todolist-last-backup', 'null'))
    for (let i = 0; i < 2; i++) {
      await page.reload()
      await expect(todo(page, 'E2E 멀쩡한 업무')).toBeVisible()
      await expect(page.getByText(/읽을 수 없는 저장 데이터/)).toHaveCount(0)
    }
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('todolist-corrupt:')))).toEqual([])
  })
})

test.describe('캘린더', () => {
  test('하루에 일정이 많아도 남은 개수(+N)가 띠에 가리지 않고 칸 안에 보인다', async ({ page }) => {
    await page.goto('/todos')
    for (let i = 1; i <= 7; i++) await addTodo(page, `E2E 일정 ${i}`) // 날짜가 없으면 등록한 날(오늘)에 보인다
    await page.getByRole('link', { name: '캘린더' }).first().click()

    const more = page.locator('.calendar__more')
    await expect(more).toHaveText('+4')
    const moreBox = (await more.boundingBox())!
    const cell = (await page.locator('.calendar__day--today').boundingBox())!
    const bars = await Promise.all((await page.locator('.calendar__bar').all()).map(b => b.boundingBox()))
    expect(bars).toHaveLength(3)
    for (const bar of bars) expect(bar!.y + bar!.height).toBeLessThanOrEqual(moreBox.y)
    expect(moreBox.y + moreBox.height).toBeLessThanOrEqual(cell.y + cell.height)
  })

  test('공휴일 이름은 날짜 칸 안에 들어가 띠·개수와 겹치지 않고, 토요일 공휴일도 빨간색이다', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-08-17T10:00:00')) // 광복절 대체공휴일(월). 광복절(15일)은 토요일이다
    await page.goto('/todos')
    await addTodo(page, 'E2E 일정') // 날짜가 없으면 등록한 날(오늘)에 보인다
    await page.getByRole('link', { name: '캘린더' }).first().click()

    const cell = page.getByRole('button', { name: '8월 17일, 광복절 대체공휴일, 일정 1개' })
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      // 이름 아래에는 768px부터 띠가, 그보다 좁으면 일정 개수가 놓인다
      const below = width >= 768 ? page.locator('.calendar__bar') : cell.locator('.calendar__count')
      const [cellBox, nameBox, belowBox] = await Promise.all(
        [cell, cell.locator('.calendar__holiday'), below].map(async part => (await part.boundingBox())!),
      )
      expect(nameBox.x + nameBox.width, `${width}px`).toBeLessThanOrEqual(cellBox.x + cellBox.width)
      expect(nameBox.y + nameBox.height, `${width}px`).toBeLessThanOrEqual(belowBox.y)
      await expectNoHorizontalOverflow(page, width)
    }

    const numberColor = (day: RegExp) => page.getByRole('button', { name: day }).locator('.calendar__num').evaluate(el => getComputedStyle(el).color)
    const sunday = await numberColor(/^8월 16일/)
    expect(await numberColor(/^8월 15일/)).toBe(sunday)
    expect(await numberColor(/^8월 22일/)).not.toBe(sunday) // 공휴일이 아닌 토요일
  })
})

test.describe('날짜 선택기', () => {
  // 기간 선택기(일반 업무)와 하루 선택기(연차)를 차례로 본다
  const pickers = [
    { kind: 'task', input: '.date-range-picker__input', day: '.date-range-picker__cell--day', picked: '.date-range-picker__cell--range-start' },
    { kind: 'leave', input: '.date-picker__input', day: '.date-picker__cell--day', picked: '.date-picker__cell--selected' },
  ]

  test('일요일은 빨간색, 토요일은 파란색이고 고른 날은 주말이어도 흰 글자다', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00')) // 수요일. 오늘 칸의 색이 섞이지 않게 고정한다
    await page.goto('/todos')

    const color = (cell: Locator) => cell.first().evaluate(async el => {
      await Promise.all(el.getAnimations().map(animation => animation.finished))
      return getComputedStyle(el).color
    })
    for (const { kind, input, day, picked } of pickers) {
      await page.getByLabel('종류', { exact: true }).selectOption(kind)
      await page.locator(input).first().click()
      // 앞에서 고른 날짜가 이어져 있을 수 있어, 고르지 않은 칸만 본다
      const on = (weekday: string) => page.locator(`${day}[aria-pressed="false"][aria-label$="${weekday}"]`)
      const [red, blue, black] = [await color(on('일요일')), await color(on('토요일')), await color(on('월요일'))]
      expect(new Set([red, blue, black]).size, kind).toBe(3)

      const head = (name: string) => page.locator(day.replace('--day', '--head')).filter({ hasText: name })
      expect([await color(head('일')), await color(head('토'))], kind).toEqual([red, blue])

      for (const weekday of ['일요일', '토요일']) {
        await on(weekday).first().click()
        if (kind === 'leave') await page.locator(input).first().click() // 하루 선택기는 고르면 닫힌다
        expect(await color(page.locator(picked)), `${kind} ${weekday}`).toBe('rgb(255, 255, 255)')
        // 기간 선택기는 고르던 시작일을 버리고 새로 연다
        if (kind === 'task') { await page.keyboard.press('Escape'); await page.locator(input).first().click() }
      }
      await page.keyboard.press('Escape')
    }
  })

  test('고른 날짜에 커서를 올려도 파란 배경이 그대로라 숫자가 보인다', async ({ page }) => {
    await page.goto('/todos')

    // 고른 칸은 커서가 있든 없든 같은 배경이어야 한다
    for (const { kind, input, day, picked } of pickers) {
      await page.getByLabel('종류', { exact: true }).selectOption(kind)
      await page.locator(input).first().click()
      await page.locator(day).nth(9).click()
      if (kind === 'leave') await page.locator(input).first().click() // 하루 선택기는 고르면 닫힌다

      // 색이 바뀌는 전환이 끝난 뒤의 배경. 바로 읽으면 바뀌기 전 색이 나와 버그를 놓친다
      const background = () => page.locator(picked).evaluate(async el => {
        await Promise.all(el.getAnimations().map(animation => animation.finished))
        return getComputedStyle(el).backgroundColor
      })
      await page.locator(day).nth(20).hover()
      const rest = await background()
      await page.locator(picked).hover()
      expect(await background(), kind).toBe(rest)
      await page.keyboard.press('Escape')
    }
  })
})

test.describe('할 일 수정창', () => {
  const editor = (page: Page) => page.getByRole('dialog', { name: '할 일 수정' })
  const content = (page: Page) => editor(page).getByLabel('내용', { exact: true })
  const editButton = (page: Page) => page.locator('.todo-item').first().getByRole('button', { name: '수정', exact: true })

  async function openEditor(page: Page, ...texts: string[]) {
    await page.goto('/todos')
    for (const text of texts) await addTodo(page, text)
    await editButton(page).click()
    await expect(editor(page)).toBeVisible()
  }

  // 화면이 낮으면 팝업이 창보다 아래로 길어진다. 그때도 마지막 주까지 바로 보여야 한다
  for (const [width, height] of [[1280, 640], [320, 568]]) {
    test(`날짜 팝업의 모든 날짜가 보이고 눌리며, 고친 기간이 저장된다 (${width}×${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openEditor(page, 'E2E 수정할 업무 1', 'E2E 수정할 업무 2', 'E2E 수정할 업무 3')
      await editor(page).locator('.date-range-picker__input').click()

      const days = editor(page).locator('.date-range-picker__dropdown [data-day]')
      const covered = await days.evaluateAll(cells => cells.filter(cell => {
        const box = cell.getBoundingClientRect()
        return !cell.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
      }).map(cell => cell.textContent))
      expect(covered, '가려지거나 화면 밖에 있는 날짜').toEqual([])

      await days.filter({ hasText: /^17$/ }).click()
      await days.filter({ hasText: /^28$/ }).click()
      await editor(page).getByRole('button', { name: '수정', exact: true }).click()
      await expect(editor(page)).toHaveCount(0)
      const range = page.getByText(/기간: \S+\.17 ~ \S+\.28/)
      await expect(range).toBeVisible()
      await page.reload()
      await expect(range).toBeVisible()
    })
  }

  test('쓰던 내용이 있으면 Esc를 이어 눌러도 창이 사라지지 않고, 닫기를 골라야 닫힌다', async ({ page }) => {
    await openEditor(page, 'E2E 원래 내용')
    const question = page.getByRole('dialog', { name: '바꾼 내용을 저장하지 않고 닫을까요?' })
    await content(page).fill('E2E 고치던 내용')

    await page.keyboard.press('Escape')
    await expect(question).toBeVisible()
    await page.keyboard.press('Escape') // 물어보는 창만 닫힌다
    await expect(question).toHaveCount(0)
    await expect(content(page)).toBeFocused()

    // 두 번째부터는 브라우저가 앱에 묻지 않고 창을 닫는다. 그래도 다시 열고 물어봐야 한다
    await page.keyboard.press('Escape')
    await expect(question).toBeVisible()
    await expect(editor(page)).toBeVisible()
    await expect(content(page)).toHaveValue('E2E 고치던 내용')

    await question.getByRole('button', { name: '닫기' }).click()
    await expect(editor(page)).toHaveCount(0)
    await expect(todo(page, 'E2E 원래 내용')).toBeVisible()
  })

  test('글을 끌어 고르다 창 밖에서 놓으면 그대로 있고, 창 밖을 누르면 닫히며 포커스가 수정 버튼으로 돌아온다', async ({ page }) => {
    await openEditor(page, 'E2E 끌어서 고르기')
    const box = (await content(page).boundingBox())!
    await page.mouse.move(box.x + 60, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(30, 400, { steps: 5 })
    await page.mouse.up()
    await expect(editor(page)).toBeVisible()

    await page.mouse.click(30, 400)
    await expect(editor(page)).toHaveCount(0)
    await expect(editButton(page)).toBeFocused()
  })
})

test.describe('카드에서 여는 팝업', () => {
  // 커서를 target에 세워 둔 0.6초 동안 popup이 맨 위가 아니었던 프레임 수.
  // 한 번만 보면 팝업과 아래 카드가 번갈아 앞으로 나오는 깜빡임을 놓친다
  async function coveredFrames(page: Page, target: Locator, popup: Locator) {
    const box = (await target.boundingBox())!
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    // 팝업 왼쪽 바깥, 곧 아래 카드 위에서 들어온다. 아래 카드의 hover 효과가 남아 있어 가장 가려지기 쉬운 길이다
    await page.mouse.move((await popup.boundingBox())!.x - 20, point.y)
    await page.evaluate(() => Promise.allSettled(document.getAnimations().map(animation => animation.finished)))
    await page.mouse.move(point.x, point.y, { steps: 5 })
    return popup.evaluate((el, { x, y }) => new Promise<number>(resolve => {
      const end = performance.now() + 600
      let covered = 0
      const check = () => {
        if (!el.contains(document.elementFromPoint(x, y))) covered++
        if (performance.now() < end) requestAnimationFrame(check)
        else resolve(covered)
      }
      check()
    }), point)
  }

  // 팝업의 날짜 칸 중 아래 카드(항목)와 겹치는 첫 칸과 마지막 칸
  async function daysOver(popup: Locator, below: Locator) {
    const { y, height } = (await below.boundingBox())!
    const days = await popup.locator('[data-day]').all()
    const boxes = await Promise.all(days.map(day => day.boundingBox()))
    const over = days.filter((_, i) => boxes[i]!.y > y && boxes[i]!.y + boxes[i]!.height < y + height)
    expect(over.length, '아래 카드와 겹치는 날짜 칸이 있어야 의미가 있는 검사다').toBeGreaterThan(1)
    return [over[0], over[over.length - 1]]
  }

  // 진행 중 카드는 hover의 transform, 완료 카드는 흐리게 하는 opacity가 메뉴를 카드 안에 가둘 수 있다
  for (const status of ['진행 중', '완료']) {
    test(`${status} 카드의 더보기 메뉴가 아래 카드에 가리지 않고 맨 아래 항목까지 눌린다`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1400 })
      await page.goto('/todos')
      for (let i = 1; i <= 2; i++) await addTodo(page, `E2E 순서 업무 ${i}`)
      if (status === '완료') {
        for (let i = 0; i < 2; i++) await page.locator('.todo-item__check').first().click()
        await page.getByRole('button', { name: '완료', exact: true }).click()
      }
      await page.getByRole('button', { name: '직접 정렬', exact: true }).click()
      const titles = page.locator('.todo-item__txt')
      const [first, second] = await titles.allInnerTexts()

      await page.getByRole('button', { name: '더보기', exact: true }).first().click()
      const menu = page.locator('.todo-item__menu')
      expect(await coveredFrames(page, menu.getByRole('button', { name: '아래로 이동' }), menu)).toBe(0)
      await page.mouse.down()
      await page.mouse.up()
      await expect(titles).toHaveText([second, first])
    })
  }

  test('종료된 반복 일정을 편집할 때 날짜 선택 팝업이 아래 일정에 가리지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1400 })
    await page.addInitScript(() => {
      const series = [1, 2, 3].map(n => ({ id: `e2e-series-${n}`, text: `E2E 끝난 반복 ${n}`, category: '기본', priority: 'medium', frequency: 'weekly', anchorDate: '2026-11-02', status: 'ended', createdAt: '2026-11-02T03:00:00.000Z' }))
      localStorage.setItem('todolist-recurrence-series', JSON.stringify(series))
    })
    await page.goto('/todos')
    const profile = page.locator('.profile-menu--nav')
    await profile.getByTitle('프로필 메뉴').click()
    await profile.getByRole('button', { name: '반복 일정', exact: true }).click()
    const items = page.locator('.recurrence-modal__item')
    await items.first().getByRole('button', { name: '편집' }).click()
    await items.first().locator('.date-picker__input').first().click()

    const popup = page.locator('.date-picker__dropdown')
    for (const day of await daysOver(popup, items.nth(1))) expect(await coveredFrames(page, day, popup)).toBe(0)
  })
})

test.describe('반복 일정', () => {
  test('이번 주 기간에 매주를 걸면 바로 목록에 보이고, 다음 주 월요일에 같은 길이로 또 생긴다', async ({ page }) => {
    const cards = page.locator('.todo-item')
    await page.clock.setFixedTime(new Date('2026-11-02T10:00:00')) // 월요일
    await page.goto('/todos')
    await page.locator('.date-range-picker__input').click()
    for (const day of ['2026년 11월 2일 월요일', '2026년 11월 6일 금요일']) await page.getByRole('button', { name: day }).click()
    await page.getByLabel('반복 주기').selectOption('weekly')
    await addTodo(page, 'E2E 매주 하는 업무')
    await expect(cards).toHaveText([/기간: 2026\.11\.02 ~ 2026\.11\.06/])

    await page.clock.setFixedTime(new Date('2026-11-09T09:00:00'))
    await page.reload()
    await expect(cards).toHaveText([/기간: 2026\.11\.09 ~ 2026\.11\.13/, /2026\.11\.02 ~ 2026\.11\.06/])
  })

  test('320px 화면에서도 반복 등록 안내가 화면 안에 들어오고, 버튼을 누르면 반복 일정 창이 열린다', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/todos')
    await page.getByRole('button', { name: '상세 옵션 열기' }).click()
    await page.getByLabel('반복 주기').selectOption('weeklyFirstWorkday')
    await addTodo(page, 'E2E 첫 근무일 업무')

    const toast = page.locator('.toast')
    const box = (await toast.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    await toast.getByRole('button', { name: '반복 일정 보기' }).click()
    await expect(page.getByRole('dialog', { name: '반복 일정' })).toContainText('E2E 첫 근무일 업무')
  })
})

test.describe('좁은 화면과 동작 줄이기', () => {
  test('지난주 보고 알림 점이 아래 탭 바의 주간보고 탭 안에 뜬다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    // 지난주에 끝낸 일이 있고 아직 복사하지 않은 상태
    await page.addInitScript(() => {
      const completedAt = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      localStorage.setItem('todolist-completion-log', JSON.stringify([{ id: 'e2e-log', text: 'E2E 지난주 업무', category: '기본', priority: 'medium', completedAt }]))
    })
    await page.goto('/todos')

    const tab = page.locator('.app-nav__link', { hasText: '주간보고' })
    const dot = (await tab.getByLabel('지난주 보고 미완료').boundingBox())!
    const box = (await tab.boundingBox())!
    expect(dot.x).toBeGreaterThanOrEqual(box.x)
    expect(dot.x + dot.width).toBeLessThanOrEqual(box.x + box.width)
  })

  test('좁은 화면의 할 일 화면에서 프로필 메뉴 항목이 입력창에 가리지 않고 눌린다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/todos')
    const menu = page.locator('.profile-menu--toolbar')
    await menu.getByTitle('프로필 메뉴').click()
    const items = menu.locator('.profile-menu__link')
    await expect(items).toHaveCount(5)
    // trial: 실제로 누르지는 않고, 다른 요소에 가리지 않아 누를 수 있는지만 본다
    for (const item of await items.all()) await item.click({ trial: true, timeout: 3000 })
  })

  test('320px 화면에서 기간 선택 팝업이 화면 밖으로 넘치지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/todos')
    // 팝업을 열기 전에도 필터·정렬 막대 등이 화면 밖으로 넘치지 않는다 (글꼴이 다른 환경에서도 같아야 한다)
    await expectNoHorizontalOverflow(page, 320)
    await page.getByRole('button', { name: '상세 옵션 열기' }).click()
    await page.locator('.date-range-picker__input').first().click()

    const dropdown = page.locator('.date-range-picker__dropdown')
    await expect(dropdown).toBeVisible()
    const box = (await dropdown.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    await expectNoHorizontalOverflow(page, 320)
  })

  test('동작 줄이기를 켜면 컴포넌트 전환이 사실상 꺼지고, 끄면 그대로다', async ({ page }) => {
    const duration = () => todoField(page).evaluate(el => getComputedStyle(el).transitionDuration)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/todos')
    expect(parseFloat(await duration())).toBeLessThan(0.001)

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect(parseFloat(await duration())).toBeGreaterThanOrEqual(0.3)
  })
})
