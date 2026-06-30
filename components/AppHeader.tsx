import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, lightColors, fonts, radius } from '@/constants/theme';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  backable?: boolean;
  right?: React.ReactNode;
  theme?: 'dark' | 'light';
}

export function AppHeader({ title, subtitle, backable = true, right, theme = 'dark' }: AppHeaderProps) {
  const router = useRouter();
  const currentColors = theme === 'light' ? lightColors : colors;
  
  return (
    <View style={styles.row}>
      {backable && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.back,
            { backgroundColor: currentColors.card, borderColor: currentColors.border },
            pressed && styles.pressed
          ]}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={currentColors.text} />
        </Pressable>
      )}
      <View style={styles.titles}>
        <Text style={[styles.title, { color: currentColors.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: currentColors.textMuted }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 12 },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.8 },
  titles: { flex: 1 },
  title: { fontFamily: fonts.extraBold, fontSize: 22 },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, marginTop: 2 },
});
