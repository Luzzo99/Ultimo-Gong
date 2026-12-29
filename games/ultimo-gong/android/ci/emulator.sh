#!/bin/bash
# emulator.sh game|notice: puts the app and its test on the emulator that is running, runs the test, and brings out pictures and logs in out/. From the android folder.
set -uo pipefail
expect=${1:?game or notice}; out=out; rm -rf "$out"; mkdir -p "$out/pictures"
apk=$(find app/build -name '*-debug.apk' | head -1); test=$(find app/build -name '*-debug-androidTest.apk' | head -1)
[ -n "$apk" ] && [ -n "$test" ] || { echo "The two packages are not there: ./gradlew assembleDebug assembleDebugAndroidTest"; exit 1; }
aapt=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -1); pack=$("$aapt" dump packagename "$apk")

timeout 300 adb install -r -t "$apk" && timeout 300 adb install -r -t "$test" || { echo "::error::the two packages could not be put on the phone"; exit 1; }
timeout 60 adb shell dumpsys webviewupdate 2>/dev/null | grep -iE 'current webview|\(.*webview.*,' | head -3 | tee "$out/webview.txt"
# Every question has a limit of its own: if the phone goes away in the middle of the test, «adb logcat» waits for another one, for ever.
timeout 60 adb logcat -c; timeout $([ "$expect" = game ] && echo 1800 || echo 420) adb shell am instrument -w -r -e expect "$expect" "$pack.test/androidx.test.runner.AndroidJUnitRunner" > "$out/raw.txt" 2>&1
# The same without the lines for machines: what a person wants to read.
grep -vE '^INSTRUMENTATION_STATUS(_CODE)?: (class|current|id|numtests|test|-?[0-9])' "$out/raw.txt" | sed 's/^INSTRUMENTATION_\(STATUS\|RESULT\): \(stack\|stream\)=//' > "$out/instrument.txt"
timeout 60 adb logcat -d -v time > "$out/logcat.txt"; timeout 60 adb logcat -d -v time -s Oath:V AndroidRuntime:E TestRunner:I > "$out/own.txt"; timeout 60 adb exec-out run-as "$pack" tar cf - files/pictures 2>/dev/null | tar xf - -C "$out" --strip-components=1 || echo "no pictures"
[ -f "$out/pictures/numbers.txt" ] && mv "$out/pictures/numbers.txt" "$out/numbers.txt" # what goes into the table of the run
cat "$out/instrument.txt"
grep -qE '^OK \([1-9][0-9]* tests?\)' "$out/instrument.txt"
