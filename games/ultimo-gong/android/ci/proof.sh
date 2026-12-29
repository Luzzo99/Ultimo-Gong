#!/bin/bash
# proof.sh: opens on the emulator that is running the app that comes out of the package of the shop (ci/bundle.sh), with what R8 has left of it: from cold to the hello of the page, once into the background and back, then a storm of touches. From the android folder.
# Nobody can look into this build, as into the one of a shop: it is judged from outside, by the one line that it writes, by what is on the screen and by its two processes. Every number is of a pretended phone, that draws with the processor.
# LIMIT: for how many seconds it may go on, when somebody is counting them (ci/phone.sh). By hand it has an hour.
set -uo pipefail
out=out; log=$out/proof-logcat.txt; events=3000; seed=20; limit=$((SECONDS + ${LIMIT:-3600})); mkdir -p "$out/pictures"; first=; tail=; why=
on() { timeout 60 adb shell "$@" 2> /dev/null | tr -d '\r'; }
note() { echo "$1: $2"; echo "versione accorciata, $1 | $2" >> "$out/numbers.txt"; }
app() { on pidof "$pack"; }; page() { on ps -A -o PID,NAME | awk '/sandboxed_process/ { print $1 }' | tail -1; }
rest() { echo $((limit - SECONDS)); }
gone() { grep -acE ' Oath *: the page has gone' "$log"; } # how many times the phone has taken its page away
# Whether the page that is there now has said hello: the last of the two lines that speak of it says so. To count them is not enough: a page can go before its hello. Only of this process: if the app had to be opened again, its page is another one.
greeted() { [[ $(grep -aE "^ *[0-9.]+ +$first +[0-9]+ . Oath *: (hello, version|the page has gone)" "$log" | tail -1) = *': hello, version'* ]]; }
front() { [ -n "$(on dumpsys activity activities | grep -E "ResumedActivity.* $pack/")" ]; } # not grep -q: it leaves at the first line, and with pipefail whoever was still writing makes it a no
shot() { timeout 60 adb exec-out 'screencap -p 2> /dev/null' > "$out/pictures/$1.png" 2> /dev/null; }
# How many colours are on the screen: a page that is there has thousands, an empty one a handful.
colours() { local n; n=$(timeout 60 adb exec-out 'screencap 2> /dev/null' 2> /dev/null | python3 -c 'import struct, sys; b = sys.stdin.buffer.read(); w, h = struct.unpack_from("<II", b); p = b[len(b) - w * h * 4:]; print(len({p[i:i + 3] for i in range(0, len(p), 4)}))' 2> /dev/null); echo "${n:-0}"; }
# Whether the page goes as far as the right edge of the screen: beyond a page there is only the window, of one colour.
reaches() { local n; n=$(timeout 60 adb exec-out 'screencap 2> /dev/null' 2> /dev/null | python3 -c 'import struct, sys; b = sys.stdin.buffer.read(); w, h = struct.unpack_from("<II", b); p = b[len(b) - w * h * 4:]; print(len({p[i:i + 3] for y in range(h // 4, h * 3 // 4) for i in range((y * w + w - w // 10) * 4, (y * w + w) * 4, 4)}))' 2> /dev/null); [ "${n:-0}" -gt 1 ]; }
# The names that R8 has changed, put back: the map lies beside the app.
plain() { local r=${ANDROID_HOME:-}/cmdline-tools/latest/bin/retrace m; m=$(dirname "$apk")/mapping.txt; if [ -x "$r" ] && [ -s "$m" ]; then "$r" "$m" 2> /dev/null; else cat; fi; }
# The first lines of what matches in the log, on one line of GitHub.
said() { grep -aE "$1" "$log" | cut -c1-300 | plain | sed -E 's/^ *[0-9.]+ +[0-9]+ +[0-9]+ //; s/%/%25/g' | "$2" -14 | awk '{ printf "%s%%0A", $0 }'; }
fail() {
  echo "::error::The shrunk app $*"; shot 29-accorciata-errore; [ -n "$kept" ] || [ -z "$(mute)" ] || traces; sleep 1; grep -aE ' (Oath|AndroidRuntime|DEBUG) *: ' "$log" | tail -60 | plain; exit 1
}
# What the system has written of the app that does not answer, but for the times in which it was the phone. calm: in how many lines of the log these lie. kept: the traces of the last one are already there.
calm=0; kept=; mute() { tail -n +$((calm + 1)) "$log" | grep -aA3 " ActivityManager *: ANR in $pack" | cut -c1-300 | head -4; }
# Whether nothing of the app has fallen. why: what has happened to it.
whole() {
  if grep -qaE "Process: $pack, PID| ${first:-none} +[0-9]+ F libc *: Fatal signal" "$log"; then why="has crashed:%0A$(said ' (AndroidRuntime|DEBUG) *: | F libc *: ' head)"; return 1; fi
  if [ -n "$(mute)" ]; then why="has stopped answering:%0A$(mute | awk '{ printf "%s%%0A", $0 }')"; return 1; fi
  if grep -qaE ' Oath *: the page has gone, crash: true' "$log"; then why="is there, but its page has crashed:%0A$(said ' (DEBUG|chromium) *: ' tail)"; return 1; fi
}
# Whether it is still the app that was opened, whole.
alive() {
  local now; now=$(app); whole || return 1
  [ -n "$now" ] || [ -n "$(on id -u)" ] || { why="cannot be judged any more: the phone itself does not answer%0A"; return 1; }
  [ -n "$now" ] && { [ -z "$first" ] || [ "$now" = "$first" ]; } || { why="is no longer running (process ${first:-none} then, ${now:-none} now):%0A$(said " (Oath|ActivityManager|DEBUG) *: .*($pack|the page)" tail)"; return 1; }
}
# hello SECONDS: waits until the page that is there now has said hello.
hello() { local from=$SECONDS; until greeted; do alive || fail "$why"; [ $((SECONDS - from)) -lt "$1" ] || fail "is open, but after $1 s its page has not said hello. What it wrote:%0A$(said ' Oath *: ' tail)"; sleep 2; done; }
# The home of the phone has thousands of colours too: they count only while the app is alive and in front.
drawn() { local k n; for ((k = 0; k < 10; k++)); do n=$(colours); alive || fail "$why"; [ "$n" -gt 2000 ] && front && return; sleep 3; done; front || fail "is alive and $1, but it is no longer in front"; fail "is open and $1, but the screen is empty: $n colours in all"; }
# filled NAME: the screen is of another size, and the page is given the time to be as wide as it: this phone needs seconds for a picture, and a photograph taken before is of the page that was. If it does not come it is said, with the photograph beside it.
filled() {
  local from=$SECONDS; until reaches; do alive || fail "$why"; if [ $((SECONDS - from)) -ge 120 ] || [ "$(rest)" -lt 90 ]; then note "$1" "dopo $((SECONDS - from)) s la pagina non lo riempie ancora"; echo "::warning::The shrunk app: $((SECONDS - from)) s after the screen has changed its size the page does not go as far as its right edge yet"; return; fi; sleep 3; done
  note "$1" "la pagina lo riempie"
}
touched() { timeout 120 adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$pack/oath.ring.MainActivity" 2>&1 | tr -d '\r'; }
start() { local k; touched > "$1"; for ((k = 0; k < 10; k++)); do first=$(app); [ -n "$first" ] && return; sleep 1; done; alive; fail "does not start: $why"; } # from nothing
back() { local k; touched > /dev/null; for ((k = 0; k < 30; k++)); do front && return; alive || fail "on the way back $why"; sleep 1; done; fail "does not come back in front${1:-}"; }
memory() { local p l=(); for p in "$(app)" "$(page)"; do l+=("$(on dumpsys meminfo --local "${p:-0}" | sed -n 's/.*TOTAL PSS: *\([0-9]*\).*/\1/p' | head -1 | awk '{ print int($1 / 1024) }')"); done; note "memoria $1" "app ${l[0]:-?} MB, pagina ${l[1]:-?} MB"; }
size() { on wm "$1" | sed -n 's/^Override [a-z]*: //p'; }
finish() { [ -n "$tail" ] && kill "$tail" 2> /dev/null; on cmd statusbar disable-for-setup false; on wm size "${wide:-reset}"; on wm density "${dense:-reset}"; }

apk=$(find app/build -name '*-proof.apk' | head -1); [ -n "$apk" ] || { echo "::error::The shrunk app is not there: its build has failed, or nobody has made it (bash ci/bundle.sh)"; exit 1; }
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1); pack=$("$aapt" dump packagename "$apk")
[ -z "$("$aapt" dump badging "$apk" | grep '^application-debuggable')" ] || { echo "::error::The shrunk app can be looked into: it is not like the one of the shop"; exit 1; }
note "da dove viene" "$([ -n "$("$aapt" dump xmltree --file AndroidManifest.xml "$apk" | grep -a 'dynamic\.apk\.fused\.modules')" ] && echo 'dal pacchetto del negozio (.aab), tirata fuori come fa il negozio' || echo 'costruita da sola, e non dal pacchetto del negozio')" # who takes an app out of a package leaves its mark in it
. "$(dirname "$0")/give.sh"; give "The shrunk app" "$apk" "$out/proof-install.txt" -r || { echo "::error::The shrunk app could not be put on the phone: $(tail -1 "$out/proof-install.txt")"; exit 1; }
on am force-stop "${pack%.proof}"; on am force-stop "$pack"; wide=$(size size); dense=$(size density); trap finish EXIT

