import React from 'react';
import { View } from 'react-native';
import { CarModel3D } from '@/components/CarModel3D';

type CarHeroProps = { size?: number; tint?: string };

// CarModel3D resolves to:
//   - CarModel3D.native.tsx (real-time three.js render) on iOS/Android
//   - CarModel3D.web.tsx (SVG silhouette) on web
// so three/@react-three/fiber never enters the web bundle.
export function CarHero({ size = 220, tint }: CarHeroProps) {
  return (
    <View style={{ width: '100%', height: size }}>
      <CarModel3D size={size} tint={tint} />
    </View>
  );
}
