// 앱 홈 시안 A/B를 폰 폭에서 찍습니다 (after.html 을 GitHub 사이트 주소로 띄움, 시각은 12월 20일 아침 8시 30분)
import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const html = readFileSync('after.html', 'utf8');
const browser = await chromium.launch();
mkdirSync('out', {recursive: true});
for (const W of [360, 412]) for (const v of ['a', 'b']) {
  const ctx = await browser.newContext({viewport: {width: W, height: 800}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul'});
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-20T08:30:00+09:00'));
  await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.includes('/icons/')) return r.fulfill({path: 'icons/' + u.pathname.split('/').pop()}); if (u.pathname.endsWith('.woff2')) return r.continue(); return r.fulfill({status: 404, body: ''}); });
  await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`https://hyerin-nacho.github.io/game-briefing/?app=1&home=${v}`, {waitUntil: 'networkidle'}).catch(() => {});
  await page.waitForTimeout(800);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  appendFileSync('out/mock.txt', `${v} ${W} sw=${sw} errs=${errs.join('|')}\n`);
  await page.screenshot({path: `out/home-${v}-${W}-top.png`});
  await page.screenshot({path: `out/home-${v}-${W}-full.png`, fullPage: true});
  await ctx.close();
}
await browser.close();
