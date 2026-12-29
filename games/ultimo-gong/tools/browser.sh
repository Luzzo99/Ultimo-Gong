#!/bin/bash
# browser.sh chromium|webkit [PROGRAM...]: for the machines of GitHub. Playwright (which one is in PLAYWRIGHT) with one browser and what the system needs for it; then the other programs of the system that are asked for, if they are not there.
# A mirror of Ubuntu can stop half way, without failing and without ever ending: on the 29th of December one gave twenty packages and then nothing for a quarter of an hour, and a whole check went with it (run 52484552022). So the first try has FIRST seconds; what it has left behind is put away, and the second one asks the other mirrors. Both together stay inside the 15 minutes of the step.
set -uo pipefail
kind=${1:?chromium or webkit}; shift; shell=; [ "$kind" != chromium ] || shell=--only-shell
get() { npm install --global --no-audit --no-fund "playwright@$PLAYWRIGHT" && playwright install --with-deps $shell "$kind" || return 1; for p in "$@"; do command -v "$p" > /dev/null || sudo apt-get install -y -qq "$p" || return 1; done; }
export -f get; export PLAYWRIGHT kind shell
timeout -k 10 "${FIRST:-360}" bash -c 'get "$@"' get "$@" && exit
echo "The first try has not come to its end ($?; 124: it had stopped). Again, from another mirror"
for p in apt-get dpkg; do sudo pkill -9 -x "$p"; done; sudo dpkg --configure -a; [ ! -f /etc/apt/apt-mirrors.txt ] || sudo sed -i /azure/d /etc/apt/apt-mirrors.txt
timeout -k 10 "${SECOND:-480}" bash -c 'get "$@"' get "$@"
