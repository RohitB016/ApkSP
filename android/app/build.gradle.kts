plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Where the website and backend live. Override without editing code:
//   gradle assembleDebug -PfrontendUrl=https://my-site.vercel.app -PbackendUrl=https://my-api.onrender.com
// (no trailing slash, backend without /api). The GitHub workflow passes these for you.
val frontendUrl = (project.findProperty("frontendUrl") as String?)
    ?: "https://study-plan-kohl.vercel.app"
val backendUrl = (project.findProperty("backendUrl") as String?)
    ?: "https://studyfp.onrender.com"

android {
    namespace = "com.studypartner.mobile"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.studypartner.mobile"
        minSdk = 26
        targetSdk = 34 // 35 would force edge-to-edge and hide the page under the status bar
        versionCode = (project.findProperty("appVersionCode") as String?)?.toInt() ?: 2
        versionName = (project.findProperty("appVersionName") as String?) ?: "2.0"

        buildConfigField("String", "FRONTEND_URL", "\"${frontendUrl.trimEnd('/')}\"")
        buildConfigField("String", "BACKEND_URL", "\"${backendUrl.trimEnd('/').removeSuffix("/api")}\"")
    }

    // One fixed signing key for every build, so a newer APK installs over the older one.
    // It is for sideloading your own app, not for publishing on Google Play.
    signingConfigs {
        getByName("debug") {
            storeFile = file("studypartner.keystore")
            storePassword = "studypartner"
            keyAlias = "studypartner"
            keyPassword = "studypartner"
        }
    }

    buildFeatures { buildConfig = true }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

// No extra libraries are needed: the app only uses what Android already includes.
