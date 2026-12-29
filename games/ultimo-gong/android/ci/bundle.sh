#!/bin/bash
# bundle.sh: opens the package of the shop (.aab). No phone ever gets that file: the shop takes apps out of it, and until somebody does the same nobody knows what is in there. From the android folder, on the machine that builds, after the copy to try.
# bundle.sh: makes the package of the copy to be opened («proof» in app/build.gradle.kts: the shrinking of the shop, Google's public TEST ids, the key of the copies to try), takes out of it one app for every phone, and puts it with its map where ci/proof.sh looks for it.
# bundle.sh size: out of the package of the shop (./gradlew bundleRelease …) makes what each phone would get, for ci/sixteen.py to look into, and says how much there is to download. It stops nobody: what is not known is said.
set -uo pipefail
out=app/build/outputs; list=$out/bundle/sizes.txt; title='Il pacchetto del negozio'; tools=${ANDROID_HOME:?}/build-tools; aapt=$(find "$tools" -name aapt2 | sort -V | tail -1); signer=$(find "$tools" -name apksigner | sort -V | tail -1); said=$(mktemp); trap 'rm -f "$said"' EXIT
no() { echo "::error title=$title::$*"; exit 1; }
row() { local l; mkdir -p "${list%/*}"; l=$(grep -vF "$1 | " "$list" 2> /dev/null); printf '%s\n' ${l:+"$l"} "$1 | $2" > "$list"; echo "$1: $2"; }
mega() { awk -v b="$1" 'BEGIN { printf "%.1f", b / 1000000 }' | tr . ,; } # millions of bytes
# Why, in a few lines: what the tool has said, then what Gradle says of it.
why() { local x; x=$({ grep -E 'Error: |Exception: ' "$said" | head -3; awk '/^\* What went wrong/ { on = 1; next } /^\* / { on = 0 } on && NF' "$said" | head -6; } | awk '!seen[$0]++'); [ -n "$x" ] || x=$(tail -4 "$said"); echo "$x" | cut -c1-400 | sed 's/%/%25/g' | awk '{ printf "%s%%0A", $0 }'; }
# Google's own tool for these packages, the very one that the Android plugin has inside (build.gradle.kts). It finds the key of the copies to try by itself; aapt2 has to be given to it.
tool() { ./gradlew --no-daemon -q bundletool --args="$(printf "'%s' " "$@")" 2>&1 | tr -d '\r' > "$said"; }

if [ "${1:-}" = size ]; then
  no() { echo "::warning title=$title::$*"; exit 0; }
  aab=$(find $out/bundle/release -name '*.aab' 2> /dev/null | head -1); [ -s "${aab:-none}" ] || no "It is not there: ./gradlew bundleRelease has not made it"; apks=${aab%.aab}.apks
  row "il pacchetto da caricare nel negozio (.aab)" "$(mega "$(stat -c %s "$aab")") MB"
  tool build-apks --overwrite --bundle="$aab" --output="$apks" --aapt2="$aapt" && [ -s "$apks" ] || no "What each phone would get could not be taken out of it: $(why)"
  # MIN,MAX and under it two numbers: the phone that downloads least, and the one that downloads most.
  tool get-size total --apks="$apks"; two=$(grep -E '^[0-9]+,[0-9]+$' "$said" | tail -1); [ -n "$two" ] || no "How much a phone downloads is not known: $(why)"
  a=$(mega "${two%,*}"); b=$(mega "${two#*,}"); [ "$a" = "$b" ] || a="da $a a $b"; row "quello che un telefono ne scarica" "$a MB"; echo "::notice title=$title::$(sed 's/ | /: /' "$list" | awk '{ printf "%s%%0A", $0 }')"; exit
fi

./gradlew --no-daemon bundleProof -x lintVitalProof 2>&1 | tee "$said"; [ "${PIPESTATUS[0]}" = 0 ] || no "The one to be opened could not be made: $(why)"
aab=$(find $out/bundle/proof -name '*.aab' 2> /dev/null | head -1); [ -s "${aab:-none}" ] || no "The one to be opened is not in $out/bundle/proof"
try=$out/apk/debug/app-debug.apk; apk=$out/apk/proof/app-proof.apk; mkdir -p "${apk%/*}"; rm -f "$apk"; from=
key() { "$signer" verify --print-certs "$1" 2> /dev/null | sed -n 's/.*certificate SHA-256 digest: //p' | sort -u; }
# good FILE: it has been taken out of a package, by who does it as the shop (it leaves its mark), and has the key of the copies to try: a phone takes it.
good() { [ -s "$1" ] && [ -n "$(key "$1")" ] && { [ ! -f "$try" ] || [ "$(key "$1")" = "$(key "$try")" ]; } && [ -n "$("$aapt" dump xmltree --file AndroidManifest.xml "$1" 2> /dev/null | grep -a 'dynamic\.apk\.fused\.modules')" ]; }
# The Android plugin does it by itself: in its guide there is no such task, and it could be gone with the next one. Then it is done with the tool that it has inside.
if ./gradlew --no-daemon packageProofUniversalApk -x lintVitalProof > "$said" 2>&1; then
  one=$(find $out app/build/intermediates -path '*proof*.apk' \( -name '*universal*' -o -path '*from_bundle*' \) 2> /dev/null | head -1)
  if good "${one:-none}"; then cp "$one" "$apk"; from="dal plugin di Android"; echo "The Android plugin has put it in $one"; else echo "::warning title=$title::What the Android plugin has taken out of it is not an app that a phone would take (${one:-no file}): done once more with bundletool"; fi
else cat "$said"; echo "::warning title=$title::The Android plugin did not take the app out of it, bundletool does: $(why)"; fi
if [ -z "$from" ]; then
  tool build-apks --mode=universal --overwrite --bundle="$aab" --output="${aab%.aab}.apks" --aapt2="$aapt" && unzip -p "${aab%.aab}.apks" universal.apk > "$apk"; cat "$said"
  good "$apk" || { rm -f "$apk"; no "No app that a phone would take comes out of it: $(why)"; }; from="da bundletool"
fi
# The map gives their names back to the lines of a crash; without it nothing has been shrunk.
cp $out/mapping/proof/mapping.txt "${apk%/*}/" || no "There is no map: the app that came out of it has not been shrunk"
row "l'app da aprire sul telefono finto" "$(mega "$(stat -c %s "$apk")") MB, tirata fuori dal pacchetto $from"
