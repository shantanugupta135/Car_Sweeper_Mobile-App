import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Circle, Ellipse, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '@/constants/theme';

export function CarSilhouette({ height = 220 }: { height?: number }) {
  return (
    <View style={{ width: '100%', height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={252} height={120} viewBox="0 0 252 120">
        <Defs>
          <LinearGradient id="body" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3a4654" />
            <Stop offset="0.5" stopColor="#1c232c" />
            <Stop offset="1" stopColor="#0d1116" />
          </LinearGradient>
          <LinearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#9fe9f5" />
            <Stop offset="1" stopColor="#1b3a44" />
          </LinearGradient>
        </Defs>
        <Ellipse cx="126" cy="100" rx="110" ry="9" fill={colors.primary} opacity={0.18} />
        <Path
          d="M14 78 C18 60 40 56 60 54 C78 40 104 30 134 31 C168 32 188 44 206 56 C224 58 238 64 240 78 C241 86 236 90 228 90 L24 90 C16 90 12 86 14 78 Z"
          fill="url(#body)" stroke={colors.primary} strokeWidth={1.3}
        />
        <Path d="M78 49 C96 38 116 34 134 35 C158 36 174 45 188 55 L80 55 C76 53 76 51 78 49 Z" fill="url(#glass)" opacity={0.9} />
        <Circle cx="76" cy="90" r="17" fill="#05070a" stroke="#2a323c" strokeWidth={2} />
        <Circle cx="76" cy="90" r="7" fill="none" stroke={colors.primary} strokeWidth={2} />
        <Circle cx="190" cy="90" r="17" fill="#05070a" stroke="#2a323c" strokeWidth={2} />
        <Circle cx="190" cy="90" r="7" fill="none" stroke={colors.primary} strokeWidth={2} />
      </Svg>
    </View>
  );
}
