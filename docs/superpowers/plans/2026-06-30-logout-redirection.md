# Explicit Redirection on Logout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ensure that both car owners and cleaners are explicitly redirected to the login screen upon logging out.

**Architecture:** We will modify the logout button press handlers on both Profile screens (`app/(tabs)/profile.tsx` and `app/(cleaner-tabs)/profile.tsx`) to trigger `router.replace('/(auth)/login')` immediately after resolving the `logout()` async method.

**Tech Stack:** React Native, Expo Router.

## Global Constraints

- **Consistency**: Keep the logout behavior uniform across both user roles.
- **Verification**: Ensure no TypeScript or ESLint warnings are introduced.

---

### Task 1: Add Redirection to Owner Profile Screen

**Files:**
- Modify: [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx)

- [ ] **Step 1: Update confirmLogout in profile.tsx**
  Open [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx) and find `confirmLogout` (around lines 44-49). Change it to make the handler async, and call `await logout()` followed by `router.replace('/(auth)/login')`:
  ```typescript
    const confirmLogout = () => {
      Alert.alert('Log out?', 'You can log back in any time.', [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Log Out', 
          style: 'destructive', 
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          } 
        },
      ]);
    };
  ```

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: add explicit redirection on owner logout"`

---

### Task 2: Add Redirection to Cleaner Profile Screen

**Files:**
- Modify: [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx)

- [ ] **Step 1: Import router and update handleLogout**
  Open [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx). Import `router` from `expo-router` on line 3:
  ```typescript
  import { useFocusEffect, router } from 'expo-router';
  ```
  And update the `handleLogout` handler (around line 42) to call `router.replace('/(auth)/login')`:
  ```typescript
    const handleLogout = async () => {
      setSubmitting(true);
      await logout();
      router.replace('/(auth)/login');
      setSubmitting(false);
    };
  ```

- [ ] **Step 2: Run typecheck to verify compiling**
  Run: `npx tsc --noEmit`
  Expected: Success.

- [ ] **Step 3: Commit**
  Run: `git commit -am "feat: add explicit redirection on cleaner logout"`
