"use client";

import * as React from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Center } from "@react-three/drei";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { LOGO_SVG_STRING } from "@/components/logo";

function LogoMesh() {
  const group = React.useRef<THREE.Group>(null);
  const { paths } = useLoader(SVGLoader, `data:image/svg+xml;utf8,${encodeURIComponent(LOGO_SVG_STRING)}`);

  const shapes = React.useMemo(() => {
    const items: { shape: THREE.Shape; color: string }[] = [];
    for (const p of paths) {
      const style = (p.userData?.style ?? {}) as { fill?: string };
      const color = style.fill || "#FFA400";
      const shapePaths = SVGLoader.createShapes(p as any);
      for (const shape of shapePaths) items.push({ shape, color });
    }
    return items;
  }, [paths]);

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.8;
    }
  });

  return (
    <group ref={group} rotation={[0.15, 0, 0]}>
      <Center>
        <group scale={[0.045, -0.045, 0.045]}>
          {shapes.map((item, i) => (
            <mesh key={i} castShadow receiveShadow>
              <extrudeGeometry
                args={[
                  item.shape,
                  { depth: 8, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 0.8, bevelSegments: 2 },
                ]}
              />
              <meshStandardMaterial color={item.color} metalness={0.25} roughness={0.35} />
            </mesh>
          ))}
        </group>
      </Center>
    </group>
  );
}

export function Logo3D({ className, size = 220 }: { className?: string; size?: number }) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      <Canvas camera={{ position: [0, 0, 8], fov: 35 }} dpr={[1, 2]}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 5]} intensity={1.4} color="#ffffff" />
        <directionalLight position={[-4, -2, 3]} intensity={0.6} color="#f9b233" />
        <React.Suspense fallback={null}>
          <LogoMesh />
        </React.Suspense>
      </Canvas>
    </div>
  );
}
