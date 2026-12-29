#!/bin/bash
# draft.sh TAG TITLE WORDS FILE... : for the machines of GitHub. The files go into a DRAFT release, that only whoever can write in this repository sees; then, and only then, the older drafts with the same name go away. Never anything public: no page, no tag.
# WORDS is a file. It says from which commit things come, because here no commit may be named: GitHub refuses a release of a commit whose workflow files are not those of any branch any more, with a bare «not found», and for that a push in the meantime is enough.
set -euo pipefail
tag=$1 title=$2 words=$3; shift 3; at="repos/$GH_REPO/releases" no="$RUNNER_TEMP/draft-no.txt"
old=$(gh api "$at?per_page=100" --jq ".[] | select(.draft and .tag_name == \"$tag\") | .id")
gh release create "$tag" --draft --prerelease --title "$title" --notes-file "$words" "$@" 2> "$no" || { echo "::error title=The draft $tag was refused::$(tr '\n' ' ' < "$no")"; exit 1; }
for id in $old; do gh api -X DELETE "$at/$id"; done
test "$(gh api "$at?per_page=100" --jq "[.[] | select(.tag_name == \"$tag\")] | length == 1 and all(.draft)")" = true || { echo "::error title=The draft $tag is not alone, or it is not a draft::Look at the releases of this repository"; exit 1; }
