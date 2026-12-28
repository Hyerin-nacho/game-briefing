import {chromium} from 'playwright';
import {readFileSync, mkdirSync, appendFileSync} from 'node:fs';
const html = readFileSync('after.html', 'utf8'); mkdirSync('out', {recursive: true});
const browser = await chromium.launch(); const errs = [];
const SEED = () => {
  const B = JSON.parse(document.getElementById('briefing-data').textContent), it = B.weeks[0].items, p = s => String(s || '').replace(/\*\*/g, '');
  const r = {}; it.slice(0, 7).forEach((i, k) => r[i.url] = k < 2 ? '2026-12-28' : '2026-12-26'); localStorage.setItem('gb-read', JSON.stringify(r));
  const memo = ['부담을 줄인다는 공지 뒤에 보상을 바로 붙여 이탈을 막는 운영 순서가 눈에 띈다', '출시 한 달 만의 1위 복귀는 레이드 추가 효과. 몇 주 가는지 지켜볼 것', ''];
  localStorage.setItem('gb-saved', JSON.stringify([it[0], it[1], it[3]].map((i, k) => Object.assign({u: i.url, t: p(i.title), s: i.src, d: i.date, at: '2026-12-27'}, memo[k] ? {m: memo[k]} : {}))));
  localStorage.setItem('gb-daily', JSON.stringify({'2026-12-24': {art: 3, rank: 1, job: 1}, '2026-12-25': {art: 3, rank: 1, job: 1}, '2026-12-26': {art: 4, rank: 1, job: 1}, '2026-12-27': {art: 3, rank: 1, job: 1}, '2026-12-28': {art: 2, rank: 1}}));
  localStorage.setItem('gb-jobs', JSON.stringify([{id: '1', u: '', t: '2027 신입 사업PM (예시)', co: '예시 회사 A', due: '2026-12-31', at: '2026-12-26', st: 1}]));
  localStorage.setItem('gb-wnote', JSON.stringify({'2026-12w4': '장수 MMORPG들이 상한을 올리기보다 플레이 부담을 줄이는 쪽으로 돌아서고 있다'}));
  localStorage.setItem('gb-gnote', JSON.stringify({'도깨비의세계': '부담 줄이기 발표와 무기 변경권 환급을 같은 날 묶어 불만을 먼저 줄인 점이 좋았다. 신규 이용자용 안내는 더 필요하다.'}));
};
async function mk(app){
  const ctx = await browser.newContext({serviceWorkers: 'block', viewport: app ? {width: 360, height: 780} : {width: 1280, height: 860}, deviceScaleFactor: app ? 2 : 1, isMobile: app, hasTouch: app, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce'});
  const page = await ctx.newPage(); await page.clock.setFixedTime(new Date('2026-12-28T20:30:00+09:00'));
  await page.route('https://hyerin-nacho.github.io/game-briefing/**', r => { const u = new URL(r.request().url()); if (u.pathname.endsWith('/') || u.pathname.endsWith('index.html')) return r.fulfill({contentType: 'text/html; charset=utf-8', body: html}); if (u.pathname.endsWith('.woff2') || u.pathname.includes('/icons/') || u.pathname.includes('/data/')) return r.continue(); return r.fulfill({status: 404, body: ''}); });
  if (app) await page.addInitScript(() => { window.Capacitor = {isNativePlatform: () => true, Plugins: {LocalNotifications: {addListener() {}, checkPermissions: async () => ({display: 'granted'}), requestPermissions: async () => ({display: 'granted'}), createChannel: async () => {}, getPending: async () => ({notifications: []}), cancel: async () => {}, schedule: async () => {}}}}; });
  page.on('pageerror', e => errs.push(e.message));
  const U = 'https://hyerin-nacho.github.io/game-briefing/' + (app ? '?app=1' : '?me=1');
  await page.goto(U, {waitUntil: 'networkidle'}); await page.evaluate(SEED); await page.goto(U, {waitUntil: 'networkidle'}); await page.waitForTimeout(600); return page;
}
const go = async (p, h, n, f) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(450); if (f) { await p.evaluate(f); await p.waitForTimeout(250); } await p.screenshot({path: `out/t19-${n}.png`}); };
const p = await mk(true);
await p.screenshot({path: 'out/t19-a1home.png'});
await p.evaluate(() => { location.hash = '#read'; }); await p.waitForTimeout(400);
for (let k = 0; k < 30; k++) { if (await p.locator('#reader .rd-terms').count()) break; await p.locator('#reader [data-next]').tap(); await p.waitForTimeout(80); }
await p.evaluate(() => { const t = document.querySelector('#reader .rd-terms details'); if (t) t.open = true; const c = document.querySelector('#reader .rd-card'); if (c) c.scrollTop = 200; }); await p.waitForTimeout(250); await p.screenshot({path: 'out/t19-a2reader.png'});
await go(p, '#saved', 'a3vault');
await go(p, '#find', 'a4find'); await p.fill('#fdQ', '리텐션'); await p.waitForTimeout(300); await p.screenshot({path: 'out/t19-a4find.png'});
await go(p, '#game=' + encodeURIComponent('도깨비의세계'), 'a5game');
await go(p, '#review', 'a6review');
await p.evaluate(() => { document.getElementById('shB').scrollTop = 99999; }); await p.waitForTimeout(200); await p.screenshot({path: 'out/t19-a7review2.png'});
const sw = await p.evaluate(() => document.documentElement.scrollWidth);
const q = await mk(false);
await q.screenshot({path: 'out/t19-p1top.png'});
await go(q, '#reaction', 'p2react', () => window.scrollTo(0, 0)); await go(q, '#analysis', 'p3anal', () => window.scrollTo(0, 0));
await go(q, '#game=' + encodeURIComponent('도깨비의세계'), 'p4game'); await go(q, '#review', 'p5review');
// 지원용 소개 이미지: 세 화면씩 두 장
const b64 = n => 'data:image/png;base64,' + readFileSync(`out/t19-${n}.png`).toString('base64');
const sheet = async (file, title, sub, cells) => {
  const ip = await (await browser.newContext({viewport: {width: 2400, height: 1500}, deviceScaleFactor: 1})).newPage();
  await ip.setContent(`<html><body style="margin:0;background:#efeee9;font-family:'Pretendard','Noto Sans KR',sans-serif;color:#1d1d1b"><div style="padding:56px 72px 64px"><div style="font-size:26px;font-weight:700;color:#2f55d4">겜노트 · 게임 업계 지망생을 위한 주간 브리핑 앱</div><div style="font-size:52px;font-weight:800;margin:10px 0 8px">${title}</div><div style="font-size:26px;color:#55554f;margin-bottom:40px">${sub}</div><div style="display:flex;gap:56px;justify-content:center">${cells.map(([n, h, d]) => `<div style="width:640px;display:flex;flex-direction:column;gap:14px"><div style="font-size:30px;font-weight:800">${h}</div><div style="font-size:22px;color:#55554f;min-height:64px;line-height:1.45">${d}</div><img src="${b64(n)}" style="width:640px;border-radius:36px;box-shadow:0 18px 50px rgba(0,0,0,.18)"></div>`).join('')}</div></div></body></html>`);
  await ip.waitForTimeout(300); await ip.screenshot({path: `out/${file}`, fullPage: true}); };
await sheet('intro1.png', '매일 조금씩 읽게', '오늘 할 일 세 가지와 연속 기록, 넘겨 읽기, 저장과 한 줄 메모', [['a1home', '오늘 할 일과 연속 기록', '기사 3개 읽기 · 랭킹 보기 · 공고 스크랩, 매일 세 가지만'], ['a2reader', '넘겨 읽기 + 용어 풀이', '기사마다 함께 알아 둘 업계 용어를 뜻·실제 예와 함께'], ['a3vault', '보관함과 내 생각 한 줄', '저장한 기사에 메모를 남기고 자소서용으로 한 번에 복사']]);
await sheet('intro2.png', '읽은 것을 내 것으로', '8주치 기사·용어·이슈 찾기, 게임별 모아보기, 주간 복습 한 장', [['a4find', '기사·용어·게임 찾기', '지난 8주 기사와 용어, 이슈, 커뮤니티 반응을 한 번에'], ['a5game', '게임별 모아보기', '순위, 주차별 기사 수, 반응, 직무별 시각, 내 생각을 한 페이지에'], ['a6review', '주간 복습 한 장', '이번 주 흐름 3줄, 이슈, 새 용어, 내 메모와 한 줄 정리']]);
appendFileSync('out/t19.txt', 'errs=' + errs.join('|') + ' sw=' + sw + '\n');
await browser.close();
