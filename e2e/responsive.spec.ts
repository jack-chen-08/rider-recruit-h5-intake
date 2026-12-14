import { expect, test } from '@playwright/test'
import { acceptAndGoChat, fillSeven } from './helpers'

const VIEWPORTS = [
  { name: '375', width: 375, height: 667 },
  { name: '390', width: 390, height: 844 },
  { name: '414', width: 414, height: 896 },
]

/** 11. 三种宽度无横向溢出；系统字体 150% 不溢出 */
test('11 三视口无横向溢出且字体150%不溢出', async ({ page }) => {
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await acceptAndGoChat(page)
    await fillSeven(page)

    for (const path of ['/', '/chat', '/sites', '/booking/success']) {
      await page.goto(path)
      // 允许 1px 的亚像素误差
      const overflow = await page.evaluate(
        () => document.scrollingElement!.scrollWidth - window.innerWidth,
      )
      expect(overflow, `${vp.name} 下 ${path} 横向溢出 ${overflow}px`).toBeLessThanOrEqual(1)
    }
  }

  // 系统字体 150%
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/chat')
  await page.addStyleTag({ content: 'html { font-size: 150% !important; }' })
  for (const path of ['/', '/chat', '/sites']) {
    await page.goto(path)
    await page.addStyleTag({ content: 'html { font-size: 150% !important; }' })
    const overflow = await page.evaluate(
      () => document.scrollingElement!.scrollWidth - window.innerWidth,
    )
    expect(overflow, `字体150% 下 ${path} 横向溢出 ${overflow}px`).toBeLessThanOrEqual(1)
  }
})

/** 12. 断网 10 秒后恢复，会话与进度不丢失 */
test('12 断网十秒恢复进度不丢', async ({ page, context }) => {
  await acceptAndGoChat(page)
  // 先走 3 项，留下 3/7 作为"断网前状态"
  await page.getByTestId('chat-input').fill('张三')
  await page.getByTestId('chat-send').click()
  await expect(page.getByTestId('progress-text')).toContainText('1/7')
  await page.getByTestId('chat-input').fill('1995-08')
  await page.getByTestId('chat-send').click()
  await expect(page.getByTestId('progress-text')).toContainText('2/7')
  await page.getByTestId('chat-input').fill('南山区')
  await page.getByTestId('chat-send').click()
  await expect(page.getByTestId('progress-text')).toContainText('3/7')

  const sidBefore = await page.evaluate(
    () => window.sessionStorage.getItem('ch_session_id'),
  )
  expect(sidBefore).not.toBeNull()

  // 断网 10 秒：此时输入的消息只进 IndexedDB，不发请求
  await context.setOffline(true)
  await page.getByTestId('chat-input').fill('全职')
  await page.getByTestId('chat-send').click()
  await page.waitForTimeout(10_000)
  await expect(page.getByTestId('progress-text')).toContainText('3/7') // 未联网前不前进

  // 恢复：队列自动重放，进度继续走
  await context.setOffline(false)
  await page.waitForTimeout(3_000)
  await page.getByTestId('chat-input').fill('有')
  await page.getByTestId('chat-send').click()
  await expect(page.getByTestId('progress-text')).toContainText('5/7', { timeout: 20_000 })

  // 会话 id 前后一致，说明会话没被重建
  const sidAfter = await page.evaluate(
    () => window.sessionStorage.getItem('ch_session_id'),
  )
  expect(sidAfter).toBe(sidBefore)
})