# answers ID: adb is there again, as that user (0: root, 2000: like on any phone).
answers() { local k; for ((k = 0; k < 15; k++)); do [ "$(timeout 5 adb shell id -u 2> /dev/null | tr -d '\r')" = "$1" ] && return; sleep 1; done; return 1; }
# The career of GameTest, with the light picture: with the full one this phone would need many more minutes. An emulator lets it in; elsewhere the game begins as on a new phone, which only takes longer.
sow() {
  local d=/data/data/$pack save u c; save=$(sed -n 's/.*save = """\(.*\)""".*/\1/p' app/src/androidTest/kotlin/oath/ring/GameTest.kt); [ -n "$save" ] || return 1
  timeout 30 adb root > /dev/null 2>&1; answers 0 || return 1; u=$(on stat -c %u "$d"); c=$(on stat -c %C "$d"); [ -n "$u" ] && [ -n "$c" ] || return 1
  printf '%s' "$save" | timeout 30 adb shell "mkdir -p $d/files && cat > $d/files/career.json && chown -R $u:$u $d/files && chmod 771 $d/files && chmod 600 $d/files/career.json && chcon -R $c $d/files"; [ "$(on cat "$d/files/career.json")" = "$save" ]
}
patience=600; if sow; then patience=420; else echo "The career could not be put in: the game begins as new"; fi; timeout 30 adb unroot > /dev/null 2>&1; answers 2000 || echo "adb goes on as root"

