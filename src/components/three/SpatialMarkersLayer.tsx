import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { SpatialMarker } from '../../types/atlas';

interface MarkerLabelSpriteProps {
  label: string;
  isSelected: boolean;
  isUserCreated?: boolean;
  onSelect?: () => void;
}

function MarkerLabelSprite({
  label,
  isSelected,
  isUserCreated,
  onSelect,
}: MarkerLabelSpriteProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 26;
    const padX = 20;
    const height = 52;
    let textWidth = 140;

    if (ctx) {
      ctx.font = `600 ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
      textWidth = Math.ceil(ctx.measureText(label).width);
    }

    const width = Math.max(120, textWidth + padX * 2);
    canvas.width = width;
    canvas.height = height;

    if (ctx) {
      ctx.clearRect(0, 0, width, height);

      // Background plate
      ctx.fillStyle = isSelected ? 'rgba(11, 14, 20, 0.96)' : 'rgba(11, 14, 20, 0.86)';
      ctx.strokeStyle = isSelected
        ? isUserCreated
          ? '#fbbf24'
          : '#38bdf8'
        : 'rgba(71, 85, 105, 0.85)';
      ctx.lineWidth = isSelected ? 3 : 2;

      const r = 6;
      ctx.beginPath();
      ctx.moveTo(r, 2);
      ctx.lineTo(width - r, 2);
      ctx.quadraticCurveTo(width - 2, 2, width - 2, r);
      ctx.lineTo(width - 2, height - r);
      ctx.quadraticCurveTo(width - 2, height - 2, width - r, height - 2);
      ctx.lineTo(r, height - 2);
      ctx.quadraticCurveTo(2, height - 2, 2, height - r);
      ctx.lineTo(2, r);
      ctx.quadraticCurveTo(2, 2, r, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Label text
      ctx.font = `600 ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.fillStyle = isSelected ? '#e0f2fe' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, width / 2, height / 2 + 1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: width / height };
  }, [label, isSelected, isUserCreated]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const spriteHeight = 0.85;
  const spriteWidth = spriteHeight * aspect;

  return (
    <sprite
      position={[0, 2.75, 0]}
      scale={[spriteWidth, spriteHeight, 1]}
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect();
        }
      }}
    >
      <spriteMaterial map={texture} transparent depthTest={true} depthWrite={false} />
    </sprite>
  );
}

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
              <MarkerLabelSprite
                label={marker.label}
                isSelected={isSelected}
                isUserCreated={marker.userCreated}
                onSelect={onSelectMarker ? () => onSelectMarker(marker.id) : undefined}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
