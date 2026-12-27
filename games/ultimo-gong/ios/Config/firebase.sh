#!/bin/bash
# Puts Firebase's file in the app, when the owner has put it in ios/UltimoGong. It is not in the repository, and without it the app has no statistics and says so.
file="$SRCROOT/UltimoGong/GoogleService-Info.plist"
if [ ! -f "$file" ]; then
  [ "$CONFIGURATION" = Release ] && echo "warning: Manca ios/UltimoGong/GoogleService-Info.plist: questa versione non avrà le statistiche. Si scarica dal sito di Firebase."
  exit 0
fi
whose=$(/usr/libexec/PlistBuddy -c 'Print :BUNDLE_ID' "$file" 2>/dev/null)
[ "$whose" = "$PRODUCT_BUNDLE_IDENTIFIER" ] || echo "warning: GoogleService-Info.plist è dell'app $whose, non di $PRODUCT_BUNDLE_IDENTIFIER: le statistiche non arriveranno. Scarica quello giusto da Firebase."
cp "$file" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/GoogleService-Info.plist"
