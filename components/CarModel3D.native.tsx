import React, { Suspense, useRef } from 'react';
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

function Car({ tint }: { tint?: string }) {
  const ref = useRef<THREE.Group>(null);
  const scene = useCarScene();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 1.2) * 0.06; // idle float
    ref.current.rotation.y = -0.4 + Math.sin(t * 0.4) * 0.15; // slow sway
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
  return (
    <Canvas
      style={{ width: '100%', height: size }}
      gl={{ alpha: true }}
      camera={{ position: [3.2, 1.4, 4.2], fov: 42 }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 6, 5]} intensity={1.1} />
      <pointLight position={[-4, 2, 2]} color="#22D3EE" intensity={50} />
      <Suspense fallback={null}>
        <Car tint={tint} />
      </Suspense>
    </Canvas>
  );
}
