// 전후 비교: 앱 홈(360)과 PC(1280)
import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const browser = await chromium.launch(); mkdirSync('out', {recursive: true});
for (const f of ['before', 'after']) {
  const html = readFileSync(`${f}.html`, 'utf8');
  for (const [W, q, name, mob] of [[360, '?app=1', 'app', 1], [1280, '', 'pc', 0]]) {
    const ctx = await browser.newContext({viewport: {width: W, height: W > 800 ? 900 : 800}, deviceScaleFactor: W > 800 ? 1 : 2, isMobile: !!mob, hasTouch: !!mob, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
    const page = await ctx.newPage(); await page.clock.setFixedTime(new Date('2026-12-20T09:30:00+09:00'));
    await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.endsWith('.woff2') || u.pathname.includes('/icons/')) return r.continue(); return r.fulfill({status: 404, body: ''}); });
    if (mob) await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(`https://hyerin-nacho.github.io/game-briefing/${q}`, {waitUntil: 'networkidle'}).catch(() => {});
    await page.waitForTimeout(1200);
    appendFileSync('out/cmp.txt', `${f} ${name} sw=${await page.evaluate(() => document.documentElement.scrollWidth)} errs=${errs.join('|')}\n`);
    await page.screenshot({path: `out/${f}-${name}.png`, fullPage: !!mob});
    await ctx.close();
  }
}
await browser.close();
