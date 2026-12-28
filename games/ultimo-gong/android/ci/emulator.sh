#!/bin/bash
# emulator.sh game|notice|ads [seconds]: puts the app and its test on the emulator that is running, runs the test, and brings out pictures and logs in out/. ads: only the test adverts of Google, in as many seconds as are given. From the android folder.
set -uo pipefail
expect=${1:?game, notice or ads}; out=out; rm -rf "$out"; mkdir -p "$out/pictures"
apk=$(find app/build -name '*-debug.apk' | head -1); test=$(find app/build -name '*-debug-androidTest.apk' | head -1)
[ -n "$apk" ] && [ -n "$test" ] || { echo "The two packages are not there: ./gradlew assembleDebug assembleDebugAndroidTest"; exit 1; }
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1); pack=$("$aapt" dump packagename "$apk")

timeout 300 adb install -r -t "$apk" && timeout 300 adb install -r -t "$test" || { echo "::error::the two packages could not be put on the phone"; exit 1; }
timeout 60 adb shell dumpsys webviewupdate 2>/dev/null | grep -iE 'current webview|\(.*webview.*,' | head -3 | tee "$out/webview.txt"
# Every question has a limit of its own: if the phone goes away in the middle of the test, «adb logcat» waits for another one, for ever.
most=$([ "$expect" = game ] && echo 1800 || echo 420); which=(-e notClass oath.ring.GameTest#theAdverts)
# The adverts are a test by itself. It is told how long it has, a little less than it is given here: so it ends by itself, and says what it has seen until then. The services of Google write a lot: a log that is too short would lose the beginning.
[ "$expect" != ads ] || { most=${2:-2100}; which=(-e class oath.ring.GameTest#theAdverts -e seconds $((most - 240))); timeout 60 adb logcat -G 16M; }
timeout 60 adb logcat -c; timeout "$most" adb shell am instrument -w -r -e expect "$expect" "${which[@]}" "$pack.test/androidx.test.runner.AndroidJUnitRunner" > "$out/raw.txt" 2>&1
[ $? != 124 ] || echo "::error::The test ($expect) was stopped after $most s, before it could end by itself"
# The same without the lines for machines: what a person wants to read.
grep -vE '^INSTRUMENTATION_STATUS(_CODE)?: (class|current|id|numtests|test|-?[0-9])' "$out/raw.txt" | sed 's/^INSTRUMENTATION_\(STATUS\|RESULT\): \(stack\|stream\)=//' > "$out/instrument.txt"
timeout 60 adb logcat -d -v time > "$out/logcat.txt"; timeout 60 adb logcat -d -v time -s Oath:V AndroidRuntime:E TestRunner:I > "$out/own.txt"; timeout 60 adb exec-out run-as "$pack" tar cf - files/pictures 2>/dev/null | tar xf - -C "$out" --strip-components=1 || echo "no pictures"
# What the libraries of Google have written inside the app: they are not ours, and only they know why an advert has not come.
[ "$expect" != ads ] || { pid=$(sed -nE 's/^[^/]*[A-Z]\/Oath *\( *([0-9]+)\).*/\1/p' "$out/own.txt" | tail -1); grep -aE "\( *${pid:-none}\): " "$out/logcat.txt" | grep -aE '\b[Aa]ds?\b|\bAd(Mob|Activity|Request|Error|Loader|Unit|View)|[Gg][Mm][Aa]|[Cc]onsent|UserMessaging|[Dd]ynamite' | grep -avE '/Oath *\(' | tail -80 > "$out/google.txt"; }
[ -f "$out/pictures/numbers.txt" ] && mv "$out/pictures/numbers.txt" "$out/numbers.txt" # what goes into the table of the run
cat "$out/instrument.txt"
grep -qE '^OK \([1-9][0-9]* tests?\)' "$out/instrument.txt"
