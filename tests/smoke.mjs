import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const executablePath = process.env.CALCPASS_BROWSER || (existsSync(edge) ? edge : undefined)
const url = new URL('../dist/index.html', import.meta.url)
const browser = await chromium.launch({ executablePath })
const failures = []

async function openCalculator(width, height, touch = false) {
  const context = await browser.newContext({ offline: true, viewport: { width, height }, hasTouch: touch, isMobile: touch })
  context.on('request', r => { if (!/^(file|blob|data):/.test(r.url())) failures.push(r.url()) })
  const page = await context.newPage()
  page.setDefaultTimeout(5500)
  page.on('pageerror', error => failures.push(error.message))
  page.on('console', message => { if (message.type() === 'error') failures.push(message.text()) })
  await page.goto(url.href)
  function click(name) {
    const button = page.getByRole('button', { name, exact: true })
    return touch ? button.tap() : button.click()
  }
  const entry = page.getByLabel('İşlem', { exact: true })
  // Ignore the live preview. Only a committed result should advance Ans.
  const answer = value => page.locator('output[aria-live="polite"]')
    .and(page.getByText(value, { exact: true })).waitFor()
  async function checkWidth() {
    await page.evaluate(() => document.fonts.ready)
    const overflow = await page.evaluate(() => [...document.querySelectorAll('html, dialog[open]')]
      .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => [node.tagName, node.scrollWidth, node.clientWidth]))
    assert.deepEqual(overflow, [], 'Yatay taşma')
  }
  return { page, click, entry, answer, checkWidth }
}

async function desktop() {
  const { page, click, entry, answer, checkWidth } = await openCalculator(1280, 800)
  async function calculate(text, value) {
    await entry.fill(text)
    await entry.press('Enter')
    await answer(value)
  }
  await click('DEG')
  await checkWidth()
  await page.keyboard.type('sin(30)')
  await page.keyboard.press('Enter')
  await answer('0,5')
  await click('Tümünü temizle')
  for (const name of ['sin(', '3', '0', 'Hesapla']) await click(name)
  await answer('0,5')
  await click('Kesir ve ondalık')
  assert.deepEqual(await page.locator('output .stack span').allTextContents(), ['1', '2'])
  await click('Kesir ve ondalık')
  await calculate('3', '3')
  await calculate('2Ans', '6')
  await entry.press('ArrowUp')
  await entry.press('Enter')
  await answer('6')
  await entry.press('Control+a')
  await page.keyboard.type('-5')
  await entry.press('Enter')
  await answer('-5')
  await click('Değişkenler')
  await click('A kaydet')
  await click('Kapat')
  await calculate('A^2', '25')
  await calculate('2,5', '2,5')
  await entry.fill('1/0')
  await entry.press('Enter')
  await page.getByRole('alert').waitFor()
  await calculate('(5/Ans+Ans)/2', '2,25')
  await page.locator('math mfrac mfrac').waitFor()
  await entry.press('ArrowLeft')
  await answer('2,25')
  await entry.press('=')
  await answer('2,23611111111')
  await click('Geçmiş')
  await page.getByTitle('Kaydet', { exact: true }).first().click()
  await page.reload()
  await click('Kayıtlı')
  await page.getByTitle('İfadeyi düzenle').click()
  await entry.press('Enter')
  await answer('2,23611111111')
  await click('Araçlar')
  await click('Ayarlar')
  await page.getByLabel('Sayı biçimi').selectOption('fix')
  await click('Kapat')
  await answer('2,24')
  await click('Ayarlar')
  await page.getByLabel('Sayı biçimi').selectOption('auto')
  await click('Kapat')
  await answer('2,23611111111')
  await click('Grafik')
  await page.getByRole('slider').waitFor()
  await page.getByRole('table', { name: 'Değer tablosu' }).locator('tbody tr').first().waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await click('Mini mod')
  await page.getByRole('complementary').waitFor({ state: 'hidden' })
  await calculate('integral(x^2;0;3)', '9')
  await click('Tam görünüm')
  await page.getByRole('complementary').waitFor()
  const popup = page.waitForEvent('popup')
  await click('Ayrı küçük pencerede aç')
  const mini = await popup
  const input = mini.getByLabel('İşlem', { exact: true })
  await input.fill('3+5')
  await input.press('Enter')
  await mini.locator('output[aria-live="polite"]').filter({ hasText: /^8$/ }).waitFor({ timeout: 5000 })
  await page.bringToFront()
  await click('Geçmiş')
  await page.getByTitle('İfadeyi düzenle').filter({ hasText: '3+5' }).waitFor({ timeout: 4000 })
  await calculate('Ans+1', '9')
  await mini.close()
}

async function mobile() {
  const { page, click, answer, checkWidth } = await openCalculator(390, 844, true)
  await checkWidth()
  for (const name of ['Karekök', '9', 'Hesapla']) await click(name)
  await answer('3')
  await click(/Adım adım √5/)
  await click('Sonraki adım')
  await page.locator('dialog strong').filter({ hasText: /^2,25$/ }).waitFor()
  await checkWidth()
  await click('Hesaba aktar')
  await click('Hesapla')
  await answer('2,25')
  await click('Birim çevir')
  await page.getByLabel('Değer', { exact: true }).fill('72')
  await checkWidth()
  await click('Hesaba aktar')
  await click('Hesapla')
  await answer('20')
  await click('Grafik')
  await page.getByRole('slider').waitFor()
  await checkWidth()
}

try {
  await desktop()
  await mobile()
  assert.deepEqual(failures, [], 'Çevrimdışı çalışmada hata oluştu')
  console.log('✓ Çevrimdışı tek dosya • masaüstü ve telefon • bilimsel hesap, geçmiş, ayarlar, grafik, iterasyon ve birim')
} finally {
  await browser.close()
}
