# CarsGlow Splash Screen Design Spec

## Goal
Add a custom, themed splash screen to the CarsGlow mobile application to replace the plain background color, and recreate the Android APK file locally.

## Design Details
Based on user feedback, we will use **Option A: Sleek Line Art Logo** on a dark background.

* **Splash Screen Background Color**: `#0F1511` (Matches the app's theme background)
* **Splash Icon Image**: `assets/images/splash.png` (Sleek green-glowing silhouette of a sports car)
* **Resize Mode**: `contain`
* **Image Width**: `200`

## Proposed Changes

### 1. Asset Placement
We will copy the generated PNG logo file into the application assets:
* **New File**: `assets/images/splash.png` (Source: Generated sleek line art logo)

### 2. Expo Configuration
We will update `app.json` to register the new splash screen image under the `expo-splash-screen` config plugin:
* **File to Modify**: [app.json](file:///d:/carSweeper/sweeper-clean-expoapp/app.json)
* **Configuration**:
  ```json
  [
    "expo-splash-screen",
    {
      "backgroundColor": "#0F1511",
      "image": "./assets/images/splash.png",
      "imageWidth": 200,
      "resizeMode": "contain"
    }
  ]
  ```

### 3. Native Prebuild and Compilation
* **Expo Prebuild**: Regenerate the Android native project folder (`/android`) with `npx expo prebuild --platform android`.
* **Gradle Build**: Compile a new Android Debug APK using Gradle Wrapper:
  ```powershell
  cd android
  .\gradlew.bat assembleDebug
  ```

## Verification Plan
1. **Asset Check**: Verify that `assets/images/splash.png` is written and readable.
2. **Config Check**: Verify that `app.json` is syntactically valid and has the correct splash screen configuration.
3. **Build Check**: Verify that `npx expo prebuild` finishes successfully.
4. **Compilation Output**: Verify that the build outputs the file `d:\carSweeper\sweeper-clean-expoapp\android\app\build\outputs\apk\debug\app-debug.apk`.
