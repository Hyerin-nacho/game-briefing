// 브리핑 탭 전후: 앱(360) · PC(1280), 페이지 높이도 적기
import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const browser = await chromium.launch(); mkdirSync('out', {recursive: true});
for (const f of ['before', 'after']) {
  const html = readFileSync(`${f}.html`, 'utf8');
  for (const [W, q, name, mob] of [[360, '?app=1#briefing', 'app', 1], [1280, '?me=0#briefing', 'pc', 0]]) {
    const ctx = await browser.newContext({viewport: {width: W, height: W > 800 ? 900 : 800}, deviceScaleFactor: W > 800 ? 1 : 2, isMobile: !!mob, hasTouch: !!mob, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
    const page = await ctx.newPage();
    await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.endsWith('.woff2') || u.pathname.includes('/icons/')) return r.continue(); return r.fulfill({status: 404, body: ''}); });
    if (mob) await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(`https://hyerin-nacho.github.io/game-briefing/${q}`, {waitUntil: 'networkidle'}).catch(() => {});
    await page.waitForTimeout(1000);
    const info = await page.evaluate(() => ({sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, vis: [...document.querySelectorAll('.view')].filter(v => !v.hidden).map(v => v.id).join(',')}));
    appendFileSync('out/cmp2.txt', `${f} ${name} ${JSON.stringify(info)} errs=${errs.join('|')}\n`);
    await page.screenshot({path: `out/${f}-${name}.png`, fullPage: true});
    await ctx.close();
  }
}
await browser.close();
