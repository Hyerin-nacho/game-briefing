# 겜노트 홈 화면 위젯용 data/widget.json 만들기: 이번 주 순위(모바일인덱스), 지표 용어, 다가오는 일정, 이번 주 기사
import json, re, datetime
KST = datetime.timezone(datetime.timedelta(hours=9))
now = datetime.datetime.now(KST); today = now.strftime('%Y-%m-%d')
h = open('index.html', encoding='utf-8').read()
J = lambda i: json.loads(re.search(r'<script[^>]*id="%s"[^>]*>(.*?)</script>' % i, h, re.S).group(1))
B, R = J('briefing-data'), J('reaction-data')
plain = lambda s: re.sub(r'\*\*', '', str(s or ''))
# 순위: 이번 주 모바일인덱스 (전주 대비)
m = B['ranks']['mobile']; prev = {n: i for i, n in (m.get('prev') or [])}
def chg(r):
    p = prev.get(r[1])
    if not prev: return ''
    if p is None: return 'NEW'
    return '▲%d' % (p - r[0]) if p > r[0] else ('▼%d' % (r[0] - p) if p < r[0] else '–')
rank = {'title': '이번 주 매출 순위', 'src': '구글플레이 · ' + (m['day'][5:].replace('-', '.') + ' 일간' if m.get('day') else m['asof'][5:10] + ' 기준'), 'list': [[r[0], r[1], r[2] if len(r) > 2 else '', chg(r)] for r in m['list']]}
# 지표 용어
terms = [{'t': k, 'tip': v.get('tip', ''), 'f': v.get('formula', '')} for k, v in (R.get('termCards') or {}).items()]
# 다가오는 일정: 달력 + 신작 + 신입 공고 마감
CAT = {'mmo': 'MMORPG', 'gacha': '수집형', 'mobile': '모바일', 'pc': 'PC', 'biz': '업계'}
ev = []
for w in R.get('weeks', [])[:2]:
    a = w.get('analysis', {})
    for c in a.get('calendar') or []:
        if len(c) > 2 and c[0] >= today: ev.append({'d': c[0], 't': plain(c[2]), 'k': CAT.get(c[1], c[1])})
    for l in a.get('launches') or []:
        if (l.get('start') or '') >= today: ev.append({'d': l['start'], 't': l.get('g', '') + (' 출시' if l.get('k') == 'launch' else ''), 'k': l.get('plat', '')})
jobs_open = 0
for c in (R.get('companies') or {}).get('list', []):
    for j in c.get('jobs', []):
        jobs_open += 1
        if len(j) > 3 and re.match(r'\d{4}-\d{2}-\d{2}$', j[3] or '') and j[3] >= today: ev.append({'d': j[3], 't': c['name'] + ' · ' + plain(j[0]), 'k': '신입 공고 마감'})
seen, sched = set(), []
for e in sorted(ev, key=lambda e: e['d']):
    if (e['d'], e['t']) in seen: continue
    seen.add((e['d'], e['t'])); sched.append(e)
# 기사
w0 = B['weeks'][0]
arts = [{'t': plain(i['title']), 's': i.get('src', ''), 'u': i.get('url', '')} for i in w0.get('items', [])]
# 앱스토어 매출: 전날보다 크게 움직인 게임만 (매일 알림용)
ios = {}
try: ios = json.load(open('data/appstore.json', encoding='utf-8'))
except Exception: pass
movers = None
if ios.get('list') and ios.get('prev'):
    pv = {n: r for r, n in ios['prev']}; mv = []
    for r in ios['list']:
        p = pv.get(r[1])
        if p is None:
            if r[0] <= 20: mv.append((99, r[1], None, r[0]))
        elif min(p, r[0]) <= 30 and (abs(p - r[0]) >= 5 or (min(p, r[0]) <= 10 and abs(p - r[0]) >= 3)):
            mv.append((abs(p - r[0]), r[1], p, r[0]))
    mv.sort(key=lambda x: (-x[0], x[3]))
    if mv:
        a = ios['asof']; day = a[:10].replace('.', '-'); tm = a[11:16]
        f = mv[0]; head = f"{f[1]} {f[2]}위 → {f[3]}위" if f[2] else f"{f[1]} 새로 {f[3]}위"
        movers = {'day': day, 'time': tm, 'title': '앱스토어 매출 변동', 'text': head + (f" 외 {len(mv) - 1}건" if len(mv) > 1 else ''),
                  'items': [[x[1], x[2], x[3]] for x in mv[:8]]}
data = {'asof': now.strftime('%Y.%m.%d %H:%M'), 'week': w0.get('label', ''), 'rank': rank, 'terms': terms, 'sched': sched[:8], 'jobsOpen': jobs_open, 'arts': arts, 'movers': movers}
json.dump(data, open('data/widget.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('위젯 데이터', data['asof'], len(rank['list']), len(terms), len(sched), len(arts), sched[:3])
