import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from '../../simulation/terrainMath';

interface QuadcopterModelProps {
  positionRef?: React.MutableRefObject<{
    position: { x: number; y: number; z: number };
    headingDeg: number;
    pitchRad: number;
    rollRad: number;
    rotorSpeed: number;
  }>;
  staticPosition?: [number, number, number];
  staticHeadingDeg?: number;
  showGroundDropLine?: boolean;
  showSensorFrustum?: boolean;
  idleSpin?: boolean;
}

const ARM_ANGLES = [
  Math.PI * 0.25, // Front-Right
  Math.PI * 0.75, // Rear-Right
  -Math.PI * 0.75, // Rear-Left
  -Math.PI * 0.25, // Front-Left
];

export function QuadcopterModel({
  positionRef,
  staticPosition = [0, 0.42, 0],
  staticHeadingDeg = 0,
  showGroundDropLine = true,
  showSensorFrustum = false,
  idleSpin = false,
}: QuadcopterModelProps) {
  const droneGroupRef = useRef<THREE.Group>(null);
  const rotorRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  const groundReticleRef = useRef<THREE.Group>(null);
  const dropLineRef = useRef<THREE.Mesh>(null);

  const materials = useMemo(() => {
    return {
      chassis: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.42,
        metalness: 0.58,
      }),
      canopy: new THREE.MeshPhysicalMaterial({
        color: '#0f172a',
        roughness: 0.22,
        metalness: 0.7,
        clearcoat: 0.65,
        clearcoatRoughness: 0.2,
      }),
      arm: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.55,
        metalness: 0.4,
      }),
      motor: new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.28,
        metalness: 0.85,
      }),
      blade: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.35,
        metalness: 0.25,
      }),
      skid: new THREE.MeshStandardMaterial({
        color: '#18202c',
        roughness: 0.65,
        metalness: 0.3,
      }),
      gimbalLens: new THREE.MeshPhysicalMaterial({
        color: '#0284c7',
        roughness: 0.1,
        metalness: 0.9,
        clearcoat: 1.0,
      }),
      frontNav: new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
      rearNav: new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const group = droneGroupRef.current;
    if (!group) return;

    const src = positionRef?.current;
    const x = src ? src.position.x : staticPosition[0];
    const y = src ? src.position.y : staticPosition[1];
    const z = src ? src.position.z : staticPosition[2];
    const headingDeg = src ? src.headingDeg : staticHeadingDeg;
    const pitch = src ? src.pitchRad : 0;
    const roll = src ? src.rollRad : 0;
    const rotorSpeed = src ? src.rotorSpeed : idleSpin ? 14 : 0;

    group.position.set(x, y, z);
    group.rotation.order = 'YXZ';
    group.rotation.y = -(headingDeg * Math.PI) / 180;
    group.rotation.x = pitch;
    group.rotation.z = roll;

    // Spin each rotor in alternating directions
    for (let i = 0; i < 4; i++) {
      const rotor = rotorRefs.current[i];
      if (rotor) {
        const dir = i % 2 === 0 ? 1 : -1;
        rotor.rotation.y += dir * rotorSpeed * dt;
      }
    }

    // Update ground projection reticle & vertical altitude line
    if (showGroundDropLine) {
      const groundY = getTerrainHeight(x, z);
      const heightAbove = Math.max(0.05, y - groundY);
      if (groundReticleRef.current) {
        groundReticleRef.current.position.set(x, groundY + 0.04, z);
      }
      if (dropLineRef.current) {
        dropLineRef.current.position.set(x, groundY + heightAbove * 0.5, z);
        dropLineRef.current.scale.set(1, heightAbove, 1);
        dropLineRef.current.visible = heightAbove > 0.55;
      }
    }
  });

  const armLength = 0.82;

  return (
    <group>
      <group ref={droneGroupRef} name="atlas-quadcopter">
        {/* 1. Central lower fuselage plate */}
        <mesh material={materials.chassis} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.14, 0.78]} />
        </mesh>

        {/* 2. Top sculpted avionics canopy */}
        <mesh position={[0, 0.12, -0.02]} material={materials.canopy} castShadow>
          <boxGeometry args={[0.42, 0.12, 0.58]} />
        </mesh>

        {/* 3. Forward nose sensor bar & orientation LED */}
        <mesh position={[0, 0.06, -0.41]} material={materials.frontNav}>
          <boxGeometry args={[0.24, 0.035, 0.03]} />
        </mesh>

        {/* 4. Rear battery pack & tail nav indicator */}
        <mesh position={[0, 0.05, 0.36]} material={materials.chassis} castShadow>
          <boxGeometry args={[0.32, 0.12, 0.16]} />
        </mesh>
        <mesh position={[0, 0.06, 0.445]} material={materials.rearNav}>
          <boxGeometry args={[0.16, 0.03, 0.02]} />
        </mesh>

        {/* 5. Under-slung LiDAR / Optical Gimbal Pod */}
        <group position={[0, -0.14, -0.2]}>
          <mesh material={materials.chassis} castShadow>
            <cylinderGeometry args={[0.11, 0.09, 0.14, 16]} />
          </mesh>
          <mesh position={[0, -0.03, -0.09]} rotation={[Math.PI / 2, 0, 0]} material={materials.gimbalLens}>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 16]} />
          </mesh>
        </group>

        {/* 6. Dual carbon-fiber landing skids */}
        {[-0.28, 0.28].map((sideX) => (
          <group key={sideX} position={[sideX, -0.26, 0]}>
            {/* Horizontal runner */}
            <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.skid} castShadow>
              <cylinderGeometry args={[0.022, 0.022, 0.92, 10]} />
            </mesh>
            {/* Front & rear struts */}
            <mesh position={[0, 0.13, -0.22]} rotation={[0, 0, sideX > 0 ? 0.25 : -0.25]} material={materials.skid}>
              <cylinderGeometry args={[0.018, 0.018, 0.28, 8]} />
            </mesh>
            <mesh position={[0, 0.13, 0.22]} rotation={[0, 0, sideX > 0 ? 0.25 : -0.25]} material={materials.skid}>
              <cylinderGeometry args={[0.018, 0.018, 0.28, 8]} />
            </mesh>
          </group>
        ))}

        {/* 7. Four diagonal rotor arms, motor housings, nav LEDs, and spinning propellers */}
        {ARM_ANGLES.map((angle, idx) => {
          const tipX = Math.sin(angle) * armLength;
          const tipZ = -Math.cos(angle) * armLength;
          const isFront = idx === 0 || idx === 3;

          return (
            <group key={idx}>
              {/* Diagonal arm */}
              <mesh
                position={[tipX * 0.5, 0.02, tipZ * 0.5]}
                rotation={[0, -angle, 0]}
                material={materials.arm}
                castShadow
              >
                <boxGeometry args={[0.07, 0.05, armLength]} />
              </mesh>

              {/* Motor assembly at tip */}
              <group position={[tipX, 0.07, tipZ]}>
                <mesh material={materials.motor} castShadow>
                  <cylinderGeometry args={[0.085, 0.09, 0.11, 16]} />
                </mesh>

                {/* Arm tip navigation beacon */}
                <mesh
                  position={[0, -0.055, 0]}
                  material={isFront ? materials.frontNav : materials.rearNav}
                >
                  <sphereGeometry args={[0.028, 10, 10]} />
                </mesh>

                {/* Protective rotor guard arc */}
                <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.skid}>
                  <torusGeometry args={[0.36, 0.012, 8, 28]} />
                </mesh>

                {/* Spinning twin-blade propeller */}
                <group
                  position={[0, 0.075, 0]}
                  ref={(el) => {
                    rotorRefs.current[idx] = el;
                  }}
                >
                  <mesh material={materials.motor}>
                    <cylinderGeometry args={[0.025, 0.03, 0.04, 10]} />
                  </mesh>
                  <mesh material={materials.blade} castShadow>
                    <boxGeometry args={[0.64, 0.008, 0.055]} />
                  </mesh>
                  <mesh rotation={[0, Math.PI / 2, 0]} material={materials.blade}>
                    <boxGeometry args={[0.24, 0.006, 0.035]} />
                  </mesh>
                </group>
              </group>
            </group>
          );
        })}

        {/* Optional downward LiDAR / optical sensor frustum */}
        {showSensorFrustum && (
          <mesh position={[0, -2.1, 0]}>
            <coneGeometry args={[1.65, 4.0, 24, 1, true]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Ground projection targeting reticle + vertical altitude drop line */}
      {showGroundDropLine && (
        <>
          <group ref={groundReticleRef}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.42, 0.5, 24]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} side={THREE.DoubleSide} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.12, 0.16, 16]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} side={THREE.DoubleSide} />
            </mesh>
          </group>
          <mesh ref={dropLineRef}>
            <cylinderGeometry args={[0.015, 0.015, 1, 6]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.32} />
          </mesh>
        </>
      )}
    </group>
  );
}
