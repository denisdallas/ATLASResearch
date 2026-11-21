export enum AtlasSection {
  Overview = 'overview',
  MissionControl = 'mission-control',
  DroneSimulation = 'drone-simulation',
  AiResearchLab = 'ai-research-lab',
  Explorer3D = '3d-explorer',
  ResearchLibrary = 'research-library',
}

export enum FlightStatus {
  Standby = 'Standby',
  Active = 'Active Flight',
  Paused = 'Paused',
  BoundaryHold = 'Boundary Limit',
}

export enum CameraFollowMode {
  Orbit = 'orbit',
  Chase = 'chase',
  TopDown = 'top-down',
}

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface DroneState {
  position: Vector3Tuple;
  velocity: Vector3Tuple;
  headingDeg: number; // 0 = North (-Z), 90 = East (+X)
  pitchRad: number;
  rollRad: number;
  rotorSpeed: number; // rad/s visual spin rate
  batteryPct: number; // Simulated 0 - 100
  elapsedFlightSec: number;
  distanceTraveledM: number;
  status: FlightStatus;
  boundaryClamped: boolean;
}

export interface TelemetrySnapshot {
  altitudeMsl: number; // Y coordinate
  altitudeAgl: number; // Height above terrain surface
  speed: number; // m/s total magnitude
  horizontalSpeed: number; // m/s XZ magnitude
  verticalSpeed: number; // m/s Y
  x: number;
  y: number;
  z: number;
  headingDeg: number;
  batteryPct: number;
  elapsedFlightSec: number;
  distanceTraveledM: number;
  status: FlightStatus;
  boundaryClamped: boolean;
}

export interface SimulationConfig {
  maxHorizontalSpeed: number; // m/s
  maxVerticalSpeed: number; // m/s
  boundaryRadius: number; // meters from origin
  maxAltitude: number; // meters
  windSpeed: number; // m/s simulated lateral drift
  cameraMode: CameraFollowMode;
}

export interface ControlInputs {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  ascend: boolean;
  descend: boolean;
  yawLeft: boolean;
  yawRight: boolean;
}

export interface SpatialMarker {
  id: string;
  label: string;
  category: 'Landing Pad' | 'Geological' | 'Relay' | 'Survey Point' | 'Custom';
  position: Vector3Tuple;
  notes: string;
  userCreated?: boolean;
}

export interface FlightEvent {
  id: string;
  timestamp: string;
  category: 'simulation' | 'boundary' | 'marker' | 'library';
  message: string;
}

export interface AiBackendStatus {
  checked: boolean;
  connected: boolean;
  provider: string;
  model: string;
  message: string;
}

export interface DetectedAerialObject {
  label: string;
  locationHint: string;
  confidenceNote: string;
}

export interface AerialAnalysisResult {
  sceneSummary: string;
  detectedObjects: DetectedAerialObject[];
  environmentalObservations: string[];
  limitationsAndUncertainty: string[];
}

export type ResearchRecord =
  | {
      id: string;
      type: 'simulation';
      title: string;
      createdAt: string;
      telemetry: TelemetrySnapshot;
      config: SimulationConfig;
      notes: string;
    }
  | {
      id: string;
      type: 'ai-analysis';
      title: string;
      createdAt: string;
      imageName: string;
      imageDimensions: string;
      model: string;
      focusPrompt: string;
      analysis: AerialAnalysisResult;
    };
