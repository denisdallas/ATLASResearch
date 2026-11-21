import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useAtlas } from '../state/AtlasContext';
import {
  CameraFollowMode,
  type ControlInputs,
  FlightStatus,
  type TelemetrySnapshot,
} from '../types/atlas';
import { extractTelemetry, stepDronePhysics } from '../simulation/dronePhysics';
import { AtlasCanvas } from '../components/three/AtlasCanvas';
import { TerrainEnvironment } from '../components/three/TerrainEnvironment';
import { QuadcopterModel } from '../components/three/QuadcopterModel';
import { SpatialMarkersLayer } from '../components/three/SpatialMarkersLayer';
import { MetricReadout } from '../components/shared/MetricReadout';

function getCompassLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

interface SimLoopProps {
  controlsOrbitRef: React.RefObject<OrbitControlsImpl | null>;
  recenterSignal: number;
}

function DroneSimulationLoop({ controlsOrbitRef, recenterSignal }: SimLoopProps) {
  const { droneStateRef, controlsRef, configRef, syncTelemetry, config } = useAtlas();
  const { camera } = useThree();
  const lastSyncRef = useRef(0);
  const prevStatusRef = useRef<FlightStatus>(droneStateRef.current.status);
  const prevPosRef = useRef({
    x: droneStateRef.current.position.x,
    y: droneStateRef.current.position.y,
    z: droneStateRef.current.position.z,
  });

  // Handle explicit recenter request or Top-Down switch
  useEffect(() => {
    const pos = droneStateRef.current.position;
    const orbit = controlsOrbitRef.current;
    if (!orbit) return;

    if (config.cameraMode === CameraFollowMode.TopDown) {
      camera.position.set(pos.x, pos.y + 28, pos.z + 0.1);
      orbit.target.set(pos.x, pos.y, pos.z);
    } else if (recenterSignal > 0) {
      camera.position.set(pos.x + 8, pos.y + 5.5, pos.z + 10);
      orbit.target.set(pos.x, pos.y, pos.z);
    }
    orbit.update();
  }, [recenterSignal, config.cameraMode, camera, controlsOrbitRef, droneStateRef]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const nextState = stepDronePhysics(
      droneStateRef.current,
      controlsRef.current,
      configRef.current,
      dt
    );
    droneStateRef.current = nextState;

    // Move OrbitControls target + camera cleanly by drone delta in Chase/TopDown modes
    const orbit = controlsOrbitRef.current;
    if (orbit) {
      const dx = nextState.position.x - prevPosRef.current.x;
      const dy = nextState.position.y - prevPosRef.current.y;
      const dz = nextState.position.z - prevPosRef.current.z;

      if (configRef.current.cameraMode !== CameraFollowMode.Orbit) {
        orbit.target.x += dx;
        orbit.target.y += dy;
        orbit.target.z += dz;
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
      }
      orbit.update();
    }

    prevPosRef.current = {
      x: nextState.position.x,
      y: nextState.position.y,
      z: nextState.position.z,
    };

    const elapsed = state.clock.elapsedTime;
    const statusChanged = prevStatusRef.current !== nextState.status;
    if (statusChanged || elapsed - lastSyncRef.current >= 0.08) {
      lastSyncRef.current = elapsed;
      prevStatusRef.current = nextState.status;
      const snap: TelemetrySnapshot = extractTelemetry(nextState);
      syncTelemetry(snap);
    }
  });

  return null;
}

