#!/bin/bash
# notes.sh NAME [later]: why a step has failed, as notes of GitHub: what the compiler, the scripts and the tests have to say in $RUNNER_TEMP/out/NAME.log, put beside the line it is about, or the last lines where none says it. It ends with 1, as the step that calls it.
# Each step says it by itself before it ends. GitHub keeps the notes when the Mac closes the job in good order, and of a Mac that is taken away before the end not even the log is left: so they are kept beside the photographs too, NAME-why.txt.
# later: for those that have been stopped before they could, and only if there is something to say.
log=$RUNNER_TEMP/out/$1.log; said=$RUNNER_TEMP/out/$1-why.txt; home=${GITHUB_WORKSPACE:-}
if [ -e "$said" ] || { [ "$2" = later ] && [ ! -e "$log" ]; }; then exit 1; fi
sed -nE -e "s#^$home/([^:]+):([0-9]+):([0-9]+): (fatal )?error: (.*)#::error file=\1,line=\2,col=\3,title=$1::\5#p" \
  -e "s#^$home/([^:]+):([0-9]+): error: (.*)#::error file=\1,line=\2,title=$1::\3#p" \
  -e "s#^(xcodebuild: |<unknown>:0: )?error: (.*)#::error title=$1::\2#p" "$log" | sort -u | head -9 > "$said" # of the notes of one step ten are kept, and one is of GitHub itself
if [ ! -s "$said" ] && [ "$2" != later ]; then echo "::error title=$1::It has failed, and no line of its log says why. The last ones: $(grep -v '^ *$' "$log" | tail -6 | cut -c1-300 | sed 's/%/%25/g' | awk '{ printf "%s%%0A", $0 }')" > "$said"; fi
cat "$said"; if [ ! -s "$said" ]; then rm -f "$said"; fi
exit 1
