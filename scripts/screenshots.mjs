/**
 * 生成 AC5 / AC6 要求的 18 张截图到 docs/evidence/
 * 用法：PW_CHROME_PATH=... node scripts/screenshots.mjs
 * 前置：mock（默认 8011）与 H5（5173，MOCK_ORIGIN 指向同一 mock）已启动
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const BASE = process.env.H5_BASE ?? 'http://127.0.0.1:5173'
const OUT = path.resolve('docs/evidence')
const SEVEN = ['张三', '1995-08', '南山区', '全职', '有', '明天', '做过 1 年']
const VIEWPORTS = [
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '414x896', width: 414, height: 896 },
]

const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), fullPage: false })

async function walkToChat(page) {
  await page.goto(`${BASE}/?source_channel=poster_hz_01`)
  await page.getByTestId('entry-start').click()
  await page.waitForURL(/\/consent/)
  await page.getByTestId('consent-check').check()
  await page.getByTestId('consent-start').click()
  await page.waitForURL(/\/chat/)
}

async function fillSeven(page) {
  for (const text of SEVEN) {
    await page.getByTestId('chat-input').fill(text)
    await page.getByTestId('chat-send').click()
    await page.getByTestId('bubble-user').last().waitFor()
  }
  await page.getByTestId('progress-text').filter({ hasText: '7/7' }).waitFor()
}

async function walkToResult(page) {
  await walkToChat(page)
  await fillSeven(page)
  await page.getByTestId('goto-sites').click()
  await page.waitForURL(/\/sites/)
  await page.getByTestId('site-book').first().click()
  await page.waitForURL(/\/booking/)
  await page.getByTestId('booking-slot').getByTestId('slot-option').first().click()
  await page.getByTestId('booking-submit').click()
  await page.waitForURL(/\/booking\/success/)
}

const browser = await chromium.launch(
  process.env.PW_CHROME_PATH ? { executablePath: process.env.PW_CHROME_PATH } : {},
)
await mkdir(OUT, { recursive: true })

// 1) 4 屏 × 3 视口 = 12 张
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
  const page = await ctx.newPage()

  await page.goto(`${BASE}/?source_channel=poster_hz_01`)
  await shot(page, `AC5-入口-${vp.name}.png`)

  await page.getByTestId('entry-start').click()
  await page.waitForURL(/\/consent/)
  await shot(page, `AC5-同意-${vp.name}.png`)

  await page.getByTestId('consent-check').check()
  await page.getByTestId('consent-start').click()
  await page.waitForURL(/\/chat/)
  await fillSeven(page)
  await shot(page, `AC5-对话-${vp.name}.png`)

  await page.goto(`${BASE}/booking/success`)
  await shot(page, `AC5-结果-${vp.name}.png`)

  await ctx.close()
}

// 2) 字体 150%：3 屏 = 3 张
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } })
  const page = await ctx.newPage()
  for (const [pathName, file] of [
    ['/', 'AC5-字150-入口-375x667.png'],
    ['/chat', 'AC5-字150-对话-375x667.png'],
    ['/sites', 'AC5-字150-站点-375x667.png'],
  ]) {
    await page.goto(BASE + pathName)
    await page.addStyleTag({ content: 'html { font-size: 150% !important; }' })
    await shot(page, file)
  }
  await ctx.close()
}

// 3) 断网前后 = 2 张
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  await walkToChat(page)
  await fillSeven(page)
  await ctx.setOffline(true)
  await page.getByTestId('chat-input').fill('全职')
  await page.getByTestId('chat-send').click()
  await page.waitForTimeout(1500)
  await shot(page, 'AC6-断网中-390x844.png')
  await ctx.setOffline(false)
  await page.waitForTimeout(2000)
  await shot(page, 'AC6-恢复后-390x844.png')
  await ctx.close()
}

// 4) 撤回清空 = 1 张
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  await walkToResult(page)
  await page.goto(`${BASE}/me`)
  await page.getByTestId('me-withdraw').click()
  await page.getByTestId('withdraw-modal').waitFor()
  await shot(page, 'AC4-撤回确认-390x844.png')
  await page.getByTestId('modal-confirm').click()
  await page.waitForURL(/\/end/)
  await shot(page, 'AC4-撤回完成-390x844.png')
  await ctx.close()
}

await browser.close()
console.log('screenshots done ->', OUT)
