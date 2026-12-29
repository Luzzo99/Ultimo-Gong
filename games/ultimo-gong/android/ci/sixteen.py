#!/usr/bin/env python3
"""sixteen.py [package…]: whether the native libraries can live on a phone whose memory has pages of 16 KB. Google Play asks it of every app made for Android 15 and later: https://developer.android.com/guide/practices/page-sizes. From the android folder.
Without names it looks at everything that has been built for a phone: the copy to try, the bundle of the shop (.aab), what comes out of a bundle (.apk; .apks if it is there: the apps that the shop would give to each phone).
What it wants of arm64-v8a and x86_64: each piece of a library that is loaded stands on pages of 16 KB; what is locked after the loading (RELRO) does not lock something that is written later; inside an app a library is not compressed, and begins on a page of its own. One line for each, OK or NO; the exit code is 1 if there is a NO."""
import glob
import io
import os
import struct
import sys
import zipfile

PAGE, TITLE = 16384, 'Pagine di memoria da 16 KB'
LOAD, RELRO, WRITE = 1, 0x6474E552, 2
seen, wrong = [], []


def say(what, faults, good):
    (wrong if faults else seen).append(f'{what}: {"; ".join(faults) or good}')
    print('NO' if faults else 'OK', (wrong if faults else seen)[-1])


def elf(b):
    if b[:6] != b'\x7fELF\2\1':
        return ['it is not a library for 64 bits']
    at, (size, n) = struct.unpack_from('<Q', b, 32)[0], struct.unpack_from('<HH', b, 54)
    all_of = [struct.unpack_from('<IIQQQQQQ', b, at + k * size) for k in range(n)]  # kind, flags, place in the file, place in memory, -, long in the file, long in memory, alignment
    load, bad = [p for p in all_of if p[0] == LOAD], []
    if not load:
        bad.append('nothing in it is loaded')
    if any(p[7] < PAGE or p[7] % PAGE for p in load):
        bad.append(f'its pieces are aligned to {min(p[7] for p in load)}')
    elif any((p[3] - p[2]) % PAGE for p in load):
        bad.append('it says 16384, but its pieces stand elsewhere in the file')
    for p in all_of:
        end = p[3] + p[6]
        if p[0] == RELRO and any(q[1] & WRITE and max(q[3], end) < min(q[3] + q[6], -(-end // PAGE) * PAGE) for q in load):
            bad.append('what is locked after the loading shares a page with what is written')
    return bad


def fields(b):  # of a protobuf message, the last value of each number
    k, out = 0, {}

    def number():
        nonlocal k
        v = s = 0
        while True:
            v, s, k = v | (b[k] & 127) << s, s + 7, k + 1
            if b[k - 1] < 128:
                return v
    while k < len(b):
        tag = number()
        if tag & 7 == 0:
            out[tag >> 3] = number()
        else:
            n = number() if tag & 7 == 2 else {1: 8, 5: 4}[tag & 7]
            out[tag >> 3], k = b[k:k + n], k + n
    return out


def asked(b):  # what a bundle asks of whoever takes the apps out of it: bundletool, config.proto (Optimizations.uncompress_native_libraries) and its ApkOptimizations.java for what is not said
    top = fields(b)
    said, tool = fields(fields(top.get(2, b'')).get(2, b'')), fields(top.get(1, b'')).get(2, b'').decode()
    new = [int(x) if x.isdigit() else 0 for x in tool.split('.')[:2]] >= [1, 17]
    page = {1: 4096, 2: PAGE, 3: 65536}.get(said.get(2, 0), PAGE if new else 4096)
    return (['it asks for compressed libraries'] if said and not said.get(1) else []) + ([f'it asks for libraries that begin every {page}'] if page < PAGE else []), f'asks for libraries not compressed, that begin every {page} (bundletool {tool or "without a version"})'


def look(name, raw):
    z = zipfile.ZipFile(io.BytesIO(raw))
    if name.endswith('.apks'):  # one app for each kind of phone: here only their libraries count
        for x in z.namelist():
            if x.endswith('.apk'):
                look(f'{name} › {x.split("/")[-1]}', z.read(x))
        return
    app = name.endswith('.apk')
    # The one app for every phone that Google's tool takes out of a bundle has them compressed, and the phone takes them out by itself: then it does not matter where they begin.
    whole = app and 'AndroidManifest.xml' in z.namelist() and any('com.android.dynamic.apk.fused.modules'.encode(e) in z.read('AndroidManifest.xml') for e in ('utf-8', 'utf-16-le'))
    for i in z.infolist():
        part = i.filename.split('/')
        if len(part) < 3 or part[-3] != 'lib' or part[-2] not in ('arm64-v8a', 'x86_64') or not part[-1].endswith('.so'):
            continue
        faults, where = elf(z.read(i)), ''
        if app and i.compress_type != zipfile.ZIP_STORED:
            where = ', compressed'
            if not whole:
                faults.append('it is compressed')
        elif app:
            n, m = struct.unpack_from('<HH', raw, i.header_offset + 26)
            begin = i.header_offset + 30 + n + m
            where = f', begins at {begin}'
            if begin % PAGE:
                faults.append(f'it begins at {begin}, not on a page')
        say(f'{name}, {part[-2]}/{part[-1]}', faults, f'pieces on pages of {PAGE}{where}')
    if not app:
        say(name, *asked(z.read('BundleConfig.pb')))


out = 'app/build/outputs'
names = sys.argv[1:] or sorted(f for f in glob.glob(f'{out}/**/*.ap*', recursive=True) + glob.glob(f'{out}/**/*.aab', recursive=True) if f.endswith(('.apk', '.apks', '.aab')) and 'androidTest' not in f and '/older/' not in f)
if not sys.argv[1:]:
    for kind in ('.apk', '.aab'):
        if not any(f.endswith(kind) for f in names):
            say(f'{out}/**/*{kind}', ['there is none to look at'], '')
for f in names:
    try:
        look(os.path.basename(f), open(f, 'rb').read())
    except Exception as e:
        say(os.path.basename(f), [f'cannot be read: {type(e).__name__} {e}'], '')
text = '%0A'.join(x.replace('%', '%25').replace('\n', ' ') for x in wrong or seen or ['there are no native libraries'])[:3500]
print(f'::error title={TITLE}::Not good for a phone with pages of 16 KB, and Google Play refuses the updates of an app like that:%0A{text}' if wrong else f'::notice title={TITLE}::{len(names)} packages looked at, all good:%0A{text}')
sys.exit(1 if wrong else 0)
