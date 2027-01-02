"""改完代码以后运行：python3 tools/build.py，工作台是 python3 tools/build.py desk。给文件加上版本号，手机才会换成新的。"""
import hashlib, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent / ''.join(sys.argv[1:])
h = R / 'index.html'; s = re.sub(r'\?v=\w+', '', h.read_text())
files = re.findall(r'(?:src|href)="([\w.-]+\.(?:js|css|png|webmanifest))"', s)
v = hashlib.sha256(b''.join((R / f).read_bytes() for f in files) + s.encode()).hexdigest()[:10]
for f in files:
    if f.endswith(('.js', '.css')): s = s.replace(f'"{f}"', f'"{f}?v={v}"')
h.write_text(s)
w = R / 'sw.js'; t = w.read_text(); shell = ['./'] + [f'{f}?v={v}' if f.endswith(('.js', '.css')) else f for f in files]
t = re.sub(r"const V = '\w*', FILES = \[[^\]]*\]", f"const V = '{v}', FILES = {shell!r}", t); w.write_text(t); print(v, len(shell))
