#!/bin/bash
# outside.sh PART TEST MINUTES: one of the tests that look at the app from outside (ios/UltimoGongUITests), by itself, on the simulator $PHONE. From the folder of the game; .github/workflows/oath-ios.yml calls it, a step for each test.
# Most of the Macs that are lent to us draw with their processor. On one of them a copy of the app that went on drawing could not be closed, and the test after it failed before it had begun; another test waited half an hour for the phone to turn, and took with it the time of all that came next.
# So: when a test begins the simulator has just been switched on, and nothing of ours is open; each has a call of xcodebuild of its own, and minutes of its own, after which it is stopped; what it has written and photographed until then is already on the disk, in $RUNNER_TEMP/out.
# outside.sh off: the simulators are switched off, for whoever needs the whole Mac.
set -uo pipefail; . "$(dirname "$0")/within.sh"
part=$1; test=${2:-}; last=$((${3:-0} * 60 - 180)); out=$RUNNER_TEMP/out; log=$out/$part.log; shots=$out/pictures/$part; begun=$RUNNER_TEMP/begun; eye= # the last three minutes are to close, and to ask the phone what it had to say
app=$(sed -n 's/^OATH_BUNDLE_ID *= *//p' ios/Config/App.xcconfig); mkdir -p "$out"; touch "$begun"; since=$(date '+%Y-%m-%d %H:%M:%S')
leave() { local p; for p in ${child:+"-$child" "$child"} $eye; do kill -KILL -- "$p"; done 2> /dev/null; }; trap leave EXIT; trap 'exit 130' INT TERM

