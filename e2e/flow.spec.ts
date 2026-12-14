import { expect, test } from '@playwright/test'
import { acceptAndGoChat, fillSeven, gotoConsent } from './helpers'

test.beforeEach(async ({ context }) => {
  await context.clearCookies()
})

/** 1. 入口记录渠道来源 source_channel */
test('1 入口记录 source_channel', async ({ page }) => {
  await page.goto('/?source_channel=poster_hz_01')
  await expect(page.getByTestId('entry-title')).toBeVisible()
  await expect(page.getByTestId('channel-value')).toContainText('poster_hz_01')
})

/** 2. 未勾选同意，「开始报名」按钮 disabled */
test('2 未勾选同意按钮 disabled', async ({ page }) => {
  await gotoConsent(page)
  const start = page.getByTestId('consent-start')
  await expect(start).toBeDisabled()
  await expect(page.getByTestId('consent-check')).not.toBeChecked()
})

/** 3. 未勾选同意时，不发出任何 messages 请求 */
test('3 未勾选同意不发 messages 请求', async ({ page }) => {
  let messageCalls = 0
  page.on('request', (req) => {
    if (/\/agent\/sessions\/.*\/messages/.test(req.url())) messageCalls += 1
  })
  await gotoConsent(page)
  const start = page.getByTestId('consent-start')
  // 尝试点击被禁用的按钮（force 绕过可点性检查，验证即使点了也不发请求）
  await start.click({ force: true }).catch(() => undefined)
  await page.waitForTimeout(1200)
  expect(messageCalls).toBe(0)
  await expect(page).toHaveURL(/\/consent/)
})

/** 4. 拒绝同意的出口可用，能到达政策说明页 */
test('4 不同意出口可达政策说明页', async ({ page }) => {
  await gotoConsent(page)
  await page.getByTestId('consent-decline').click()
  await expect(page).toHaveURL(/\/policy-detail/)
  await expect(page.getByText('政策说明（完整版）')).toBeVisible()
  await expect(page.getByTestId('pd-4')).toBeVisible()
})

/** 5. 7 项报名完整收集：0/7 → 7/7 */
test('5 七项收集完整 0/7 到 7/7', async ({ page }) => {
  await acceptAndGoChat(page)
  await expect(page.getByTestId('progress-text')).toContainText('0/7')
  for (const field of ['name', 'birth_ym', 'area_text', 'job_type', 'has_ebike', 'start_text', 'experience_text']) {
    await expect(page.getByTestId(`chip-${field}`)).toBeVisible()
  }
  await fillSeven(page)
  await expect(page.getByTestId('progress-text')).toContainText('7/7')
  await expect(page.getByTestId('chat-actions')).toBeVisible()
})

/** 6. 政策回答卡带「出处」标签与免责声明 */
test('6 政策卡有出处标签与免责声明', async ({ page }) => {
  await acceptAndGoChat(page)
  await fillSeven(page)
  await page.getByTestId('goto-policy').click()
  await expect(page).toHaveURL(/\/policy/)
  await expect(page.getByTestId('policy-card').first().getByTestId('source-tag')).toContainText('出处')
  await expect(page.getByTestId('policy-disclaimer')).toBeVisible()
})

/** 7. 站点卡（5 个站点）→ 选时段 → 预约 → 结果页 */
test('7 站点卡与预约到结果页', async ({ page }) => {
  await acceptAndGoChat(page)
  await fillSeven(page)
  await page.getByTestId('goto-sites').click()
  await expect(page).toHaveURL(/\/sites/)
  await expect(page.getByTestId('site-list')).toBeVisible()
  await expect(page.getByTestId('site-card')).toHaveCount(5)
  await page.getByTestId('site-book').first().click()
  await expect(page).toHaveURL(/\/booking/)
  await page.getByTestId('booking-slot').getByTestId('slot-option').first().click()
  await expect(page.getByTestId('booking-submit')).toBeEnabled()
  await page.getByTestId('booking-submit').click()
  await expect(page).toHaveURL(/\/booking\/success/)
  await expect(page.getByTestId('result-title')).toBeVisible()
  await expect(page.getByTestId('booking-id')).not.toBeEmpty()
})
