"""List Vietnamese text runs in a file (used to keep tools/i18n/en.json complete)."""
import re,sys,json
VI=r"àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝĂƠƯỲỴỶỸẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰ"
vi=re.compile('['+VI+']')
# a run: letters (any), digits, spaces and light punctuation, containing a Vietnamese char
RUN=re.compile(r"[\w"+VI+r"][\w"+VI+r" ,.:%/+–\-·×÷→←↑▲●○#&]*",re.U)
src=open(sys.argv[1],encoding='utf8').read()
out=set()
for m in RUN.finditer(src):
    s=m.group(0).strip(" ,.:")
    if vi.search(s): out.add(s)
print(json.dumps(sorted(out,key=lambda s:(-len(s),s)),ensure_ascii=False,indent=0))