# The log, as it is written: all of it, or from that moment on.
follow() { adb logcat -v epoch ${1:+-T "$1"} >> "$log" 2> /dev/null & tail=$!; }
# What every thread of the app, and of its page, was waiting for. The system writes it when somebody does not answer, in a file for all those whom it has asked, and only root can read it: an emulator has su; where it is missing adb itself becomes root, as for the career, which cuts the log. Only ours are kept, in less than 200 KB for each time: first the thread that has to take the touches and those that draw.
asked=0
traces() {
  local f as='su 0' look; kept=1; asked=$((asked + 1)); f=$out/proof-anr-$asked.txt
  look='cd /data/anr && for w in "^Subject: .*'$pack'" '$pack' .; do f=$(grep -l "$w" $(ls -t) /dev/null | head -1); [ -n "$f" ] && break; done; [ -n "$f" ] && cat $f'
  [ "$(on su 0 id -u)" = 0 ] || { as=; timeout 30 adb root > /dev/null 2>&1; answers 0; }
  timeout 90 adb exec-out "$as sh -c '$look'" 2> /dev/null < /dev/null | tr -d '\r' | awk -v pack="$pack" 'BEGIN { RS = ""; room[1] = 120000; room[2] = 50000 }
    /^----- pid / { of = index($0 "\n", "\nCmd line: " pack "\n") ? 1 : /\nCmd line: [^\n]*sandboxed_process/ ? 2 : 0; if (of) got = 1; else other = 1 }
    !of { if (!other && length(top) < 10000) top = top substr($0, 1, 10000) "\n\n"; if (length(raw) < 150000) raw = raw $0 "\n\n"; next }
    /^----- pid / || /(^|\n)"(main|RenderThread|Chrome_InProcGp[A-Za-z]*|CrRendererMain)"/ { before[of] = before[of] $0 "\n\n"; next }
    room[of] > length($0) { room[of] -= length($0) + 2; after[of] = after[of] $0 "\n\n"; next }
    { cut[of]++ }
    END { if (!got) printf "%s", raw; else for (of = 1; of <= 2; of++) printf "%s%s%s%s", (of == 1 ? top : ""), before[of], after[of], (cut[of] ? "(" cut[of] " threads more)\n\n" : "") }' | head -c 200000 > "$f"
  [ -n "$as" ] || { timeout 30 adb unroot > /dev/null 2>&1; answers 2000; kill "$tail" 2> /dev/null; follow "$(tail -9 "$log" | awk '/^ *[0-9]+\.[0-9]+ / { t = $1 } END { print t }')"; sleep 2; }
  if [ -s "$f" ]; then echo "What its threads were waiting for: $f"; else rm -f "$f"; echo "What its threads were waiting for could not be read"; fi
}

