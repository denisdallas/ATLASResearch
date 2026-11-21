import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type AerialAnalysisResult,
  type AiBackendStatus,
  AtlasSection,
  type ControlInputs,
  type DroneState,
  type FlightEvent,
  FlightStatus,
  type ResearchRecord,
  type SimulationConfig,
  type SpatialMarker,
  type TelemetrySnapshot,
  type Vector3Tuple,
} from '../types/atlas';
import {
  createInitialDroneState,
  DEFAULT_SIMULATION_CONFIG,
  extractTelemetry,
} from '../simulation/dronePhysics';
import { createInitialSpatialMarkers } from '../simulation/terrainMath';
import { fetchAiBackendStatus } from '../services/aiClient';

const STORAGE_KEY = 'atlas_research_library_v1';

function loadSavedLibrary(): ResearchRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createEmptyControls(): ControlInputs {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    ascend: false,
    descend: false,
    yawLeft: false,
    yawRight: false,
  };
}

interface AtlasContextValue {
  activeSection: AtlasSection;
  setActiveSection: (section: AtlasSection) => void;

  // High-frequency refs for 3D loop (no re-renders per frame)
  droneStateRef: React.MutableRefObject<DroneState>;
  controlsRef: React.MutableRefObject<ControlInputs>;
  configRef: React.MutableRefObject<SimulationConfig>;

  // Synchronized UI telemetry & config
  telemetry: TelemetrySnapshot;
  syncTelemetry: (next: TelemetrySnapshot) => void;
  config: SimulationConfig;
  updateConfig: (partial: Partial<SimulationConfig>) => void;

  // Simulation actions
  startSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  togglePauseSimulation: () => void;
  resetSimulation: () => void;
  setTouchControl: (key: keyof ControlInputs, active: boolean) => void;

  // Spatial markers (shared between Drone Simulation & 3D Explorer)
  markers: SpatialMarker[];
  selectedMarkerId: string | null;
  setSelectedMarkerId: (id: string | null) => void;
  addCustomMarker: (pos: Vector3Tuple, label?: string, notes?: string) => SpatialMarker;
  removeMarker: (id: string) => void;

  // Session flight events (starts empty, only logs real actions)
  events: FlightEvent[];
  logEvent: (category: FlightEvent['category'], message: string) => void;

  // Research Library (starts strictly empty)
  records: ResearchRecord[];
  saveSimulationSnapshot: (title?: string, notes?: string) => ResearchRecord;
  saveAiAnalysisRecord: (params: {
    title: string;
    imageName: string;
    imageDimensions: string;
    model: string;
    focusPrompt: string;
    analysis: AerialAnalysisResult;
  }) => ResearchRecord;
  deleteResearchRecord: (id: string) => void;

  // AI backend status
  aiStatus: AiBackendStatus;
  refreshAiStatus: () => Promise<void>;
}

const AtlasContext = createContext<AtlasContextValue | null>(null);

