import React from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { SpatialMarker } from '../../types/atlas';

interface SpatialMarkersLayerProps {
  markers: SpatialMarker[];
  selectedMarkerId: string | null;
  onSelectMarker?: (id: string) => void;
  showLabels?: boolean;
}

export function SpatialMarkersLayer({
  markers,
  selectedMarkerId,
  onSelectMarker,
  showLabels = true,
}: SpatialMarkersLayerProps) {
  return (
    <group>
      {markers.map((marker) => {
        const isSelected = marker.id === selectedMarkerId;
        const accentColor = marker.userCreated
          ? '#fbbf24'
          : marker.category === 'Landing Pad'
            ? '#38bdf8'
            : '#22d3ee';

        return (
          <group
            key={marker.id}
            position={[marker.position.x, marker.position.y, marker.position.z]}
            onClick={(e) => {
              if (onSelectMarker) {
                e.stopPropagation();
                onSelectMarker(marker.id);
              }
            }}
          >
            {/* Base anchor ring */}
            <mesh position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[isSelected ? 0.55 : 0.35, isSelected ? 0.72 : 0.46, 24]} />
              <meshBasicMaterial
                color={accentColor}
                transparent
                opacity={isSelected ? 0.9 : 0.5}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Vertical survey stem */}
            <mesh position={[0, 0.75, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 1.8, 8]} />
              <meshStandardMaterial color={accentColor} roughness={0.35} metalness={0.6} />
            </mesh>

            {/* Beacon diamond head */}
            <mesh position={[0, 1.85, 0]}>
              <octahedronGeometry args={[isSelected ? 0.32 : 0.22, 0]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isSelected ? 1.1 : 0.45}
                roughness={0.2}
                metalness={0.5}
              />
            </mesh>

            {showLabels && (
              <Html
                position={[0, 2.45, 0]}
                center
                distanceFactor={26}
                style={{ pointerEvents: onSelectMarker ? 'auto' : 'none' }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMarker?.(marker.id);
                  }}
                  className={`px-2 py-0.5 text-[10px] font-mono whitespace-nowrap rounded border transition-colors ${
                    isSelected
                      ? 'bg-[#0B0E14]/95 border-sky-400 text-sky-200'
                      : 'bg-[#0B0E14]/85 border-slate-700 text-slate-300 hover:border-sky-500/70'
                  }`}
                >
                  {marker.label}
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
