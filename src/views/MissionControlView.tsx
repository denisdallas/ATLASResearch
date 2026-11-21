import React from 'react';
import {
  BookmarkPlus,
  Globe,
  MapPin,
  Navigation,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useAtlas } from '../state/AtlasContext';
import { AtlasSection, CameraFollowMode, FlightStatus } from '../types/atlas';
import { SectionHeader } from '../components/shared/SectionHeader';
import { Panel } from '../components/shared/Panel';
import { MetricReadout } from '../components/shared/MetricReadout';
import { EmptyState } from '../components/shared/EmptyState';

export function MissionControlView() {
  const {
    telemetry,
    config,
    updateConfig,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    saveSimulationSnapshot,
    events,
    markers,
    setSelectedMarkerId,
    setActiveSection,
  } = useAtlas();

  const isRunning =
    telemetry.status === FlightStatus.Active || telemetry.status === FlightStatus.BoundaryHold;
  const isPaused = telemetry.status === FlightStatus.Paused;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <SectionHeader
        meta="SIMULATION PARAMETERS & FLIGHT OPERATIONS"
        title="Mission Control"
        description="Configure simulated flight envelopes, manage operational boundaries, inspect terrain survey markers, and review session activity."
        actions={
          <>
            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.DroneSimulation)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              Open 3D Flight Deck
            </button>
            <button
              type="button"
              onClick={() => saveSimulationSnapshot()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-[#162233] hover:bg-[#1D2D44] border border-[#263750] text-slate-200 font-medium text-xs transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-sky-400" />
              Log Flight Snapshot
            </button>
          </>
        }
      />

      {/* Live Simulated Telemetry Summary */}
      <Panel
        title="Active Vehicle State (Simulated)"
        subtitle="Synchronized with the 3D Drone Simulation physics loop"
        action={
          <div className="flex items-center gap-2">
            {!isRunning && (
              <button
                type="button"
                onClick={isPaused ? resumeSimulation : startSimulation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-xs transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                {isPaused ? 'Resume' : 'Start'}
              </button>
            )}
            {isRunning && (
              <button
                type="button"
                onClick={pauseSimulation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-medium text-xs transition-colors"
              >
                <Pause className="w-3.5 h-3.5" />
                Pause
              </button>
            )}
            <button
              type="button"
              onClick={resetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162233] hover:bg-[#1E2D43] border border-[#263750] text-slate-200 font-medium text-xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <MetricReadout label="Status" value={telemetry.status} tone="cyan" />
          <MetricReadout label="Altitude AGL" value={telemetry.altitudeAgl.toFixed(2)} unit="m" />
          <MetricReadout label="Ground Speed" value={telemetry.speed.toFixed(2)} unit="m/s" />
          <MetricReadout label="Heading" value={telemetry.headingDeg.toFixed(0)} unit="deg" />
          <MetricReadout
            label="Sim Battery"
            value={telemetry.batteryPct.toFixed(1)}
            unit="%"
            tone={telemetry.batteryPct < 20 ? 'rose' : 'default'}
          />
          <MetricReadout
            label="Distance Flown"
            value={telemetry.distanceTraveledM.toFixed(1)}
            unit="m"
          />
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Flight Envelope & Physics Controls */}
        <Panel
          title="Simulation Envelope Controls"
          subtitle="Adjust kinematic speed limits, boundary constraints, and wind disturbance"
        >
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="mc-horiz-speed" className="text-slate-300 font-medium">
                  Max Horizontal Speed
                </label>
                <span className="font-mono tabular-nums text-sky-300">
                  {config.maxHorizontalSpeed.toFixed(1)} m/s
                </span>
              </div>
              <input
                id="mc-horiz-speed"
                type="range"
                min={4}
                max={18}
                step={1}
                value={config.maxHorizontalSpeed}
                onChange={(e) => updateConfig({ maxHorizontalSpeed: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="mc-vert-speed" className="text-slate-300 font-medium">
                  Max Ascent / Descent Rate
                </label>
                <span className="font-mono tabular-nums text-sky-300">
                  {config.maxVerticalSpeed.toFixed(1)} m/s
                </span>
              </div>
              <input
                id="mc-vert-speed"
                type="range"
                min={2}
                max={10}
                step={0.5}
                value={config.maxVerticalSpeed}
                onChange={(e) => updateConfig({ maxVerticalSpeed: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="mc-boundary" className="text-slate-300 font-medium">
                  Operational Perimeter Radius
                </label>
                <span className="font-mono tabular-nums text-sky-300">
                  {config.boundaryRadius} m
                </span>
              </div>
              <input
                id="mc-boundary"
                type="range"
                min={30}
                max={80}
                step={5}
                value={config.boundaryRadius}
                onChange={(e) => updateConfig({ boundaryRadius: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="mc-wind" className="text-slate-300 font-medium">
                  Simulated Lateral Wind Drift
                </label>
                <span className="font-mono tabular-nums text-sky-300">
                  {config.windSpeed.toFixed(1)} m/s
                </span>
              </div>
              <input
                id="mc-wind"
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={config.windSpeed}
                onChange={(e) => updateConfig({ windSpeed: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <span className="block text-xs text-slate-300 font-medium mb-2">
                Default Simulation Camera Mode
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: CameraFollowMode.Orbit, label: 'Free Orbit' },
                  { id: CameraFollowMode.Chase, label: 'Follow Drone' },
                  { id: CameraFollowMode.TopDown, label: 'Top-Down' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => updateConfig({ cameraMode: mode.id })}
                    className={`px-3 py-2 rounded text-xs font-medium border transition-colors ${
                      config.cameraMode === mode.id
                        ? 'bg-[#162233] border-sky-500/50 text-sky-300'
                        : 'bg-[#0D131D] border-[#1E293B] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        {/* Spatial Markers Registry */}
        <Panel
          title="Terrain Spatial Markers"
          subtitle="Reference waypoints visible across Drone Simulation and 3D Explorer"
          action={
            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.Explorer3D)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              <Globe className="w-3.5 h-3.5" />
              Inspect in 3D
            </button>
          }
        >
          <div className="divide-y divide-[#1B2536] max-h-72 overflow-y-auto pr-1">
            {markers.map((marker) => (
              <div
                key={marker.id}
                className="py-2.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {marker.label}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      · {marker.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{marker.notes}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMarkerId(marker.id);
                    setActiveSection(AtlasSection.Explorer3D);
                  }}
                  className="font-mono text-[11px] text-sky-400 hover:text-sky-300 shrink-0 whitespace-nowrap"
                >
                  ({marker.position.x.toFixed(0)}, {marker.position.z.toFixed(0)})
                </button>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Session Flight Event Log */}
      <Panel
        title="Session Activity Log"
        subtitle="Real events recorded during this active browser session"
      >
        {events.length === 0 ? (
          <EmptyState
            icon={<SlidersIconPlaceholder />}
            title="No session events recorded yet"
            description="Start, pause, reset, or save a simulated flight snapshot to observe timestamped session actions here."
          />
        ) : (
          <div className="divide-y divide-[#1B2536] max-h-56 overflow-y-auto">
            {events.map((evt) => (
              <div key={evt.id} className="py-2 flex items-center gap-3 text-xs">
                <span className="font-mono tabular-nums text-slate-500 shrink-0">
                  {evt.timestamp}
                </span>
                <span className="font-mono text-sky-400 uppercase text-[10px] w-20 shrink-0">
                  {evt.category}
                </span>
                <span className="text-slate-200">{evt.message}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function SlidersIconPlaceholder() {
  return <Navigation className="w-5 h-5" />;
}
