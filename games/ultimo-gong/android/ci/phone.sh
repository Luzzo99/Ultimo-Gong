#!/bin/bash
# phone.sh <api> game|notice|ads|loop|update: makes an emulator with the tools of the Android SDK, waits until it is awake, and gives it to emulator.sh; where the game can be played, to proof.sh too. ads: a phone with the services of Google, for its test adverts. loop and update have a phone each, for loop.sh and update.mjs. MEMORY: how many MB the phone has, when it is to be a small one. From the android folder.
# The tools are Google's own, already on the machine: no action of other people in between.
set -uo pipefail
SECONDS=${SPENT:-0} # of the job: a second phone (see below) goes on counting
api=${1:?the level of the system}; expect=${2:?game, notice, ads, loop or update}; memory=${MEMORY:-}
tools=${ANDROID_HOME:?}/cmdline-tools/latest/bin; adb=$ANDROID_HOME/platform-tools/adb; export ANDROID_AVD_HOME=$HOME/.android/avd; export PATH=$PATH:$ANDROID_HOME/platform-tools
say() { echo "::error::Emulator, API $api: $*"; exit 1; }
mkdir -p "$ANDROID_AVD_HOME" log

yes | "$tools/sdkmanager" --licenses > /dev/null 2>&1 || true
phone=; trap '[ -n "$phone" ] && kill $phone 2> /dev/null' EXIT

# Closes the phone, with the hard way if it does not want to.
put_out() { kill $phone 2> /dev/null; for ((k = 0; k < 15; k++)); do kill -0 $phone 2> /dev/null || break; sleep 1; done; kill -9 $phone 2> /dev/null; phone=; }

