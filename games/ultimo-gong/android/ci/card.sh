#!/bin/bash
# card.sh draws <seconds>: 0 as soon as the phone gives a picture of its screen, 1 if in that time none comes. All the programs of a pretended phone draw with one pretended graphics card, one at a time: a drawing that never ends stops it for everybody, and in the run 52400709315 it was one of ours (a shader).
# card.sh <folder>: what the card is doing, now that nothing moves: which threads of the emulator are at work and where each one stands, and for what the programs of the phone wait. All of it in <folder>/card; on the output one line, for the table. It is the last thing to ask of a phone: adb becomes root.
set -uo pipefail; export LC_ALL=C
if [ "${1:?draws, or a folder}" = draws ]; then
  until [ "$(timeout $(($2 > SECONDS ? $2 - SECONDS : 1)) adb exec-out screencap 2> /dev/null | wc -c)" -gt 9999 ]; do [ $SECONDS -lt "$2" ] || exit 1; sleep 5; done; exit 0
fi
out=$1/card; mkdir -p "$out"; { free -m; ps -eo pid,rss,pcpu,comm --sort=-rss | head -12; } > "$out/host-memory.txt" 2>&1
q=$(ps -eo pid,rss,comm --sort=-rss | awk '/qemu-system/ { print $1; exit }'); [ -n "$q" ] || { echo "l'emulatore non c'era più"; exit; }
top -H -b -n 2 -d 4 -p "$q" 2>&1 | grep -vE ' 0\.0 +[0-9.]+ ' | head -90 > "$out/host-threads.txt"
# On the computer of a person nothing is installed, and no password is asked.
command -v gdb > /dev/null || [ -z "${CI:-}" ] || sudo -n timeout 90 bash -c 'apt-get update -qq; apt-get install -y -qq gdb' > "$out/gdb.txt" 2>&1
for k in 1 2; do sudo -n timeout 60 gdb -p "$q" -batch -ex 'set pagination off' -ex 'thread apply all bt 24' > "$out/host-stacks-$k.txt" 2>&1; [ $k = 2 ] || sleep 8; done
# On a phone that has stopped, the same thread at work in both looks is a drawing that does not end. Where it stands has no name and no library when it is a shader: code made there and then.
read -r t much < <(awk '$12 ~ /^RenderT/ && $9 >= 50 && had[$1]++ { print $1, int($9); exit }' "$out/host-threads.txt")
at=$(awk -v RS= -v t="(LWP ${t:-none})" 'index($0, t)' "$out/host-stacks-1.txt" | sed -n 's/^#0 *//p')
case $at in '') at="non si sa in che punto";; *'?? () from '*) at="in ${at##*/}";; *'?? ()'*) at="in codice fatto sul momento, come è quello di uno shader";; *) at=${at#0x* in }; at="in ${at%%[ (]*}";; esac
if [ -n "${t:-}" ]; then echo "lo stesso filo della scheda era al lavoro tutte e due le volte che si è guardato (al $much% di un processore), $at"
else echo "nessun filo della scheda era al lavoro$(grep -q '^Thread ' "$out/host-stacks-1.txt" && echo ': aspettavano tutti' || echo ", e dentro l'emulatore non si è potuto guardare")"; fi
# On the phone: who composes the screen, and the five that weigh most, that are the page of the game, the game, and the system. A name with a colon in it is refused by whoever keeps the files of the run.
timeout 30 adb root > /dev/null 2>&1; sleep 4; timeout 30 adb wait-for-device; on() { timeout 30 adb shell "$@" 2>&1 | tr -d '\r'; }
on ps -A -o PID,PPID,RSS,S,NAME > "$out/phone-programs.txt"; on cat /proc/meminfo > "$out/phone-memory.txt"
{ grep surfaceflinger "$out/phone-programs.txt"; grep -v zygote "$out/phone-programs.txt" | sort -k3 -nr | head -5; } | while read -r p _ _ _ n; do timeout 20 adb shell debuggerd -b "$p" < /dev/null > "$out/phone-stacks-${n//[^A-Za-z0-9._]/_}.txt" 2>&1; done
exit 0
