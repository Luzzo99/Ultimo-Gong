#!/bin/bash
# phone.sh <api> game|notice: makes an emulator with the tools of the Android SDK, waits until it is awake, and gives it to emulator.sh. From the android folder.
# The tools are Google's own, already on the machine: no action of other people in between.
set -uo pipefail
api=${1:?the level of the system}; expect=${2:?game or notice}; 
tools=${ANDROID_HOME:?}/cmdline-tools/latest/bin; adb=$ANDROID_HOME/platform-tools/adb; export ANDROID_AVD_HOME=$HOME/.android/avd; export PATH=$PATH:$ANDROID_HOME/platform-tools
say() { echo "::error::Emulator, API $api: $*"; exit 1; }
mkdir -p "$ANDROID_AVD_HOME" log

yes | "$tools/sdkmanager" --licenses > /dev/null 2>&1 || true
# The plain system first: without the services of Google, that keep four processors busy for minutes, it is a much lighter phone. Not every version has it.
for kind in default google_apis none; do
  image="system-images;android-$api;$kind;x86_64"; [ $kind = none ] && say "the system image did not arrive: $(grep -viE '%|^$' log/sdk.txt | tail -1)"
  timeout 900 "$tools/sdkmanager" "platform-tools" "emulator" "$image" > log/sdk.txt 2>&1 && [ -d "$ANDROID_HOME/system-images/android-$api/$kind/x86_64" ] && break
done
echo no | "$tools/avdmanager" create avd --force --name oath --package "$image" --device pixel_6 > log/avd.txt 2>&1 || say "avdmanager: $(tail -1 log/avd.txt)"
printf 'hw.ramSize=4096\nhw.cpu.ncore=4\ndisk.dataPartition.size=6G\nhw.keyboard=yes\n' >> "$ANDROID_AVD_HOME/oath.avd/config.ini"

"$ANDROID_HOME/emulator/emulator" -avd oath -no-window -no-audio -no-boot-anim -no-snapshot -camera-back none -camera-front none -gpu swiftshader_indirect > log/emulator.txt 2>&1 &
phone=$!; trap 'kill $phone 2> /dev/null' EXIT
for ((i = 0; i < 300; i++)); do
  kill -0 $phone 2> /dev/null || say "it closed by itself: $(grep -iE 'error|fatal|panic' log/emulator.txt | tail -1)"
  [ "$(timeout 10 "$adb" shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 2
done
[ $i -lt 300 ] || say "after ten minutes it was not awake yet"
echo "::notice::Emulator, API $api ($kind): awake after about $((i * 2)) seconds"; "$adb" shell input keyevent 82
# Here there is no graphics card: a quarter of the points of a real screen, and the page keeps the width of a phone (411).
"$adb" shell wm size 540x1200; "$adb" shell wm density 210
for s in window_animation_scale transition_animation_scale animator_duration_scale; do "$adb" shell settings put global $s 0; done
bash ci/emulator.sh "$expect"