# ---- from cold ------------------------------------------------------------------------------------------
timeout 60 adb logcat -c; : > "$log"; follow; sleep 1
start "$out/proof-start.txt"; cat "$out/proof-start.txt"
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
# storm [-2]: makes it, and then asks the log whether the app did not answer, and whose fault it was (ci/whose.awk): none, app or phone in who; for how many seconds and why beside it. What is of the app ends here. closed: the system has closed it only because it did not answer.
storm() {
  local from=$SECONDS most=200 here k n bad mine='' f=$out/proof-storm${1:-}.txt; [ "$(rest)" -ge 290 ] || most=$(($(rest) - 90)); [ $most -ge 20 ] || most=20; here=$(wc -l < "$log"); closed=
  timeout $((most + 40)) adb shell "timeout $most monkey -p $pack -s $seed --throttle 120 --pct-touch 58 --pct-motion 30 --pct-pinchzoom 10 --pct-appswitch 2 --pct-trackball 0 --pct-nav 0 --pct-majornav 0 --pct-syskeys 0 --pct-flip 0 --pct-anyevent 0 --ignore-crashes --ignore-timeouts --ignore-security-exceptions -v $events" 2>&1 | tr -d '\r' > "$f"
  took=$((SECONDS - from)); fell=$(sed -n 's/^Events injected: //p' "$f"); [ -n "$fell" ] || fell=$(grep -oE '// Sending event #[0-9]+' "$f" | tail -1 | tr -dc 0-9)
  # Of the last touch the system says something only after five seconds; then it asks every thread what it is doing, for up to twenty; and what explains it is written when it is over.
  sleep 8; for ((k = 0; k < 20; k++)); do whose "$here"; case $who in none | phone) break;; esac; sleep 2; done
  # The last word is said when the traces are safe: what has been written in the meantime counts too.
  if [ "$who" != none ]; then traces; sleep 3; whose "$here" 1; fi; [ "$who" != app ] || mine=$reason
  if [ "$who" = phone ]; then calm=$(wc -l < "$log"); kept=; closed=$(tail -n +$((here + 1)) "$log" | grep -aE " ActivityManager *: Killing $first:$pack/.*: (user request after error|bg anr|anr)[[:space:]]*$"); fi
  [ "$who" != none ] || [ "${fell:-0}" -ge 500 ] || fail "has had no storm of touches: $(grep -vE '^:Sending|^$' "$f" | tail -3 | tr '\n' ' ' | cut -c1-400)"
  if [ -n "$closed" ]; then whole; else alive; fi || fail "after ${fell:-0} touch events at random (seed $seed) $why$mine"
  n=$(grep -cE "^// NOT RESPONDING: $pack " "$f"); [ "$who" != phone ] || [ "$n" -gt "$times" ] || n=0; bad=$(($(grep -cE "^// CRASH: $pack " "$f") + n))
  [ "$bad" = 0 ] || fail "has fallen under the storm of touches: $(grep -A6 -E "^// (CRASH|NOT RESPONDING): $pack " "$f" | plain | head -8 | awk '{ printf "%s%%0A", $0 }')"
  [ "$who" = none ] || [ "$who" = phone ] || fail "after ${fell:-0} touch events at random (seed $seed) does not answer: ${mine:-the log cannot be read}"
  [ "$who" = phone ] || [ "$fell" -ge $events ] || echo "::warning::The storm of touches stopped after $took s, at $fell events of $events"
}
whose() { who=; IFS=$'\t' read -r who times long reason < <(awk -v pack="$pack" -v pid="$first" -v from="$1" -v now="${2:-0}" -f ci/whose.awk "$log"); }
# The app as it was before the storm, for the next one and for what comes after. If the system has closed it, it is opened again, and its page can need all the patience of the first time: without that time it stays closed.
ready() {
  if [ -n "$closed" ]; then [ "$(rest)" -ge $((patience + 120)) ] || return 1; start /dev/null; closed=; fi
  front || back " after the storm of touches"; hello $patience
}

