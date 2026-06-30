# Design Spec: Explicit Redirection on Logout

We will implement explicit route replacement to the login screen upon session destruction (logout). This ensures that Expo Router cleanly navigates away from unmounting authenticated stacks, resolving the issue where logging out leaves the user on a stuck screen.

## Proposed Changes

### 1. Car Owner Profile Screen
* **File:** [app/(tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28tabs%29/profile.tsx)
* **Change:** Update the `confirmLogout` handler to make it async, wait for `logout()` to complete, and trigger `router.replace('/(auth)/login')`.

### 2. Cleaner Profile Screen
* **File:** [app/(cleaner-tabs)/profile.tsx](file:///d:/carSweeper/sweeper-clean-expoapp/app/%28cleaner-tabs%29/profile.tsx)
* **Change:** Import `router` from `expo-router`. Update the `handleLogout` handler to call `await logout()` followed by `router.replace('/(auth)/login')`.

## Verification Plan

* **Visual/Interactive Verification**: 
  * Run the app via `npx expo start`.
  * Log in as an Owner, navigate to Profile, and click **Log Out**. Verify that you are immediately redirected to the login screen.
  * Log in as a Cleaner, navigate to Profile, and click **Sign Out**. Verify that you are immediately redirected to the login screen.
