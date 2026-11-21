import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Crosshair, Eye, EyeOff, MapPin, Navigation, Plus, Trash2 } from 'lucide-react';
import { useAtlas } from '../state/AtlasContext';
import { AtlasSection, type Vector3Tuple } from '../types/atlas';
import { EXPLORER_PRESETS, getTerrainSlopeDeg } from '../simulation/terrainMath';
import { AtlasCanvas } from '../components/three/AtlasCanvas';
import { TerrainEnvironment } from '../components/three/TerrainEnvironment';
import { QuadcopterModel } from '../components/three/QuadcopterModel';
import { SpatialMarkersLayer } from '../components/three/SpatialMarkersLayer';

interface CameraTransitionGoal {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

function ExplorerCameraRig({
  controlsRef,
  transitionGoal,
  onTransitionComplete,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  transitionGoal: CameraTransitionGoal | null;
  onTransitionComplete: () => void;
}) {
  const { camera } = useThree();

  useEffect(() => {
    const orbit = controlsRef.current;
    if (!orbit) return;
    const cancel = () => onTransitionComplete();
    orbit.addEventListener('start', cancel);
    return () => {
      orbit.removeEventListener('start', cancel);
    };
  }, [controlsRef, onTransitionComplete]);

  useFrame((_, rawDelta) => {
    const orbit = controlsRef.current;
    if (!orbit || !transitionGoal) return;

    const dt = Math.min(rawDelta, 0.05);
    const alpha = 1 - Math.exp(-5.5 * dt);

    camera.position.lerp(transitionGoal.position, alpha);
    orbit.target.lerp(transitionGoal.target, alpha);
    orbit.update();

    if (
      camera.position.distanceTo(transitionGoal.position) < 0.12 &&
      orbit.target.distanceTo(transitionGoal.target) < 0.12
    ) {
      camera.position.copy(transitionGoal.position);
      orbit.target.copy(transitionGoal.target);
      orbit.update();
      onTransitionComplete();
    }
  });

  return null;
}

export function Explorer3DView() {
  const {
    droneStateRef,
    config,
    markers,
    selectedMarkerId,
    setSelectedMarkerId,
    addCustomMarker,
    removeMarker,
    setActiveSection,
  } = useAtlas();

  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const [transitionGoal, setTransitionGoal] = useState<CameraTransitionGoal | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showSensorFrustum, setShowSensorFrustum] = useState(true);
  const [placeMarkerMode, setPlaceMarkerMode] = useState(false);

  const selectedMarker = markers.find((m) => m.id === selectedMarkerId) ?? null;

  const focusCameraOn = (pos: Vector3Tuple, target: Vector3Tuple) => {
    setTransitionGoal({
      position: new THREE.Vector3(pos.x, pos.y, pos.z),
      target: new THREE.Vector3(target.x, target.y, target.z),
    });
  };

  const handleSelectMarker = (id: string) => {
    setSelectedMarkerId(id);
    const m = markers.find((item) => item.id === id);
    if (m) {
      focusCameraOn(
        { x: m.position.x + 12, y: m.position.y + 9, z: m.position.z + 14 },
        m.position
      );
    }
  };

  const handleFocusDrone = () => {
    const pos = droneStateRef.current.position;
    focusCameraOn({ x: pos.x + 10, y: pos.y + 6, z: pos.z + 12 }, pos);
  };

  const handleTerrainClick = (point: Vector3Tuple) => {
    if (!placeMarkerMode) return;
    addCustomMarker(point);
    setPlaceMarkerMode(false);
  };