on cmd statusbar disable-for-setup true; on wm size 200x440; on wm density 78; sleep 5; storm; again=; held=
# The graphics card stopped for everybody: this says nothing of the app, neither good nor bad. The same storm once more, if there is the time; if there is not, or if it happens again, nobody judges it.
if [ "$who" = phone ]; then
  echo "In the storm of touches the app did not answer, but the phone had stopped with it: $reason"; was=${long/./,}
  if ! ready; then held="non giudicata: la scheda grafica finta si è fermata per tutti, per $was s, e il sistema ha chiuso l'app: per riaprirla e rifare la tempesta mancava il tempo ($(rest) s)"
  elif [ "$(rest)" -lt 260 ]; then held="non giudicata: la scheda grafica finta si è fermata per tutti, per $was s, e per rifare la tempesta mancava il tempo (restavano $(rest) s, ne servono 260)"
  else
    storm -2; again="; è la seconda volta: la prima la scheda grafica finta si era fermata per tutti, anche per i programmi del telefono, per $was s"
    if [ "$who" = phone ]; then echo "And once more: $reason"; held="non giudicata: la scheda grafica finta si è fermata per tutti due volte, per $was s e per ${long/./,} s"; ready; fi
  fi
  [ -z "$held" ] || echo "::warning::The storm of touches has not been judged, and nobody knows whether the shrunk app holds: the pretended graphics card has stopped for everybody, also for the programs of the phone ($reason)"
fi
[ -n "$closed" ] || front || { echo "::warning::The storm of touches has ended outside the game: part of it did not fall there"; back " after the storm of touches"; }
on wm size "${wide:-reset}"; on wm density "${dense:-reset}"
if [ -z "$closed" ]; then sleep 5; hello $patience; drawn "it has gone through the storm"; filled "schermo di nuovo grande dopo la tempesta"; shot 23-accorciata-dopo-la-tempesta; fi
note "tempesta di tocchi a caso" "${held:-$fell eventi in $took s, nessuna caduta e nessun «non risponde»$again}"; [ -n "$closed" ] || memory "dopo la tempesta"
[ "$(gone)" = 0 ] || echo "::warning::The shrunk app: until now the phone has taken its page away $(gone) times, and it has come back by itself"

# ---- what R8 may have taken away without anybody falling ---------------------------------------------------
# The whole app has just been on this phone (out/logcat.txt): what that one too looked for in vain is not a fault of R8.
lost() { grep -aohE '(ClassNotFoundException|NoClassDefFoundError|NoSuchMethodException|NoSuchMethodError|NoSuchFieldException|NoSuchFieldError|AbstractMethodError|IncompatibleClassChangeError|Resources\$NotFoundException)[^()]{0,120}' | sort -u; }
only=$(comm -13 <(cat "$out/logcat.txt" 2> /dev/null | lost) <(awk -v p="$first" '$2 == p' "$log" | lost) | head -6 | awk '{ printf "%s%%0A", $0 }')
[ -z "$only" ] || echo "::warning::The shrunk app has looked for something that is no longer there, and has gone on without it:%0A$only"
if [ -n "$held" ]; then echo "::notice::The shrunk app opens and comes back; its storm of touches has not been judged"; else echo "::notice::The shrunk app opens, comes back and holds"; fi
