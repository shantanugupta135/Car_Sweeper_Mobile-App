import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, fonts, radius } from '@/constants/theme';
import type { WashPhotoSet } from '@/types/api';

export function PhotoComparePair({ photoSet }: { photoSet: WashPhotoSet }) {
  return (
    <View style={styles.row}>
      <View style={styles.col}>
        <Image
          source={{ uri: photoSet.beforeUrl }}
          style={styles.img}
          contentFit="cover"
          accessibilityLabel="Before cleaning photo"
        />
        <Text style={styles.caption}>Before</Text>
      </View>
      <View style={styles.col}>
        <Image
          source={{ uri: photoSet.afterUrl }}
          style={styles.img}
          contentFit="cover"
          accessibilityLabel="After cleaning photo"
        />
        <Text style={[styles.caption, styles.captionAfter]}>After</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  col: { flex: 1 },
  img: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: colors.border },
  caption: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  captionAfter: { color: colors.success },
});
