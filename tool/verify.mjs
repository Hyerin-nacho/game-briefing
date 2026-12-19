// 배포된 실제 사이트: 앱 홈(360·412), 앱 반응 탭, PC(1280) 확인
import {chromium} from 'playwright';
import {mkdirSync, appendFileSync} from 'node:fs';
const browser = await chromium.launch(); mkdirSync('out', {recursive: true});
const fake = () => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; };
for (const [W, q, name, mob] of [[360, '?app=1', 'app-home-360', 1], [412, '?app=1', 'app-home-412', 1], [360, '?app=1#reaction', 'app-react-360', 1], [1280, '', 'pc-1280', 0], [360, '', 'public-360', 1]]) {
  const ctx = await browser.newContext({viewport: {width: W, height: W > 800 ? 900 : 800}, deviceScaleFactor: W > 800 ? 1 : 2, isMobile: !!mob, hasTouch: !!mob, locale: 'ko-KR', timezoneId: 'Asia/Seoul'});
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  if (q.includes('app')) await page.addInitScript(fake);
  await page.goto(`https://hyerin-nacho.github.io/game-briefing/${q.replace('#', '&t=' + Date.now() + '#') || '?t=' + Date.now()}`, {waitUntil: 'networkidle'});
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => ({sw: document.documentElement.scrollWidth, mode: document.documentElement.dataset.mode, home: !!document.querySelector('#home .hm-hi'), hi: (document.querySelector('.hm-hi h2') || {}).textContent, vis: [...document.querySelectorAll('.view')].filter(v => !v.hidden).map(v => v.id).join(',')}));
  appendFileSync('out/verify.txt', `${name} ${JSON.stringify(info)} errs=${errs.join('|')}\n`);
  await page.screenshot({path: `out/${name}.png`, fullPage: name.startsWith('app-home')});
  await ctx.close();
}
await browser.close();
