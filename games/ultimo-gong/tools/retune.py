#!/usr/bin/env python3
"""Copies health and power found by tests/autotune.mjs into the boxers' data.

    node tests/autotune.mjs new 60 | python3 tools/retune.py

Reads the lines that start with TUNED (id, health, power) and rewrites the first `hp:` and `power:` of that boxer.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'web' / 'src'
FILES = [ROOT / n for n in ('roster.js', 'rivals.js', 'challengers.js')]
text = {p: p.read_text(encoding='utf-8') for p in FILES}
done = 0
for line in sys.stdin:
    t = line.split()
    if len(t) < 4 or t[0] != 'TUNED':
        continue
    who, hp, power = t[1], t[2], t[3]
    for p in FILES:
        s = text[p]
        at = s.find(f"id: '{who}'")
        if at < 0:
            continue
        end = s.find("id: '", at + 5)
        end = len(s) if end < 0 else end
        part = s[at:end]
        part, a = re.subn(r"\bhp: [\d.]+", f"hp: {hp}", part, count=1)
        part, b = re.subn(r"\bpower: [\d.]+", f"power: {float(power):g}", part, count=1)
        assert a == 1 and b == 1, (who, a, b)
        text[p] = s[:at] + part + s[end:]
        done += 1
        print(f"{who}: hp {hp} power {float(power):g}")
        break
    else:
        raise SystemExit(f"{who}: not found")
for p in FILES:
    p.write_text(text[p], encoding='utf-8')
print(done, 'boxers')
