#!/bin/bash
# made-up.sh APP ID MAC MINUTES: the build for the shop that has come out with made-up ids is put into the simulator $PHONE and opened, until its page says hello; then it is photographed and weighed. From the folder of the game; .github/workflows/oath-ios.yml calls it, ID is what the app is called, MAC only the name of the machine.
# Such a build says one thing alone, in the log of the phone: its version, once the title is on the screen. The career is the one of the test for Android, with the light picture: most of these machines draw with their processor.
# Whatever the simulator is asked for has its seconds (within.sh), and all of it together ends within MINUTES: once numbers and picture were all there, and the last request, to close the app, never came back: thirty-nine minutes, and a red step.
set -uo pipefail; . "$(dirname "$0")/within.sh"
app=$1; id=$2; mac=$3; last=$(($4 * 60)); out=$RUNNER_TEMP/out; said=$out/made-up-said.log; numbers=$out/numbers.txt; launched=$RUNNER_TEMP/launched; late=$RUNNER_TEMP/late; ear=
wanted='subsystem == "oath" AND eventMessage BEGINSWITH "hello, version"'; hello='hello, version [0-9]'; mkdir -p "$out/pictures/made-up"; : > "$said"; : > "$late"
leave() { local p; for p in ${child:+"-$child" "$child"} ${ear:+"-$ear" "$ear"}; do kill -KILL -- "$p"; done 2> /dev/null; }; trap leave EXIT; trap 'exit 130' INT TERM

# sim SECONDS WHAT…: xcrun simctl WHAT…, and what does not come back is written down in a file: some of these are asked from inside a «$(…)», where a variable would be lost.
sim() {
  local how most=$1 left=$((last - SECONDS)); shift; [ $left -gt 5 ] || left=5; [ "$most" -le $left ] || most=$left
  within "$most" xcrun simctl "$@"; how=$?; [ $how != 124 ] || echo "«simctl $1» has not come back within $most s." >> "$late"; return $how
}
slow() { sort -u "$late" | tr '\n' ' ' | sed 's/%/%25/g'; }
fails() { echo "::error title=The build for the shop with made-up ids ($mac)::$1. $(slow)"; exit 1; }
must() { local how; sim "$@" > /dev/null; how=$?; [ $how = 0 ] || fails "It has come out, and the simulator has not taken it: «simctl $2» has ended with $how"; }
picture() { sim 45 io "$PHONE" screenshot "$out/pictures/made-up/$1.png" > /dev/null 2>&1; }
# It was open, or should have been: with a picture of what is there, and the report of the crash if there is one.
stops() {
  local why; picture 0-mai; sleep 10 # the report of a crash comes a moment later
  why=$(find ~/Library/Logs/DiagnosticReports -name 'UltimoGong*.ips' -newer "$launched" 2> /dev/null | tail -1)
  if [ -n "$why" ]; then cp "$why" "$out/made-up-crash.log"; why=$(tail -n +2 "$why" | jq -rc '[.exception.type, .exception.signal, .termination.indicator, .asi] | map(select(. != null) | tostring) | join(", ")' | cut -c1-600 | sed 's/%/%25/g'); fi
  fails "It $1. ${why:-The phone has written no report of a crash}"
}

[ -d "$app" ] || fails "It has been compiled, and there is no app"
echo "weight of the app | $(du -sh "$app" | cut -f1)" > "$numbers"
must 420 bootstatus "$PHONE" -b
sim 60 terminate "$PHONE" "$(sed -n 's/^OATH_BUNDLE_ID *= *//p' ios/Config/App.xcconfig)" > /dev/null 2>&1 # the copy of the tests: two of them would draw together
must 240 install "$PHONE" "$app"
home=$(sim 60 get_app_container "$PHONE" "$id" data); [ -d "$home" ] || fails "It has come out, and the simulator does not say where it has put it"
mkdir -p "$home/Library/Application Support"
echo '{"v":2,"name":"Prova","id":"p_nino","lesson":true,"swipe":true,"flow":true,"born":5,"n":9,"fights":8,"advice":0,"sessions":6,"beaten":["bullone","metronomo"],"won":[],"at":"italia","set":{"quality":1}}' > "$home/Library/Application Support/career.json"

# It is one line alone, and two ways to read the log: as it comes, and now and then looking back. The number counts: «log» first repeats what it has been asked for. The first of the two never ends by itself, and it alone has no seconds: it has a group of its own, and «leave» closes it with all that it has started.
since=$(date '+%Y-%m-%d %H:%M:%S'); start=$SECONDS
set -m; xcrun simctl spawn "$PHONE" log stream --style compact --predicate "$wanted" >> "$said" 2> /dev/null & ear=$!; set +m
touch "$launched" # a report of a crash is newer than this
for ((k = 0; k < 3; k++)); do pid=$(sim 180 launch "$PHONE" "$id" | sed 's/.*: *//'); if [[ $pid =~ ^[0-9]+$ ]]; then break; fi; pid=; sleep 10; done; [ -n "$pid" ] || stops "cannot be opened"
alive() { kill -0 "$pid" 2> /dev/null || stops "has closed by itself, $((SECONDS - start)) s after it was opened"; }
for ((k = 1; ; k++)); do
  if grep -qE "$hello" "$said"; then break; fi
  alive; [ $((SECONDS - start)) -lt 900 ] && [ $((last - SECONDS)) -gt 150 ] || stops "is open, but after $((SECONDS - start)) s its page has not said hello"
  if [ $((k % 6)) = 0 ]; then sim 60 spawn "$PHONE" log show --start "$since" --style compact --predicate "$wanted" 2> /dev/null | grep -E "$hello" >> "$said"; fi
  sleep 5
done
echo "from the launch to the hello of the page | about $((SECONDS - start)) s" >> "$numbers"
sleep 20; alive; picture 1-aperta

# What a process weighs, as an iPhone counts it (its footprint); where top does not say it, what it has in the memory now.
weighs() {
  local m; if [ -z "$1" ]; then echo '?'; return; fi
  m=$(within 30 top -l 1 -pid "$1" -stats mem 2> /dev/null | tail -1 | tr -d ' +-'); if [[ "$m" =~ ^[0-9.]+[KMG]$ ]]; then echo "${m}B"; return; fi
  m=$(ps -o rss= -p "$1" 2> /dev/null | tr -d ' '); if [ -n "$m" ]; then echo "$((m / 1024)) MB (resident)"; else echo '?'; fi
}
newest() { pgrep -n -f "com\\.apple\\.WebKit\\.$1|$1Extension"; } # the page lives in a process of its own, and so does what draws it
echo "memory after the title | app $(weighs "$pid"), page $(weighs "$(newest WebContent)"), what draws it $(weighs "$(newest GPU)")" >> "$numbers"
cat "$numbers"
# All that was to be known is known. That the simulator is slow to do the last thing is a word, and not a red step: whoever comes next switches it off, by force where it has to be.
sim 60 terminate "$PHONE" "$id" > /dev/null 2>&1
[ ! -s "$late" ] || echo "::warning title=The simulator with the build for the shop ($mac)::It was slow, and the build is well. $(slow)"
exit 0
