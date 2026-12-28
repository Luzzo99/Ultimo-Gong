#!/bin/bash
# proof.sh: opens on the emulator that is running what R8 has left of the app (./gradlew assembleProof -x lintVitalProof): from cold to the hello of the page, once into the background and back, then a storm of touches. From the android folder.
# Nobody can look into this build, as into the one of a shop: it is judged from outside, by the one line that it writes, by what is on the screen and by its two processes. Every number is of a pretended phone, that draws with the processor.
set -uo pipefail
out=out; log=$out/proof-logcat.txt; events=3000; seed=20; mkdir -p "$out/pictures"; first=; tail=; why=
on() { timeout 60 adb shell "$@" 2> /dev/null | tr -d '\r'; }
note() { echo "$1: $2"; echo "versione accorciata, $1 | $2" >> "$out/numbers.txt"; }
app() { on pidof "$pack"; }; page() { on ps -A -o PID,NAME | awk '/sandboxed_process/ { print $1 }' | tail -1; }
gone() { grep -acE ' Oath *: the page has gone' "$log"; } # how many times the phone has taken its page away
# Whether the page that is there now has said hello: the last of the two lines that speak of it says so. To count them is not enough: a page can go before its hello.
greeted() { [[ $(grep -aE ' Oath *: (hello, version|the page has gone)' "$log" | tail -1) = *': hello, version'* ]]; }
front() { [ -n "$(on dumpsys activity activities | grep -E "ResumedActivity.* $pack/")" ]; } # not grep -q: it leaves at the first line, and with pipefail whoever was still writing makes it a no
shot() { timeout 60 adb exec-out 'screencap -p 2> /dev/null' > "$out/pictures/$1.png" 2> /dev/null; }
# How many colours are on the screen: a page that is there has thousands, an empty one a handful.
colours() { local n; n=$(timeout 60 adb exec-out 'screencap 2> /dev/null' 2> /dev/null | python3 -c 'import struct, sys; b = sys.stdin.buffer.read(); w, h = struct.unpack_from("<II", b); p = b[len(b) - w * h * 4:]; print(len({p[i:i + 3] for i in range(0, len(p), 4)}))' 2> /dev/null); echo "${n:-0}"; }
# The names that R8 has changed, put back: the map lies beside the app.
plain() { local r=${ANDROID_HOME:-}/cmdline-tools/latest/bin/retrace m; m=$(dirname "$apk")/mapping.txt; if [ -x "$r" ] && [ -s "$m" ]; then "$r" "$m" 2> /dev/null; else cat; fi; }
# The first lines of what matches in the log, on one line of GitHub.
said() { grep -aE "$1" "$log" | cut -c1-300 | plain | sed -E 's/^ *[0-9.]+ +[0-9]+ +[0-9]+ //; s/%/%25/g' | "$2" -14 | awk '{ printf "%s%%0A", $0 }'; }
fail() {
  echo "::error::The shrunk app $*"; shot 29-accorciata-errore; sleep 1; grep -aE ' (Oath|AndroidRuntime|DEBUG) *: ' "$log" | tail -60 | plain; exit 1
}
# Whether it is still the app that was opened, whole. why: what has happened to it.
alive() {
  local now; now=$(app)
  if grep -qa "Process: $pack, PID" "$log"; then why="has crashed:%0A$(said ' AndroidRuntime *: ' head)"; return 1; fi
  if grep -qa " ANR in $pack" "$log"; then why="has stopped answering:%0A$(grep -aA3 " ANR in $pack" "$log" | cut -c1-300 | head -4 | awk '{ printf "%s%%0A", $0 }')"; return 1; fi
  if grep -qaE ' Oath *: the page has gone, crash: true' "$log"; then why="is there, but its page has crashed:%0A$(said ' (DEBUG|chromium) *: ' tail)"; return 1; fi
  [ -n "$now" ] && { [ -z "$first" ] || [ "$now" = "$first" ]; } || { why="is no longer running (process ${first:-none} then, ${now:-none} now):%0A$(said " (Oath|ActivityManager|DEBUG) *: .*($pack|the page)" tail)"; return 1; }
}
# hello SECONDS: waits until the page that is there now has said hello.
hello() { local from=$SECONDS; until greeted; do alive || fail "$why"; [ $((SECONDS - from)) -lt "$1" ] || fail "is open, but after $1 s its page has not said hello. What it wrote:%0A$(said ' Oath *: ' tail)"; sleep 2; done; }
# The home of the phone has thousands of colours too: they count only while the app is alive and in front.
drawn() { local k n; for ((k = 0; k < 10; k++)); do n=$(colours); alive || fail "$why"; [ "$n" -gt 2000 ] && front && return; sleep 3; done; front || fail "is alive and $1, but it is no longer in front"; fail "is open and $1, but the screen is empty: $n colours in all"; }
touched() { timeout 120 adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pack/oath.ring.MainActivity" 2>&1 | tr -d '\r'; }
back() { local k; touched > /dev/null; for ((k = 0; k < 30; k++)); do front && return; alive || fail "on the way back $why"; sleep 1; done; fail "does not come back in front${1:-}"; }
memory() { local p l=(); for p in "$(app)" "$(page)"; do l+=("$(on dumpsys meminfo "${p:-0}" | sed -n 's/.*TOTAL PSS: *\([0-9]*\).*/\1/p' | head -1 | awk '{ print int($1 / 1024) }')"); done; note "memoria $1" "app ${l[0]:-?} MB, pagina ${l[1]:-?} MB"; }
size() { on wm "$1" | sed -n 's/^Override [a-z]*: //p'; }
finish() { [ -n "$tail" ] && kill "$tail" 2> /dev/null; on cmd statusbar disable-for-setup false; on wm size "${wide:-reset}"; on wm density "${dense:-reset}"; }

apk=$(find app/build -name '*-proof.apk' | head -1); [ -n "$apk" ] || { echo "::error::The shrunk app is not there: its build has failed, or nobody has made it (./gradlew assembleProof -x lintVitalProof)"; exit 1; }
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1); pack=$("$aapt" dump packagename "$apk")
[ -z "$("$aapt" dump badging "$apk" | grep '^application-debuggable')" ] || { echo "::error::The shrunk app can be looked into: it is not like the one of the shop"; exit 1; }
timeout 300 adb install -r "$apk" > "$out/proof-install.txt" 2>&1 || { echo "::error::The shrunk app could not be put on the phone: $(tail -1 "$out/proof-install.txt")"; exit 1; }
on am force-stop "${pack%.proof}"; on am force-stop "$pack"; wide=$(size size); dense=$(size density); trap finish EXIT

