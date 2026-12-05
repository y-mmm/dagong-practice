import json,re,pathlib,fitz,hashlib
root=pathlib.Path(__file__).resolve().parents[1]
pdf=fitz.open(r'C:\Users\adam\Downloads\马原机考题库_202412081720_15114.pdf')
text='\n'.join(p.get_text() for p in pdf)
text=re.sub(r'更多大工学习考试资料加QQ[^\n]*','',text)
answer_start=text.rfind('绪论\n一、单选题')
if answer_start < 0: raise ValueError('Answer section not found')
body, key=text[:answer_start],text[answer_start:]
chapters=re.split(r'(?m)^第([一二三四])章\s*$',body)
keys=re.split(r'(?m)^第([一二三四])章[^\n]*$',key)
assert len(chapters)==9 and len(keys)==9
out=[]; issues=[]
for c in range(5):
    src=chapters[0] if c==0 else chapters[c*2]
    ans=keys[0] if c==0 else keys[c*2]
    a=re.search(r'一、单选题[^\n]*\n(.*?)二、多选题',ans,re.S)
    b=re.search(r'二、多选题[^\n]*\n(.*?)四、判断题',ans,re.S)
    if not a or not b: raise ValueError(f'bad answers {c}')
    singles={}
    for row in re.finditer(r'(\d+)\s*[~～]\s*(\d+)\s*\n([^\n]+)',a.group(1)):
        first,last=int(row.group(1)),int(row.group(2)); letters=re.findall('[ABCD]',row.group(3))
        if len(letters)==last-first+1: singles.update({first+i:v for i,v in enumerate(letters)})
        else: issues.append(f'chapter {c} answer range {first}-{last}')
    multiple={int(n):v for n,v in re.findall(r'(\d+)[、.]\s*([ABCD]+)',b.group(1))}
    sections=re.split(r'二、多项选[择选]题[^\n]*',src,maxsplit=1)
    if len(sections)!=2: raise ValueError(f'bad question section {c}')
    sections[1]=re.split(r'四、判断题',sections[1],maxsplit=1)[0]
    for mode,section,answers in [('SINGLE',sections[0],singles),('MULTIPLE',sections[1],multiple)]:
        matches=list(re.finditer(r'(?m)^\s*(\d{1,3})[、．.]',section))
        for i,m in enumerate(matches):
            number=int(m.group(1)); chunk=section[m.end():matches[i+1].start() if i+1<len(matches) else len(section)]
            opts=list(re.finditer(r'(?m)^\s*([A-D])[．.]',chunk))
            if len(opts)!=4 or number not in answers:
                issues.append(f'chapter {c} {mode} {number}: options={len(opts)} answer={answers.get(number)}');continue
            clean=lambda s:re.sub(r'\s+','',s).strip()
            stem=clean(chunk[:opts[0].start()]); options=[clean(chunk[o.end():opts[j+1].start() if j+1<len(opts) else len(chunk)]) for j,o in enumerate(opts)]
            if not all(options) or any(len(x)>400 for x in options): issues.append(f'bad options {c}/{number}');continue
            answer=[options[ord(letter)-65] for letter in answers[number]]
            out.append(dict(id='mayuan-'+str(c)+'-'+mode.lower()+'-'+str(number),chapter=c,position=number,selectionMode=mode,stem=stem,options=options,correctAnswers=answer,sourceName='马原机考题库'))
path=root/'data'/'mayuan-bank.json';path.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
(root/'tmp'/'mayuan'/'parse-issues.txt').write_text('\n'.join(issues),encoding='utf8')
print('questions:',len(out),'issues:',len(issues));print('\n'.join(issues[:25]))
