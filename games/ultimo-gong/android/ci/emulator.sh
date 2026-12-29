#!/bin/bash
# emulator.sh game|notice|ads [seconds]: puts the app and its test on the emulator that is running, runs the test, and brings out pictures and logs in out/. ads: only the test adverts of Google. seconds: how long it can last, at the most. 9: the phone has stopped or gone in the middle (see hear and short). From the android folder.
set -uo pipefail
expect=${1:?game, notice or ads}; out=out; rm -rf "$out"; mkdir -p "$out/pictures"
apk=$(find app/build -name '*-debug.apk' | head -1); test=$(find app/build -name '*-debug-androidTest.apk' | head -1)
[ -n "$apk" ] && [ -n "$test" ] || { echo "The two packages are not there: ./gradlew assembleDebug assembleDebugAndroidTest"; exit 1; }
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1); pack=$("$aapt" dump packagename "$apk")

. "$(dirname "$0")/give.sh"; for f in "$apk" "$test"; do give "The test on the phone" "$f" "$out/install.txt" || { echo "::error::$(basename "$f") could not be put on the phone: $(tail -2 "$out/install.txt" | tr '\n' ' ')"; exit 1; }; done
[ "$expect" != game ] || has=$(timeout 20 adb shell cat /proc/meminfo 2> /dev/null | awk '/^MemTotal:/ { print int($2 / 1024) }')
timeout 60 adb shell dumpsys webviewupdate 2>/dev/null | grep -iE 'current webview|\(.*webview.*,' | head -3 | tee "$out/webview.txt"
# Every question has a limit of its own: if the phone goes away in the middle of the test, «adb logcat» waits for another one, for ever.
most=$([ "$expect" = game ] && echo 1800 || echo 420); which=(-e notClass oath.ring.GameTest#theAdverts); still=0; news='\): [a-h][0-9]?-[a-z-]+: '; quiet=0; ear=
# The whole way draws more than anything else here, and a drawing of ours can stop the phone: so it is looked at, and not only listened to. «still»: for how many seconds nobody on the phone may draw. In the laboratory a phone that was well has gone 131 s without; in the four whole runs, 54 at the most. The minute less is for what is asked of the phone after a bad end.
[ "$expect" != game ] || { most=$((${2:-2100} - SECONDS - 60)); [ $most -lt 1800 ] || most=1800; [ $most -gt 0 ] || most=1; still=180; news=.; quiet=360; }
# The adverts are a test by itself. It is told how long it has, a little less than it is given here: so it ends by itself, and says what it has seen until then. The services of Google write a lot: a log that is too short would lose the beginning.
[ "$expect" != ads ] || { most=$((${2:-2100} - SECONDS)); which=(-e class oath.ring.GameTest#theAdverts -e seconds $((most - 240))); quiet=360; timeout 60 adb logcat -G 16M; }

# A phone that has stopped or gone gives nothing back. So what the test has written, and its pictures, are brought here while it goes on: every line, once; the pictures whenever the log speaks of a new one, or has a new row for the table.
rows() { sed -nE 's/^[^(]*I\/Oath *\([ 0-9]*\): (telefono finto|la pagina|annuncio in grande|[a-g]\. (KO: )?[^:]*|(memoria|calore|telefono piccolo|tablet|«dimensione dello schermo»|tacca)[^:]*): (.*)/\1 | \4/p' "$out/heard.txt"; }
take() { timeout 60 adb exec-out run-as "$pack" tar cf - files/pictures > "$out/new.tar" 2> /dev/null; tar tf "$out/new.tar" > /dev/null 2>&1 && tar xf "$out/new.tar" -C "$out" --strip-components=1; }
spoken() { grep -avE '/(AndroidRuntime|libc) *\(' "$out/heard.txt"; } # not the falls: any program of the phone can fall, and it is no sign that the test is alive
lines() { local l; l=$(spoken | tail -3 | cut -c7-360 | tr '\n' ' '); echo "The last lines: ${l:-none}"; }
more() { awk '!had[$0]++' "$out/heard.txt" "$1" > "$out/new.all" && mv "$out/new.all" "$out/heard.txt"; } # what is new in a file goes after what was heard
draws() { bash "$(dirname "$0")/card.sh" draws $still; }
# mute <why, in the table> <why, for who reads> [what else]: the test has no end of its own. No «why, in the table»: it is not for the phone.
mute() { printf %s "$1" > "$out/why.txt"; echo "$2. $(lines)${3:-}" | iconv -c -f utf-8 -t utf-8 > "$out/mute.txt"; }

# hear <process of the test>: an emulator can stop for good in the middle of a test, and nobody knows: 25 minutes in silence, in the run 52400709315. The test writes a line every minute or so, 75 s at the most in four runs: after «quiet» seconds without one it is stopped from here. In mute.txt: the last ones, and who on the phone is waiting for the disk (the letter D). With «still» the phone is asked for a picture too, every time: when none comes it is not waited for any longer, and if they come it is not the graphics card that has stopped. A fall of the app has a log of its own, and it is heard as well: once the phone has gone nobody can be asked any more, and it would seem that only the phone was to blame.
hear() {
  local last='' now since=$SECONDS who shots had=0 card=
  while sleep 20; do
    timeout 60 adb logcat -b main -b crash -d -v time -s Oath:V TestRunner:I AndroidRuntime:E libc:F > "$out/new.txt" 2> /dev/null; more "$out/new.txt"
    shots=$(rows | wc -l; grep -cE "$news" "$out/heard.txt"); [ "$shots" = "$had" ] || { had=$shots; take; }
    now=$(spoken | grep -vE ' (the test waits for the app|the app has not answered|for two minutes the test) ' | tail -1) # those of watch(), in Adverts.kt, say where it stands: they are no sign of life
    [ "$now" = "$last" ] || { last=$now; since=$SECONDS; }; [ $((SECONDS - since)) -lt $quiet ] || break
    [ $still = 0 ] || draws || { card=1; break; }
  done
  who=$(timeout 20 adb shell ps -AT -o S,NAME,CMD 2> /dev/null | tr -d '\r' | awk '$1 == "D" { n[$2 "/" $3]++ } END { for (k in n) printf "%s x%d; ", k, n[k] }' | cut -c1-500)
  who=". Waiting for the disk: ${who:-nobody that can be seen}"
  if [ -n "$card" ]; then mute "la scheda grafica finta si è fermata" "for $still s the pretended phone has given no picture of its screen: its graphics card has stopped for all its programs" "$who"
  elif [ $still != 0 ]; then mute '' "for $quiet s the test has not written a word, while the pretended phone still gave pictures of its screen: something waits for ever in the app, or in the test" "$who"
  else mute "per $quiet s non ha più scritto niente, si è fermato il telefono finto o qualcosa che aspetta per sempre" "for $quiet s the test has not written a word: the pretended phone has stopped, or something on it that waits for ever" "$who"; fi; kill "$1"
}
# room: two rows for the table of the whole way, on what the phone has done to find memory. It closes first who is not in front (lowmemorykiller). The page of the game is a program by itself: it can go while the app stays and opens another one, and the test makes it go once, and says so. If it goes again before its hello, and again, the app is going round in circles.
room() {
  { grep -aE '/(lowmemorykiller|ActivityManager)\(' "$out/logcat.txt" 2> /dev/null; cat "$out/own.txt"; } | awk -v pack="$pack" -v has="${has:-?}" -v shut="$([ -s "$out/logcat.txt" ] && echo 0 || echo '?')" '
    function of(n, w) { return n ? ", " (n < gone ? n " " : "") w : "" }
    /\/lowmemorykiller\([ 0-9]*\): Kill \047/ { shut++; if (/:sandboxed_process/) page++; if (index($0, "\047" pack "\047")) app = ", e uno è il gioco"; next }
    /\/ActivityManager\([ 0-9]*\): ANR in / { sub(/.*: ANR in /, ""); sub(/[^A-Za-z0-9_.].*/, ""); if ($0 != pack ".test" && !deaf[$0]++) silent = silent (silent ? ", " : "; senza risposta: ") $0; next } # not the test, that closes
    /\/Oath *\([ 0-9]*\): the test takes the page away/ { mine = 1 }
    /\/Oath *\([ 0-9]*\): the page has gone, crash: / { if (!mine) { gone++; if (!said) early++; if (/crash: true/) fell++ } mine = said = 0 }
    /\/Oath *\([ 0-9]*\): hello, version/ { said = 1 }
    END {
      printf "memoria di questo telefono finto | %s MB; programmi chiusi per fare posto: %s%s%s\n", has, shut, app, silent; s = "mai"
      if (gone) s = gone (gone > 1 ? " volte" : " volta") of(page, "per fare posto") of(fell, "per un guasto suo") of(early, "prima ancora del suo saluto") (early > 1 ? ": gira in tondo" : "") (said ? "; poi è tornata da sola" : "; la prova è finita prima che tornasse")
      print "la pagina del gioco tolta dal telefono | " s
    }'
}
# logs: all that the phone has written, and in own.txt what the app and its test have, falls too, by the number of their processes: when the system of the phone falls everybody falls with it, and those lines would hide ours. The phone keeps only the last part of a long log, and one that is not there any more gives nothing: then what had come here by itself (live.txt) is more. there: what adb says of it.
logs() {
  there=$(timeout 20 adb get-state 2>&1 | tail -1); [ "$there" != device ] || timeout 60 adb logcat -d -v time > "$out/logcat.txt"
  [ "$(wc -c < "$out/live.txt")" -lt "$(cat "$out/logcat.txt" 2> /dev/null | wc -c)" ] || mv "$out/live.txt" "$out/logcat.txt"; rm -f "$out/live.txt"
  grep -aE '(/Oath|[IWEF]/TestRunner|[EF]/AndroidRuntime|F/libc) *\(' "$out/logcat.txt" > "$out/own.txt"; more "$out/own.txt"
  awk -v p="Process: $pack, PID" '{ match($0, /\( *[0-9]+\)/); who = substr($0, RSTART, RLENGTH) } NR == FNR { if (/\/(Oath|TestRunner) *\(/ || index($0, p)) mine[who] = 1; next } who in mine' "$out/heard.txt" "$out/heard.txt" > "$out/own.txt"
}
# ours: what had gone wrong in the app by itself, before the phone stopped (own: for who reads; was: for the table). That is red as always, and no other phone is asked: a fall of the app is never put down to the phone. Of some nobody writes why, but the test has lost its app. Only two falls are of the phone: its system had died before, or somebody had waited in vain for its graphics card.
ours() {
  local fell; fell=$(awk -v p="Process: $pack, PID" '/F\/libc *\(.*Fatal signal/ { print "app" } index($0, p) { getline; print (/DeadSystem|TimeoutException: .*android\.(graphics|view)\./ ? "phone" : "app") }' "$out/own.txt" | sort | head -1); own=; was=
  if grep -qE '/Oath *\([ 0-9]*\): the page has gone, crash: true' "$out/own.txt"; then own="before that its page had fallen by itself"; was=", ma prima era caduta la pagina del gioco"
  elif [ "$fell" = app ]; then own="before that it had crashed"; was=", ma prima era caduta l'app"
  elif [ -z "$fell" ] && grep -q 'shortMsg=Process crashed' "$out/raw.txt"; then own="before that it had closed, and nobody has written why"; was=", ma prima si era chiusa l'app, e nessuno ha scritto perché"
  elif [ ! -s "$out/why.txt" ]; then own="the phone still gave pictures of its screen"; fi
}
# short: the end of a test that has no end of its own (see mute). Every row of the table is in the log too: what was seen until then is in the lines that were heard, and in those that could still be fetched.
short() {
  echo "::warning::$(sed 's/%/%25/g' "$out/mute.txt")"; ours
  rows > "$out/numbers.txt"; echo "la prova | NON VISTO il resto: $(grep . "$out/why.txt" || echo "per $quiet s non ha più scritto niente, mentre il telefono finto dava ancora immagini dello schermo: aspetta per sempre qualcosa dell'app, o della prova")$was" >> "$out/numbers.txt"
  [ "$expect" != game ] || room >> "$out/numbers.txt"; cat "$out/instrument.txt"; [ -z "$own" ] || { echo "::error::It is of the app, or of its test, and not of the pretended phone alone: $own"; exit 1; }; exit 9
}
# A phone that gives no picture even before the test is not judged by its pictures: then only the silence counts.
[ $still = 0 ] || bash "$(dirname "$0")/card.sh" draws 60 || { still=0; echo "::warning::Before the test the pretended phone gave no picture of its screen in 60 s: while the test goes on it is listened to, and not looked at"; }
# Its log is not only asked for: all of it comes here by itself as well, until the last moment. A phone that closes does not say anything any more, and it is in those seconds that somebody has fallen.
timeout 60 adb logcat -c; : > "$out/heard.txt"; adb logcat -v time > "$out/live.txt" 2> /dev/null & live=$!; trap 'kill $live 2> /dev/null' EXIT
timeout "$most" adb shell am instrument -w -r -e expect "$expect" "${which[@]}" "$pack.test/androidx.test.runner.AndroidJUnitRunner" > "$out/raw.txt" 2>&1 & run=$!
[ $quiet = 0 ] || { hear $run & ear=$!; }; wait $run; how=$?; [ -z "$ear" ] || { kill $ear && wait $ear; rm -f "$out"/new.*; } 2> /dev/null
[ $how != 124 ] || echo "::error::The test ($expect) was stopped after $most s, before it could end by itself"
# Well or badly, a test ends by saying how it went. If it has not, and nobody here has stopped it, the phone has closed by itself, as in the run 52418923178, or its whole system has fallen. Whoever asks a phone that is not there for its log waits for another one: so all ends here.
if [ $quiet != 0 ] && [ $how != 124 ] && [ ! -s "$out/mute.txt" ] && ! grep -qE '^INSTRUMENTATION_(RESULT|CODE)|INSTRUMENTATION_FAILED' "$out/raw.txt"; then
  cp "$out/raw.txt" "$out/instrument.txt"; take; rm -f "$out"/new.*; logs; [[ $there = error* ]] && why="il telefono finto si è chiuso da solo" || why="è caduto il sistema del telefono finto, o la linea con lui"
  mute "$why" "the test was cut in the middle: the pretended phone has closed by itself, or its system has fallen (adb says: $there)"; short
fi
# The same without the lines for machines: what a person wants to read.
grep -vE '^INSTRUMENTATION_STATUS(_CODE)?: (class|current|id|numtests|test|-?[0-9])' "$out/raw.txt" | sed 's/^INSTRUMENTATION_\(STATUS\|RESULT\): \(stack\|stream\)=//' > "$out/instrument.txt"
logs; timeout 60 adb exec-out run-as "$pack" tar cf - files/pictures 2>/dev/null | tar xf - -C "$out" --strip-components=1 || echo "no pictures"
# What the libraries of Google have written inside the app: they are not ours, and only they know why an advert has not come.
[ "$expect" != ads ] || { pid=$(sed -nE 's/^[^/]*[A-Z]\/Oath *\( *([0-9]+)\).*/\1/p' "$out/own.txt" | tail -1); grep -aE "\( *${pid:-none}\): " "$out/logcat.txt" | grep -aE '\b[Aa]ds?\b|\bAd(Mob|Activity|Request|Error|Loader|Unit|View)|[Gg][Mm][Aa]|[Cc]onsent|UserMessaging|[Dd]ynamite' | grep -avE '/Oath *\(' | tail -80 > "$out/google.txt"; }
[ -f "$out/pictures/numbers.txt" ] && mv "$out/pictures/numbers.txt" "$out/numbers.txt" # what goes into the table of the run
[ $how != 124 ] || echo "la prova | fermata dopo $most s, non ha fatto in tempo ad arrivare in fondo" >> "$out/numbers.txt"
# A test of the whole way that has ended badly can have been brought down by the phone: when the card stops, after a while the system takes whoever waits for it for dead. One more picture tells the two apart.
if [ $still != 0 ] && [ $how != 124 ] && [ ! -s "$out/mute.txt" ] && ! grep -q '^OK (' "$out/instrument.txt" && [ "$(timeout 20 adb get-state 2> /dev/null)" = device ] && ! draws; then mute "la scheda grafica finta si è fermata" "the test has ended badly, and for $still s after it the pretended phone has given no picture of its screen: its graphics card has stopped for all its programs"; fi
if [ -s "$out/mute.txt" ] && ! grep -q '^OK (' "$out/instrument.txt"; then short; fi
[ "$expect" != game ] || room >> "$out/numbers.txt"; cat "$out/instrument.txt"
grep -qE '^OK \([1-9][0-9]* tests?\)' "$out/instrument.txt"
