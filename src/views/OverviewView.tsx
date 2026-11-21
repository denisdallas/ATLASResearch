import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Globe,
  Navigation,
  Sliders,
} from 'lucide-react';
import { useAtlas } from '../state/AtlasContext';
import { AtlasSection, FlightStatus } from '../types/atlas';
import { Panel } from '../components/shared/Panel';
import { MetricReadout } from '../components/shared/MetricReadout';
import { EmptyState } from '../components/shared/EmptyState';
import { detectWebGLCapabilities } from '../components/three/webglCapabilities';

export function OverviewView() {
  const { setActiveSection, telemetry, aiStatus, records, markers, config } = useAtlas();
  const webgl = detectWebGLCapabilities();

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Welcome Hero Header */}
      <section className="bg-[#111824] border border-[#1E293B] rounded-md p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-sky-400 tracking-wide">
              AUTONOMOUS TERRAIN &amp; LOCATION ANALYSIS SYSTEM
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1.5 tracking-tight text-balance">
              ATLAS Experimental Research Environment
            </h1>
            <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
              Integrated browser prototype combining a real-time 3D quadcopter flight physics
              simulation, an interactive spatial terrain explorer, and an aerial imagery analysis
              workspace structured for Google Gemini integration.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.DroneSimulation)}
              className="inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <Navigation className="w-4 h-4" />
                Open Drone Simulation
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.AiResearchLab)}
              className="inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded bg-[#162132] hover:bg-[#1C2A40] border border-[#283952] text-slate-100 font-medium text-sm transition-colors whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-400" />
                Open AI Research Lab
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </section>

      {/* Simulation Status & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel
          title="Simulation Status"
          subtitle="All telemetry values below are simulated"
          action={
            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.DroneSimulation)}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              Flight Viewport
            </button>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricReadout
              label="Flight Status"
              value={telemetry.status}
              tone={
                telemetry.status === FlightStatus.Active
                  ? 'cyan'
                  : telemetry.status === FlightStatus.Paused
                    ? 'amber'
                    : telemetry.status === FlightStatus.BoundaryHold
                      ? 'rose'
                      : 'default'
              }
            />
            <MetricReadout
              label="Altitude (AGL)"
              value={telemetry.altitudeAgl.toFixed(1)}
              unit="m"
              sublabel="Simulated"
            />
            <MetricReadout
              label="Sim Battery"
              value={telemetry.batteryPct.toFixed(0)}
              unit="%"
              tone={telemetry.batteryPct < 20 ? 'rose' : 'default'}
            />
            <MetricReadout
              label="Position (X, Z)"
              value={`${telemetry.x.toFixed(0)}, ${telemetry.z.toFixed(0)}`}
              unit="m"
              sublabel={`Boundary ±${config.boundaryRadius}m`}
            />
          </div>
        </Panel>

        <Panel
          title="System Status"
          subtitle="Live runtime module readiness"
          action={
            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.MissionControl)}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              Configure
            </button>
          }
        >
          <dl className="divide-y divide-[#1B2536] text-xs">
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-400">3D WebGL Engine</dt>
              <dd className="font-mono text-slate-200 text-right truncate max-w-[240px]">
                {webgl.supported ? 'Operational (Three.js / R3F)' : 'Unavailable'}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-400">Gemini Aerial Analysis API</dt>
              <dd
                className={`font-mono text-right ${
                  !aiStatus.checked
                    ? 'text-slate-400'
                    : aiStatus.connected
                      ? 'text-sky-300'
                      : 'text-amber-300'
                }`}
              >
                {!aiStatus.checked
                  ? 'Checking...'
                  : aiStatus.connected
                    ? `Connected (${aiStatus.model})`
                    : 'Not Connected (No API Key)'}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-400">Terrain Spatial Markers</dt>
              <dd className="font-mono tabular-nums text-slate-200">{markers.length} Active</dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-400">Research Library Storage</dt>
              <dd className="font-mono tabular-nums text-slate-200">
                {records.length === 0 ? 'Empty (0 records)' : `${records.length} Saved`}
              </dd>
            </div>
          </dl>
        </Panel>
      </div>

      {/* Quick Module Launchers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            section: AtlasSection.DroneSimulation,
            icon: <Navigation className="w-4 h-4 text-sky-400" />,
            title: 'Drone Simulation',
            detail: 'Fly the 3D quadcopter with W/A/S/D, Space/Shift & live simulated telemetry.',
          },
          {
            section: AtlasSection.AiResearchLab,
            icon: <Cpu className="w-4 h-4 text-sky-400" />,
            title: 'AI Research Lab',
            detail: 'Upload aerial imagery for structured Gemini terrain and object analysis.',
          },
          {
            section: AtlasSection.Explorer3D,
            icon: <Globe className="w-4 h-4 text-sky-400" />,
            title: '3D Explorer',
            detail: 'Orbit, pan, inspect spatial markers, and place custom terrain survey pins.',
          },
          {
            section: AtlasSection.MissionControl,
            icon: <Sliders className="w-4 h-4 text-sky-400" />,
            title: 'Mission Control',
            detail: 'Adjust flight speed envelopes, wind drift, boundary radius, and session logs.',
          },
        ].map((card) => (
          <button
            key={card.section}
            type="button"
            onClick={() => setActiveSection(card.section)}
            className="text-left bg-[#111824] hover:bg-[#151E2D] border border-[#1E293B] hover:border-sky-500/40 rounded-md p-4 transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                {card.icon}
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-100 mt-3">{card.title}</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{card.detail}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Recent Research Section (Honest Empty State when no saved data) */}
      <Panel
        title="Recent Research"
        subtitle="Saved flight snapshots and aerial imagery analyses from this workspace"
        action={
          records.length > 0 ? (
            <button
              type="button"
              onClick={() => setActiveSection(AtlasSection.ResearchLibrary)}
              className="text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              View All ({records.length})
            </button>
          ) : undefined
        }
      >
        {records.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="No recorded research sessions yet"
            description="ATLAS does not invent or preload synthetic history. Run a simulated flight and log a snapshot, or analyze aerial imagery in the AI Research Lab to populate your research archive."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection(AtlasSection.DroneSimulation)}
                  className="px-3.5 py-2 rounded bg-[#162233] hover:bg-[#1D2D44] border border-sky-500/30 text-xs font-medium text-sky-300 transition-colors"
                >
                  Launch Drone Simulation
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection(AtlasSection.AiResearchLab)}
                  className="px-3.5 py-2 rounded bg-[#131B28] hover:bg-[#1A2435] border border-[#243247] text-xs font-medium text-slate-200 transition-colors"
                >
                  Go to AI Research Lab
                </button>
              </div>
            }
          />
        ) : (
          <div className="divide-y divide-[#1B2536]">
            {records.slice(0, 4).map((rec) => (
              <div
                key={rec.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono text-sky-400">
                      {rec.type === 'simulation' ? 'Simulated Flight' : 'Aerial AI Analysis'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">
                      {new Date(rec.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-100 mt-0.5 truncate">{rec.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection(AtlasSection.ResearchLibrary)}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300 shrink-0 self-start sm:self-center"
                >
                  Inspect Record
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
