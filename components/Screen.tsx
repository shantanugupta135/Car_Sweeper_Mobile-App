import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** extra bottom padding so content clears the floating tab bar */
  tabBarClearance?: boolean;
}

export function Screen({ children, scroll = true, padded = true, tabBarClearance = false }: ScreenProps) {
  const padding = { paddingHorizontal: padded ? 20 : 0, paddingBottom: tabBarClearance ? 120 : 32 };
  return (
    <View style={styles.root}>
      {/* cinematic green glow at top */}
      <LinearGradient
        colors={['rgba(126,211,127,0.10)', 'rgba(126,211,127,0)']}
        style={styles.glow}
        pointerEvents="none"
      />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={padding}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, padding]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
});
