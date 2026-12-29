#!/bin/bash
# emulator.sh game|notice|ads [seconds]: puts the app and its test on the emulator that is running, runs the test, and brings out pictures and logs in out/. ads: only the test adverts of Google, in as many seconds as are given; 9: the phone has stopped or gone in the middle (see hear and short). From the android folder.
set -uo pipefail
expect=${1:?game, notice or ads}; out=out; rm -rf "$out"; mkdir -p "$out/pictures"
apk=$(find app/build -name '*-debug.apk' | head -1); test=$(find app/build -name '*-debug-androidTest.apk' | head -1)
[ -n "$apk" ] && [ -n "$test" ] || { echo "The two packages are not there: ./gradlew assembleDebug assembleDebugAndroidTest"; exit 1; }
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1); pack=$("$aapt" dump packagename "$apk")

. "$(dirname "$0")/give.sh"; for f in "$apk" "$test"; do give "The test on the phone" "$f" "$out/install.txt" || { echo "::error::$(basename "$f") could not be put on the phone: $(tail -2 "$out/install.txt" | tr '\n' ' ')"; exit 1; }; done
timeout 60 adb shell dumpsys webviewupdate 2>/dev/null | grep -iE 'current webview|\(.*webview.*,' | head -3 | tee "$out/webview.txt"
# Every question has a limit of its own: if the phone goes away in the middle of the test, «adb logcat» waits for another one, for ever.
most=$([ "$expect" = game ] && echo 1800 || echo 420); which=(-e notClass oath.ring.GameTest#theAdverts); quiet=0; ear=
# The adverts are a test by itself. It is told how long it has, a little less than it is given here: so it ends by itself, and says what it has seen until then. The services of Google write a lot: a log that is too short would lose the beginning.
[ "$expect" != ads ] || { most=$((${2:-2100} - SECONDS)); which=(-e class oath.ring.GameTest#theAdverts -e seconds $((most - 240))); quiet=360; timeout 60 adb logcat -G 16M; }

# A phone that has stopped or gone gives nothing back. So what the test has written, and its pictures, are brought here while it goes on: every line, once; the pictures whenever the log speaks of a new one, or has a new row for the table.
rows() { sed -nE 's/^[^(]*I\/Oath *\([ 0-9]*\): (telefono finto|la pagina|annuncio in grande|[a-g]\. (KO: )?[^:]*): (.*)/\1 | \3/p' "$out/heard.txt"; }
take() { timeout 60 adb exec-out run-as "$pack" tar cf - files/pictures > "$out/new.tar" 2> /dev/null; tar tf "$out/new.tar" > /dev/null 2>&1 && tar xf "$out/new.tar" -C "$out" --strip-components=1; }
lines() { local l; l=$(tail -3 "$out/heard.txt" | cut -c7-360 | tr '\n' ' '); echo "The last lines: ${l:-none}"; }

# hear <process of the test>: an emulator can stop for good in the middle of a test, and nobody knows: 25 minutes in silence, in the run 52400709315. The test writes a line every minute or so, 75 s at the most in four runs: after «quiet» seconds without one it is stopped from here. In mute.txt: the last ones, and who on the phone is waiting for the disk (the letter D).
hear() {
  local last='' now since=$SECONDS who shots had=0; : > "$out/heard.txt"
  while sleep 20; do
    timeout 60 adb logcat -b main -d -v time -s Oath:V TestRunner:I > "$out/new.txt" 2> /dev/null; awk '!had[$0]++' "$out/heard.txt" "$out/new.txt" > "$out/new.all" && mv "$out/new.all" "$out/heard.txt"
    shots=$(rows | wc -l; grep -cE '\): [a-h][0-9]?-[a-z-]+: ' "$out/heard.txt"); [ "$shots" = "$had" ] || { had=$shots; take; }
    now=$(grep -vE ' (the test waits for the app|the app has not answered|for two minutes the test) ' "$out/heard.txt" | tail -1) # those of watch(), in Adverts.kt, say where it stands: they are no sign of life
    [ "$now" = "$last" ] || { last=$now; since=$SECONDS; }; [ $((SECONDS - since)) -lt $quiet ] || break
  done
  who=$(timeout 20 adb shell ps -AT -o S,NAME,CMD 2> /dev/null | tr -d '\r' | awk '$1 == "D" { n[$2 "/" $3]++ } END { for (k in n) printf "%s x%d; ", k, n[k] }' | cut -c1-500)
  echo "for $quiet s the test has not written a word: the pretended phone has stopped, or something on it that waits for ever. $(lines). Waiting for the disk: ${who:-nobody that can be seen}" | iconv -c -f utf-8 -t utf-8 > "$out/mute.txt"; kill "$1"
}
# short <why, in the table>: the end of a test that has no end of its own. Every row of the table is in the log too: what was seen until then is in the lines that were heard.
short() {
  echo "::warning::$(sed 's/%/%25/g' "$out/mute.txt")"; [ -s "$out/own.txt" ] || cp "$out/heard.txt" "$out/own.txt"
  rows > "$out/numbers.txt"; echo "la prova | NON VISTO il resto: $1" >> "$out/numbers.txt"; cat "$out/instrument.txt"; exit 9
}
timeout 60 adb logcat -c; timeout "$most" adb shell am instrument -w -r -e expect "$expect" "${which[@]}" "$pack.test/androidx.test.runner.AndroidJUnitRunner" > "$out/raw.txt" 2>&1 & run=$!
[ $quiet = 0 ] || { hear $run & ear=$!; }; wait $run; how=$?; [ -z "$ear" ] || { kill $ear && wait $ear; rm -f "$out"/new.*; } 2> /dev/null
[ $how != 124 ] || echo "::error::The test ($expect) was stopped after $most s, before it could end by itself"
# Well or badly, a test ends by saying how it went. If it has not, and nobody here has stopped it, the phone has closed by itself, as in the run 52418923178, or its whole system has fallen. Whoever asks a phone that is not there for its log waits for another one: so all ends here.
if [ $quiet != 0 ] && [ $how != 124 ] && [ ! -s "$out/mute.txt" ] && ! grep -qE '^INSTRUMENTATION_(RESULT|CODE|FAILED)' "$out/raw.txt"; then
  cp "$out/raw.txt" "$out/instrument.txt"; take; rm -f "$out"/new.*; there=$(timeout 20 adb get-state 2>&1 | tail -1); [ "$there" = device ] && why="è caduto il sistema del telefono finto, o la linea con lui" || why="il telefono finto si è chiuso da solo"
  echo "the test was cut in the middle: the pretended phone has closed by itself, or its system has fallen (adb says: $there). $(lines)" | iconv -c -f utf-8 -t utf-8 > "$out/mute.txt"; short "$why"
fi
# The same without the lines for machines: what a person wants to read.
grep -vE '^INSTRUMENTATION_STATUS(_CODE)?: (class|current|id|numtests|test|-?[0-9])' "$out/raw.txt" | sed 's/^INSTRUMENTATION_\(STATUS\|RESULT\): \(stack\|stream\)=//' > "$out/instrument.txt"
timeout 60 adb logcat -d -v time > "$out/logcat.txt"; timeout 60 adb logcat -d -v time -s Oath:V AndroidRuntime:E TestRunner:I > "$out/own.txt"; timeout 60 adb exec-out run-as "$pack" tar cf - files/pictures 2>/dev/null | tar xf - -C "$out" --strip-components=1 || echo "no pictures"
# What the libraries of Google have written inside the app: they are not ours, and only they know why an advert has not come.
[ "$expect" != ads ] || { pid=$(sed -nE 's/^[^/]*[A-Z]\/Oath *\( *([0-9]+)\).*/\1/p' "$out/own.txt" | tail -1); grep -aE "\( *${pid:-none}\): " "$out/logcat.txt" | grep -aE '\b[Aa]ds?\b|\bAd(Mob|Activity|Request|Error|Loader|Unit|View)|[Gg][Mm][Aa]|[Cc]onsent|UserMessaging|[Dd]ynamite' | grep -avE '/Oath *\(' | tail -80 > "$out/google.txt"; }
[ -f "$out/pictures/numbers.txt" ] && mv "$out/pictures/numbers.txt" "$out/numbers.txt" # what goes into the table of the run
if [ -s "$out/mute.txt" ] && ! grep -q '^OK (' "$out/instrument.txt"; then short "per $quiet s non ha più scritto niente, si è fermato il telefono finto o qualcosa che aspetta per sempre"; fi
cat "$out/instrument.txt"
grep -qE '^OK \([1-9][0-9]* tests?\)' "$out/instrument.txt"
