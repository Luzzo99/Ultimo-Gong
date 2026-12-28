#!/bin/bash
# phone.sh <api> game|notice|loop|update: makes an emulator with the tools of the Android SDK, waits until it is awake, and gives it to emulator.sh; where the game can be played, to proof.sh too. loop and update have a phone each, for loop.sh and update.mjs. From the android folder.
# The tools are Google's own, already on the machine: no action of other people in between.
set -uo pipefail
api=${1:?the level of the system}; expect=${2:?game or notice}; 
tools=${ANDROID_HOME:?}/cmdline-tools/latest/bin; adb=$ANDROID_HOME/platform-tools/adb; export ANDROID_AVD_HOME=$HOME/.android/avd; export PATH=$PATH:$ANDROID_HOME/platform-tools
say() { echo "::error::Emulator, API $api: $*"; exit 1; }
mkdir -p "$ANDROID_AVD_HOME" log

yes | "$tools/sdkmanager" --licenses > /dev/null 2>&1 || true
phone=; trap '[ -n "$phone" ] && kill $phone 2> /dev/null' EXIT

# Closes the phone, with the hard way if it does not want to.
put_out() { kill $phone 2> /dev/null; for ((k = 0; k < 15; k++)); do kill -0 $phone 2> /dev/null || break; sleep 1; done; kill -9 $phone 2> /dev/null; phone=; }

# wake <kind of image> <screen> <who draws> <seconds>: 0 if it is awake. why: what went wrong, for who reads. The clock decides, not the number of questions: a phone that does not answer makes every question last ten seconds.
wake() {
  local image="system-images;android-$api;$1;x86_64"
  timeout 600 "$tools/sdkmanager" "platform-tools" "emulator" "$image" > log/sdk.txt 2>&1 && [ -d "$ANDROID_HOME/system-images/android-$api/$1/x86_64" ] || { why="the system image did not arrive: $(grep -viE '%|^$' log/sdk.txt | tail -1)"; return 1; }
  echo no | "$tools/avdmanager" create avd --force --name oath --package "$image" --device "$2" > log/avd.txt 2>&1 || { why="avdmanager: $(tail -1 log/avd.txt)"; return 1; }
  printf 'hw.ramSize=%s\nhw.cpu.ncore=4\ndisk.dataPartition.size=6G\nhw.keyboard=yes\n' "$([ "$api" -lt 28 ] && echo 2048 || echo 4096)" >> "$ANDROID_AVD_HOME/oath.avd/config.ini"
  "$ANDROID_HOME/emulator/emulator" -avd oath -no-window -no-audio -no-boot-anim -no-snapshot -wipe-data -camera-back none -camera-front none -gpu "$3" > "log/emulator-$1-$2-$3.txt" 2>&1 &
  phone=$!; local start=$SECONDS state
  while [ $((SECONDS - start)) -lt "$4" ]; do
    kill -0 $phone 2> /dev/null || { why="it closed by itself: $(grep -iE 'error|fatal|panic' "log/emulator-$1-$2-$3.txt" | tail -1)"; phone=; return 1; }
    [ "$(timeout 10 "$adb" shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && { echo "::notice::Emulator, API $api ($1, $2, $3): awake after about $((SECONDS - start)) seconds"; return 0; }; sleep 2
  done
  state=$(timeout 10 "$adb" devices | sed -n 2p | tr '\t' ' ')
  why="after $4 s it was not awake; adb: ${state:-nobody}; boot animation: $(timeout 10 "$adb" shell getprop init.svc.bootanim 2>&1 | tr -d '\r' | tail -1); it says: $(grep -iE 'error|warn|fatal|fail' "log/emulator-$1-$2-$3.txt" | tail -2 | tr '\n' ' ' | cut -c1-400)"
  timeout 20 "$adb" logcat -d -t 400 > "log/logcat-$1-$2-$3.txt" 2>&1; put_out; timeout 10 "$adb" kill-server; return 1
}

# The plain system first: without the services of Google, that keep four processors busy for minutes, it is a much lighter phone. Not every version has it. Then the same with a small old screen and the other way to draw, then with the services.
ok=
for way in "default pixel_6 swiftshader_indirect 360" "default Nexus_5 swiftshader 360" "google_apis Nexus_5 swiftshader_indirect 480"; do
  set -- $way; wake "$1" "${2/Nexus_5/Nexus 5}" "$3" "$4" && { ok=1; break; }; echo "::warning::Emulator, API $api ($way): $why"
done
[ -n "$ok" ] || say "it never woke up; the last time: $why"
timeout 60 "$adb" shell input keyevent 82
# With four processors that also draw, the bar of the system sometimes does not answer in time, and its notice «not responding» lies over the game and takes its keys. The system reads this only when the screen changes: so it comes before the size.
timeout 60 "$adb" shell settings put global hide_error_dialogs 1
# Here there is no graphics card: one point in sixteen of a real screen, and the page keeps the width of a phone (411).
timeout 60 "$adb" shell wm size 288x640; timeout 60 "$adb" shell wm density 112
for s in window_animation_scale transition_animation_scale animator_duration_scale; do timeout 60 "$adb" shell settings put global $s 0; done
if [ "$expect" = loop ]; then bash ci/loop.sh $((2400 - SECONDS)); exit; fi # the test for the phones of Firebase Test Lab, in a job of its own: GitHub stops it after 45 minutes
if [ "$expect" = update ]; then node ci/update.mjs $((2100 - SECONDS)); exit; fi # an older app, played, and this one over it: a job of its own too, of 40 minutes
bash ci/emulator.sh "$expect"; whole=$?; shrunk=0
# On the same phone, the app as R8 leaves it. The job of GitHub ends after 45 minutes: whoever has taken too long until here has already failed, and leaves no room for it.
if [ "$expect" = game ]; then if [ $SECONDS -lt 1500 ]; then timeout 1000 bash ci/proof.sh; shrunk=$?; [ $shrunk != 124 ] || echo "::error::The shrunk app was stopped after 1000 s"; else echo "::error::No time was left to open the shrunk app"; shrunk=1; fi; fi
[ $whole = 0 ] && [ $shrunk = 0 ]
