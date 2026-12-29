#!/bin/bash
# licences.sh: after the app is built, what each library inside the one to be sold says of its licence (tools/app_licences.mjs). The machine has them all on disk, and says it in notices: those anybody can read. From the android folder.
# licences.sh 2, licences.sh 3: the rest of the notices, each in a step of its own, because GitHub keeps ten of them for a step. Nothing here makes a run red: what has not been found is said in a warning.
set -uo pipefail
out=app/build/reports/licences; part=${1:-1}
if [ "$part" != 1 ]; then sed -n "$((part * 10 - 9)),$((part * 10))p" "$out/licences-notices.txt" 2> /dev/null; exit 0; fi
mkdir -p "$out"; rm -f "$out"/licences* # what another run has left would be said as if it were of this one

if ! ./gradlew --no-daemon -q :app:dependencies --configuration releaseRuntimeClasspath > "$out/tree.txt" 2> "$out/gradle.log"; then
  why=$(grep -v '^[[:space:]]*$' "$out/gradle.log" | head -8 | cut -c1-300 | tr -d '\r' | sed 's/%/%25/g' | awk '{ printf "%s%%0A", $0 }')
  echo "::warning title=Libraries in the app for Android%2C Gradle has not said them all::${why:-It has stopped, and it has not said why}"
fi
node ../tools/app_licences.mjs android "$out/tree.txt" "${GRADLE_USER_HOME:-${HOME:-}/.gradle}/caches/modules-2/files-2.1" "$out"; [ -s "$out/licences-notices.txt" ] ||
  echo "::warning title=Libraries in the app for Android%2C not read::tools/app_licences.mjs has written nothing"
exit 0
