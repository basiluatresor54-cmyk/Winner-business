import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
js=open('/home/claude/patches/relance.js',encoding='utf-8').read()
assert 'Relancer le livreur : une commande pas livrée' not in s
i=s.rfind('</script>'); s=s[:i]+js+s[i:]
open(p,'w',encoding='utf-8').write(s); print('relance injected')
