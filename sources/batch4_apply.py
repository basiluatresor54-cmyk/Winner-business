import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
old=open('/home/claude/patches/help.v1.js',encoding='utf-8').read(); new=open('/home/claude/patches/help.js',encoding='utf-8').read()
assert s.count(old)==1; s=s.replace(old,new)
open(p,'w',encoding='utf-8').write(s); print('batch4 injected')
