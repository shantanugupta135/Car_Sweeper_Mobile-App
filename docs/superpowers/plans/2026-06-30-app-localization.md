# App Localization with i18next Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate `i18next` and `react-i18next` to implement scalable English and Hindi translation support with default role-based assignments (English for Owner, Hindi for Cleaner) and a toggle in Profile Settings.

**Architecture:** We will initialize `i18next` with dictionary resources, read/write selected language to `AsyncStorage`, handle auto-detection via `useEffect` in the root layout navigator, and integrate `useTranslation` on the Profile pages and Cleaner Home page.

**Tech Stack:** React Native, Expo, i18next, react-i18next.

## Global Constraints

- **Scalability**: All translations are defined in standard structured translation JSON/objects inside `services/i18n.ts`.
- **TDD/Verification**: Validate all stages using compilation and linting checks.

---

### Task 1: Install Dependencies and Set Up i18n Configuration

**Files:**
- Create: `services/i18n.ts`

- [ ] **Step 1: Install packages**
  Run: `npm install i18next react-i18next`
  Expected: Installation finishes successfully.

- [ ] **Step 2: Create services/i18n.ts**
  Create [services/i18n.ts](file:///d:/carSweeper/sweeper-clean-expoapp/services/i18n.ts) with `en` and `hi` dictionary resources, and import `AsyncStorage` to load/save selection:
  ```typescript
  import i18n from 'i18next';
  import { initReactI18next } from 'react-i18next';
  import AsyncStorage from '@react-native-async-storage/async-storage';

  export const LANGUAGE_KEY = 'user_language';

  const resources = {
    en: {
      translation: {
        profile: {
          title: 'Profile',
          subtitle: 'CarsGlow Partner',
          logout: 'Sign Out',
          languageLabel: 'App Language',
          todayActivity: "Today's Wash Activity",
          totalAssigned: 'Total Assigned',
          washed: 'Washed',
          pending: 'Pending',
        },
        cleanerTasks: {
          title: 'Morning Sweeps',
          subtitle: 'Active Tasks',
          statusDone: 'Completed',
          statusPending: 'Pending',
          societyLabel: 'Society',
          slotLabel: 'Slot',
          startWash: 'Start Wash',
          completeWash: 'Complete Wash',
        },
        ownerProfile: {
          title: 'Profile',
          logout: 'Log Out',
          languageLabel: 'Language Settings',
        }
      }
    },
    hi: {
      translation: {
        profile: {
          title: 'मेरी प्रोफाइल',
          subtitle: 'कार्सग्लो पार्टनर',
          logout: 'लॉग आउट',
          languageLabel: 'ऐप की भाषा',
          todayActivity: 'आज की धुलाई गतिविधि',
          totalAssigned: 'कुल कार्य',
          washed: 'धुला हुआ',
          pending: 'लंबित',
        },
        cleanerTasks: {
          title: 'सुबह की सफाई',
          subtitle: 'सक्रिय कार्य',
          statusDone: 'पूरा हुआ',
          statusPending: 'लंबित',
          societyLabel: 'सोसाइटी',
          slotLabel: 'स्लॉट',
          startWash: 'धुलाई शुरू करें',
          completeWash: 'धुलाई पूरी करें',
        },
        ownerProfile: {
          title: 'प्रोफ़ाइल',
          logout: 'लॉग आउट',
          languageLabel: 'भाषा सेटिंग्स',
        }
      }
    }
  };

  export const initI18n = async () => {
    const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
    await i18n
      .use(initReactI18next)
      .init({
        resources,
        lng: savedLang || 'en',
        fallbackLng: 'en',
        interpolation: {
          escapeValue: false
        }
      });
  };

  export default i18n;
  ```

- [ ] **Step 3: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 4: Commit**
  Run: `git add services/i18n.ts && git commit -m "feat: install i18next and add i18n configuration"`

---

### Task 2: Integrate Localization Initializer and Role-Based Defaults in App Layout

**Files:**
- Modify: [app/_layout.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/_layout.tsx)

- [ ] **Step 1: Initialize i18n and add role-based defaults watch**
  Open [app/_layout.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/_layout.tsx). Initialize i18n inside the root component, and add a `useEffect` inside `RootNavigator` to set Hindi defaults for cleaners and English for owners if no choice is stored.
  Modify [app/_layout.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/_layout.tsx):

```diff
  import React, { useEffect, useState } from 'react';
  import { useFonts } from 'expo-font';
  import { Stack } from 'expo-router';
  import * as SplashScreen from 'expo-splash-screen';
  import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
  import { Sora_400Regular, Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora';
  import { AuthProvider, useAuth } from '@/context/AuthContext';
  import { colors } from '@/constants/theme';
+ import { initI18n, LANGUAGE_KEY } from '@/services/i18n';
+ import AsyncStorage from '@react-native-async-storage/async-storage';
+ import i18n from '@/services/i18n';

  SplashScreen.preventAutoHideAsync();

  export default function RootLayout() {
    const [fontsLoaded] = useFonts({
      'Inter-Regular': Inter_400Regular,
      'Inter-Medium': Inter_500Medium,
      'Inter-SemiBold': Inter_600SemiBold,
      'Inter-Bold': Inter_700Bold,
      'Inter-ExtraBold': Inter_800ExtraBold,
      'Sora-Regular': Sora_400Regular,
      'Sora-SemiBold': Sora_600SemiBold,
      'Sora-Bold': Sora_700Bold,
    });

+   const [i18nInitialized, setI18nInitialized] = useState(false);

    useEffect(() => {
+     initI18n().then(() => setI18nInitialized(true));
+   }, []);

    useEffect(() => {
-     if (fontsLoaded) {
+     if (fontsLoaded && i18nInitialized) {
        SplashScreen.hideAsync();
      }
-   }, [fontsLoaded]);
+   }, [fontsLoaded, i18nInitialized]);

-   if (!fontsLoaded) return null;
+   if (!fontsLoaded || !i18nInitialized) return null;

    return (
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    );
  }

  function RootNavigator() {
    const { user, loading } = useAuth();

+   useEffect(() => {
+     const applyDefaultLanguage = async () => {
+       if (!user) return;
+       const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
+       if (!savedLang) {
+         const defaultLang = user.role === 'cleaner' ? 'hi' : 'en';
+         await AsyncStorage.setItem(LANGUAGE_KEY, defaultLang);
+         i18n.changeLanguage(defaultLang);
+       }
+     };
+     applyDefaultLanguage();
+   }, [user]);

    if (loading) return null;
```

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: initialize i18n and implement role-based default language watch"`

---

### Task 3: Implement Language Toggle in Profile Views

**Files:**
- Modify: [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx)
- Modify: [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx)

- [ ] **Step 1: Add language selector to owner profile**
  Open [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx). Import `useTranslation` and `LANGUAGE_KEY` / `AsyncStorage`. Use translation keys for headings and add buttons to toggle the language:
  Modify [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx):
  ```tsx
  // Around lines 44-50 inside confirmLogout:
  { text: 'Log Out', style: 'destructive', onPress: async () => { ... } }
  // Replace with localized title and buttons:
  ```
  *(We will write the complete replacement block during execution)*

- [ ] **Step 2: Add language selector to cleaner profile**
  Open [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx). Import `useTranslation` and render a Language selector card:
  *(We will write the complete replacement block during execution)*

- [ ] **Step 3: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 4: Commit**
  Run: `git commit -am "feat: add language toggle settings to owner and cleaner profile views"`

---

### Task 4: Add Basic Translation Mappings on Cleaner Tasks Screen

**Files:**
- Modify: [app/(cleaner-tabs)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/index.tsx)

- [ ] **Step 1: Update app/(cleaner-tabs)/index.tsx to use translated strings**
  Open [app/(cleaner-tabs)/index.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/index.tsx). Import `useTranslation` and replace heading titles and active status cards with localized labels.
  *(We will write the complete replacement block during execution)*

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: translate cleaner tasks list screen"`
