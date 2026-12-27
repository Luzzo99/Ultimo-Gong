#!/bin/bash
# The first thing done in every build. A Release one stops here as long as something that only the owner can write is missing: what would come out is
# an app that shows test adverts, that earns nothing, or that nobody can install. It reads only what Xcode puts in the environment.
[ "$CONFIGURATION" = Release ] || exit 0

bad=0
stop() { echo "error: $1"; bad=1; }
test_id() { case "$1" in *3940256099942544*) return 0 ;; esac; return 1; }

case "$PRODUCT_BUNDLE_IDENTIFIER" in
  '') stop "Manca il nome dell'app: scrivi il tuo bundle id in ios/Config/App.xcconfig, alla riga OATH_BUNDLE_ID." ;;
  com.example.*) stop "Il nome dell'app è ancora quello di esempio ($PRODUCT_BUNDLE_IDENTIFIER): scrivi il tuo bundle id in ios/Config/App.xcconfig, alla riga OATH_BUNDLE_ID." ;;
esac
[ -n "$DEVELOPMENT_TEAM" ] || stop "Manca il team Apple: scrivilo in ios/Config/App.xcconfig, alla riga DEVELOPMENT_TEAM, o sceglilo in Xcode in Signing & Capabilities."
[ "$OATH_SDKS" = NO ] && stop "Questo progetto è stato generato senza le librerie di Google: rifallo con «ruby tools/make_xcodeproj.rb», senza PACKAGES=no."

# setting, its value, what it is, the sign before the last number
id() {
  if [ -z "$2" ]; then stop "Manca l'identificativo per $3: scrivilo in ios/Config/Release.xcconfig, alla riga $1."
  elif test_id "$2"; then stop "Per $3 c'è ancora l'identificativo di prova di Google: metti il tuo in ios/Config/Release.xcconfig, alla riga $1."
  elif ! [[ "$2" =~ ^ca-app-pub-[0-9]{16}$4[0-9]{10}$ ]]; then stop "L'identificativo per $3 non è scritto bene ($2): copialo da AdMob nella riga $1 di ios/Config/Release.xcconfig."
  elif [ -n "$whose" ] && [[ "$2" != "$whose"* ]]; then stop "L'identificativo per $3 non è dello stesso account AdMob dell'app: controlla la riga $1 di ios/Config/Release.xcconfig."
  fi
}
whose= # the account of the app: once its own id is right, the others have to be of the same one
id OATH_ADMOB_APP "$OATH_ADMOB_APP" "l'app su AdMob" '~'
if [[ "$OATH_ADMOB_APP" =~ ^ca-app-pub-[0-9]{16}~ ]] && ! test_id "$OATH_ADMOB_APP"; then whose="${OATH_ADMOB_APP%%~*}"; fi
id OATH_AD_INTER "$OATH_AD_INTER" "l'annuncio tra un incontro e l'altro" /
id OATH_AD_REWARD "$OATH_AD_REWARD" "il video premiato" /
[ -z "$OATH_AD_BANNER" ] || id OATH_AD_BANNER "$OATH_AD_BANNER" "il banner del menu" /
exit $bad
