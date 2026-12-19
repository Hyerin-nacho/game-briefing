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
rank = {'title': '이번 주 매출 순위', 'src': '모바일인덱스 · ' + m['asof'][5:10].replace('.', '.'), 'list': [[r[0], r[1], r[2] if len(r) > 2 else '', chg(r)] for r in m['list']]}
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
data = {'asof': now.strftime('%Y.%m.%d %H:%M'), 'week': w0.get('label', ''), 'rank': rank, 'terms': terms, 'sched': sched[:8], 'jobsOpen': jobs_open, 'arts': arts}
json.dump(data, open('data/widget.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('위젯 데이터', data['asof'], len(rank['list']), len(terms), len(sched), len(arts), sched[:3])
