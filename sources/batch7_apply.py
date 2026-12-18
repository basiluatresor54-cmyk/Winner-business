import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
old=open('/home/claude/patches/marketing.v1.js',encoding='utf-8').read(); new=open('/home/claude/patches/marketing.js',encoding='utf-8').read()
assert s.count(old)==1; s=s.replace(old,new)
js=open('/home/claude/patches/newcomer.js',encoding='utf-8').read(); assert js.strip()[:80] not in s
i=s.rfind('</script>'); s=s[:i]+js+s[i:]
open(p,'w',encoding='utf-8').write(s); print('batch7 injected')
