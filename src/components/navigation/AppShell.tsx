import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Cpu,
  Globe,
  LayoutDashboard,
  Menu,
  Navigation,
  X,
} from 'lucide-react';
import { useAtlas } from '../../state/AtlasContext';
import { AtlasSection, FlightStatus } from '../../types/atlas';

interface NavItem {
  id: AtlasSection;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: AtlasSection.Overview, label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  {
    id: AtlasSection.MissionControl,
    label: 'Mission Control',
    icon: <Activity className="w-4 h-4" />,
  },
  {
    id: AtlasSection.DroneSimulation,
    label: 'Drone Simulation',
    icon: <Navigation className="w-4 h-4" />,
  },
  { id: AtlasSection.AiResearchLab, label: 'AI Research Lab', icon: <Cpu className="w-4 h-4" /> },
  { id: AtlasSection.Explorer3D, label: '3D Explorer', icon: <Globe className="w-4 h-4" /> },
  {
    id: AtlasSection.ResearchLibrary,
    label: 'Research Library',
    icon: <BookOpen className="w-4 h-4" />,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { activeSection, setActiveSection, telemetry, aiStatus, records } = useAtlas();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleSelect = (section: AtlasSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const simStatusTone =
    telemetry.status === FlightStatus.Active
      ? 'text-sky-300'
      : telemetry.status === FlightStatus.Paused
        ? 'text-amber-300'
        : telemetry.status === FlightStatus.BoundaryHold
          ? 'text-rose-400'
          : 'text-slate-400';

  const isViewportSection =
    activeSection === AtlasSection.DroneSimulation ||
    activeSection === AtlasSection.Explorer3D;

  return (
    <div className="min-h-screen h-full flex flex-col md:flex-row bg-[#0B0E14] text-slate-100">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-60 shrink-0 flex-col bg-[#0E131C] border-r border-[#1E293B]">
        <div className="px-5 py-5 border-b border-[#1E293B]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-sky-500/10 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Compass className="w-4 h-4" />
            </div>
            <span className="text-base font-semibold tracking-wider text-slate-100">ATLAS</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 leading-snug">
            Autonomous Terrain &amp; Location Analysis System
          </p>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#162233] text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-[#131B28] border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-sky-400' : 'text-slate-500'}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3.5 border-t border-[#1E293B] bg-[#0B1018] text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Simulation</span>
            <span className={`font-mono font-medium ${simStatusTone}`}>{telemetry.status}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Gemini API</span>
            <span
              className={`font-mono ${
                !aiStatus.checked
                  ? 'text-slate-400'
                  : aiStatus.connected
                    ? 'text-sky-300'
                    : 'text-amber-300'
              }`}
            >
              {!aiStatus.checked ? 'Checking' : aiStatus.connected ? 'Ready' : 'Not Connected'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Saved Records</span>
            <span className="font-mono tabular-nums text-slate-300">{records.length}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header (<= 48px) */}
      <header className="md:hidden h-12 shrink-0 px-4 bg-[#0E131C] border-b border-[#1E293B] flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-sm font-semibold tracking-wider text-slate-100 whitespace-nowrap">
            ATLAS
          </span>
          <span className="text-slate-600" aria-hidden="true">
            /
          </span>
          <span className="text-xs font-medium text-slate-300 truncate">{activeNav.label}</span>
        </div>
        <button
          type="button"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="p-2 -mr-2 text-slate-300 hover:text-white rounded focus-visible:outline focus-visible:outline-sky-400"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-12 z-40 bg-[#0B0E14]/95 border-t border-[#1E293B] p-4 flex flex-col justify-between">
          <nav aria-label="Mobile navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activeSection;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#162233] text-sky-300 border border-sky-500/30'
                      : 'text-slate-300 hover:bg-[#131B28] border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 rounded bg-[#111824] border border-[#1E293B] text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Simulation Status</span>
              <span className={`font-mono ${simStatusTone}`}>{telemetry.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Gemini API</span>
              <span className="font-mono text-slate-200">
                {aiStatus.connected ? 'Ready' : 'Not Connected'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Stage */}
      <main
        className={`flex-1 min-w-0 min-h-0 flex flex-col atlas-grid-bg ${
          isViewportSection ? 'overflow-y-auto lg:overflow-hidden' : 'overflow-y-auto'
        }`}
      >
        {children}
      </main>
    </div>
  );
}
