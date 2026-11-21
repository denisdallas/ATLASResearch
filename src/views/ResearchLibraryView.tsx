import React, { useState } from 'react';
import { BookOpen, Cpu, Navigation, Trash2 } from 'lucide-react';
import { useAtlas } from '../state/AtlasContext';
import { AtlasSection, type ResearchRecord } from '../types/atlas';
import { SectionHeader } from '../components/shared/SectionHeader';
import { Panel } from '../components/shared/Panel';
import { EmptyState } from '../components/shared/EmptyState';

type LibraryFilter = 'all' | 'simulation' | 'ai-analysis';

export function ResearchLibraryView() {
  const { records, deleteResearchRecord, setActiveSection } = useAtlas();
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = records.filter((r) => (filter === 'all' ? true : r.type === filter));
  const selectedRecord: ResearchRecord | null =
    filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <SectionHeader
        meta="SESSION ARCHIVE & EXPERIMENT RECORDS"
        title="Research Library"
        description="Repository for saved simulated flight snapshots and verified AI aerial imagery analyses. Begins empty until real sessions are recorded."
        actions={
          records.length > 0 ? (
            <div className="flex items-center bg-[#0E131C] border border-[#1E293B] rounded p-0.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'simulation', label: 'Simulations' },
                { id: 'ai-analysis', label: 'AI Analyses' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as LibraryFilter)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-[#162233] text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {records.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="Research Library is Empty"
            description="No synthetic experiments or placeholder reports are preloaded. Fly a simulated drone session and save a snapshot, or run a live Gemini aerial image analysis in the AI Research Lab to store real research records here."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSection(AtlasSection.DroneSimulation)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-sky-600 hover:bg-sky-500 text-slate-950 font-semibold text-xs transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Run Drone Simulation
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection(AtlasSection.AiResearchLab)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#162233] hover:bg-[#1D2D44] border border-[#263750] text-slate-200 font-medium text-xs transition-colors"
                >
                  <Cpu className="w-3.5 h-3.5 text-sky-400" />
                  Open AI Research Lab
                </button>
              </div>
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Records List */}
          <div className="lg:col-span-5">
            <Panel title={`Saved Records (${filtered.length})`}>
              {filtered.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No records match the selected filter.
                </p>
              ) : (
                <div className="divide-y divide-[#1B2536]">
                  {filtered.map((rec) => {
                    const active = selectedRecord?.id === rec.id;
                    return (
                      <div
                        key={rec.id}
                        className={`py-3 px-2 -mx-2 rounded transition-colors flex items-start justify-between gap-3 ${
                          active ? 'bg-[#162233]/70' : 'hover:bg-[#141C29]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(rec.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-[11px] font-mono text-sky-400">
                            {rec.type === 'simulation' ? 'Simulated Flight' : 'Aerial AI Analysis'}
                            <span className="text-slate-500">
                              {' '}
                              · {new Date(rec.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-sm font-medium text-slate-100 mt-0.5 truncate">
                            {rec.title}
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${rec.title}`}
                          onClick={() => deleteResearchRecord(rec.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>

          {/* Selected Record Detail */}
          <div className="lg:col-span-7">
            {selectedRecord && (
              <Panel
                title={selectedRecord.title}
                subtitle={`Recorded ${new Date(selectedRecord.createdAt).toLocaleString()}`}
              >
                {selectedRecord.type === 'simulation' ? (
                  <div className="space-y-4 text-xs">
                    <p className="text-slate-300 leading-relaxed">{selectedRecord.notes}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono tabular-nums">
                      <div className="bg-[#0D131D] border border-[#1B2536] rounded p-2.5">
                        <span className="text-[10px] text-slate-500 block">Altitude AGL</span>
                        <span className="text-sm text-sky-300">
                          {selectedRecord.telemetry.altitudeAgl.toFixed(2)} m
                        </span>
                      </div>
                      <div className="bg-[#0D131D] border border-[#1B2536] rounded p-2.5">
                        <span className="text-[10px] text-slate-500 block">Speed</span>
                        <span className="text-sm text-slate-100">
                          {selectedRecord.telemetry.speed.toFixed(2)} m/s
                        </span>
                      </div>
                      <div className="bg-[#0D131D] border border-[#1B2536] rounded p-2.5">
                        <span className="text-[10px] text-slate-500 block">Sim Battery</span>
                        <span className="text-sm text-slate-100">
                          {selectedRecord.telemetry.batteryPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="bg-[#0D131D] border border-[#1B2536] rounded p-2.5">
                        <span className="text-[10px] text-slate-500 block">Position (X, Y, Z)</span>
                        <span className="text-slate-100">
                          {selectedRecord.telemetry.x.toFixed(1)},{' '}
                          {selectedRecord.telemetry.y.toFixed(1)},{' '}
                          {selectedRecord.telemetry.z.toFixed(1)}
                        </span>
                      </div>
                      <div className="bg-[#0D131D] border border-[#1B2536] rounded p-2.5">
                        <span className="text-[10px] text-slate-500 block">Heading</span>
                        <span className="text-slate-100">
                          {selectedRecord.telemetry.headingDeg.toFixed(0)}°
                        </span>
                      </div>
                      <div className="bg-[#0D131D] border border-[#1B2536] rounded p-2.5">
                        <span className="text-[10px] text-slate-500 block">Flight Duration</span>
                        <span className="text-slate-100">
                          {selectedRecord.telemetry.elapsedFlightSec.toFixed(1)} s
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 text-xs">
                    <div className="flex flex-wrap gap-2 font-mono text-slate-400 pb-2 border-b border-[#1B2536]">
                      <span>Image: {selectedRecord.imageName}</span>
                      <span>·</span>
                      <span>{selectedRecord.imageDimensions}</span>
                      <span>·</span>
                      <span>Model: {selectedRecord.model}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sky-400 uppercase tracking-wider mb-1">
                        Scene Summary
                      </h4>
                      <p className="text-slate-200 leading-relaxed">
                        {selectedRecord.analysis.sceneSummary}
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sky-400 uppercase tracking-wider mb-1">
                        Detected Objects ({selectedRecord.analysis.detectedObjects.length})
                      </h4>
                      <ul className="space-y-1 text-slate-300">
                        {selectedRecord.analysis.detectedObjects.map((o, i) => (
                          <li key={i}>
                            <span className="font-semibold text-slate-100">{o.label}</span> (
                            {o.locationHint}) — {o.confidenceNote}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sky-400 uppercase tracking-wider mb-1">
                        Environmental Observations
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-slate-300">
                        {selectedRecord.analysis.environmentalObservations.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-amber-300 uppercase tracking-wider mb-1">
                        Limitations and Uncertainty
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-amber-100/90">
                        {selectedRecord.analysis.limitationsAndUncertainty.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </Panel>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
