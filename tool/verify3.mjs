// 배포된 사이트에서 앱스토어 순위(매일)가 보이는지
import {chromium} from 'playwright';
import {mkdirSync, appendFileSync} from 'node:fs';
const browser = await chromium.launch(); mkdirSync('out', {recursive: true});
const fake = () => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; };
{ const ctx = await browser.newContext({viewport: {width: 360, height: 800}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
  const page = await ctx.newPage(); await page.addInitScript(fake); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('https://hyerin-nacho.github.io/game-briefing/?app=1&t=' + Date.now(), {waitUntil: 'networkidle'}); await page.waitForTimeout(800);
  await page.screenshot({path: 'out/app-home-google.png'});
  await page.locator('[data-rk="ios"]').first().tap(); await page.waitForTimeout(400);
  const t = await page.locator('.hm-card').first().innerText();
  appendFileSync('out/v3.txt', 'APP ios card: ' + t.replace(/\s+/g, ' ') + ' errs=' + errs.join('|') + '\n');
  await page.screenshot({path: 'out/app-home-ios.png'}); await ctx.close(); }
{ const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, locale: 'ko-KR', timezoneId: 'Asia/Seoul'});
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('https://hyerin-nacho.github.io/game-briefing/?t=' + Date.now(), {waitUntil: 'networkidle'}); await page.waitForTimeout(800);
  await page.locator('[data-mkt="ios"]').first().click(); await page.waitForTimeout(400);
  appendFileSync('out/v3.txt', 'PC asof: ' + await page.locator('#mAsof').innerText() + ' | first: ' + (await page.locator('#mList li').first().innerText()).replace(/\s+/g, ' ') + ' errs=' + errs.join('|') + '\n');
  await page.locator('#rank-mobile').screenshot({path: 'out/pc-rank-ios.png'}).catch(e => appendFileSync('out/v3.txt', e.message + '\n'));
  await ctx.close(); }
await browser.close();