# answers ID: adb is there again, as that user (0: root, 2000: like on any phone).
answers() { local k; for ((k = 0; k < 15; k++)); do [ "$(on id -u)" = "$1" ] && return; sleep 1; done; return 1; }
# The career of GameTest, with the light picture: with the full one this phone would need many more minutes. An emulator lets it in; elsewhere the game begins as on a new phone, which only takes longer.
sow() {
  local d=/data/data/$pack save u c; save=$(sed -n 's/.*save = """\(.*\)""".*/\1/p' app/src/androidTest/kotlin/oath/ring/GameTest.kt); [ -n "$save" ] || return 1
  timeout 30 adb root > /dev/null 2>&1; answers 0 || return 1; u=$(on stat -c %u "$d"); c=$(on stat -c %C "$d"); [ -n "$u" ] && [ -n "$c" ] || return 1
  printf '%s' "$save" | timeout 30 adb shell "mkdir -p $d/files && cat > $d/files/career.json && chown -R $u:$u $d/files && chmod 771 $d/files && chmod 600 $d/files/career.json && chcon -R $c $d/files"; [ "$(on cat "$d/files/career.json")" = "$save" ]
}
patience=600; if sow; then patience=420; else echo "The career could not be put in: the game begins as new"; fi; timeout 30 adb unroot > /dev/null 2>&1; answers 2000 || echo "adb goes on as root"

# ---- from cold ------------------------------------------------------------------------------------------
timeout 60 adb logcat -c; adb logcat -v epoch > "$log" 2> /dev/null & tail=$!; sleep 1
touched | tee "$out/proof-start.txt"; for ((k = 0; k < 10; k++)); do first=$(app); [ -n "$first" ] && break; sleep 1; done; [ -n "$first" ] || { alive; fail "does not start: $why"; }
hello $patience; sleep 5; alive || fail "$why"; drawn "its page has said hello"; shot 21-accorciata-titolo
note "dal tocco al saluto della pagina, da spenta" "$(awk -v p="$pack/" '/ START u0 / && index($0, p) && !a { a = $1 } / Oath *: hello, version/ && !b { b = $1 } END { if (a && b) printf "%.0f s", b - a; else printf "?" }' "$log") (la finestra dopo $(sed -n 's/^TotalTime: //p' "$out/proof-start.txt" | head -1) ms)"
sleep 15; alive || fail "$why"; memory "sul titolo"

