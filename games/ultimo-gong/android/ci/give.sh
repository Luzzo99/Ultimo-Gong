# give.sh: read with a dot by emulator.sh, loop.sh and proof.sh, from the android folder.
# A phone that has just awoken may take a package and never say yes or no (it has happened, for five minutes): it is asked again, three times in all, with more patience each time.
# give WHO PACKAGE WHAT-IT-SAID [flags]: 0 if it is on the phone. WHO: whose test it is, for whoever reads the warning.
give() {
  local s k
  for s in 120 180 300; do
    timeout $s adb install ${4:--r -t} "$2" > "$3" 2>&1; grep -qE 'Success|Failure \[' "$3" && break
    echo "after $s s it had said neither yes nor no" >> "$3"; [ $s != 300 ] || break
    echo "::warning::$1: $(basename "$2") is not on the phone yet, $(tail -1 "$3"). Once more"
    timeout 60 adb wait-for-device; for ((k = 0; k < 30; k++)); do timeout 10 adb shell pm path android 2> /dev/null | grep -q package: && break; sleep 2; done
  done
  grep -q Success "$3"
}
