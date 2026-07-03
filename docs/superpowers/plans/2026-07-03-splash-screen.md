# CarsGlow Splash Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a custom themed splash screen for the CarsGlow mobile app and compile the Android APK file.

**Architecture:** Use the `expo-splash-screen` config plugin to configure the splash image and background color in `app.json`. Run Expo prebuild to sync these settings to the native Android files, and then compile the app using the Gradle Wrapper (`gradlew.bat`).

**Tech Stack:** Expo SDK 54, React Native, Gradle Wrapper.

## Global Constraints
- Target platform: Android
- Background color: `#0F1511`
- Splash icon path: `assets/images/splash.png`
- Resize mode: `contain`
- Image width: `200`

---

### Task 1: Asset Placement

**Files:**
- Create: [splash.png](file:///d:/carSweeper/sweeper-clean-expoapp/assets/images/splash.png)

**Interfaces:**
- Consumes: `d:\carSweeper\sweeper-clean-expoapp\.superpowers\brainstorm\session\content\carsglow_logo_sleek.png`
- Produces: `d:\carSweeper\sweeper-clean-expoapp\assets\images\splash.png`

- [ ] **Step 1: Copy the generated logo asset to assets**

Run:
```powershell
Copy-Item -Path "d:\carSweeper\sweeper-clean-expoapp\.superpowers\brainstorm\session\content\carsglow_logo_sleek.png" -Destination "d:\carSweeper\sweeper-clean-expoapp\assets\images\splash.png" -Force
```

- [ ] **Step 2: Verify the target file exists**

Run:
```powershell
Test-Path "d:\carSweeper\sweeper-clean-expoapp\assets\images\splash.png"
```
Expected output: `True`

- [ ] **Step 3: Commit**

Run:
```bash
git add assets/images/splash.png
git commit -m "feat: add splash screen logo image asset"
```

---

### Task 2: Configure Expo Splash Screen in app.json

**Files:**
- Modify: [app.json](file:///d:/carSweeper/sweeper-clean-expoapp/app.json)

**Interfaces:**
- Consumes: `assets/images/splash.png`
- Produces: Updated splash screen settings in `app.json`

- [ ] **Step 1: Update app.json configuration**

Replace the existing `expo-splash-screen` config in `app.json` from:
```json
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#0F1511"
        }
      ],
```
to:
```json
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#0F1511",
          "image": "./assets/images/splash.png",
          "imageWidth": 200,
          "resizeMode": "contain"
        }
      ],
```

Specifically, make sure `app.json` looks as follows:
```json
{
  "expo": {
    "name": "CarsGlow",
    "slug": "carsglow",
    "version": "1.0.0",
    "orientation": "portrait",
    "scheme": "carsglow",
    "userInterfaceStyle": "light",
    "newArchEnabled": true,
    "ios": {
      "supportsTablet": true
    },
    "android": {
      "package": "com.carsglow.app",
      "adaptiveIcon": {
        "backgroundColor": "#0F1511"
      },
      "edgeToEdgeEnabled": true,
      "predictiveBackGestureEnabled": false
    },
    "web": {
      "output": "static"
    },
    "plugins": [
      "expo-router",
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#0F1511",
          "image": "./assets/images/splash.png",
          "imageWidth": 200,
          "resizeMode": "contain"
        }
      ],
      "expo-font",
      "expo-asset"
    ],
    "experiments": {
      "typedRoutes": true,
      "reactCompiler": true
    },
    "extra": {
      "router": {},
      "eas": {
        "projectId": "5490c55a-2ec5-4dac-92ac-9d1f4f57682e"
      }
    },
    "owner": "gimmli.app"
  }
}
```

- [ ] **Step 2: Verify app.json is valid JSON**

Run:
```powershell
Get-Content "d:\carSweeper\sweeper-clean-expoapp\app.json" | ConvertFrom-Json
```
Expected output: No errors, outputs the JSON properties.

- [ ] **Step 3: Commit**

Run:
```bash
git add app.json
git commit -m "config: configure expo-splash-screen plugin in app.json"
```

---

### Task 3: Run Expo Prebuild

**Files:**
- Modify: Native android directory `/android`

**Interfaces:**
- Consumes: Updated `app.json` and `assets/images/splash.png`
- Produces: Native Android resource files and updated native build scripts

- [ ] **Step 1: Run expo prebuild command**

Run:
```powershell
npx expo prebuild --platform android --no-install
```

- [ ] **Step 2: Verify prebuilt files and ensure splashscreen drawable exists**

Run:
```powershell
Test-Path "d:\carSweeper\sweeper-clean-expoapp\android\app\src\main\res\drawable-xxxhdpi\splashscreen_logo.png"
```
Expected output: `True`

- [ ] **Step 3: Commit changes to git**

Run:
```bash
git add android
git commit -m "build: prebuild android native configurations"
```

---

### Task 4: Compile Android APK

**Files:**
- Create: [app-debug.apk](file:///d:/carSweeper/sweeper-clean-expoapp/android/app/build/outputs/apk/debug/app-debug.apk)

**Interfaces:**
- Consumes: `/android` native source code
- Produces: `d:\carSweeper\sweeper-clean-expoapp\android\app\build\outputs\apk\debug\app-debug.apk`

- [ ] **Step 1: Execute Gradle assembleDebug command**

Run:
```powershell
cd android; .\gradlew.bat assembleDebug; cd ..
```

- [ ] **Step 2: Verify the output APK path**

Run:
```powershell
Test-Path "d:\carSweeper\sweeper-clean-expoapp\android\app\build\outputs\apk\debug\app-debug.apk"
```
Expected output: `True`

- [ ] **Step 3: Copy output APK to artifacts for sharing**

Run:
```powershell
Copy-Item -Path "d:\carSweeper\sweeper-clean-expoapp\android\app\build\outputs\apk\debug\app-debug.apk" -Destination "C:\Users\Admin\.gemini\antigravity-ide\brain\13368b45-83ca-4f68-8002-cee721177598\app-debug.apk" -Force
```

- [ ] **Step 4: Commit and finalize**

Run:
```bash
git add .
git commit -m "build: compile debug APK with themed splash screen"
```
