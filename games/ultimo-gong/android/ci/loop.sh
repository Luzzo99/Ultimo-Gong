#!/bin/bash
# loop.sh [seconds left]: on the emulator that is running, calls the «Game loop» of the copy to try as Firebase Test Lab will do on its true phones (docs/TELEFONI-VERI.md), only shorter: once it is cut in the middle, once it goes to its end. It has to play, write, close,
# and leave to whoever plays on that phone the career, the keys and the memory of the page that were there. From the android folder. Test Lab cannot be reached from here, and there is no graphics card: the figures say that it measures, not how the game goes.
# loop.sh packages: only looks into the packages that have been built. The test must be in the copy to try, and in no other.
set -u # not pipefail: what counts is whether the last one has found something, and grep -q leaves at the first line
left=${1:-2400}; call=com.google.intent.action.TEST_LOOP
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1)

if [ "$left" = packages ]; then
  bad=0; shop=0; has=$(mktemp)
  no() { echo "::error::$*"; bad=1; }
  while IFS= read -r f; do
    b=$(basename "$f"); { case $f in *.aab) unzip -p "$f" base/manifest/AndroidManifest.xml;; *) "$aapt" dump xmltree --file AndroidManifest.xml "$f";; esac; unzip -l "$f"; } > "$has" 2>&1; grep -qa 'oath\.ring\.MainActivity' "$has" && grep -qa 'assets/web/index\.html' "$has" || no "$b cannot be read: $(head -c 300 "$has" | tr '\n' ' ')"
    n=$(grep -aoE "$call|assets/loop\.js(on)?" "$has" | sort -u | wc -l); unzip -p "$f" '*.dex' 2> /dev/null | grep -qa oathLoop && n=$((n + 1)) # the call in the manifest, the two files, and what the code says to the page: words that nobody shortens
    case $f in *-debug.apk) want=4;; *) want=0; shop=$((shop + 1));; esac; echo "$b: $n of the 4 signs of the test for Test Lab, $want wanted"; [ "$n" = $want ] || no "$b has $n of the 4 signs of the test for Test Lab, and should have $want"
  done < <(find app/build/outputs -name '*.apk' ! -name '*androidTest*' -o -name '*.aab')
  [ $shop -ge 2 ] || no "The two packages without the test (the one of the shop, and its double to be opened) are not both there: $shop"; exit $bad
fi

