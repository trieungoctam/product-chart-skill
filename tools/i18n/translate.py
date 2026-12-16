"""Make the English build of the gallery from the Vietnamese source.

    python3 tools/i18n/translate.py demo/index.vi.html demo/index.html

Every Vietnamese text run is replaced from tools/i18n/en.json, longest first.
Code never holds Vietnamese, so the replacement only touches text.
"""
import json,re,sys,os
HERE=os.path.dirname(__file__)
VI=re.compile(r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]")


def to_english(s):
    d=json.load(open(os.path.join(HERE,'en.json'),encoding='utf8'))
    CODE=[("<html lang=\"vi\">","<html lang=\"en\">"),
     ("new Intl.NumberFormat('vi-VN')","new Intl.NumberFormat('en-US')"),
     ("new Intl.NumberFormat('vi-VN',","new Intl.NumberFormat('en-US',"),
     ("const fmtD=d=>d.getDate()+'/'+(d.getMonth()+1);","const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const fmtD=d=>MON[d.getMonth()]+' '+d.getDate();"),
     ("const fmtDL=d=>d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear();","const fmtDL=d=>MON[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear();"),
     ("'T'+i:'Tháng '+i","'M'+i:'Month '+i"),
     ("['T2','T3','T4','T5','T6','T7','CN']","['Mon','Tue','Wed','Thu','Fri','Sat','Sun']"),
     ("['CN','T2','T3','T4','T5','T6','T7']","['Sun','Mon','Tue','Wed','Thu','Fri','Sat']"),
     (">Th${lastM+1}</text>",">${MON[lastM]}</text>"),
     ("))} tr · ${","))}M · ${"),
     ("/tuần","/week"),
     ("name:'Đăng ký '+m","name:'Joined '+m"),
     ("{l:'15/12/2026',d:0},{l:'30/11/2026',d:15},{l:'31/10/2026',d:45}","{l:'Dec 15, 2026',d:0},{l:'Nov 30, 2026',d:15},{l:'Oct 31, 2026',d:45}"),
     ("cohort:fmtD(d)+'/'+d.getFullYear()","cohort:fmtD(d)+', '+d.getFullYear()"),
     ("date:'01/12/2026'","date:'Dec 1, 2026'"),
     ("start:'13/12, ","start:'Dec 13, "),("start:'14/12, ","start:'Dec 14, "),("start:'15/12, ","start:'Dec 15, ")]
    for a,b in CODE:
        s=s.replace(a,b)
    for k in sorted(d,key=len,reverse=True):
        s=s.replace(k,d[k])
    return s


def leftovers(s):
    return [(i+1,l.strip()[:160]) for i,l in enumerate(s.splitlines()) if VI.search(l)]


if __name__=='__main__':
    src,dst=sys.argv[1],sys.argv[2]
    s=to_english(open(src,encoding='utf8').read())
    open(dst,'w',encoding='utf8').write(s)
    left=leftovers(s)
    for i,l in left: print('left',i,l,file=sys.stderr)
    print(f'{dst}: {len(left)} lines still hold Vietnamese',file=sys.stderr)
    sys.exit(1 if left else 0)
