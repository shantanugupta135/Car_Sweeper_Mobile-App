# Cleaner Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the cleaner flow with dedicated tabs, a tasks list grouped by society, and a job execution screen with a checklist and photo capture.

**Architecture:** Use Expo Router for navigation, segmenting cleaner tabs from owner tabs. Build a unified tasks list and a detailed job checklist screen. Leverage `expo-image-picker` for capturing mandatory before/after photos.

**Tech Stack:** React Native, Expo Router, TypeScript.

## Global Constraints

- Must work on iOS and Android.
- Role-based routing: cleaners only see `(cleaner-tabs)`.

---

### Task 1: Scaffolding and Routing

**Files:**
- Modify: `app/index.tsx`
- Create: `app/(cleaner-tabs)/_layout.tsx`
- Create: `app/(cleaner-tabs)/index.tsx`
- Create: `app/(cleaner-tabs)/history.tsx`
- Create: `app/(cleaner-tabs)/profile.tsx`

**Interfaces:**
- Consumes: `useAuth` to get the user's role.
- Produces: A new routing path `/ (cleaner-tabs)` accessible only to cleaners.

- [ ] **Step 1: Write the failing tests or scaffolding for cleaner tabs layout**

```tsx
// app/(cleaner-tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import React from 'react';

export default function CleanerTabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Tasks' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
```

- [ ] **Step 2: Create placeholder screens for tabs**

```tsx
// app/(cleaner-tabs)/index.tsx
import { Text, View } from 'react-native';
export default function Tasks() { return <View><Text>Tasks</Text></View>; }

// app/(cleaner-tabs)/history.tsx
import { Text, View } from 'react-native';
export default function History() { return <View><Text>History</Text></View>; }

// app/(cleaner-tabs)/profile.tsx
import { Text, View } from 'react-native';
export default function Profile() { return <View><Text>Profile</Text></View>; }
```

- [ ] **Step 3: Modify index.tsx to route based on role**

```tsx
// app/index.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

const ONBOARDED_KEY = 'carsglow_onboarded';

export default function Index() {
  const { user } = useAuth();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDED_KEY).then((v) => setOnboarded(v === '1'));
  }, []);

  if (onboarded === null) return null;
  if (user) {
    if (user.role === 'cleaner') {
      return <Redirect href="/(cleaner-tabs)" />;
    }
    return <Redirect href="/(tabs)" />;
  }
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <Redirect href="/(auth)/login" />;
}
```

- [ ] **Step 4: Commit changes**

```bash
git add app/index.tsx app/\(cleaner-tabs\)/
git commit -m "feat: scaffold cleaner tabs and routing"
```

---

### Task 2: Tasks Screen (Home)

**Files:**
- Modify: `app/(cleaner-tabs)/index.tsx`

**Interfaces:**
- Consumes: CleaningJob list (mocked or from an API hook)
- Produces: A SectionList grouped by `societyName` showing vehicle details.

- [ ] **Step 1: Implement the UI with dummy data grouping**

```tsx
// app/(cleaner-tabs)/index.tsx
import { SectionList, Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';

const DATA = [
  {
    title: 'Sunnyville Society',
    data: [{ id: 'job1', vehicleName: 'Honda Civic', slot: 'A-12', plate: 'KA01AB1234' }]
  }
];

export default function Tasks() {
  return (
    <Screen>
      <AppHeader title="Today's Tasks" />
      <SectionList
        sections={DATA}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.header}>{title}</Text>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => router.push(`/job/${item.id}`)}>
            <Text style={styles.model}>{item.vehicleName}</Text>
            <Text>{item.plate} • Slot {item.slot}</Text>
          </TouchableOpacity>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { fontSize: 18, fontWeight: 'bold', marginVertical: 8, paddingHorizontal: 16 },
  card: { padding: 16, marginHorizontal: 16, marginBottom: 8, backgroundColor: '#fff', borderRadius: 8, elevation: 2 },
  model: { fontSize: 16, fontWeight: '600' }
});
```

- [ ] **Step 2: Commit**

```bash
git add app/\(cleaner-tabs\)/index.tsx
git commit -m "feat: build tasks list screen"
```

---

### Task 3: Job Checklist and Photo Capture UI

**Files:**
- Create: `app/job/[id].tsx`

**Interfaces:**
- Consumes: The `id` from local search params.
- Produces: A checklist and photo capture view where "Complete Wash" button unlocks.

- [ ] **Step 1: Create the basic job detail screen**

```tsx
// app/job/[id].tsx
import { useLocalSearchParams, router } from 'expo-router';
import React, { useState } from 'react';
import { View, Text, Button, Switch, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import * as ImagePicker from 'expo-image-picker';

const STEPS = [
  { id: 'ext', label: 'Exterior Wash' },
  { id: 'int', label: 'Interior Vacuum' }
];

export default function JobDetail() {
  const { id } = useLocalSearchParams();
  const [stepsDone, setStepsDone] = useState<Record<string, boolean>>({});
  const [beforeUri, setBeforeUri] = useState<string | null>(null);
  const [afterUri, setAfterUri] = useState<string | null>(null);

  const toggleStep = (stepId: string) => setStepsDone(prev => ({ ...prev, [stepId]: !prev[stepId] }));
  
  const allStepsDone = STEPS.every(s => stepsDone[s.id]);
  const canComplete = allStepsDone && beforeUri && afterUri;

  const pickImage = async (setImage: (uri: string) => void) => {
    let result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  return (
    <Screen>
      <AppHeader title="Wash Detail" showBack />
      <View style={styles.container}>
        
        <Text style={styles.sectionTitle}>Checklist</Text>
        {STEPS.map(step => (
          <View key={step.id} style={styles.stepRow}>
            <Text>{step.label}</Text>
            <Switch value={!!stepsDone[step.id]} onValueChange={() => toggleStep(step.id)} />
          </View>
        ))}

        <Text style={styles.sectionTitle}>Photos</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity onPress={() => pickImage(setBeforeUri)} style={styles.photoBox}>
            {beforeUri ? <Image source={{ uri: beforeUri }} style={styles.img} /> : <Text>Before</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickImage(setAfterUri)} style={styles.photoBox}>
            {afterUri ? <Image source={{ uri: afterUri }} style={styles.img} /> : <Text>After</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Button title="Complete Wash" disabled={!canComplete} onPress={() => {
            // submit logic
            router.back();
          }} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 12 },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
  photoRow: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 16 },
  photoBox: { width: 120, height: 120, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  img: { width: '100%', height: '100%', borderRadius: 8 },
  footer: { marginTop: 'auto', marginBottom: 20 }
});
```

- [ ] **Step 2: Commit**

```bash
git add app/job/[id].tsx
git commit -m "feat: add job checklist and photo capture screen"
```
