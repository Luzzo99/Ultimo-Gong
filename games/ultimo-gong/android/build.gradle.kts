// The Android plugin compiles Kotlin by itself, with an older compiler than the one of the libraries: this line picks the newer one.
buildscript {
    repositories { google(); mavenCentral() }
    dependencies { classpath(libs.kotlin.gradle.plugin) }
}

plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.google.services) apply false
}
