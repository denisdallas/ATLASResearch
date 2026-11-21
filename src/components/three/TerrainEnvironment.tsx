import React, { useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getTerrainHeight,
  LAUNCH_PAD_RADIUS,
  TERRAIN_SEGMENTS,
  TERRAIN_SIZE,
} from '../../simulation/terrainMath';
import type { Vector3Tuple } from '../../types/atlas';

interface TerrainEnvironmentProps {
  boundaryRadius: number;
  placeMarkerMode?: boolean;
  onTerrainClick?: (point: Vector3Tuple) => void;
}

const ROCK_SEEDS = [
  { x: -16, z: -32, s: 1.4, ry: 0.5 },
  { x: -12, z: -36, s: 1.9, ry: 1.2 },
  { x: -22, z: -28, s: 1.1, ry: 2.1 },
  { x: 24, z: -26, s: 1.6, ry: 0.9 },
  { x: 30, z: -22, s: 1.2, ry: 2.7 },
  { x: -34, z: 12, s: 1.8, ry: 0.4 },
  { x: -38, z: 6, s: 1.2, ry: 1.9 },
  { x: 18, z: 34, s: 1.5, ry: 2.4 },
  { x: -24, z: 32, s: 1.3, ry: 0.7 },
  { x: 42, z: 8, s: 1.7, ry: 1.5 },
  { x: 40, z: -8, s: 1.1, ry: 2.9 },
  { x: -8, z: 42, s: 1.4, ry: 0.2 },
];

export function TerrainEnvironment({
  boundaryRadius,
  placeMarkerMode = false,
  onTerrainClick,
}: TerrainEnvironmentProps) {
  const rockMeshRef = useRef<THREE.InstancedMesh>(null);

  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(
      TERRAIN_SIZE,
      TERRAIN_SIZE,
      TERRAIN_SEGMENTS,
      TERRAIN_SEGMENTS
    );
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const lowColor = new THREE.Color('#0f1622');
    const midColor = new THREE.Color('#182334');
    const highColor = new THREE.Color('#27384f');
    const tempColor = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = getTerrainHeight(x, z);
      posAttr.setY(i, y);

      const t = THREE.MathUtils.clamp((y + 4) / 11, 0, 1);
      if (t < 0.5) {
        tempColor.copy(lowColor).lerp(midColor, t * 2);
      } else {
        tempColor.copy(midColor).lerp(highColor, (t - 0.5) * 2);
      }
      colors[i * 3] = tempColor.r;
      colors[i * 3 + 1] = tempColor.g;
      colors[i * 3 + 2] = tempColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    const mesh = rockMeshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    ROCK_SEEDS.forEach((seed, idx) => {
      const y = getTerrainHeight(seed.x, seed.z);
      dummy.position.set(seed.x, y + seed.s * 0.35, seed.z);
      dummy.rotation.set(seed.ry * 0.2, seed.ry, seed.ry * 0.15);
      dummy.scale.set(seed.s * 1.25, seed.s * 0.78, seed.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      const shade = 0.85 + (idx % 4) * 0.08;
      color.setRGB(0.18 * shade, 0.24 * shade, 0.33 * shade);
      mesh.setColorAt(idx, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
    };
  }, [terrainGeometry]);

  const handlePointerClick = (e: ThreeEvent<MouseEvent>) => {
    if (!placeMarkerMode || !onTerrainClick) return;
    e.stopPropagation();
    const pt = e.point;
    onTerrainClick({
      x: Number(pt.x.toFixed(2)),
      y: Number((pt.y + 0.3).toFixed(2)),
      z: Number(pt.z.toFixed(2)),
    });
  };

  return (
    <group>
      {/* Procedural Elevation Terrain */}
      <mesh
        geometry={terrainGeometry}
        receiveShadow
        onClick={handlePointerClick}
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.88}
          metalness={0.08}
          flatShading={false}
        />
      </mesh>

      {/* Subtle Spatial Reference Grid slightly elevated to avoid Z-fighting */}
      <gridHelper args={[140, 28, '#1e3a5f', '#152236']} position={[0, 0.06, 0]} />

      {/* Central Survey Launch Pad Alpha */}
      <group position={[0, getTerrainHeight(0, 0) + 0.04, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[LAUNCH_PAD_RADIUS, LAUNCH_PAD_RADIUS + 0.3, 0.08, 32]} />
          <meshStandardMaterial color="#1b2638" roughness={0.72} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.9, 3.05, 48]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} />
        </mesh>
        {/* Calibrated H-Pad Crosshair */}
        <mesh position={[-0.7, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, 1.5]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.6} />
        </mesh>
        <mesh position={[0.7, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, 1.5]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.6} />
        </mesh>
        <mesh position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.4, 0.16]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.6} />
        </mesh>
      </group>

      {/* Operational Boundary Ring */}
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[boundaryRadius - 0.18, boundaryRadius, 96]} />
        <meshBasicMaterial color="#0284c7" transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>

      {/* Cardinal Reference Pylons at Boundary */}
      {[
        { x: 0, z: -boundaryRadius, color: '#38bdf8' }, // North (-Z)
        { x: boundaryRadius, z: 0, color: '#475569' }, // East (+X)
        { x: 0, z: boundaryRadius, color: '#475569' }, // South (+Z)
        { x: -boundaryRadius, z: 0, color: '#475569' }, // West (-X)
      ].map((p, idx) => {
        const y = getTerrainHeight(p.x, p.z);
        return (
          <mesh key={idx} position={[p.x, y + 1.4, p.z]} castShadow>
            <cylinderGeometry args={[0.12, 0.18, 2.8, 8]} />
            <meshStandardMaterial
              color={p.color}
              emissive={idx === 0 ? '#0284c7' : '#000000'}
              emissiveIntensity={idx === 0 ? 0.8 : 0}
              roughness={0.4}
              metalness={0.6}
            />
          </mesh>
        );
      })}

      {/* Geological Outcrops (InstancedMesh) */}
      <instancedMesh
        ref={rockMeshRef}
        args={[undefined, undefined, ROCK_SEEDS.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.85} metalness={0.12} flatShading />
      </instancedMesh>
    </group>
  );
}