# wake <kind of image> <screen> <who draws> <seconds>: 0 if it is awake. why: what went wrong, for who reads. The clock decides, not the number of questions: a phone that does not answer makes every question last ten seconds. After half an hour of the job nobody waits for a phone any more: there would be no time to try anything on it, and a job that GitHub cuts has not said why.
wake() {
  local image="system-images;android-$api;$1;x86_64" left=$((1800 - SECONDS))
  timeout $((left < 600 ? left : 600)) "$tools/sdkmanager" "platform-tools" "emulator" "$image" > log/sdk.txt 2>&1 && [ -d "$ANDROID_HOME/system-images/android-$api/$1/x86_64" ] || { why="the system image did not arrive: $(grep -viE '%|^$' log/sdk.txt | tail -1)"; return 1; }
  echo no | "$tools/avdmanager" create avd --force --name oath --package "$image" --device "$2" > log/avd.txt 2>&1 || { why="avdmanager: $(tail -1 log/avd.txt)"; return 1; }
  printf 'hw.ramSize=%s\nhw.cpu.ncore=4\ndisk.dataPartition.size=6G\nhw.keyboard=yes\n' "${memory:-$([ "$api" -lt 28 ] && echo 2048 || echo 4096)}" >> "$ANDROID_AVD_HOME/oath.avd/config.ini"
  "$ANDROID_HOME/emulator/emulator" -avd oath -no-window -no-audio -no-boot-anim -no-snapshot -wipe-data -camera-back none -camera-front none -gpu "$3" > "log/emulator-$1-$2-$3.txt" 2>&1 &
  phone=$!; local start=$SECONDS state
  while [ $((SECONDS - start)) -lt "$4" ] && [ $SECONDS -lt 1800 ]; do
    kill -0 $phone 2> /dev/null || { why="it closed by itself: $(grep -iE 'error|fatal|panic' "log/emulator-$1-$2-$3.txt" | tail -1)"; phone=; return 1; }
    [ "$(timeout 10 "$adb" shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && { echo "::notice::Emulator, API $api ($1, $2, $3): awake after about $((SECONDS - start)) seconds"; return 0; }; sleep 2
  done
  state=$(timeout 10 "$adb" devices | sed -n 2p | tr '\t' ' ')
  why="after $((SECONDS - start)) s it was not awake; adb: ${state:-nobody}; boot animation: $(timeout 10 "$adb" shell getprop init.svc.bootanim 2>&1 | tr -d '\r' | tail -1); it says: $(grep -iE 'error|warn|fatal|fail' "log/emulator-$1-$2-$3.txt" | tail -2 | tr '\n' ' ' | cut -c1-400)"
  timeout 20 "$adb" logcat -d -t 400 > "log/logcat-$1-$2-$3.txt" 2>&1; put_out; timeout 10 "$adb" kill-server; return 1
}

# The plain system first: without the services of Google, that keep four processors busy for minutes, it is a much lighter phone. Not every version has it. Then the same with a small old screen and the other way to draw, then with the services.
ways=("default pixel_6 swiftshader_indirect 360" "default Nexus_5 swiftshader 360" "google_apis Nexus_5 swiftshader_indirect 480")
# The test adverts are looked for on a phone that has the services of Google, as every real one has. It is heavier, and nothing else would do.
[ "$expect" != ads ] || ways=("google_apis pixel_6 swiftshader_indirect 480" "google_apis Nexus_5 swiftshader 480")
ok=
for way in "${ways[@]}"; do
  [ $SECONDS -lt 1800 ] || break; set -- $way; wake "$1" "${2/Nexus_5/Nexus 5}" "$3" "$4" && { ok=1; break; }; echo "::warning::Emulator, API $api ($way): $why"
done
[ -n "$ok" ] || [ "$expect" != game ] || [ -z "${SPENT:-}" ] || say "è morto il telefono, dell'app non si sa niente (un altro non si è acceso: $why)"
[ -n "$ok" ] || say "it never woke up; the last time: $why"
timeout 60 "$adb" shell input keyevent 82
# With four processors that also draw, the bar of the system sometimes does not answer in time, and its notice «not responding» lies over the game and takes its keys. The system reads this only when the screen changes: so it comes before the size.
timeout 60 "$adb" shell settings put global hide_error_dialogs 1
# Here there is no graphics card: one point in sixteen of a real screen, and the page keeps the width of a phone (411).
timeout 60 "$adb" shell wm size 288x640; timeout 60 "$adb" shell wm density 112
for s in window_animation_scale transition_animation_scale animator_duration_scale; do timeout 60 "$adb" shell settings put global $s 0; done
# within <second of the job> COMMAND: whatever happens in there it ends, with a word, before GitHub stops the job.
within() { local by=$1 code; shift; timeout $((by - SECONDS)) "$@"; code=$?; [ $code != 124 ] || echo "::error::Emulator, API $api: $SECONDS s had gone by and the test had no end yet: it was stopped, so that something could still be said of it"; return $code; }
if [ "$expect" = loop ]; then within 2580 bash ci/loop.sh $((2400 - SECONDS)); exit; fi # the test for the phones of Firebase Test Lab, in a job of its own: GitHub stops it after 45 minutes
if [ "$expect" = update ]; then within 2280 node ci/update.mjs $((2100 - SECONDS)); exit; fi # an older app, played, and this one over it: a job of its own too, of 40 minutes
within 2580 bash ci/emulator.sh "$expect" $((2400 - SECONDS)); whole=$?; shrunk=0 # the seconds: what is left of the 45 minutes of the job, with some room before and after
# looked: what the pretended graphics card was doing when nothing moved any more, asked while the phone is still there. blame: a drawing of the game that never ends stops it for everybody, and it has happened (a shader, in the run 52400709315): so a phone that stops under the game is not forgiven.
looked() { local left=$((2520 - SECONDS)); [ $left -lt 240 ] || left=240; [ $left -gt 30 ] || left=30; card=$(timeout $left bash ci/card.sh out); echo "la scheda grafica finta, in quel momento | ${card:=non si è fatto in tempo a guardare}" >> out/numbers.txt; }
blame() { echo "::error title=API $api%2C the pretended phone::$1: può essere un nostro disegno, guarda i registri. ${2//%/%25}"; }
card=; [ "$expect" != game ] || [ $whole = 0 ] || [ ! -s out/mute.txt ] || looked
# 9: the phone has stopped in the middle, or it has closed by itself, or something on it waits for ever (see hear and short in emulator.sh). Early enough, everything begins again on a new one, and only once: the page alone takes six minutes to open. For the adverts the second phone decides. For the game it only says whether it happens again: that is green the first time, or not at all.
if [ $whole = 9 ]; then
  kill -0 $phone 2> /dev/null || { wait $phone; code=$?; phone=; echo "::warning::Emulator, API $api: it closed by itself with the code $code$([ $code -le 128 ] || echo ", the signal $((code - 128))"). It wrote: $(tail -n 3 "$(ls -t log/emulator-*.txt | head -1)" | tr '\n' ' ' | cut -c1-600 | sed 's/%/%25/g')"; }
  late=1200; [ "$expect" != game ] || { late=1400; blame "$(sed -n 's/^la prova | NON VISTO il resto: //p' out/numbers.txt)" "In quel momento: $card"; }
  no=; [ -z "${SPENT:-}" ] || no="and it was the second one"; [ $SECONDS -lt $late ] || no="and it was too late to begin again on another one"
  [ -z "$no" ] || [ "$expect" != game ] || say "è morto il telefono, dell'app non si sa niente ($([ -n "${SPENT:-}" ] && echo "era già il secondo" || echo "non c'era più il tempo di accenderne un altro"))"
  [ -z "$no" ] || say "the test had stopped talking, or its phone was gone (see the warning above), $no: what was not seen says nothing of the adverts"
  there=log/stopped-$SECONDS; echo "::warning::Emulator, API $api: after $SECONDS s it is put out, and everything begins again on a new one. What there was is in $there"; put_out; timeout 10 "$adb" kill-server
  mkdir -p "$there"; mv out log/*.txt "$there/"; SPENT=$SECONDS exec bash ci/phone.sh "$api" "$expect"
fi
# On the same phone, the app as R8 leaves it, with what is left of the 45 minutes of the job of GitHub. It takes about half of what has gone until here (353 s after 671): past 1500 it could be cut in the middle, so it stays shut, and that is said. It is time that is missing and not a fault: the other app, the one that goes to the owner, has been tried all the same. A phone made small is there for one question alone, whether the game holds in that memory.
if [ "$expect" = game ] && [ -z "$memory" ]; then
  if [ $whole != 0 ] && { [ -s out/mute.txt ] || ! kill -0 $phone 2> /dev/null; }; then echo "::warning::The shrunk app has not been tried: the test before it was left in the middle, and the phone with it"; echo "versione accorciata | non aperta, la prova prima di lei è rimasta a metà" >> out/numbers.txt
  elif [ $SECONDS -lt 1500 ]; then left=$((2500 - SECONDS)); LIMIT=$left timeout $left bash ci/proof.sh; shrunk=$?; [ $shrunk != 124 ] || echo "::error::The shrunk app was stopped after $left s"
    # Which of the two is asked last: it can close while it is being asked for a picture.
    if [ $shrunk != 0 ] && { ! kill -0 $phone 2> /dev/null || { [ $SECONDS -lt 2200 ] && ! bash ci/card.sh draws 180; }; }; then
      looked; how="la scheda grafica finta si è fermata"; kill -0 $phone 2> /dev/null || how="il telefono finto si è chiuso da solo"; blame "$how" "Era il turno della versione accorciata. In quel momento: $card"
    fi
  else echo "::warning::No time was left to open the shrunk app: it has not been tried"; echo "versione accorciata | non aperta, è mancato il tempo" >> out/numbers.txt; fi
fi
if [ "$expect" = game ] && [ -n "${SPENT:-}" ]; then
  how=$(sed -n 's/^la prova | NON VISTO il resto: //p' log/stopped-*/out/numbers.txt); echo "prima di questo telefono | un altro non è arrivato in fondo: $how. La prova è stata rifatta da capo su questo, e resta rossa lo stesso" >> out/numbers.txt
  blame "$how" "Su un altro telefono finto la stessa prova $([ $whole = 0 ] && echo "è arrivata in fondo" || { grep -q '^la prova | fermata dopo ' out/numbers.txt && echo "non ha fatto in tempo a finire"; } || echo "non è andata bene")"; whole=1
fi
[ $whole = 0 ] && [ $shrunk = 0 ] && exit
# Under the game it has been said above what that means. Elsewhere there is nothing of ours to be drawn, or there has been a second go; but a test that had ended by itself, or whose app had fallen first, has not failed because of the phone.
kill -0 $phone 2> /dev/null || { it="It wrote: $(grep -iE 'error|fatal|panic' "$(ls -t log/emulator-*.txt | head -1)" | tail -1)"; [ "$expect" = game ] || [ -s out/mute.txt ] || grep -q '^INSTRUMENTATION_RESULT' out/raw.txt || say "it closed by itself in the middle of a test: what has failed there says nothing of the app. $it"; echo "::warning::Emulator, API $api: in the end it was not there any more, it had closed by itself. ${it//%/%25}"; }
exit 1
