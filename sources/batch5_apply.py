import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
js=open('/home/claude/patches/formation.js',encoding='utf-8').read(); assert js.strip()[:80] not in s
i=s.rfind('</script>'); s=s[:i]+js+s[i:]
open(p,'w',encoding='utf-8').write(s); print('batch5 injected')
