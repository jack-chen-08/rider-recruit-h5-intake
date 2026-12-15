import { expect, test } from '@playwright/test'
import { acceptAndGoChat, fillSeven } from './helpers'

const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT ?? '8011'}`

test.beforeEach(async ({ context }) => {
  await context.clearCookies()
})

/** 走到预约结果页 */
async function gotoResult(page: import('@playwright/test').Page): Promise<void> {
  await acceptAndGoChat(page)
  await fillSeven(page)
  await page.getByTestId('goto-sites').click()
  await page.getByTestId('site-book').first().click()
  await page.getByTestId('booking-slot').getByTestId('slot-option').first().click()
  await page.getByTestId('booking-submit').click()
  await expect(page).toHaveURL(/\/booking\/success/)
  await expect(page.getByTestId('booking-id')).not.toBeEmpty()
}

/** 13. 结果页四件套：导航 / 到站须知 / 站长虚拟号 / 改约·取消 */
test('13 结果页导航须知虚拟号与改约取消', async ({ page }) => {
  await gotoResult(page)

  await expect(page.getByTestId('result-arrival')).toBeVisible()
  await expect(page.getByTestId('result-arrival-list').locator('li')).toHaveCount(4)

  const call = page.getByTestId('result-call')
  await expect(call).toContainText('虚拟号')
  await expect(call).toHaveAttribute('href', /^tel:\d+$/)
  await expect(page.getByTestId('result-call-note')).toContainText('不会暴露')

  const nav = page.getByTestId('result-nav')
  await expect(nav).toBeVisible()
  await expect(nav).toHaveAttribute('href', /openstreetmap\.org/)
  await expect(nav).toHaveAttribute('target', '_blank')

  // 改约 -> 回到预约页且带上站点 id
  await page.getByTestId('result-reschedule').click()
  await expect(page).toHaveURL(/\/booking\?site=st_demo_\d+/)
  await page.goBack()
  await expect(page).toHaveURL(/\/booking\/success/)

  // 取消 -> 状态改已取消 + 提示
  await page.getByTestId('result-cancel').click()
  await expect(page.getByTestId('result-status')).toContainText('已取消')
  await expect(page.getByTestId('result-notice')).toContainText('已取消')
})

/** 14. 语音输入按钮存在；环境不支持时回退文字输入，不阻断对话 */
test('14 语音不可用回退文字输入', async ({ page }) => {
  await page.addInitScript(() => {
    // 模拟不支持 Web Speech 的浏览器
    const w = window as unknown as Record<string, unknown>
    delete w.SpeechRecognition
    delete w.webkitSpeechRecognition
  })
  await acceptAndGoChat(page)
  await expect(page.getByTestId('chat-voice')).toBeVisible()
  await page.getByTestId('chat-voice').click()
  await expect(page.getByTestId('chat-voice-note')).toContainText('回退为文字输入')

  // 回退后仍可用文字完成一次发送
  await page.getByTestId('chat-input').fill('张三')
  await page.getByTestId('chat-send').click()
  await expect(page.getByTestId('bubble-user').last()).toContainText('张三')
  await expect(page.getByTestId('progress-text')).toContainText('1/7')
})

/** 15. 契约错误体：不是 FastAPI 默认 detail，而是 {code, message} */
test('15 接口错误体为 code message', async ({ request }) => {
  const r = await request.post(`${MOCK}/api/v1/agent/sessions/sess_nope/messages`, {
    data: { text: 'hi', client_msg_id: 'm-e2e-err-01' },
  })
  expect(r.status()).toBe(404)
  const body = await r.json()
  expect(body.code).toBe('session_not_found')
  expect(typeof body.message).toBe('string')
  expect(body.detail).toBeUndefined()

  const r2 = await request.post(`${MOCK}/api/v1/vault/tokenize`, { data: { type: 'phone', value: '123' } })
  expect(r2.status()).toBe(422)
  expect((await r2.json()).code).toBe('invalid_phone_format')
})

test('16 OpenAPI 文档可访问且含 5 条 path', async ({ request }) => {
  const r = await request.get(`${MOCK}/openapi.json`)
  expect(r.status()).toBe(200)
  const doc = await r.json()
  expect(Object.keys(doc.paths).sort()).toEqual([
    '/api/v1/agent/sessions',
    '/api/v1/agent/sessions/{session_id}/messages',
    '/api/v1/vault/detokenize',
    '/api/v1/vault/tokenize',
    '/health',
  ])
})
