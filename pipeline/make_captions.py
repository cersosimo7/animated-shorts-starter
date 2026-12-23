import json,re
W=json.load(open("voice/words.json"))
caps=[];cur=[]
def flush():
    global cur
    if cur: caps.append({"s":cur[0]["s"],"e":cur[-1]["e"],"words":cur}); cur=[]
for i,w in enumerate(W):
    cur.append({"w":w["w"],"s":round(w["s"],3),"e":round(w["e"],3)})
    txt=" ".join(x["w"] for x in cur)
    nxt=W[i+1]["s"]-w["e"] if i+1<len(W) else 9
    end = len(cur)>=4 or len(txt)>=22 or re.search(r"[.?!:,]$",w["w"]) or nxt>0.35
    if end: flush()
flush()
# avoid single orphan words
json.dump(caps,open("captions.json","w"),indent=0)
def ts(x):
    h=int(x//3600);m=int(x%3600//60);s=x%60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000)):03d}"
with open("captions.srt","w",encoding="utf-8") as f:
    for n,c in enumerate(caps,1):
        e=c["e"]+0.12
        if n<len(caps): e=min(e,caps[n]["s"]-0.01)
        f.write(f"{n}\n{ts(c['s'])} --> {ts(e)}\n{' '.join(x['w'] for x in c['words'])}\n\n")
print(len(caps),"captions")
