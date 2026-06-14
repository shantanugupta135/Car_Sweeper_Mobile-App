/* eslint-disable @typescript-eslint/no-require-imports, react/no-unknown-property */
// react-three-fiber uses non-DOM JSX props (object, position, intensity) and a
// require() for the bundled .glb asset; both are idiomatic and intentional here.
import React, { Suspense, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import { GestureDetector, Gesture, GestureHandlerRootView } from 'react-native-gesture-handler';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Asset } from 'expo-asset';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';

type CarModel3DProps = { size?: number; tint?: string };

function useCarScene(): THREE.Group | null {
  const [scene, setScene] = React.useState<THREE.Group | null>(null);
  React.useEffect(() => {
    let active = true;
    (async () => {
      const asset = Asset.fromModule(require('../assets/3d/car.glb'));
      await asset.downloadAsync();
      const loader = new GLTFLoader();
      loader.load(asset.localUri ?? asset.uri, (gltf) => {
        if (active) setScene(gltf.scene);
      });
    })();
    return () => {
      active = false;
    };
  }, []);
  return scene;
}

type DragState = { target: number; current: number };

function Car({
  tint,
  drag,
  reduceMotion,
}: {
  tint?: string;
  drag: React.MutableRefObject<DragState>;
  reduceMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const scene = useCarScene();

  useFrame((state) => {
    if (!ref.current) return;
    // ease drag offset toward target, then relax target back to center
    drag.current.current += (drag.current.target - drag.current.current) * 0.12;
    drag.current.target *= 0.92;

    if (reduceMotion) {
      ref.current.position.y = 0;
      ref.current.rotation.y = -0.4 + drag.current.current;
      return;
    }
    const t = state.clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 1.2) * 0.06; // idle float
    ref.current.rotation.y = -0.4 + Math.sin(t * 0.4) * 0.15 + drag.current.current; // sway + parallax
  });

  React.useEffect(() => {
    if (scene && tint) {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (mesh.isMesh && mat?.color) {
          mat.color.set(tint);
        }
      });
    }
  }, [scene, tint]);

  if (!scene) return null;
  return <primitive ref={ref} object={scene} scale={1.2} />;
}

export function CarModel3D({ size = 220, tint }: CarModel3DProps) {
  const drag = useRef<DragState>({ target: 0, current: 0 });
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  const pan = Gesture.Pan()
    .enabled(!reduceMotion)
    .onChange((e) => {
      // clamp parallax rotation to +/- 0.5 rad
      drag.current.target = Math.max(-0.5, Math.min(0.5, e.translationX / 200));
    })
    .runOnJS(true);

  return (
    <GestureHandlerRootView style={{ width: '100%', height: size }}>
      <GestureDetector gesture={pan}>
        <Canvas
          style={{ width: '100%', height: size }}
          gl={{ alpha: true }}
          camera={{ position: [3.2, 1.4, 4.2], fov: 42 }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 6, 5]} intensity={1.1} />
          <pointLight position={[-4, 2, 2]} color="#22D3EE" intensity={50} />
          <Suspense fallback={null}>
            <Car tint={tint} drag={drag} reduceMotion={reduceMotion} />
          </Suspense>
        </Canvas>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}
