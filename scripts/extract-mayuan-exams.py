import json, re, pathlib, fitz, hashlib

root = pathlib.Path(__file__).resolve().parents[1]
records = []
for source in range(2, 6):
    doc = fitz.open(root / 'tmp' / 'mayuan' / f'{source}.pdf')
    text = ''.join(page.get_text() for page in doc)
    # Only the two choice sections; other sections contain free-response answers.
    start = re.search(r'一、\s*单项选择', text)
    end = re.search(r'三、\s*辨析题', text)
    if not start or not end:
        raise ValueError(f'Could not find exam sections in {source}')
    text = text[start.start():end.start()]
    text = re.sub(r'姓名\s*：.*?得分\s*\d*\s*最全题库[^\n]*', '', text, flags=re.S)
    text = re.sub(r'最全题库[^\n]*|^\s*得分\s*$', '', text, flags=re.M)
    section = re.split(r'二、\s*多项选择[^\n]*', text, maxsplit=1)
    if len(section) != 2: raise ValueError(f'Missing multiple choice section in {source}')
    for mode, body in zip(('SINGLE','MULTIPLE'), section):
        matches = list(re.finditer(r'(?m)^\s*(\d{1,2})[.．、]\s*(?=\S)', body))
        for i, match in enumerate(matches):
            chunk = body[match.end():matches[i+1].start() if i+1 < len(matches) else len(body)]
            labels = list(re.finditer(r'(?<![A-Za-z])[A-F][.．、]', chunk))
            if len(labels) < 2: continue
            stem = chunk[:labels[0].start()]
            answer = re.search(r'[（(]\s*([A-F]{1,6})\s*[）)]', stem)
            if not answer: continue
            correct = answer.group(1)
            stem = stem[:answer.start()] + '（　）' + stem[answer.end():]
            clean = lambda value: re.sub(r'\s+', '', value).strip()
            options = [clean(chunk[x.end():labels[j+1].start() if j+1 < len(labels) else len(chunk)]) for j,x in enumerate(labels)]
            keys = [x.group()[0] for x in labels]
            if len(set(keys)) != len(keys) or not all(c in keys for c in correct): continue
            record = {'source': f'试卷{source-1}', 'position': int(match.group(1)), 'mode': mode, 'stem': clean(stem), 'options': options, 'answers': [options[keys.index(c)] for c in correct]}
            records.append(record)

unique = {}
conflicts = []
for q in records:
    key = re.sub(r'[^\w\u4e00-\u9fff]', '', q['stem'])
    if key in unique:
        old = unique[key]
        if set(old['options']) != set(q['options']) or set(old['answers']) != set(q['answers']): conflicts.append([old, q])
    else: unique[key] = q
out = root / 'data' / 'mayuan-exams-review.json'
out.write_text(json.dumps({'questions': list(unique.values()), 'conflicts': conflicts, 'rawCount': len(records)}, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'Extracted {len(records)}; distinct stems {len(unique)}; conflicting duplicates {len(conflicts)}')