out=out; log=$out/loop-logcat.txt; seconds=30; mkdir -p "$out/pictures"; tail=; shots=0
on() { timeout 60 adb shell "$@" 2> /dev/null | tr -d '\r'; }
inside() { on run-as "$pack" "$@"; } # with the hands of the app: only the copy to try lets in
put() { timeout 30 adb shell "run-as $pack sh -c 'mkdir -p ${1%/*} && cat > $1'"; }
app() { on pidof "$pack"; }
note() { echo "$1: $2"; echo "$1 | $2" >> "$out/numbers.txt"; }
shot() { timeout 60 adb exec-out 'screencap -p 2> /dev/null' > "$out/pictures/$1.png" 2> /dev/null; }
wrote() { grep -aE "[ /]($1) *[(:]" "$log" | grep -av 'loop | '; }
said() { wrote "$1" | cut -c1-300 | sed 's/%/%25/g' | tail -14 | awk '{ printf "%s%%0A", $0 }'; }
# A pretended phone has troubles of its own: its graphics card stops for everybody, and some minutes later the system begins again. Then the test is not what has failed, or nobody can tell, and whoever reads has to know it.
ill() { local now; now=$(on pidof system_server); if [ "$now" = "$heart" ]; then [ -s "$out/pictures/39-prova-errore.png" ] || echo "; si è fermato tutto il telefono finto, non solo il gioco"; elif [ -n "$now" ]; then echo "; il telefono finto si è riavviato da solo"; else echo "; il telefono finto non risponde più"; fi; }
fail() { echo "::error::The game loop $*"; shot 39-prova-errore; note "la prova si è fermata qui" "**non riuscita**: il perché è nel registro di questo passo$(ill)"; inside cat files/loop.txt > "$out/prova-1.txt"; wrote 'Oath|AndroidRuntime|ActivityTaskManager' | tail -60; exit 1; }
start() { local n=$1; shift; on am start -a $call -t application/javascript -p "$pack" --ei scenario "$n" "$@"; }
ordinary() { on am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pack/oath.ring.MainActivity" > /dev/null; }
wait_for() { local end=$((SECONDS + $1)); until eval "$2"; do [ $SECONDS -lt $end ] || return 1; sleep 1; done; } # wait_for SECONDS TEST
# A phone that has just awoken may take a package and never say yes or no (it has happened, for five minutes): it is asked again, three times in all, with more patience each time. give PACKAGE WHAT-IT-SAID
give() { local s; for s in 120 180 300; do timeout $s adb install -r -t "$1" > "$2" 2>&1; grep -qE 'Success|Failure \[' "$2" && break; echo "after $s s it had said neither yes nor no" >> "$2"; [ $s = 300 ] || { echo "::warning::The game loop: the copy to try is not on the phone yet, $(tail -1 "$2"). Once more"; timeout 60 adb wait-for-device; wait_for 60 'on pm path android | grep -q package:'; }; done; grep -q Success "$2"; }
over() { inside cat files/loop.txt | grep -q '"over":true'; }
aside() { inside ls no_backup | grep -q '^loop-'; }

# What belongs to whoever plays on this phone. The career is a true one, born on a day of its own: of the same one an older copy is refused, another one would be written over it. The keys are made up, the third is a mark in the memory of the page.
career=$(sed 's/"name":"Prova"/"name":"Casa"/; s/"n":9,/"n":40,/; s/"born":[0-9]*/"born":1766000000123/' app/src/debug/assets/loop.json)
settle() { on am force-stop "$pack"; printf '%s' "$career" | put files/career.json; printf '%s' '{"receipts":"[]"}' | put no_backup/keep.json; printf casa | put app_webview/casa.txt; }
own() { echo "$(inside cat files/career.json | md5sum | cut -c1-8) $(inside cat no_backup/keep.json | md5sum | cut -c1-8) $(inside ls files no_backup | grep -E 'career|keep|store|loop-own' | tr '\n' ' ')"; }
mark() { [ "$(inside cat app_webview/casa.txt)" = casa ]; }

apk=$(find app/build -name '*-debug.apk' | head -1); [ -n "$apk" ] || { echo "::error::The copy to try is not there: ./gradlew assembleDebug"; exit 1; }
pack=$("$aapt" dump packagename "$apk"); give "$apk" "$out/loop-install.txt" || { echo "::error::The copy to try could not be put on the phone: $(tail -2 "$out/loop-install.txt" | tr '\n' ' ')"; exit 1; }
heart=$(on pidof system_server); on settings put secure immersive_mode_confirmations confirmed # or the notice of Android about the full screen lies over the pictures
adb logcat -c; adb logcat -v time > "$log" 2> /dev/null & tail=$!; trap 'kill $tail 2> /dev/null' EXIT
settle; before=$(own); [ "$(inside cat files/career.json)" = "$career" ] && mark || fail "could not even begin: nothing can be written inside the app"

# ---- cut in the middle ------------------------------------------------------------------------------------
start 1 | tee "$out/loop-start.txt"; wait_for 120 'inside cat files/career.json | grep -q "\"name\":\"Prova\""' || fail "does not answer the call of Test Lab: $(tr '\n' ' ' < "$out/loop-start.txt" | cut -c1-300)"
sleep 3; on am force-stop "$pack"; [ "$(inside cat no_backup/loop-own/career.json)" = "$career" ] || fail "had not put aside the career of whoever plays here"; ! mark || fail "plays with the memory of the page of whoever plays here"
ordinary; wait_for 120 '! aside' || fail "was cut in the middle, and after an ordinary start what had been put aside is still aside: $(inside ls no_backup | tr '\n' ' ')"
[ "$(own)" = "$before" ] && mark || fail "was cut in the middle, and at the next ordinary start the career is not the one of before: $(own), and before $before"
note "fermata a metà" "al primo avvio normale carriera, chiavi e memoria della pagina sono tornate al loro posto"

# ---- to the end ---------------------------------------------------------------------------------------------
patience=$((left - SECONDS - 300)); [ $patience -le 1500 ] || patience=1500; settle; inside rm -f files/loop.txt; from=$SECONDS; start 1 --ei seconds $seconds --ei patience $patience -d "file:///data/user/0/$pack/files/loop.txt"
until over; do
  [ $((SECONDS - from)) -lt $((patience + 90)) ] || fail "is not over after $((SECONDS - from)) s. What it wrote:%0A$(said Oath)"
  if [ $shots = 0 ] && grep -qa 'loop: menu after' "$log"; then shot 31-prova-menu; shots=1; elif [ $shots = 1 ] && grep -qa 'loop: the bell' "$log"; then sleep 6; shot 32-prova-incontro; shots=2; elif [ $shots = 2 ]; then sleep 8; shot 33-prova-incontro; shots=3; fi
  sleep 4; [ -n "$(app)" ] || over || fail "has lost its app before the end:%0A$(said "Oath|AndroidRuntime|ActivityManager")"
done
took=$((SECONDS - from)); inside cat files/loop.txt > "$out/prova-1.txt"; wait_for 60 '[ -z "$(app)" ]' || fail "is over, but the app is still there"
[ -z "$(on dumpsys activity activities | grep -E "Hist +#[0-9]+: .* $pack/")" ] || fail "is over, but its screen has not been closed: Test Lab would wait for it"
[ "$(own)" = "$before" ] || fail "has not left the career as it was: $(own), and before $before"
sleep 2; python3 ci/loop.py "$out/prova-1.txt" "$log" $seconds > "$out/loop-check.txt" 2>&1; good=$?; cat "$out/loop-check.txt"; [ $good = 0 ] || fail "has not written what it should: $(grep -E '^NO|Error' "$out/loop-check.txt" | tr '\n' ' ' | cut -c1-600)"
note "fino in fondo" "$took s; file scritto, e intero anche nel registro; schermo chiuso, app spenta, carriera e chiavi di prima"

# ---- the address that Test Lab gives --------------------------------------------------------------------------
# It belongs to another app (content://…). Here one among the downloads, with a test that does not exist, which only has to say so. It says something about that way of writing, but it is not Test Lab: it is written down and stops nobody.
all=content://media/external/downloads; on content insert --uri $all --bind _display_name:s:oath-loop.txt --bind mime_type:s:text/plain > /dev/null; id=$(on "content query --uri $all --projection _id --where \"_display_name='oath-loop.txt'\"" | sed -n 's/.*_id=\([0-9]*\).*/\1/p' | tail -1)
if [ -z "$id" ]; then how="non provato: questo telefono non dà un indirizzo"; else
  start 99 --grant-read-uri-permission --grant-write-uri-permission -d "$all/$id" > /dev/null; if wait_for 90 "on content read --uri $all/$id | grep -q 'la prova numero 99 non esiste'"; then how="scritto: la prova 99, che non c'è, lo dice e si chiude"; else how="non scritto$(grep -a 'cannot be written' "$log" | tail -1 | sed 's/.*cannot be written//' | tr '|' ' ' | cut -c1-160)"; fi
  wait_for 60 '[ -z "$(app)" ]' || fail "99, which does not exist, does not close"
fi
note "file di un'altra app (content://)" "$how"

# ---- who does not wait ------------------------------------------------------------------------------------------
# The icon is touched again and again while a test begins, closes and goes away. What there is to read in those seconds is of the test: if the game opened in its process, sooner or later it would save that over the career of whoever plays here. It has to stay shut until the process of the test has gone.
start 99 > /dev/null; wait_for 60 '[ -n "$(app)" ]' || fail "99 does not even begin"; its=$(app); for k in 1 2 3 4 5 6; do ordinary; done
wait_for 90 '[ "$(app)" != "$its" ]' || fail "lets the game open in the process of a test, with the things of the test: $(inside ls no_backup | tr '\n' ' ')"
note "icona toccata mentre una prova si chiude" "il gioco non si apre finché la prova non se n'è andata"; on am force-stop "$pack" # one of those touches may have opened it: left open, it would save a career of its own

ordinary; wait_for 120 '! aside' || fail "has left something aside: $(inside ls no_backup | tr '\n' ' ')"
[ "$(own)" = "$before" ] && mark || fail "has not given back the career and the memory of the page: $(own), and before $before"; note "avvio normale dopo le prove" "carriera, chiavi e memoria della pagina sono quelle di prima"; on am force-stop "$pack"
echo "The game loop: all as it should"
