import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
js=open('/home/claude/patches/gm.js',encoding='utf-8').read()
assert 'Message groupé : liste de diffusion WhatsApp' not in s
i=s.rfind('</script>'); s=s[:i]+js+s[i:]
open(p,'w',encoding='utf-8').write(s); print('gm injected')