# ---- away and back --------------------------------------------------------------------------------------
was=$(gone); on input keyevent 3; for ((k = 0; k < 15; k++)); do sleep 1; front || break; done; front && fail "stays in front even after the HOME key"; sleep 5; alive || fail "in the background $why"
back; sleep 4; alive || fail "on the way back $why"
if [ "$(gone)" != "$was" ]; then echo "::warning::The shrunk app: in the background the phone has taken its page away, and it had to be opened again"; hello $patience; sleep 5; fi
drawn "back from the background"; shot 22-accorciata-di-nuovo; note "in sottofondo e ritorno" "stessa app, $([ "$(gone)" = "$was" ] && echo 'stessa pagina' || echo 'pagina riaperta')"

# ---- a storm of touches ---------------------------------------------------------------------------------
# Always the same, and only for the game (the number is of events: a finger that comes, moves and goes is some of them): the bar of the system, the home and the list of the apps are shut, and whoever has gone out of it is brought back (appswitch). A smaller screen still, the smallest that Android can pretend to have: a picture that takes seconds would pass for «not responding».
on cmd statusbar disable-for-setup true; on wm size 200x440; on wm density 78; sleep 5; from=$SECONDS
timeout 240 adb shell "timeout 200 monkey -p $pack -s $seed --throttle 120 --pct-touch 58 --pct-motion 30 --pct-pinchzoom 10 --pct-appswitch 2 --pct-trackball 0 --pct-nav 0 --pct-majornav 0 --pct-syskeys 0 --pct-flip 0 --pct-anyevent 0 --ignore-crashes --ignore-timeouts --ignore-security-exceptions -v $events" 2>&1 | tr -d '\r' > "$out/proof-storm.txt"
took=$((SECONDS - from)); fell=$(sed -n 's/^Events injected: //p' "$out/proof-storm.txt"); [ -n "$fell" ] || fell=$(grep -oE '// Sending event #[0-9]+' "$out/proof-storm.txt" | tail -1 | tr -dc 0-9)
[ "${fell:-0}" -ge 500 ] || fail "has had no storm of touches: $(grep -vE '^:Sending|^$' "$out/proof-storm.txt" | tail -3 | tr '\n' ' ' | cut -c1-400)"; [ "$fell" -ge $events ] || echo "::warning::The storm of touches stopped after $took s, at $fell events of $events"
bad=$(grep -cE "^// (CRASH|NOT RESPONDING): $pack " "$out/proof-storm.txt"); alive || fail "after $fell touch events at random (seed $seed) $why"; [ "$bad" = 0 ] || fail "has fallen under the storm of touches: $(grep -A6 -E "^// (CRASH|NOT RESPONDING): $pack " "$out/proof-storm.txt" | plain | head -8 | awk '{ printf "%s%%0A", $0 }')"
front || { echo "::warning::The storm of touches has ended outside the game: part of it did not fall there"; back " after the storm of touches"; }
on wm size "${wide:-reset}"; on wm density "${dense:-reset}"; sleep 5; hello $patience; drawn "it has gone through the storm"; shot 23-accorciata-dopo-la-tempesta; note "tempesta di tocchi a caso" "$fell eventi in $took s, nessuna caduta e nessun «non risponde»"; memory "dopo la tempesta"
[ "$(gone)" = 0 ] || echo "::warning::The shrunk app: until now the phone has taken its page away $(gone) times, and it has come back by itself"

# ---- what R8 may have taken away without anybody falling ---------------------------------------------------
# The whole app has just been on this phone (out/logcat.txt): what that one too looked for in vain is not a fault of R8.
lost() { grep -aohE '(ClassNotFoundException|NoClassDefFoundError|NoSuchMethodException|NoSuchMethodError|NoSuchFieldException|NoSuchFieldError|AbstractMethodError|IncompatibleClassChangeError|Resources\$NotFoundException)[^()]{0,120}' | sort -u; }
only=$(comm -13 <(cat "$out/logcat.txt" 2> /dev/null | lost) <(awk -v p="$first" '$2 == p' "$log" | lost) | head -6 | awk '{ printf "%s%%0A", $0 }')
[ -z "$only" ] || echo "::warning::The shrunk app has looked for something that is no longer there, and has gone on without it:%0A$only"
echo "::notice::The shrunk app opens, comes back and holds"