  const dronePos = droneStateRef.current.position;
  const distFromDrone = selectedMarker
    ? Math.hypot(
        selectedMarker.position.x - dronePos.x,
        selectedMarker.position.y - dronePos.y,
        selectedMarker.position.z - dronePos.z
      )
    : null;

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
      {/* Main Interactive 3D Explorer Viewport */}
      <div className="relative flex-1 min-h-[380px] sm:min-h-[460px] lg:min-h-0 bg-[#0B0E14] flex flex-col">
        {/* Top Navigation & Preset Bar */}
        <div className="bg-[#0E131C] border-b border-[#1E293B] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-1.5 flex-wrap">
            {EXPLORER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => focusCameraOn(preset.position, preset.target)}
                className="px-2.5 py-1.5 rounded bg-[#131B28] hover:bg-[#1B2638] border border-[#233146] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleFocusDrone}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#162233] hover:bg-[#1D2D44] border border-sky-500/40 text-xs font-medium text-sky-300 transition-colors whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Focus Drone
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPlaceMarkerMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                placeMarkerMode
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-[#131B28] hover:bg-[#1B2638] border-[#243247] text-slate-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {placeMarkerMode ? 'Click Terrain to Place...' : 'Place Marker'}
            </button>

            <button
              type="button"
              onClick={() => setShowSensorFrustum((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                showSensorFrustum
                  ? 'bg-[#162233] border-sky-500/40 text-sky-300'
                  : 'bg-[#131B28] border-[#243247] text-slate-400'
              }`}
            >
              Sensor Cone
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((prev) => !prev)}
              aria-label={showLabels ? 'Hide marker labels' : 'Show marker labels'}
              className="p-1.5 rounded bg-[#131B28] hover:bg-[#1B2638] border border-[#243247] text-slate-300 transition-colors"
            >
              {showLabels ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 3D Canvas */}
        <div
          className={`relative flex-1 min-h-0 ${placeMarkerMode ? 'cursor-crosshair' : ''}`}
        >
          <AtlasCanvas cameraPosition={[34, 24, 38]} fov={48}>
            <TerrainEnvironment
              boundaryRadius={config.boundaryRadius}
              placeMarkerMode={placeMarkerMode}
              onTerrainClick={handleTerrainClick}
            />
            <SpatialMarkersLayer
              markers={markers}
              selectedMarkerId={selectedMarkerId}
              onSelectMarker={handleSelectMarker}
              showLabels={showLabels}
            />
            <QuadcopterModel
              positionRef={droneStateRef}
              showGroundDropLine={true}
              showSensorFrustum={showSensorFrustum}
              idleSpin={true}
            />
            <OrbitControls
              ref={orbitRef}
              makeDefault
              enableRotate={true}
              enableZoom={true}
              enablePan={true}
              enableDamping
              dampingFactor={0.07}
              minDistance={4}
              maxDistance={120}
              maxPolarAngle={Math.PI * 0.48}
            />
            <ExplorerCameraRig
              controlsRef={orbitRef}
              transitionGoal={transitionGoal}
              onTransitionComplete={() => setTransitionGoal(null)}
            />
          </AtlasCanvas>

          <div className="pointer-events-none absolute left-3 bottom-3 hidden sm:flex items-center gap-3 px-3 py-1.5 rounded bg-[#0E131C]/90 border border-[#1E293B] text-[11px] font-mono text-slate-300">
            <span>Left-Drag Orbit</span>
            <span className="text-slate-600">·</span>
            <span>Right-Drag Pan</span>
            <span className="text-slate-600">·</span>
            <span>Scroll Zoom</span>
            <span className="text-slate-600">·</span>
            <span>Click Beacon to Inspect</span>
          </div>
        </div>
      </div>

      {/* Right Spatial Inspector & Markers Directory */}
      <aside className="w-full lg:w-80 xl:w-88 shrink-0 bg-[#0E131C] border-t lg:border-t-0 lg:border-l border-[#1E293B] p-4 flex flex-col gap-4 overflow-y-auto">
        <div className="pb-3 border-b border-[#1E293B]">
          <h2 className="text-sm font-semibold text-slate-100">3D Spatial Inspector</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Shared digital terrain &amp; vehicle geometry infrastructure
          </p>
        </div>

        {/* Selected Marker Detail */}
        {selectedMarker ? (
          <div className="bg-[#0B1018] border border-[#1E293B] rounded p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-sky-400">
                  {selectedMarker.category}
                </div>
                <h3 className="text-sm font-semibold text-slate-100 truncate">
                  {selectedMarker.label}
                </h3>
              </div>
              {selectedMarker.userCreated && (
                <button
                  type="button"
                  onClick={() => removeMarker(selectedMarker.id)}
                  aria-label="Delete custom marker"
                  className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">{selectedMarker.notes}</p>

            <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
              <div className="bg-[#111824] border border-[#1E293B] rounded px-2 py-1.5">
                <span className="text-[10px] text-slate-500 block">X</span>
                <span>{selectedMarker.position.x.toFixed(1)}m</span>
              </div>
              <div className="bg-[#111824] border border-[#1E293B] rounded px-2 py-1.5">
                <span className="text-[10px] text-slate-500 block">Y</span>
                <span>{selectedMarker.position.y.toFixed(1)}m</span>
              </div>
              <div className="bg-[#111824] border border-[#1E293B] rounded px-2 py-1.5">
                <span className="text-[10px] text-slate-500 block">Z</span>
                <span>{selectedMarker.position.z.toFixed(1)}m</span>
              </div>
            </div>

            <dl className="text-xs space-y-1 pt-1 border-t border-[#1B2536]">
              <div className="flex justify-between">
                <dt className="text-slate-400">Local Terrain Slope</dt>
                <dd className="font-mono tabular-nums text-slate-200">
                  {getTerrainSlopeDeg(selectedMarker.position.x, selectedMarker.position.z)}°
                </dd>
              </div>
              {distFromDrone !== null && (
                <div className="flex justify-between">
                  <dt className="text-slate-400">Range to Drone</dt>
                  <dd className="font-mono tabular-nums text-sky-300">
                    {distFromDrone.toFixed(1)} m
                  </dd>
                </div>
              )}
            </dl>
          </div>
        ) : (
          <div className="bg-[#0B1018] border border-[#1E293B] rounded p-3.5 text-xs text-slate-400">
            Select any marker below or click a beacon in the 3D scene to inspect coordinates and
            terrain slope.
          </div>
        )}

        {/* All Markers List */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="text-xs font-semibold text-slate-300 mb-2">
            Spatial Markers ({markers.length})
          </div>
          <div className="space-y-1.5 overflow-y-auto pr-1">
            {markers.map((marker) => {
              const active = marker.id === selectedMarkerId;
              return (
                <button
                  key={marker.id}
                  type="button"
                  onClick={() => handleSelectMarker(marker.id)}
                  className={`w-full text-left px-3 py-2 rounded border transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#162233] border-sky-500/40 text-slate-100'
                      : 'bg-[#0B1018] border-[#1B2536] text-slate-300 hover:border-[#2C3E57]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin
                      className={`w-3.5 h-3.5 shrink-0 ${
                        marker.userCreated ? 'text-amber-300' : 'text-sky-400'
                      }`}
                    />
                    <span className="text-xs font-medium truncate">{marker.label}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    {marker.position.x.toFixed(0)}, {marker.position.z.toFixed(0)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection(AtlasSection.DroneSimulation)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-xs transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" />
          Fly Drone in Simulation
        </button>
      </aside>
    </div>
  );
}
