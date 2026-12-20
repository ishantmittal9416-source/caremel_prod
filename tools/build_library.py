import csv, json, os, re, collections, hashlib
SMALL={'of','and','the','in','for','at','by','to'}
ACR={'GOVT':'Govt','KV':'KV','JNV':'JNV','DAV':'DAV','CBSE':'CBSE','ICSE':'ICSE','PM':'PM','SHRI':'Shri'}
def tc(s):
    s=re.sub(r'\s+',' ',re.sub(r',(?=\S)',', ',str(s or ''))).strip()
    if not s: return ''
    out=[]
    for i,w in enumerate(s.split(' ')):
        core=re.sub(r'^[.,()\-/]+|[.,()\-/]+$','',w); u=core.upper()
        if u in ACR: out.append(w.upper().replace(u,ACR[u])); continue
        if re.fullmatch(r'(?:[A-Za-z]\.)+[A-Za-z]?\.?',w) or (re.fullmatch(r'[A-Za-z]{1,4}',core) and not re.search('[aeiouAEIOU]',core)): out.append(w.upper()); continue
        lw=w.lower()
        if i>0 and lw in SMALL: out.append(lw); continue
        out.append(re.sub(r'(^|[(\-/.,])([a-z])',lambda m:m.group(1)+m.group(2).upper(),lw))
    r=' '.join(out)
    return re.sub(r'\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii)\b',lambda m:m.group(0).upper(),r)
STFIX={'Tamilnadu':'Tamil Nadu','Jammu & Kashmir':'Jammu and Kashmir','Andaman & Nicobar Islands':'Andaman and Nicobar Islands'}
g=lambda row,k:(row.get(k) or '').strip()
D=collections.defaultdict(dict); skipped=0
for row in csv.DictReader(open('udise_schools.csv',newline='',encoding='utf-8',errors='replace')):
    st=g(row,'stname')
    if not st or re.match(r'^[\d.]+$',st): skipped+=1; continue
    try: c=int(float(g(row,'schcat')))
    except: skipped+=1; continue
    if not (2<=c<=11): continue
    code=g(row,'schcd'); dt=g(row,'dtname')
    if not dt or not code: skipped+=1; continue
    st=STFIX.get(st,st); key=(st,tc(dt))
    if code in D[key]: continue
    pin=re.sub(r'\D','',g(row,'pincode'))[:6]
    D[key][code]=[tc(g(row,'schname')), tc(g(row,'vilname')), pin if len(pin)==6 else '']
out='/home/claude/library'; os.makedirs(out+'/d',exist_ok=True)
for fn in os.listdir(out+'/d'): os.remove(out+'/d/'+fn)
idx=collections.defaultdict(list); total=0; sizes=[]
for (st,dt),schools in sorted(D.items()):
    fid=hashlib.md5((st+'|'+dt).encode()).hexdigest()[:10]
    lst=sorted(schools.values(),key=lambda s:s[0])
    data=json.dumps(lst,ensure_ascii=False,separators=(',',':'))
    open(f'{out}/d/{fid}.json','w').write(data); sizes.append(len(data))
    idx[st].append([dt,fid,len(lst)]); total+=len(lst)
index={'source':'UDISE school directory (Ministry of Education), open copy by DataMeet, 2021. Schools teaching any of Grades 6-12.','total':total,'states':{s:sorted(v) for s,v in sorted(idx.items())}}
open(out+'/index.json','w').write(json.dumps(index,ensure_ascii=False,separators=(',',':')))
print('schools',total,'districts',len(sizes),'states',len(idx),'skipped',skipped)
print('index bytes',os.path.getsize(out+'/index.json'),'district max',max(sizes),'sum MB',round(sum(sizes)/1e6,1))
print([(s,len(v)) for s,v in index['states'].items()])
print([d[0] for d in index['states']['Haryana']])
print([d[0] for d in index['states']['Delhi']])
