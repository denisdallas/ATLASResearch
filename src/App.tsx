import React from 'react';
import { AtlasProvider, useAtlas } from './state/AtlasContext';
import { AtlasSection } from './types/atlas';
import { AppShell } from './components/navigation/AppShell';
import { OverviewView } from './views/OverviewView';
import { MissionControlView } from './views/MissionControlView';
import { DroneSimulationView } from './views/DroneSimulationView';
import { AiResearchLabView } from './views/AiResearchLabView';
import { Explorer3DView } from './views/Explorer3DView';
import { ResearchLibraryView } from './views/ResearchLibraryView';

function AtlasStage() {
  const { activeSection } = useAtlas();

  switch (activeSection) {
    case AtlasSection.Overview:
      return <OverviewView />;
    case AtlasSection.MissionControl:
      return <MissionControlView />;
    case AtlasSection.DroneSimulation:
      return <DroneSimulationView />;
    case AtlasSection.AiResearchLab:
      return <AiResearchLabView />;
    case AtlasSection.Explorer3D:
      return <Explorer3DView />;
    case AtlasSection.ResearchLibrary:
      return <ResearchLibraryView />;
    default:
      return <OverviewView />;
  }
}

export default function App() {
  return (
    <AtlasProvider>
      <AppShell>
        <AtlasStage />
      </AppShell>
    </AtlasProvider>
  );
}
