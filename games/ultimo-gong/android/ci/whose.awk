# whose.awk: in the storm of touches (proof.sh) the app did not answer. Was it the app, or had the whole phone stopped with it?
#   awk -v pack=<the app> -v pid=<its process> -v from=<lines of the log before the storm> [-v now=1] -f ci/whose.awk <what logcat -v epoch has written>
# Answers with one line, tabs between: none, app, phone or late; how many times; for how many seconds; why. late: the system is still writing about it; with now=1 nobody waits for it any more.
# The pretended graphics card is the processor of the machine: when it stops, it stops for everybody who is drawing, and that says nothing of the app. It was the phone only if in the same moment programs of the phone stood still too:
#   a frame of theirs of 4 s or more that ended within 3 s of the end of ours, the one in which the app was stuck when the system said that it did not answer;
#   or one thing that a thread of the system or of its bars had to do and that kept it for 4 s or more, and ended in the same way (in the run 52601962999 nothing else of theirs was long enough: the thread that prepares the notices was stuck in the card for 18 s, from one second after ours);
#   or a window of theirs of which the system said the same, not more than 15 s away, or while ours stood still.
# If the system has closed ours for this, no frame of ours is ever written: then ours ended when it was closed.
# Theirs can have begun later than ours, because whoever has nothing to draw is not seen to stand still (8 s in a real one); but not more than 10 s: then it was ours that had stopped, and the others behind it.
# When a frame was wanted and when it was ready is in its line, by the clock of the phone that is on. The time in front is only the one at which the line was written: whoever is being asked by the system what its threads do writes it seconds later (7 in the run 52484551991, and the app was blamed for it). The two clocks are as far apart as in the line that came soonest.
# And only if the app has answered again when it was over: whoever stops with the phone comes back with it. Android says «not responding» once, and of a window that stays stuck it says it no more: the next storm would fall on it without a word, and pass.
# Each time needs a reason of its own. Whatever has none, or cannot be understood, is of the app.
function far(a, b) { return a > b ? a - b : b - a }
function after(a, b) { return a && b && a - b > AFTER } # too much, if both are known
function beside(begun, over,   j, said) { # the last of theirs that stood still together with ours, which had begun and ended then
  for (j = 1; j <= n; j++) if (!(who[j] in mine) && far(end[j], over) <= NEAR && !after(want[j], begun)) said = sprintf("; %s %d had a %s of %.1f s, that ended %.1f s from ours", part[j] == "" ? "process" : "the thread " part[j] " of the process", who[j], part[j] == "" ? "frame" : "stop", len[j], far(end[j], over))
  return said
}
BEGIN { LONG = 4; NEAR = 3; AROUND = 15; AFTER = 10; SAID = 5; base = pack; sub(/\.proof$/, "", base); mine[pid + 0] = 1 }
!/^ *[0-9]+\.[0-9]+ +[0-9]+ +[0-9]+ [VDIWEF] / { next }
{ t = $1 + 0 }

# How long one thing has kept a thread the phone writes only of those from which it expects to be quick, as soon as it is over; of other programs it says nothing of the card, they may have waited for anything.
/ Looper *: Slow dispatch took [0-9]+ms / && / app=(system_server|com\.android\.systemui) / {
  split($0, a, / Slow dispatch took /); d = a[2] / 1000; if (d >= LONG) { n++; want[n] = t - d; end[n] = t; len[n] = d; who[n] = $2 + 0; split(a[2], b, " "); part[n] = b[2] }
}

# The app opened again is another process, and its first frame is long: it must never pass for somebody else, and neither must the process of a page.
/ ActivityManager *: Start proc [0-9]+:/ && (index($0, base) || /sandboxed_process/) { split($0, a, /: Start proc /); mine[a[2] + 0] = 1 }

/ (HWUI|OpenGLRenderer) *: Davey! duration=[0-9]+ms/ {
  split($0, a, /Davey! duration=/); d = a[2] / 1000; split($0, a, /IntendedVsync=/); v = a[2] / 1e9; split($0, a, /FrameCompleted=/); e = a[2] / 1e9; if (e < v + d) e = v + d
  if (v && (!apart || t - e < apart)) apart = t - e
  if (d >= LONG) { n++; want[n] = v; end[n] = v ? e : t; len[n] = d; who[n] = $2 + 0 } # its count begins when the one before it is ready, and it can have been wanted long before
}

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
/ ActivityManager *: Killing [0-9]+:/ && /: (user request after error|bg anr|anr)[ \r]*$/ && deaf { split($0, a, /: Killing /); if ((a[2] + 0) in mine) { if (!waited[times]) waited[times] = t - at[times] + SAID; shut[times] = t; deaf = 0 } }

END {
  if (!times) { print "none"; exit }
  if (late && !now) { print "late"; exit }
  for (k = 1; k <= n; k++) if (want[k] && part[k] == "") { want[k] += apart; end[k] += apart }
  for (i = 1; i <= times; i++) {
    held = since = 0; reason = ""
    for (k = 1; k <= n; k++) if ((who[k] in mine) && end[k] - len[k] <= at[i] + 1 && end[k] >= at[i] - 1) {
      if (len[k] > held) { held = len[k]; since = want[k] }
      if ((m = beside(want[k], end[k])) != "") reason = m
    }
    if (!held && shut[i]) reason = beside(at[i] - SAID, shut[i])
    for (j = 1; j <= w; j++) if ((far(when[j], at[i]) <= AROUND || (since && when[j] >= since)) && !after(when[j] - SAID, since)) { reason = reason sprintf("; «%s» did not answer either, %.1f s away", name[j], far(when[j], at[i])); break }
    if (!held) held = waited[i]; stuck = deaf && i == times; more = ""; if (!held || stuck) { more = "more than "; held = SAID + (stuck ? t - at[i] : 0) }
    if (held > long) long = held
    if (reason == "" || stuck) { printf "app\t%d\t%.1f\tat %.1f, for %s%.1f s%s%s%s\n", times, held, at[i], more, held, (stuck ? ", and it has never answered again" : ""), (reason == "" ? ", and nobody else on the phone stood still with it" : ""), reason; exit }
    why = why sprintf("%sat %.1f, for %s%.1f s%s", why == "" ? "" : " | ", at[i], more, held, reason)
  }
  printf "phone\t%d\t%.1f\t%s\n", times, long, why
}
