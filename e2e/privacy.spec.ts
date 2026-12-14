import { expect, test } from '@playwright/test'
import { acceptAndGoChat, fillSeven } from './helpers'

/** 8. AI 身份标识在 7 个关键屏都可见（顶部条常驻） */
test('8 AI 标识七屏可见', async ({ page }) => {
  await acceptAndGoChat(page)
  await fillSeven(page)

  const screens = ['/', '/consent', '/chat', '/policy', '/sites', '/booking', '/booking/success']
  for (const path of screens) {
    await page.goto(path)
    const bar = page.getByTestId('ai-bar-text')
    await expect(bar, `顶部 AI 标识在 ${path} 应可见`).toBeVisible()
    await expect(bar).toContainText('本服务由 AI 提供')
    await expect(page.getByTestId('handoff-btn')).toBeVisible()
  }
})

/** 9. 个人信息自助四项：查看 / 更正 / 下载副本 / （撤回见第 10 条） */
test('9 自助三项可用查看更正下载', async ({ page }) => {
  await acceptAndGoChat(page)
  await fillSeven(page)
  await page.goto('/me')

  // 查看
  await expect(page.getByTestId('me-name')).toContainText('张三')
  await page.getByTestId('me-view').click()
  await expect(page.getByTestId('me-progress')).toBeVisible()

  // 更正
  await page.getByTestId('me-edit').click()
  await page.getByTestId('me-name-input').fill('李四')
  await page.getByTestId('me-name-save').click()
  await expect(page.getByTestId('me-name')).toContainText('李四')

  // 下载副本
  const downloadPromise = page.waitForEvent('download', { timeout: 15_000 })
  await page.getByTestId('me-download').click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/json$/i)
})

/** 10. 撤回授权后，四处存储真清空（localStorage / sessionStorage / cookie / IndexedDB） */
test('10 撤回后四处存储清空', async ({ page }) => {
  await acceptAndGoChat(page)
  await fillSeven(page)
  await page.goto('/me')

  // 撤回前：确认本地确实有数据（否则"清空"没意义）
  const before = await page.evaluate(() => ({
    ls: window.localStorage.length,
    ss: window.sessionStorage.length,
  }))
  expect(before.ls + before.ss).toBeGreaterThan(0)

  await page.getByTestId('me-withdraw').click()
  await expect(page.getByTestId('withdraw-modal')).toBeVisible()
  await page.getByTestId('modal-confirm').click()
  await expect(page).toHaveURL(/\/end/)

  const after = await page.evaluate(async () => {
    const dbs = (await (indexedDB as unknown as { databases?: () => Promise<Array<{ name?: string }>> }).databases?.()) ?? []
    return {
      ls: window.localStorage.length,
      ss: window.sessionStorage.length,
      cookie: document.cookie,
      dbNames: dbs.map((d) => d.name).filter(Boolean) as string[],
    }
  })
  expect(after.ls).toBe(0)
  expect(after.ss).toBe(0)
  expect(after.cookie).toBe('')
  expect(after.dbNames).toHaveLength(0)
})
