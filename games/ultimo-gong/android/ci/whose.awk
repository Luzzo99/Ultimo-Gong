# whose.awk: in the storm of touches (proof.sh) the app did not answer. Was it the app, or had the whole phone stopped with it?
#   awk -v pack=<the app> -v pid=<its process> -v from=<lines of the log before the storm> [-v now=1] -f ci/whose.awk <what logcat -v epoch has written>
# Answers with one line, tabs between: none, app, phone or late; how many times; for how many seconds; why. late: the system is still writing about it; with now=1 nobody waits for it any more.
# The pretended graphics card is the processor of the machine: when it stops, it stops for everybody who is drawing, and that says nothing of the app. It was the phone only if in the same moment programs of the phone stood still too:
#   a frame of theirs of 4 s or more that ended within 3 s of the end of ours, the one in which the app was stuck when the system said that it did not answer;
#   or a window of theirs of which the system said the same, not more than 15 s away.
# And only if the app has answered again when it was over: whoever stops with the phone comes back with it. Android says «not responding» once, and of a window that stays stuck it says it no more: the next storm would fall on it without a word, and pass.
# Each time needs a reason of its own. Whatever has none, or cannot be understood, is of the app.
function far(a, b) { return a > b ? a - b : b - a }
BEGIN { LONG = 4; NEAR = 3; AROUND = 15; base = pack; sub(/\.proof$/, "", base); mine[pid + 0] = 1 }
!/^ *[0-9]+\.[0-9]+ +[0-9]+ +[0-9]+ [VDIWEF] / { next }
{ t = $1 + 0 }

# The app opened again is another process, and its first frame is long: it must never pass for somebody else, and neither must the process of a page.
/ ActivityManager *: Start proc [0-9]+:/ && (index($0, base) || /sandboxed_process/) { split($0, a, /: Start proc /); mine[a[2] + 0] = 1 }

/ (HWUI|OpenGLRenderer) *: Davey! duration=[0-9]+ms/ { split($0, a, /Davey! duration=/); d = a[2] / 1000; if (d >= LONG) { n++; end[n] = t; len[n] = d; who[n] = $2 + 0 } }

# The moment is this one: what the system writes of the app itself (below) comes when it has asked every thread what it was doing, up to twenty seconds later. A window without a name of its own could be ours.
/ WindowManager *: ANR in / {
  p = split($0, a, /owned by pid=/) > 1 ? a[2] + 0 : -1
  if (index($0, base) || p in mine) { if (NR > from) { at[++times] = t; deaf = late = 1 } }
  else if (!/PopupWindow/) { w++; when[w] = t; name[w] = $0; sub(/^.*: ANR in (Window\{[^ ]+ u[0-9]+ )?/, "", name[w]); sub(/\}?\. *Reason:.*$/, "", name[w]) }
}
# Without touches in between (a service, a broadcast) nothing comes before it.
/ ActivityManager *: ANR in / && index($0, ": ANR in " pack) && NR > from { if (!late) at[++times] = t; late = 0 }
/ ActivityManager *: Completed ANR of / && index($0, " ANR of " pack " in ") { late = 0 }

# Whether it is still like that (deaf). Whoever gives out the touches says which ones it has kept back from a window that does not answer, and how long the others had waited when they are answered at last. Kept back without a «not responding» before: it was stuck already when the storm began.
/ InputDispatcher *: Not sending .* is not responsive/ && index($0, base) && NR > from { if (!times) at[++times] = t; deaf = 1 }
/ InputDispatcher *: .* spent [0-9.]+ms processing / && index($0, base) && deaf { split($0, a, / spent /); if (!waited[times]) waited[times] = a[2] / 1000; deaf = 0 }
# If the system has closed it for this, it will begin again from nothing.
/ ActivityManager *: Killing [0-9]+:/ && /: (user request after error|bg anr|anr)[ \r]*$/ && deaf { split($0, a, /: Killing /); if ((a[2] + 0) in mine) { if (!waited[times]) waited[times] = t - at[times] + 5; deaf = 0 } }

END {
  if (!times) { print "none"; exit }
  if (late && !now) { print "late"; exit }
  for (i = 1; i <= times; i++) {
    own = 0; reason = ""
    for (k = 1; k <= n; k++) if ((who[k] in mine) && end[k] - len[k] <= at[i] + 1 && end[k] >= at[i] - 1) {
      if (len[k] > own) own = len[k]
      for (j = 1; j <= n; j++) if (!(who[j] in mine) && far(end[j], end[k]) <= NEAR) reason = sprintf("; process %d had a frame of %.1f s, that ended %.1f s from ours", who[j], len[j], far(end[j], end[k]))
    }
    for (j = 1; j <= w; j++) if (far(when[j], at[i]) <= AROUND) { reason = reason sprintf("; «%s» did not answer either, %.1f s away", name[j], far(when[j], at[i])); break }
    if (!own) own = waited[i]; stuck = deaf && i == times; more = ""; if (!own || stuck) { more = "more than "; own = 5 + (stuck ? t - at[i] : 0) } # Android says it after five
    if (own > long) long = own
    if (reason == "" || stuck) { printf "app\t%d\t%.1f\tat %.1f, for %s%.1f s%s%s%s\n", times, own, at[i], more, own, (stuck ? ", and it has never answered again" : ""), (reason == "" ? ", and in that moment nobody else on the phone stood still" : ""), reason; exit }
    why = why sprintf("%sat %.1f, for %s%.1f s%s", why == "" ? "" : " | ", at[i], more, own, reason)
  }
  printf "phone\t%d\t%.1f\t%s\n", times, long, why
}