# ---- the simulator --------------------------------------------------------------------------------------
# Our app closed the hard way, that does not pass through the tests. Its programs are programs of the Mac: if it does not do it within a minute they are stopped by force.
ours='/UltimoGong(UITests-Runner)?\.app/UltimoGong'
close() {
  local how k; within 60 xcrun simctl terminate "$PHONE" "$app" > /dev/null 2>&1; how=$?
  if [ $how != 124 ]; then for ((k = 0; k < 10; k++)); do pgrep -f "$ours" > /dev/null || return 0; sleep 1; done; fi
  echo "Our app has not closed when it was asked to: it is stopped by force."; pkill -KILL -f "$ours"
}
# A simulator is a crowd of programs of the Mac. Where they do not go away when they are asked to they are stopped by force, all of them: once they have taken so much of the Mac that in an hour nothing else came to its end, the photographs included.
down() { # SECONDS WHICH
  within "$1" xcrun simctl shutdown "$2" > /dev/null 2>&1; [ $? = 124 ] || return 0
  echo "The simulators have not switched off when they were asked to: they are stopped by force."; pkill -KILL -f '\.simruntime/|/CoreSimulator/Devices/'
}
again() { local start=$SECONDS; down 120 "$PHONE"; within 420 xcrun simctl bootstatus "$PHONE" -b > /dev/null; echo "The simulator has been switched off and on again: $((SECONDS - start)) s."; }
if [ "$part" = off ]; then down 60 all; exit 0; fi # no longer than that: a job that is cut has five minutes for all that is left
# The island is not in the pictures that a test takes of the screen, it is in those that the Mac takes of the phone: the test asks for one with a file, «name.ask», and the file goes away when this has done with it. The picture gets that name only when it is all there and the file is still there too: who has asked does not wait for ever, and a late one shows what is on the screen by then. Once «01-titolo» was the shop.
# And once a minute it writes who is using the processor, in PART-busy.txt, with what is on the disk in place of the memory and what is free there: of a test that hangs it is what one wants to know, and afterwards nobody can say it any more.
load() { echo "$(date +%T) $(sysctl -n vm.swapusage 2> /dev/null | sed -E 's/.*used = ([^ ]+).*/swap \1, /')$(df -k "$out" | awk 'NR == 2 { printf "%d GB free, ", $4 / 1048576 }')$(ps -A -r -o %cpu= -o comm= 2> /dev/null | head -6 | sed -E 's#^ *([0-9.]+) +(.*/)?(.*)$#\3 \1%#' | awk '{ printf "%s%s", (NR > 1 ? ", " : ""), $0 }')"; }
watch() {
  local ask k=0 shot=$RUNNER_TEMP/shot.png
  while sleep 1; do
    if [ $((k++ % 60)) = 0 ]; then load >> "$out/$part-busy.txt"; fi
    for ask in "$shots"/*.ask; do
      [ -e "$ask" ] || continue
      within 45 xcrun simctl io "$PHONE" screenshot "$shot" > /dev/null 2>&1 # it does not hear who asks it to stop: it has come back after a minute and a half, and with a good picture
      if [ -e "$ask" ] && LC_ALL=C grep -qa IEND < <(tail -c 12 "$shot" 2> /dev/null); then mv "$shot" "${ask%.ask}.png"; fi; rm -f "$ask" "$shot"
    done
  done
}
says() { within 60 xcrun simctl spawn "$PHONE" log show --start "$since" --style compact --predicate "$1" 2> /dev/null; } # what the phone has written since this test began
# The reports of a crash since the first time that the test began. Only ours: on a Mac that has just been switched on programs of its own fall too. A slow Mac writes them late, one after two minutes and another after twenty: the hour that is in them says of which moment they are.
reports() { find ~/Library/Logs/DiagnosticReports \( -name 'UltimoGong*' -o -name '*WebKit*' -o -name '*Metal*' \) -name '*.ips' -newer "$begun" 2> /dev/null | tail -3 | while read -r why; do cat "$why"; done > "$out/$1-crash.log"; [ -s "$out/$1-crash.log" ] || rm -f "$out/$1-crash.log"; } # NAME
papers() { # NAME: of a test that has failed, or during which something has fallen: what the Mac was busy with, what the phone had to say, and those reports
  cat "$out/$part-busy.txt"
  # First what has become of its programs, the page and the one that draws it, then the last lines. Not those of the sound: they come by the hundred, and once they were all that was left.
  says 'process == "UltimoGong" AND (messageType == error OR messageType == fault OR subsystem == "oath" OR subsystem BEGINSWITH "com.apple.WebKit")' | grep -vF ':Media] ' > "$RUNNER_TEMP/said"
  { grep -iE 'terminat|exited|unresponsive|jetsam|memory limit' "$RUNNER_TEMP/said" | head -80; echo '---- the last lines'; tail -400 "$RUNNER_TEMP/said"; } > "$out/$1-said.log"
  reports "$1"
}

# ---- the test -------------------------------------------------------------------------------------------
# XCTest is told how long a test may last, ten minutes less than those that are left, which it needs to open and to close: it stops the one that hangs, and its result can still be read. Three minutes before that the test itself waits for nothing any more. Whoever does not know these options does without.
try() {
  local left=$((last - SECONDS)) minutes flags='' help; minutes=$((left / 60 - 10)); [ $minutes -gt $((left / 120)) ] || minutes=$((left / 120)); [ $minutes -gt 4 ] || minutes=4
  help=$(xcodebuild -help 2>&1); case $help in *-maximum-test-execution-time-allowance*) flags="-test-timeouts-enabled YES -default-test-execution-time-allowance $((minutes * 60)) -maximum-test-execution-time-allowance $((minutes * 60))" ;; esac
  case $help in *-collect-test-diagnostics*) flags="$flags -collect-test-diagnostics never" ;; esac # minutes, for papers that nobody reads
  mkdir -p "$shots"; export TEST_RUNNER_OATH_SHOTS=$shots TEST_RUNNER_OATH_MINUTES=$((minutes - 3))
  # shellcheck disable=SC2086 # these two are more words
  within $left xcodebuild test-without-building $PROJECT -destination "id=$PHONE" -derivedDataPath "$RUNNER_TEMP/build" -clonedSourcePackagesDirPath "$RUNNER_TEMP/packages" \
    -parallel-testing-enabled NO "-only-testing:UltimoGongUITests/$test" -resultBundlePath "$out/$part.xcresult" $flags > "$log" 2>&1
}
# It has failed before the app had said a word, because the copy of before could not be closed, or this one or the test itself opened: it is not of the app that this speaks.
busy='Failed to (terminate|launch|install or launch|create a bundle instance) |failed to initialize for UI testing' # the last two: the simulator had thrown the tests away while it was opening them; it did not get ready to be looked at
early() { grep -qE "$busy" "$log" && ! grep -qE ': (hello|here|done\.[a-z]+) after [0-9]+ s$' "$log"; }
# Or the program of the simulator that draws for the page has fallen in the middle of it, or has not answered any more and was closed: «20:27:56 Crash». The page is left without its picture, as on a phone that freezes, and what the test was waiting for never comes. On 29 December it has happened three times at least. Of two there is the report, and it was the Mac: it had asked for the
# sound, on a machine that has none, and nobody answered; of the first there is none, but the sound had begun nine seconds before. But a picture of ours that is too much for it only now and then would look the same, and the second time it would pass. So nobody says here whose fault it was: it is written what that program was doing, also of a test that has passed all the same (the second of those three had). One that is closed because it has taken too much memory is not counted: that is of the game.
blind() { says 'process == "UltimoGong" AND eventMessage CONTAINS "gpuProcessExited"' | sed -nE 's/^[0-9-]+ ([0-9:]{8})[^ ]* .*GPUProcessProxy::gpuProcessExited: reason=(Crash|Unresponsive).*$/\1 \2/p'; }
line() { sed 's/%/%25/g' | awk '{ printf "%s%%0A", $0 }'; }
# Of those reports what is worth reading first: when, who, and what it was doing.
fell() { # NAME
  local what; what=$(jq -r '. as $r | select(.threads) | "\(.captureTime // "" | .[11:19]) \(.procName), \(.exception.signal // .exception.type // ""): \([.threads[] | select(.triggered) | .frames[] | .symbol // $r.usedImages[.imageIndex].name // "?"][:12] | map(.[:48]) | join(" < "))"' "$out/$1-crash.log" 2> /dev/null | line)
  echo "What it was doing: ${what:-there is no report of it that can be read.%0A}It may be this Mac, and it may be the game: where it is not the sound of a Mac that has none, or where it comes back, somebody has to look at it ($1-said.log, $1-crash.log)."
}
# If it is our app itself that has fallen, or the program of its page, the test is not done again, whatever it says of the simulator. And it is said of a test that has passed too: behind another app a page may start again (Rehearsal.swift, «back»), and one that falls each time it is put there would pass for one that the phone has stopped.
# Not one that the phone itself has stopped (SIGKILL) because it was slow to open or to close: on these Macs it happens to its own programs too, and it is what the second time is for. But that is said as well (ourselves -l): one of ours may stand still by its own fault, and the test opens it again and goes on.
ourselves() { find ~/Library/Logs/DiagnosticReports \( -name 'UltimoGong-*' -o -name '*WebKit.WebContent*' \) -name '*.ips' -newer "$begun" -exec grep "${1:--L}" -E '"signal" ?: ?"SIGKILL"' {} + 2> /dev/null; }

# A simulator that has worked for long does not do any more what the phone is asked for: after the unit tests one has failed the first of these tests and has not turned for the second, and for the third, switched off and on, it has done all of it.
fresh() { close; again; since=$(date '+%Y-%m-%d %H:%M:%S'); } # what the copy of before did until it was closed is not of this test
fresh; touch "$begun"
watch & eye=$!
try; bad=$?; gone=$(blind | line); first=
if [ $bad != 0 ] && [ -z "$(ourselves)" ]; then
  how=; if early; then how='the simulator failed before the app had said a word'; why=$(grep -E "$busy" "$log" | head -1 | sed 's/^.*\] : //' | line); elif [ -n "$gone" ]; then how='the program that draws for the page had gone while the test was going on'; why="${gone}What the test had said: $(grep -oE 'error: .*' "$log" | head -1 | cut -c1-400 | line)"; fi
  # Twenty minutes: some go in switching the simulator off and on, half of those that are left in opening and closing (try), and the hello alone has taken nearly six. With less the second time would fail for want of time, and that is all that one would read.
  if [ -n "$how" ] && [ $((last - SECONDS)) -lt 1200 ]; then echo "::warning title=$test::There is no time to do it again, and $how: $why"
  elif [ -n "$how" ]; then
    echo "::warning title=$test has been done twice::The first time $how: $why"; papers "$part-first"; early || first=$gone
    mv "$shots" "$shots-first"; mv "$log" "$out/$part-first.log"; if [ -e "$out/$part.xcresult" ]; then mv "$out/$part.xcresult" "$out/$part-first.xcresult"; fi
    fresh; try; bad=$?; gone=$(blind | line); if [ -n "$(ourselves)" ]; then bad=1; fi # its report has come only now: it was not the simulator, the first time
  fi
fi
{ kill "$eye"; wait "$eye"; } 2> /dev/null; eye=; rm -f "$shots"/*.ask; xcbeautify < "$log"
if [ $bad = 124 ] || grep -q 'execution time allowance' "$log"; then
  echo "::error title=$test::It did not end within its minutes and was stopped. The last thing that it was doing: $(grep -E '^ +t = +[0-9]' "$log" | tail -1 | sed 's/^ *//' | line)Who was using the processor: $(tail -1 "$out/$part-busy.txt" | line)"
fi
[ $bad = 0 ] || bash ios/ci/notes.sh "$part"
close
# Xcode can film the screen by itself, and on a Mac without a graphics card the film took more than the page: two tests ran out of time. It is switched off in the scheme (tools/make_xcodeproj.rb); if it is there all the same one has to know.
film=$(grep -oE 'VTEncoder[^ ,]* [0-9.]+%' "$out/$part-busy.txt" 2> /dev/null | sort -t ' ' -k 2 -rn | head -1); [ -z "$film" ] || echo "::warning title=$test::While the page was drawing the Mac was filming the screen: $(echo "$film" | line)"

# The app writes its lines beside the pictures by itself. Where it could not, they are in the log of the phone.
if [ ! -e "$shots/played.txt" ]; then lines=$(says 'subsystem == "oath" AND category == "play"' | sed -n 's/^.*\[oath:play] //p' | grep -F ' | '); [ -z "$lines" ] || echo "$lines" > "$shots/played.txt"; fi
if [ $bad != 0 ] || [ -n "$gone$(ourselves)$(ourselves -l)" ]; then papers "$part"; fi
how=error; so='It has not passed'; if [ $bad = 0 ]; then how=warning; so='It has passed'; fi
if [ -n "$(ourselves)" ]; then echo "::$how title=$test::$so, and our app itself has fallen, or the program of its page. $(fell "$part")"
elif [ -n "$gone" ]; then echo "::$how title=$test::$so, and the program that draws for the page had gone while it was going on: $gone$(fell "$part")"
elif [ -n "$(ourselves -l)" ]; then echo "::$how title=$test::$so, and the phone has stopped our app, or the program of its page, by force, as it does with one that is slow. $(fell "$part")"; fi
if [ -n "$first" ]; then reports "$part-first"; echo "::warning title=The first time of $test::$(fell "$part-first")"; fi
exit $bad
