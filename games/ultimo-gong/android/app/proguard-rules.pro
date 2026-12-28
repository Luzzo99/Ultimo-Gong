# The libraries bring their own rules, and nothing here is looked for by name: the page talks through messages, not through methods. What is left is opened for real on an emulator (ci/proof.sh): add a rule only for a fault found there, and say which.
# Only the lines of a crash report stay readable (the mapping goes to Play Console inside the bundle).
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
