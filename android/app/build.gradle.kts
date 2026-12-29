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
        versionCode = 3
        versionName = "1.2.0"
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
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
    testImplementation("org.json:json:20240303")
    testImplementation("junit:junit:4.13.2")
}
