import csv, json, re, hashlib
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

work=Path('.foodix-refresh')
public=Path('frontend/public/images/menu')
menu=Path('frontend/src/data/menu.ts')
register=Path('docs/menu-photos.csv')
rows=list(csv.DictReader(register.open(encoding='utf-8-sig')))
alts=json.loads((work/'retained-alt.json').read_text(encoding='utf-8'))
expected=[r['foodix_id'] for r in rows if r['status']!='Original generated illustration']
missing=[i for i in expected if not (work/(i+'.json')).exists()]
if missing: raise SystemExit('Pending generations: '+', '.join(missing))
code=menu.read_text(encoding='utf-8')
output=[];hashes=set();retire=[]
for row in rows:
    i=row['foodix_id']; filename=i+'.webp';prompt=row['imagegen_prompt']
    if i in expected:
        record=json.loads((work/(i+'.json')).read_text(encoding='utf-8'))
        source=Path(record['path'])
        filename=i+'-foodix.webp'
        with Image.open(source) as img:
            ImageOps.fit(img.convert('RGB'),(800,600),method=Image.Resampling.LANCZOS).save(public/filename,quality=83)
        prompt=record['prompt'];alt=record['alt'].split('. ')[0]
        retire.append(public/(i+'.webp'))
    else:
        assert prompt
        alt=alts[i]
    asset='/images/menu/'+filename
    pattern=r'(\{ id: '+i+r', name: .*?currency: "LKR"),.*? \},'
    code,n=re.subn(pattern,lambda m:m[1]+', image: '+json.dumps(asset)+', imageAlt: '+json.dumps(alt,ensure_ascii=False)+' },',code)
    assert n==1,(i,n)
    with Image.open(public/filename) as img:img.load();assert img.format=='WEBP'
    digest=hashlib.sha256((public/filename).read_bytes()).hexdigest()
    assert digest not in hashes;hashes.add(digest)
    output.append([i,row['dish'],row['section'],asset,'Foodix generated original',prompt,digest])
assert len(output)==len(hashes)==125
menu.write_text(code,encoding='utf-8')
with register.open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['foodix_id','dish','section','asset','origin','imagegen_prompt','sha256']);w.writerows(output)
for path in retire:
    assert '/images/menu/'+path.name+'"' not in code and path.parent==public
    path.unlink()
sheet=Image.new('RGB',(840,100*((len(expected)+6)//7)),'white');d=ImageDraw.Draw(sheet)
for j,i in enumerate(expected):
    with Image.open(public/(i+'-foodix.webp')) as img:sheet.paste(img.resize((120,80)),(j%7*120,j//7*100))
    d.text((j%7*120,j//7*100+80),i,fill='black')
sheet.save(work/'replacements.jpg')
print('Checked 125 unique images; replaced',len(retire),'and retained',len(rows)-len(retire))
