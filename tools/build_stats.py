#!/usr/bin/env python3
"""يحسب عدد الكلمات والحروف في النصوص المفرّغة والمقالات التي يستخدمها التطبيق،
ويكتب stats.json. شغّله من جذر المستودع بعد إضافة نص جديد:
    python3 tools/build_stats.py
الحروف = الحروف العربية فقط (دون التشكيل والأرقام والرموز والمسافات).
"""
import json, re, html, datetime, os
LET = re.compile('[\u0621-\u063A\u0641-\u064A\u0671]')
src = open('index.html', encoding='utf-8').read()
files = sorted({m for m in re.findall(r'transcripts/[\w.-]+\.json', src) if not re.search(r'-(index|refs|src)\.json$', m)})
thai = re.search(r"THAI_TRANSCRIPT_FILE='([^'?]+)", src).group(1)
def paras(d):
    items = d.values() if isinstance(d, dict) and 'lessons' not in d and 'p' not in d else ([d] if isinstance(d, dict) and 'p' in d else d)
    if isinstance(d, dict) and 'lessons' in d: items = d['lessons'].values()
    for it in items:
        p = it.get('p') if isinstance(it, dict) else None
        if isinstance(p, list): yield from (x for x in p if isinstance(x, str))
words = letters = used = 0
def add(texts):
    global words, letters
    for t in texts: words += len(t.split()); letters += len(LET.findall(t))
for f in files + [thai]:
    if not os.path.exists(f): print('مفقود:', f); continue
    add(paras(json.load(open(f, encoding='utf-8')))); used += 1
arts = json.load(open('articles.json', encoding='utf-8'))
for a in arts:
    for p in a.get('parts', []):
        h = p.get('html', '') if isinstance(p, dict) else ''
        add([html.unescape(re.sub(r'<[^>]+>', ' ', h))])
json.dump({'words': words, 'letters': letters, 'files': used, 'generated': datetime.date.today().isoformat()}, open('stats.json', 'w'), ensure_ascii=False)
print('كلمات', words, 'حروف', letters, 'ملفات', used)
