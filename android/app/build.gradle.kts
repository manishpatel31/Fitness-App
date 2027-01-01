import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The signing key lives outside this public repository. HALFSTEP_KEY points to its key.properties (file, password, alias).
val keyProps = Properties().apply { System.getenv("HALFSTEP_KEY")?.let { f -> file(f).inputStream().use { load(it) } } }

android {
    namespace = "com.halfstep.app"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.halfstep.app"
        minSdk = 26
        targetSdk = 34
        versionCode = 7
        versionName = "1.5.0"
        // phones only; -Pemu adds the chip of the emulator for tests
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") + if (project.hasProperty("emu")) listOf("x86_64") else listOf() }
    }
    signingConfigs {
        if (keyProps.isNotEmpty()) create("fixed") {
            storeFile = file(keyProps.getProperty("file"))
            storePassword = keyProps.getProperty("password")
            keyAlias = keyProps.getProperty("alias")
            keyPassword = keyProps.getProperty("password")
        }
    }
    buildTypes {
        getByName("release") {
            isMinifyEnabled = true
            isDebuggable = project.hasProperty("emu")   // only the emulator build can be looked into
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("fixed")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint { checkReleaseBuilds = false }
    packaging { jniLibs { useLegacyPackaging = true } }   // packs the text reader smaller, so the download is about half the size
}

kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }

/** Puts the built website into the APK, so the very first open is quick and works with weak internet. */
val bundleSite by tasks.registering(Copy::class) {
    from(rootDir.parentFile) { include("index.html", "manifest.json", "icon-192.png", "icon-512.png") }
    into("src/main/assets/site")
}
tasks.named("preBuild") { dependsOn(bundleSite) }

dependencies {
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.health.connect:connect-client:1.1.0")
    implementation("androidx.credentials:credentials:1.5.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.5.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("com.google.android.gms:play-services-code-scanner:16.1.0")
    implementation("com.google.mlkit:text-recognition:16.0.1")   // reads a shared scale report on the phone itself, also offline
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
    testImplementation("org.json:json:20240303")
    testImplementation("junit:junit:4.13.2")
}
