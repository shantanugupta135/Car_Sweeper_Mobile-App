import React from 'react';
import { CarSilhouette } from '@/components/CarSilhouette';

type CarModel3DProps = { size?: number; tint?: string };

// Web has no expo-gl / three runtime here; render the SVG car instead.
// This file is resolved by Metro on web, keeping three/@react-three out of the web bundle.
export function CarModel3D({ size = 220 }: CarModel3DProps) {
  return <CarSilhouette height={size} />;
}
