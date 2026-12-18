import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
for f in ['/home/claude/patches/photos.js','/home/claude/patches/todo.js']:
    js=open(f,encoding='utf-8').read(); assert js.strip()[:60] not in s, f
    i=s.rfind('</script>'); s=s[:i]+js+s[i:]
open(p,'w',encoding='utf-8').write(s); print('batch1 injected')
