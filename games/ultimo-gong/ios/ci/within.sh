#!/bin/bash
# within.sh SECONDS COMMAND…: 124 if it was late. A Mac has no «timeout», and what is asked of a simulator (xcrun simctl) sometimes never comes back: once the last call of a step that had gone well took all of its minutes with it. So none of them is called without this.
# In a script: . ios/ci/within.sh, that gives it within(), and in $child who is running now. Its bash is of 2007.
child=
# It is asked to stop as from the keyboard, so that xcodebuild can still close its result, then told to, then made to, it and all that it has started. With -m it has a group of its own, and hears the first of the three: what is started with & is otherwise deaf to it.
send() { kill "-$1" -- "-$child" || kill "-$1" "$child"; } 2> /dev/null # the group, or it alone where it has none: an old bash may not give it one inside a pipe
within() {
  local end=$((SECONDS + $1)) how sign k; shift
  set -m; "$@" & child=$!; set +m
  while kill -0 "$child" 2> /dev/null; do
    if [ $SECONDS -lt $end ]; then sleep 1; continue; fi
    for sign in INT TERM KILL; do send $sign; for ((k = 0; k < 30; k++)); do kill -0 "$child" 2> /dev/null || break 2; sleep 1; done; done
    send KILL; child=; return 124
  done
  wait "$child"; how=$?; child=; return $how
}
if [ "${BASH_SOURCE[0]}" = "$0" ]; then within "$@"; fi
