import { expect, type Page } from '@playwright/test'

/** 7 项报名，顺序与 mock 的 FIELD_ORDER 一致 */
export const SEVEN: Array<[text: string, field: string]> = [
  ['张三', 'name'],
  ['1995-08', 'birth_ym'],
  ['南山区', 'area_text'],
  ['全职', 'job_type'],
  ['有', 'has_ebike'],
  ['明天', 'start_text'],
  ['做过 1 年', 'experience_text'],
]

export async function gotoConsent(page: Page, channel = 'poster_hz_01'): Promise<void> {
  await page.goto(`/?source_channel=${channel}`)
  await page.getByTestId('entry-start').click()
  await expect(page).toHaveURL(/\/consent/)
}

export async function acceptAndGoChat(page: Page, channel = 'poster_hz_01'): Promise<void> {
  await gotoConsent(page, channel)
  await page.getByTestId('consent-check').check()
  await page.getByTestId('consent-start').click()
  await expect(page).toHaveURL(/\/chat/)
}

/** 逐项填完 7 项，断言进度走到 7/7 */
export async function fillSeven(page: Page): Promise<void> {
  for (const [text] of SEVEN) {
    await page.getByTestId('chat-input').fill(text)
    await page.getByTestId('chat-send').click()
    await expect(page.getByTestId('bubble-user').last()).toContainText(text)
  }
  await expect(page.getByTestId('progress-text')).toContainText('7/7')
}
