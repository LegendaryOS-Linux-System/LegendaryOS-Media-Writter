#!/usr/bin/env python3
"""Odpowiednik `silver embed`: zamienia frontend/ (wynik bundlera) w src/assets_gen.h# (base64).

Zasady identyczne jak w silver 0.5: w projekcie z package.json pomijane są src/, package.json, lockfile,
tsconfig*.json, build.mjs, node_modules, *.map. Dzięki temu gotowa aplikacja to jeden plik bez katalogu frontend/.
"""
import base64, os, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fe = os.path.join(root, "frontend")
out = os.path.join(root, "src", "assets_gen.h#")
skip_dirs = {"node_modules", ".git", "src"}
skip_names = {"package.json", "package-lock.json", "build.mjs", "pnpm-lock.yaml", "yarn.lock", ".DS_Store", ".silverignore"}

ignore = []
ig = os.path.join(fe, ".silverignore")
if os.path.exists(ig):
    ignore = [l.strip().strip("/") for l in open(ig, encoding="utf-8") if l.strip() and not l.startswith("#")]

def ignored(rel):
    rel = rel.replace(os.sep, "/")
    return any(rel == i or rel.startswith(i + "/") for i in ignore)

files = []
for d, dirs, names in os.walk(fe):
    rel_d = os.path.relpath(d, fe)
    dirs[:] = sorted(x for x in dirs if x not in skip_dirs and not ignored(os.path.normpath(os.path.join(rel_d, x))))
    for n in sorted(names):
        if n in skip_names or n.endswith(".map") or (n.startswith("tsconfig") and n.endswith(".json")):
            continue
        rel = os.path.normpath(os.path.join(rel_d, n))
        if not ignored(rel):
            files.append(rel)
files.sort()

body = ""
for rel in files:
    with open(os.path.join(fe, rel), "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    body += '    app::register_asset("frontend/%s", "%s")\n' % (rel.replace(os.sep, "/"), b64)

text = (";; GENEROWANY przez tools/embed.py (odpowiednik `silver embed`) — nie edytuj ręcznie.\n"
        ";; Źródło: frontend/ (%d plików). Wołaj assets_gen::install() na początku main().\n"
        ";; (Silver jest importowany raz, w main.h# — powtórny import w każdym pliku wielokrotnie zwiększa zużycie pamięci kompilatora.)\n\n"
        "pub fn install() -> int is\n%s    return app::embedded_count()\nend\n") % (len(files), body)
if os.path.exists(out) and open(out, encoding="utf-8").read() == text:
    print("[embed] bez zmian (%d plików)" % len(files))
else:
    open(out, "w", encoding="utf-8").write(text)
    print("[embed] %d plików → src/assets_gen.h#" % len(files))
