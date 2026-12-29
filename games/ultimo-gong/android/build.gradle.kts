// The Android plugin compiles Kotlin by itself, with an older compiler than the one of the libraries: this line picks the newer one.
buildscript {
    repositories { google(); mavenCentral() }
    dependencies { classpath(libs.kotlin.gradle.plugin) }
}

plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.google.services) apply false
}

// Google's tool for the packages of the shop, the very one that the Android plugin has inside: it takes out of a bundle (.aab) what each phone would get. ./gradlew -q bundletool --args="help"; who uses it: ci/bundle.sh.
tasks.register<JavaExec>("bundletool") { classpath = buildscript.configurations["classpath"]; mainClass = "com.android.tools.build.bundletool.BundleToolMain" }
