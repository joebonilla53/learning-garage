// Passes the parent PIN dialog (shared/gate.js) the way a parent would: sets a PIN the first time, enters it after that.
export const TEST_PIN = '4826';
export async function passGate(page) {
  await page.waitForSelector('#lggate');
  if (await page.locator('#lggY').count()) { await page.fill('#lggY', '1985'); await page.fill('#lggN', TEST_PIN); await page.fill('#lggR', TEST_PIN); }
  else await page.fill('#lggP', TEST_PIN);
  await page.click('#lggGo');
  await page.waitForSelector('#lggate', { state: 'detached' });
}
