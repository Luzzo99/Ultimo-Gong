#!/bin/bash
# older.sh: builds the app of an older version as it was then, its own code and its own pages, for ci/update.mjs to put this one over it. From the android folder, on the machine that has just built the copy to try: the two must have the same key, or a phone does not take one over the other.
# It comes out beside the others with a name of its own: whoever looks for the copy to try (*-debug.apk) must never find this one.
set -euo pipefail
commit=93bb5a89792dc9d60210bbe63b511a7ded85dbd2 # 28 December 2026: the first that was ever given to try
new=app/build/outputs/apk/debug/app-debug.apk; to=$PWD/app/build/outputs/apk/older/oath-${commit::7}.apk; signer=$(find "${ANDROID_HOME:?}/build-tools" -name apksigner | sort -V | tail -1)
no() { echo "::error::The older app: $*"; exit 1; }
key() { "$signer" verify --print-certs "$1" | sed -n 's/.*certificate SHA-256 digest: //p' | sort -u; }
[ -f "$new" ] || no "the copy to try comes first: ./gradlew assembleDebug"
mkdir -p "${to%/*}"; rm -f "$to" # whatever goes wrong below, none of another time is left

at=$(mktemp -d "${RUNNER_TEMP:-/tmp}/older.XXXXXX"); trap 'rm -rf "${at:?}"' EXIT
# Whoever has the whole history has it already; the machines of GitHub fetch one commit at a time, and this one by its whole number.
git cat-file -e "$commit^{commit}" 2> /dev/null || git fetch --quiet --depth 1 origin "$commit" || no "the commit $commit did not arrive"
git -C .. archive "$commit" android web | tar -x -C "$at"
# Only its name is the one of today: when the game gets its own, the older one has to have it too. To a phone two names are two apps, and there would be nothing to update.
name=$("${signer%/*}/aapt2" dump packagename "$new" 2> /dev/null) || name=
(cd "$at/android" && ./gradlew --no-daemon assembleDebug ${name:+"-Poath.applicationId=$name"}) || no "it could not be built"

[ -n "$(key "$new")" ] && [ "$(key "$new")" = "$(key "$at/android/$new")" ] || no "it has not the key of the copy to try, and a phone would refuse one over the other"
cp "$at/android/$new" "$to"; echo "The older app is there, with the same key: $(du -h "$to")"
