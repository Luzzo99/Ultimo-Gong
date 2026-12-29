#!/bin/bash
# The tools of a phone that is not there, all in this file, each by the name with which it is called (tests/android.test.mjs makes the links): enough of them to run the whole of android/ci/phone.sh in a few seconds, and to see what it makes of a phone that dies.
# SIM: its folder; when that is gone the test is over, and nobody waits any more. said.txt: the log, four lines more at every question, so that nothing here depends on how fast the machine is; its picture is there when that is almost over. end.txt: what nobody asks for any more, and only who is listening hears; without it, his line breaks at once. FATES: what becomes of each phone, one after the other, when that log is over: ok, bad (the test fails), stop (its graphics card stops), sunk (the test fails, and then the card stops), gone (it closes), end (it closes after end.txt), fall (its system falls), mute (the test waits for ever), crash (the app falls), both (the app falls, and then the card stops), last (the app falls, and then the phone closes), blind (all is well, but it never gives a picture of its screen), asleep (it never wakes).
D=${SIM:?}; n=$(cat "$D/phones" 2> /dev/null || echo 1); fate=$(echo "$FATES" | cut -d' ' -f"$n"); fate=${fate:-ok}; log=$D/log-$n; all=$(wc -l < "$D/said.txt"); given=$(cat "$log" 2> /dev/null || echo 0)
over() { [ ! -d "$D" ] || [ "$(cat "$log" 2> /dev/null || echo 0)" -ge "$all" ]; }; stopped() { [ -f "$D/stop" ] || { over && [[ $fate = @(stop|sunk|both) ]]; }; }
result() { printf 'INSTRUMENTATION_RESULT: %s\nINSTRUMENTATION_CODE: %s\n' "$1" "$2"; }
case ${0##*/} in
  sleep) exec /bin/sleep 0.1;; sudo) shift; exec "$@";; aapt2) echo it.prova;; avdmanager) cat > /dev/null; mkdir -p "$ANDROID_AVD_HOME/oath.avd";; sdkmanager) for a; do case $a in system-images*) mkdir -p "$ANDROID_HOME/${a//;//}";; esac; done;;
  emulator) echo $$ > "$D/pid"; echo 'INFO | nobody is here'; exec /bin/sleep 300;;
  # What the laboratory has seen in the emulator when a shader of ours never ended. On the second phone the same thread stands in a library, and where the system has fallen it was at work only for a moment.
  ps) kill -0 "$(cat "$D/pid")" 2> /dev/null && echo "$(cat "$D/pid") 6246636 qemu-system-x86";;
  top) for k in 99.9 $([ "$fate" = fall ] && echo 2.0 || echo 99.5); do printf '   3805 runner    20   0 8266316   6.0g  73596 R  %s  38.2   2:32.45 RenderT+\n   3356 runner    20   0 8266316   6.0g  73596 R  90.0  38.2   3:12.53 qemu-sy+\n' $k; done;;
  gdb) printf '[New LWP 3805]\n\nThread 2 (Thread 0x7fc0 (LWP 3805) "RenderThread"):\n#0  0x00007fbf8c100000 in ?? ()%s\n#1  0x00007fc1 in ?? () from /usr/lib/libGLESv2.so\n' "$([ "$n" = 1 ] || echo ' from /sdk/emulator/lib64/gles_swiftshader/libGLESv2.so')";;
  adb) echo "$*" >> "$D/asked"
    if [ -f "$D/dead" ]; then case $1 in kill-server) rm "$D/dead"; echo $((n + 1)) > "$D/phones"; exit;; esac; echo 'error: no devices/emulators found' >&2; exit 1; fi
    case "$*" in
      install*) echo Success;; get-state) echo device;; kill-server) echo $((n + 1)) > "$D/phones";;
      *'exec-out screencap'*) ! stopped || exec /bin/sleep 300; [ "$fate" != blind ] || exit 1; head -c 20000 /dev/zero;; *'exec-out run-as'*) [ $((given + 8)) -lt "$all" ] && exec tar cf - -T /dev/null; tar cf - -C "$D/phone" files/pictures;;
      logcat*-d*) given=$((given + 4)); [ $given -le "$all" ] || given=$all; echo $given > "$log"
        tags=$(printf '%s\n' "$@" | sed -n 's/^\([A-Za-z]*\):[A-Z]$/\1/p' | paste -sd'|'); [[ $* != *'-b main'* || $* = *'-b crash'* ]] || tags=$(sed -E 's/AndroidRuntime|libc/nobody/g' <<< "$tags") # the falls are in a log of their own
        head -n $given "$D/said.txt" | grep -E "/(${tags:-.*}) *\(";;
      'logcat -v time') [ -f "$D/end.txt" ] || exit 1; c=0; while [ -d "$D" ] && [ ! -f "$D/dead" ]; do k=$(cat "$log" 2> /dev/null || echo 0); [ "$k" = $c ] || { sed -n "$((c + 1)),${k}p" "$D/said.txt"; c=$k; }
          [ "$fate" != end ] || [ "$k" -lt "$all" ] || [ -f "$D/ended" ] || { cat "$D/end.txt"; : > "$D/ended"; }; /bin/sleep 0.1; done;;
      *getprop*) [ "$fate" = asleep ] || echo 1;; *'cat /proc/meminfo'*) awk -F= '/^hw.ramSize/ { m = $2 } END { print "MemTotal: " m * 980 " kB" }' "$ANDROID_AVD_HOME/oath.avd/config.ini";; *'ps -A -o PID,PPID'*) echo '528 1 900 S surfaceflinger';;
      *'am instrument'*) echo "phone $n" >> "$D/instrument"; echo 'INSTRUMENTATION_STATUS_CODE: 1'; until over; do /bin/sleep 0.1; done
        case $fate in
          ok | blind) result $'stream=\n\nOK (2 tests)' -1;; bad | sunk) result $'stream=\n\nThere was 1 failure:\n1) theWholeWay(oath.ring.GameTest)' -1;; crash | both) result 'shortMsg=Process crashed.' 0;;
          last) result 'shortMsg=Process crashed.' 0; : > "$D/dead"; kill "$(cat "$D/pid")";;
          stop | mute) exec /bin/sleep 300;; fall) echo 'INSTRUMENTATION_ABORTED: System has crashed.'; exit 1;; gone | end) until [ $fate = gone ] || [ -f "$D/ended" ]; do /bin/sleep 0.1; done; : > "$D/dead"; kill "$(cat "$D/pid")"; exit 1;;
        esac;;
    esac;;
esac
