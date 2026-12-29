#!/usr/bin/env python3
"""loop.py <file of the test> <logcat -v time> <seconds asked>: whether the page of results of the «Game loop» says all that it has to (ci/loop.sh). One line for each thing, OK or NO; the exit code is 1 if there is a NO."""
import json
import re
import sys

text = open(sys.argv[1], encoding='utf8').read()
log = open(sys.argv[2], encoding='utf8', errors='replace').read()
seconds = float(sys.argv[3])
bad = 0


def say(what, ok, more=''):
    global bad
    bad += not ok
    print(f"{'OK' if ok else 'NO'} {what}{f': {more}' if more != '' else ''}")


def number(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


try:
    j = json.loads(text.strip().splitlines()[-1])
except (ValueError, IndexError) as e:
    say('the last line is JSON', False, e)
    sys.exit(1)
start, menu, fight, phone, env = (j.get(k) or {} for k in ('start', 'menu', 'fight', 'phone', 'env'))
count, before, after = fight.get('count') or {}, j.get('before') or {}, j.get('after') or {}
times = [start.get(k) for k in ('hello', 'title', 'menu')]

say('it went to its end', j.get('over') is True and j.get('missing') == [], j.get('missing'))
say('it begins as it should', text.startswith('OATH OF THE RING · prova su un telefono simulato\nProva 1 di 3, «Un incontro»: finita, in '), text.splitlines()[1])
say('the times of opening, one after the other', all(map(number, times)) and 0 < times[0] <= times[1] <= times[2], times)
say('the fight has been prepared', number(fight.get('load')), fight.get('load'))
say('pictures counted on the menu', number(menu.get('n')) and menu['n'] >= 3 and menu.get('fps', 0) > 0, menu)
say('pictures counted in the fight', number(count.get('n')) and count['n'] >= 5 and count.get('fps', 0) > 0, count)
say(f'at least {seconds:.0f} seconds of fight', number(fight.get('s')) and fight['s'] >= seconds, fight.get('s'))
say('what phone it is', all(phone.get(k) for k in ('maker', 'model', 'android', 'api', 'ram', 'cores', 'webview')) and phone.get('virtual') is True, phone)
say('the graphics card', bool(env.get('gpu')), env.get('gpu'))
say('memory at the beginning and at the end', all(number(x.get(k)) and x[k] > 0 for x in (before, after) for k in ('app', 'free')), (before, after))
say('how hot it says it is', number(after.get('heat')), after.get('heat'))
say('the report of the game, as it is', isinstance(j.get('report'), str) and len(j['report']) > 20 and j['report'].strip() in text, (j.get('report') or '')[:80])
for part in ('RISULTATO', 'IL TELEFONO', "L'APERTURA", 'IL MENU', "L'INCONTRO", 'MEMORIA E CALORE'):
    say(f'the part «{part}»', f'\n\n{part}' in text)
say('nothing that is not a word', not re.search(r'\bnull\b|\bNaN\b|\bundefined\b', text.split('PER CHI HA FATTO IL GIOCO')[0]))
pieces = [m.group(1) for m in re.finditer(r'loop \| ?(.*)', log)]
say('the log alone is enough', ''.join(pieces) == text.replace('\n', ''), f'{len(pieces)} lines')
if j.get('falls'):
    print(f"note: the page has fallen {j['falls']} times")
sys.exit(1 if bad else 0)
