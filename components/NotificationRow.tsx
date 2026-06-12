import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, toneColors, type Tone } from '@/constants/theme';
import { Card } from '@/components/Card';
import type { AppNotification, NotificationType } from '@/types/api';

const typeMeta: Record<NotificationType, { icon: keyof typeof MaterialCommunityIcons.glyphMap; tone: Tone }> = {
  arrival: { icon: 'map-marker-check-outline', tone: 'accent' },
  completed: { icon: 'check-circle-outline', tone: 'success' },
  photos: { icon: 'image-multiple-outline', tone: 'primary' },
  billing: { icon: 'currency-inr', tone: 'warning' },
  general: { icon: 'bell-outline', tone: 'neutral' },
};

export function NotificationRow({ notification, onPress }: { notification: AppNotification; onPress: () => void }) {
  const meta = typeMeta[notification.type];
  const { fg, bg } = toneColors[meta.tone];
  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={notification.title}>
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <MaterialCommunityIcons name={meta.icon} size={20} color={fg} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, !notification.read && styles.unreadTitle]}>{notification.title}</Text>
        <Text style={styles.text} numberOfLines={2}>
          {notification.body}
        </Text>
      </View>
      {!notification.read && <View style={styles.dot} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  title: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  unreadTitle: { fontFamily: fonts.bold },
  text: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