export function DroneSimulationView() {
  const {
    droneStateRef,
    telemetry,
    config,
    updateConfig,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setTouchControl,
    markers,
    selectedMarkerId,
    saveSimulationSnapshot,
  } = useAtlas();

  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const isRunning =
    telemetry.status === FlightStatus.Active || telemetry.status === FlightStatus.BoundaryHold;
  const isPaused = telemetry.status === FlightStatus.Paused;

  const handleSaveSnapshot = () => {
    saveSimulationSnapshot();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const renderTouchButton = (
    controlKey: keyof ControlInputs,
    label: string,
    icon: React.ReactNode
  ) => (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        setTouchControl(controlKey, true);
      }}
      onPointerUp={() => setTouchControl(controlKey, false)}
      onPointerLeave={() => setTouchControl(controlKey, false)}
      onPointerCancel={() => setTouchControl(controlKey, false)}
      className="w-11 h-11 rounded bg-[#162233] active:bg-sky-600 active:text-slate-950 border border-[#273852] text-slate-200 flex items-center justify-center select-none touch-none transition-colors"
    >
      {icon}
    </button>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
      {/* Left/Center 3D Simulation Stage */}
      <div className="relative flex-1 min-h-[380px] sm:min-h-[460px] lg:min-h-0 bg-[#0B0E14] flex flex-col">
        {/* Top Compact Flight Control Bar (non-blocking, solid opaque surface) */}
        <div className="bg-[#0E131C] border-b border-[#1E293B] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-2 flex-wrap">
            {!isRunning ? (
              <button
                type="button"
                onClick={isPaused ? resumeSimulation : startSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                {isPaused ? 'Resume' : 'Start'}
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-semibold text-xs transition-colors whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5" />
                Pause
              </button>
            )}

            <button
              type="button"
              onClick={resetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162233] hover:bg-[#1E2D43] border border-[#263750] text-slate-200 font-medium text-xs transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setRecenterSignal((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#131B28] hover:bg-[#1A2538] border border-[#243247] text-slate-300 font-medium text-xs transition-colors whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-sky-400" />
              Center Camera
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-[#0B0E14] border border-[#1E293B] rounded p-0.5">
              {[
                { id: CameraFollowMode.Orbit, label: 'Orbit' },
                { id: CameraFollowMode.Chase, label: 'Follow' },
                { id: CameraFollowMode.TopDown, label: 'Top' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateConfig({ cameraMode: m.id })}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                    config.cameraMode === m.id
                      ? 'bg-[#162233] text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowTouchPad((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                showTouchPad
                  ? 'bg-[#162233] border-sky-500/40 text-sky-300'
                  : 'bg-[#131B28] border-[#243247] text-slate-300 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Touch Pad
            </button>
          </div>
        </div>

        {/* 3D Canvas Viewport */}
        <div className="relative flex-1 min-h-0">
          <AtlasCanvas cameraPosition={[9, 6, 11]} fov={50}>
            <TerrainEnvironment boundaryRadius={config.boundaryRadius} />
            <SpatialMarkersLayer
              markers={markers}
              selectedMarkerId={selectedMarkerId}
              showLabels={true}
            />
            <QuadcopterModel positionRef={droneStateRef} showGroundDropLine={true} />
            <OrbitControls
              ref={orbitRef}
              makeDefault
              enableDamping
              dampingFactor={0.06}
              minDistance={3}
              maxDistance={90}
              maxPolarAngle={Math.PI * 0.48}
            />
            <DroneSimulationLoop controlsOrbitRef={orbitRef} recenterSignal={recenterSignal} />
          </AtlasCanvas>

          {/* Subtle Bottom-Left Controls Legend */}
          <div className="pointer-events-none absolute left-3 bottom-3 hidden sm:flex items-center gap-3 px-3 py-1.5 rounded bg-[#0E131C]/90 border border-[#1E293B] text-[11px] font-mono text-slate-300">
            <span>W/S Move</span>
            <span className="text-slate-600">·</span>
            <span>A/D Strafe</span>
            <span className="text-slate-600">·</span>
            <span>Space/Shift Alt</span>
            <span className="text-slate-600">·</span>
            <span>Q/E Yaw</span>
            <span className="text-slate-600">·</span>
            <span>P Pause</span>
            <span className="text-slate-600">·</span>
            <span>Drag/Scroll Camera</span>
          </div>

          {/* Mobile / On-Screen Flight Touch Controls */}
          <div
            className={`${
              showTouchPad ? 'flex' : 'flex sm:hidden'
            } absolute bottom-3 left-3 right-3 justify-between items-end pointer-events-none z-10`}
          >
            {/* Planar D-Pad */}
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 p-2 rounded bg-[#0E131C]/92 border border-[#1E293B]">
              <div />
              {renderTouchButton('forward', 'Move Forward', <ArrowUp className="w-4 h-4" />)}
              <div />
              {renderTouchButton('left', 'Strafe Left', <ArrowLeft className="w-4 h-4" />)}
              {renderTouchButton('backward', 'Move Backward', <ArrowDown className="w-4 h-4" />)}
              {renderTouchButton('right', 'Strafe Right', <ArrowRight className="w-4 h-4" />)}
            </div>

            {/* Altitude & Yaw Pad */}
            <div className="pointer-events-auto flex flex-col gap-1.5 p-2 rounded bg-[#0E131C]/92 border border-[#1E293B]">
              {renderTouchButton('ascend', 'Ascend', <ChevronUp className="w-4 h-4" />)}
              {renderTouchButton('descend', 'Descend', <ChevronDown className="w-4 h-4" />)}
            </div>
          </div>
        </div>
      </div>

      {/* Right Simulated Telemetry & Flight Diagnostics Panel */}
      <aside className="w-full lg:w-80 xl:w-88 shrink-0 bg-[#0E131C] border-t lg:border-t-0 lg:border-l border-[#1E293B] p-4 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#1E293B]">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Simulated Telemetry</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              All values computed by local physics simulation
            </p>
          </div>
          <span
            className={`text-[11px] font-mono font-medium ${
              telemetry.status === FlightStatus.Active
                ? 'text-sky-300'
                : telemetry.status === FlightStatus.Paused
                  ? 'text-amber-300'
                  : telemetry.status === FlightStatus.BoundaryHold
                    ? 'text-rose-400'
                    : 'text-slate-400'
            }`}
          >
            {telemetry.status}
          </span>
        </div>

        {/* Boundary Alert Banner (real simulation feedback) */}
        {telemetry.boundaryClamped && (
          <div className="px-3 py-2 rounded bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
            Operational boundary reached ({config.boundaryRadius}m radius / {config.maxAltitude}m
            ceiling).
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <MetricReadout
            label="Altitude (AGL)"
            value={telemetry.altitudeAgl.toFixed(2)}
            unit="m"
            sublabel={`MSL ${telemetry.altitudeMsl.toFixed(2)}m`}
            tone="cyan"
          />
          <MetricReadout
            label="Speed"
            value={telemetry.speed.toFixed(2)}
            unit="m/s"
            sublabel={`Vert ${telemetry.verticalSpeed >= 0 ? '+' : ''}${telemetry.verticalSpeed.toFixed(1)}`}
          />
          <MetricReadout
            label="Heading"
            value={`${telemetry.headingDeg.toFixed(0).padStart(3, '0')}°`}
            unit={getCompassLabel(telemetry.headingDeg)}
          />
          <MetricReadout
            label="Sim Battery"
            value={telemetry.batteryPct.toFixed(1)}
            unit="%"
            tone={telemetry.batteryPct < 20 ? 'rose' : 'default'}
          />
        </div>

        {/* Simulated Battery Bar */}
        <div className="bg-[#0B1018] border border-[#1B2536] rounded p-3">
          <div className="flex justify-between text-[11px] text-slate-400 mb-1.5">
            <span>Simulated Power Reserve</span>
            <span className="font-mono tabular-nums text-slate-200">
              {telemetry.batteryPct.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#162030] rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                telemetry.batteryPct < 20 ? 'bg-rose-400' : 'bg-sky-400'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, telemetry.batteryPct))}%` }}
            />
          </div>
        </div>

        {/* XYZ Coordinates */}
        <div className="bg-[#0B1018] border border-[#1B2536] rounded p-3 space-y-2">
          <div className="text-[11px] font-medium text-slate-400">
            3D Position Coordinates (Simulated)
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
            <div className="bg-[#111824] border border-[#1E293B] rounded px-2.5 py-1.5">
              <span className="text-slate-500 block text-[10px]">X (East)</span>
              <span className="text-slate-100">{telemetry.x.toFixed(2)}m</span>
            </div>
            <div className="bg-[#111824] border border-[#1E293B] rounded px-2.5 py-1.5">
              <span className="text-slate-500 block text-[10px]">Y (Elev)</span>
              <span className="text-slate-100">{telemetry.y.toFixed(2)}m</span>
            </div>
            <div className="bg-[#111824] border border-[#1E293B] rounded px-2.5 py-1.5">
              <span className="text-slate-500 block text-[10px]">Z (South)</span>
              <span className="text-slate-100">{telemetry.z.toFixed(2)}m</span>
            </div>
          </div>
        </div>

        {/* Session Flight Totals */}
        <dl className="bg-[#0B1018] border border-[#1B2536] rounded p-3 text-xs space-y-1.5">
          <div className="flex justify-between">
            <dt className="text-slate-400">Simulated Flight Time</dt>
            <dd className="font-mono tabular-nums text-slate-200">
              {telemetry.elapsedFlightSec.toFixed(1)} s
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-400">Path Distance</dt>
            <dd className="font-mono tabular-nums text-slate-200">
              {telemetry.distanceTraveledM.toFixed(1)} m
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-400">Speed Envelope</dt>
            <dd className="font-mono tabular-nums text-slate-200">
              {config.maxHorizontalSpeed} m/s max
            </dd>
          </div>
        </dl>

        {/* Save Snapshot Action */}
        <button
          type="button"
          onClick={handleSaveSnapshot}
          className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#162233] hover:bg-[#1D2D44] border border-[#273852] text-slate-100 text-xs font-medium transition-colors"
        >
          <BookmarkPlus className="w-4 h-4 text-sky-400" />
          {savedFeedback ? 'Snapshot Saved to Library' : 'Save Snapshot to Research Library'}
        </button>
      </aside>
    </div>
  );
}
