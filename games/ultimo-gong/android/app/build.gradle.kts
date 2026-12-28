import oath.build.AdIds
import oath.build.CheckIds
import oath.build.CopyWeb
import oath.build.Signer

plugins { alias(libs.plugins.android.application) }

/** What the owner writes in gradle.properties (or gives with -P, or in the environment as ORG_GRADLE_PROJECT_…). */
fun mine(k: String) = providers.gradleProperty("oath.$k").getOrElse("").trim()
val real = AdIds(mine("admob.app"), mine("admob.inter"), mine("admob.reward"), mine("admob.banner"))
val signer = Signer.read(rootProject.file("keystore.properties"))

android {
    namespace = "oath.ring"
    compileSdk { version = release(37) { minorApiLevel = 1 } }

    defaultConfig {
        applicationId = mine("applicationId").ifEmpty { "com.example.ultimogong" }
        minSdk = 24; targetSdk = 36
        versionCode = mine("versionCode").toIntOrNull() ?: error("oath.versionCode in gradle.properties deve essere un numero intero.")
        versionName = mine("versionName").ifEmpty { error("oath.versionName in gradle.properties è vuoto.") }
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }

    signingConfigs { if (signer != null) create("store") { storeFile = signer.file; storePassword = signer.store; keyAlias = signer.alias; keyPassword = signer.key } }
    buildTypes {
        fun com.android.build.api.dsl.ApplicationBuildType.ads(i: AdIds) {
            manifestPlaceholders["admobApp"] = i.app
            for ((k, v) in listOf("AD_APP" to i.app, "AD_INTER" to i.inter, "AD_REWARD" to i.reward, "AD_BANNER" to i.banner.takeIf { it != AdIds.NONE }.orEmpty())) buildConfigField("String", k, "\"" + v.replace("\\", "").replace("\"", "") + "\"")
        }
        debug { ads(AdIds.TEST) } // always Google's public TEST ids: touching one's own ads is forbidden
        release {
            ads(real); isMinifyEnabled = true; isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = if (signer == null) null else signingConfigs.getByName("store") // without keystore.properties the bundle comes out unsigned
        }
        // What the shrinking leaves, to be opened for real (ci/proof.sh): the same as the one of the shop, with Google's public TEST ids and the key of the copies to try, beside the other app and not in its place.
        create("proof") { initWith(getByName("release")); ads(AdIds.TEST); signingConfig = signingConfigs.getByName("debug"); applicationIdSuffix = ".proof"; matchingFallbacks += "release" }
    }
    lint { abortOnError = true; checkDependencies = false; textReport = true; xmlReport = true; htmlReport = true; disable += setOf("OldTargetApi", "GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion") } // the versions are chosen on purpose, all together
    packaging { resources.excludes += setOf("META-INF/LICENSE*", "META-INF/NOTICE*", "META-INF/*.version") }
    testOptions { unitTests.isReturnDefaultValues = false }
}

// The Next-Gen ads library brings these classes itself: the ones of the old library may not come in through another door.
configurations.configureEach { exclude(group = "com.google.android.gms", module = "play-services-ads"); exclude(group = "com.google.android.gms", module = "play-services-ads-lite") }

dependencies {
    // The app has no fragments: Google's libraries bring in a very old one, with which the answers of other apps get lost (lint: InvalidFragmentVersionForActivityResult).
    constraints { implementation(libs.fragment) }
    implementation(libs.core)
    implementation(libs.activity)
    implementation(libs.webkit)
    implementation(libs.ads)
    implementation(libs.ump)
    implementation(libs.billing)
    implementation(libs.blockstore)
    implementation(libs.review)
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.analytics)
    testImplementation(libs.junit)
    testImplementation(libs.json)
    androidTestImplementation(libs.test.core)
    androidTestImplementation(libs.test.runner)
    androidTestImplementation(libs.test.rules)
    androidTestImplementation(libs.test.junit)
}

// The statistics exist only when the owner has put his google-services.json here: without it the app is built all the same, without them.
if (file("google-services.json").isFile) { apply(plugin = libs.plugins.google.services.get().pluginId); tasks.configureEach { if (name == "processProofGoogleServices") enabled = false } } // the name of the proof is not in that file, and nobody has to count its fights

val checkIds = tasks.register<CheckIds>("checkIds") {
    group = "verification"; description = "Controlla gli identificativi di una versione da negozio."
    pack = mine("applicationId"); app = real.app; inter = real.inter; reward = real.reward; banner = real.banner
}
tasks.configureEach { if (name == "preReleaseBuild") dependsOn(checkIds) }

androidComponents {
    onVariants { v ->
        val copy = tasks.register<CopyWeb>("copyWeb${v.name.replaceFirstChar(Char::uppercase)}") { from = rootProject.layout.projectDirectory.dir("../web") }
        v.sources.assets?.addGeneratedSourceDirectory(copy, CopyWeb::into)
    }
}