export function AtlasProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<AtlasSection>(AtlasSection.Overview);

  const droneStateRef = useRef<DroneState>(createInitialDroneState());
  const controlsRef = useRef<ControlInputs>(createEmptyControls());
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);
  const configRef = useRef<SimulationConfig>(DEFAULT_SIMULATION_CONFIG);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(() =>
    extractTelemetry(droneStateRef.current)
  );

  const [markers, setMarkers] = useState<SpatialMarker[]>(() => createInitialSpatialMarkers());
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>('marker-pad-alpha');
  const [events, setEvents] = useState<FlightEvent[]>([]);
  const [records, setRecords] = useState<ResearchRecord[]>(() => loadSavedLibrary());

  const [aiStatus, setAiStatus] = useState<AiBackendStatus>({
    checked: false,
    connected: false,
    provider: 'Google Gemini API',
    model: 'gemini-4-hydrogen',
    message: 'Checking backend configuration...',
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  const refreshAiStatus = useCallback(async () => {
    const status = await fetchAiBackendStatus();
    setAiStatus(status);
  }, []);

  useEffect(() => {
    void refreshAiStatus();
  }, [refreshAiStatus]);

  const logEvent = useCallback((category: FlightEvent['category'], message: string) => {
    const now = new Date();
    const timestamp = now.toTimeString().slice(0, 8);
    setEvents((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp,
        category,
        message,
      },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const syncTelemetry = useCallback((next: TelemetrySnapshot) => {
    setTelemetry(next);
  }, []);

  const updateConfig = useCallback((partial: Partial<SimulationConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      configRef.current = next;
      return next;
    });
  }, []);

  const startSimulation = useCallback(() => {
    const current = droneStateRef.current;
    if (current.status === FlightStatus.Standby || current.status === FlightStatus.Paused) {
      droneStateRef.current = {
        ...current,
        status: FlightStatus.Active,
        rotorSpeed: Math.max(current.rotorSpeed, 26),
      };
      setTelemetry(extractTelemetry(droneStateRef.current));
      logEvent(
        'simulation',
        current.status === FlightStatus.Paused ? 'Simulation resumed.' : 'Simulation started.'
      );
    }
  }, [logEvent]);

  const pauseSimulation = useCallback(() => {
    const current = droneStateRef.current;
    if (current.status !== FlightStatus.Paused && current.status !== FlightStatus.Standby) {
      droneStateRef.current = {
        ...current,
        status: FlightStatus.Paused,
      };
      controlsRef.current = createEmptyControls();
      setTelemetry(extractTelemetry(droneStateRef.current));
      logEvent('simulation', 'Simulation paused.');
    }
  }, [logEvent]);

  const resumeSimulation = useCallback(() => {
    const current = droneStateRef.current;
    if (current.status === FlightStatus.Paused) {
      droneStateRef.current = {
        ...current,
        status: FlightStatus.Active,
      };
      setTelemetry(extractTelemetry(droneStateRef.current));
      logEvent('simulation', 'Simulation resumed.');
    }
  }, [logEvent]);

  const togglePauseSimulation = useCallback(() => {
    const status = droneStateRef.current.status;
    if (status === FlightStatus.Paused) {
      resumeSimulation();
    } else if (status === FlightStatus.Active || status === FlightStatus.BoundaryHold) {
      pauseSimulation();
    } else if (status === FlightStatus.Standby) {
      startSimulation();
    }
  }, [pauseSimulation, resumeSimulation, startSimulation]);

  const resetSimulation = useCallback(() => {
    controlsRef.current = createEmptyControls();
    const fresh = createInitialDroneState();
    droneStateRef.current = fresh;
    setTelemetry(extractTelemetry(fresh));
    logEvent('simulation', 'Simulation reset to Launch Pad Alpha (0, 0, 0).');
  }, [logEvent]);

  const setTouchControl = useCallback((key: keyof ControlInputs, active: boolean) => {
    if (active && droneStateRef.current.status === FlightStatus.Standby) {
      droneStateRef.current = {
        ...droneStateRef.current,
        status: FlightStatus.Active,
      };
    }
    controlsRef.current[key] = active;
  }, []);

  const addCustomMarker = useCallback(
    (pos: Vector3Tuple, label?: string, notes?: string): SpatialMarker => {
      const marker: SpatialMarker = {
        id: `marker-custom-${Date.now().toString(36)}`,
        label: label?.trim() || `Survey Point ${markers.filter((m) => m.userCreated).length + 1}`,
        category: 'Custom',
        position: pos,
        notes:
          notes?.trim() ||
          `User-placed spatial inspection marker at (${pos.x.toFixed(1)}m, ${pos.y.toFixed(1)}m, ${pos.z.toFixed(1)}m).`,
        userCreated: true,
      };
      setMarkers((prev) => [...prev, marker]);
      setSelectedMarkerId(marker.id);
      logEvent(
        'marker',
        `Placed marker "${marker.label}" at (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}).`
      );
      return marker;
    },
    [logEvent, markers]
  );

  const removeMarker = useCallback((id: string) => {
    setMarkers((prev) => prev.filter((m) => m.id !== id || !m.userCreated));
    setSelectedMarkerId((prev) => (prev === id ? null : prev));
  }, []);

  const saveSimulationSnapshot = useCallback(
    (title?: string, notes?: string): ResearchRecord => {
      const snap = extractTelemetry(droneStateRef.current);
      const record: ResearchRecord = {
        id: `sim-${Date.now().toString(36)}`,
        type: 'simulation',
        title:
          title?.trim() ||
          `Simulated Flight Snapshot (${new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })})`,
        createdAt: new Date().toISOString(),
        telemetry: snap,
        config: { ...configRef.current },
        notes:
          notes?.trim() ||
          `Recorded simulated quadcopter position (${snap.x.toFixed(1)}, ${snap.y.toFixed(1)}, ${snap.z.toFixed(1)}) after ${snap.elapsedFlightSec.toFixed(1)}s.`,
      };
      setRecords((prev) => [record, ...prev]);
      logEvent('library', `Saved flight snapshot "${record.title}" to Research Library.`);
      return record;
    },
    [logEvent]
  );

  const saveAiAnalysisRecord = useCallback(
    (params: {
      title: string;
      imageName: string;
      imageDimensions: string;
      model: string;
      focusPrompt: string;
      analysis: AerialAnalysisResult;
    }): ResearchRecord => {
      const record: ResearchRecord = {
        id: `ai-${Date.now().toString(36)}`,
        type: 'ai-analysis',
        title: params.title,
        createdAt: new Date().toISOString(),
        imageName: params.imageName,
        imageDimensions: params.imageDimensions,
        model: params.model,
        focusPrompt: params.focusPrompt,
        analysis: params.analysis,
      };
      setRecords((prev) => [record, ...prev]);
      logEvent('library', `Saved aerial analysis "${record.title}" to Research Library.`);
      return record;
    },
    [logEvent]
  );

  const deleteResearchRecord = useCallback((id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }, []);

  // Global keyboard flight controls: ONLY active in Drone Simulation and NEVER inside inputs
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null): boolean => {
      const active = document.activeElement;
      const checkEl = (el: Element | null) => {
        if (!el) return false;
        const tag = el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if ((el as HTMLElement).isContentEditable) return true;
        return false;
      };
      return checkEl(active) || checkEl(target instanceof Element ? target : null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeSection !== AtlasSection.DroneSimulation) return;
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const code = e.code;
      const key = e.key.toLowerCase();

      if (code === 'KeyP' || key === 'p') {
        if (!e.repeat) {
          e.preventDefault();
          togglePauseSimulation();
        }
        return;
      }

      if (code === 'KeyW' || key === 'w') {
        controlsRef.current.forward = true;
      } else if (code === 'KeyS' || key === 's') {
        controlsRef.current.backward = true;
      } else if (code === 'KeyA' || key === 'a') {
        controlsRef.current.left = true;
      } else if (code === 'KeyD' || key === 'd') {
        controlsRef.current.right = true;
      } else if (code === 'Space') {
        e.preventDefault();
        controlsRef.current.ascend = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') {
        controlsRef.current.descend = true;
      } else if (code === 'KeyQ' || code === 'ArrowLeft') {
        controlsRef.current.yawLeft = true;
      } else if (code === 'KeyE' || code === 'ArrowRight') {
        controlsRef.current.yawRight = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (code === 'KeyW' || key === 'w') controlsRef.current.forward = false;
      else if (code === 'KeyS' || key === 's') controlsRef.current.backward = false;
      else if (code === 'KeyA' || key === 'a') controlsRef.current.left = false;
      else if (code === 'KeyD' || key === 'd') controlsRef.current.right = false;
      else if (code === 'Space') controlsRef.current.ascend = false;
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift')
        controlsRef.current.descend = false;
      else if (code === 'KeyQ' || code === 'ArrowLeft') controlsRef.current.yawLeft = false;
      else if (code === 'KeyE' || code === 'ArrowRight') controlsRef.current.yawRight = false;
    };

    const clearKeys = () => {
      controlsRef.current = createEmptyControls();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [activeSection, togglePauseSimulation]);

  // Clear pressed flight controls whenever leaving Drone Simulation
  useEffect(() => {
    if (activeSection !== AtlasSection.DroneSimulation) {
      controlsRef.current = createEmptyControls();
    }
  }, [activeSection]);

  const value = useMemo<AtlasContextValue>(
    () => ({
      activeSection,
      setActiveSection,
      droneStateRef,
      controlsRef,
      configRef,
      telemetry,
      syncTelemetry,
      config,
      updateConfig,
      startSimulation,
      pauseSimulation,
      resumeSimulation,
      togglePauseSimulation,
      resetSimulation,
      setTouchControl,
      markers,
      selectedMarkerId,
      setSelectedMarkerId,
      addCustomMarker,
      removeMarker,
      events,
      logEvent,
      records,
      saveSimulationSnapshot,
      saveAiAnalysisRecord,
      deleteResearchRecord,
      aiStatus,
      refreshAiStatus,
    }),
    [
      activeSection,
      telemetry,
      syncTelemetry,
      config,
      updateConfig,
      startSimulation,
      pauseSimulation,
      resumeSimulation,
      togglePauseSimulation,
      resetSimulation,
      setTouchControl,
      markers,
      selectedMarkerId,
      addCustomMarker,
      removeMarker,
      events,
      logEvent,
      records,
      saveSimulationSnapshot,
      saveAiAnalysisRecord,
      deleteResearchRecord,
      aiStatus,
      refreshAiStatus,
    ]
  );

  return <AtlasContext.Provider value={value}>{children}</AtlasContext.Provider>;
}

export function useAtlas(): AtlasContextValue {
  const ctx = useContext(AtlasContext);
  if (!ctx) {
    throw new Error('useAtlas must be used inside AtlasProvider.');
  }
  return ctx;
}
