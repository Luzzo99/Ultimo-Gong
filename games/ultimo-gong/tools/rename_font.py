"""Gives another name to Bowlby One, whose licence keeps that name for the original (web/fonts/LICENSE-bowlby-one.txt, condition 3) -> web/fonts/oath-block.woff2. No glyph, no measure, no notice changes: whatever else does stops it.
Usage: python3 tools/rename_font.py <bowlby-one-latin-400-normal.woff2>   from the npm package @fontsource/bowlby-one 5.3.1, folder files/; needs fonttools and brotli from PyPI."""
import sys
from io import BytesIO
from pathlib import Path
from fontTools.ttLib import TTFont

OLD, NEW, WORD, OUT = 'Bowlby One', 'Oath Block', 'Bowlby', Path(__file__).resolve().parent.parent / 'web/fonts/oath-block.woff2'
NAMES = {1, 3, 4, 6, 16, 18, 25}  # family, unique id, full name, PostScript, family again, Mac, prefix of the variations: how the font is called
NOTICES = {0, *range(7, 15)}  # copyright, trademark, maker, author, description, addresses, licence: whose it is, and that stays


def rename(font):
    """Changes the records that hold the reserved name as the name of the font, and says what they were and what they are."""
    out = []
    for r in font['name'].names:
        was = r.toUnicode()
        if r.nameID in NAMES and WORD in was:
            r.string = was.replace(OLD, NEW).replace(OLD.replace(' ', ''), NEW.replace(' ', ''))
            out.append((r.nameID, was, r.toUnicode()))
        assert r.nameID in NOTICES or WORD not in r.toUnicode(), f'record {r.nameID} still has it: {r.toUnicode()}'
    return out


def load(b): return TTFont(BytesIO(b), lazy=False, recalcBBoxes=False, recalcTimestamp=False)


def tables(b):
    """{table: its bytes} as a browser unpacks them. The sum of the whole file, that head carries, is left out: it follows from the rest."""
    f = load(b); t = {k: f.getTableData(k) for k in f.reader.keys()}
    t['head'] = t['head'][:8] + bytes(4) + t['head'][12:]
    return t


if __name__ == '__main__':
    src = Path(sys.argv[1]).read_bytes(); font = load(src); told = rename(font); buf = BytesIO(); font.save(buf); new = buf.getvalue(); a, b = tables(src), tables(new)
    changed = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k)); assert told and changed == ['name'], f'more than the names has changed: {changed}'
    kept = lambda x: [(r.nameID, r.platformID, r.platEncID, r.langID, r.toUnicode()) for r in load(x)['name'].names if r.nameID not in {n for n, *_ in told}]
    assert kept(src) == kept(new), 'a notice has changed'
    OUT.write_bytes(new)
    for n, was, now in told: print(f'record {n}: {was} -> {now}')
    print(f'{OUT.name}: {len(new)} bytes ({len(src)} before), {len(a) - 1} tables of {len(a)} identical (in head only the sum of the whole file is another), {len(kept(new))} other records of the names untouched')
