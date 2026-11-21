import type { SpatialMarker, Vector3Tuple } from '../types/atlas';

export const TERRAIN_SIZE = 180; // Full mesh span (-90 to +90)
export const TERRAIN_SEGMENTS = 96;
export const LAUNCH_PAD_RADIUS = 4.2;

/**
 * Deterministic terrain elevation model in meters.
 * Flattens smoothly around origin (0, 0) for the central survey launch pad.
 */
export function getTerrainHeight(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  // Smooth landing pad plateau around (0, 0)
  const padFlatten = Math.min(1, Math.max(0, (distFromCenter - LAUNCH_PAD_RADIUS) / 6.5));
  const smoothPad = padFlatten * padFlatten * (3 - 2 * padFlatten);

  const primaryRidge = Math.sin(x * 0.045) * Math.cos(z * 0.042) * 3.4;
  const secondaryUndulation = Math.sin((x + z) * 0.085) * 1.35 + Math.cos((x - z) * 0.065) * 1.1;
  const microRelief = Math.sin(x * 0.22 + 0.5) * Math.sin(z * 0.21 - 0.3) * 0.35;

  // Northern ridge uplift (-Z) and eastern basin dip (+X, +Z)
  const northRidge = Math.max(0, -z - 18) * 0.085 * (0.6 + 0.4 * Math.cos(x * 0.05));
  const eastBasin = -Math.exp(-((x - 28) ** 2 + (z - 20) ** 2) / 360) * 2.4;

  const rawElevation = primaryRidge + secondaryUndulation + microRelief + northRidge + eastBasin;
  return rawElevation * smoothPad;
}

export function getTerrainSlopeDeg(x: number, z: number): number {
  const eps = 0.5;
  const dx = (getTerrainHeight(x + eps, z) - getTerrainHeight(x - eps, z)) / (2 * eps);
  const dz = (getTerrainHeight(x, z + eps) - getTerrainHeight(x, z - eps)) / (2 * eps);
  const slopeRad = Math.atan(Math.hypot(dx, dz));
  return Math.round((slopeRad * 180) / Math.PI * 10) / 10;
}

export function createInitialSpatialMarkers(): SpatialMarker[] {
  const specs: Array<Omit<SpatialMarker, 'position'> & { x: number; z: number; yOffset?: number }> = [
    {
      id: 'marker-pad-alpha',
      label: 'Launch Pad Alpha',
      category: 'Landing Pad',
      x: 0,
      z: 0,
      yOffset: 0.15,
      notes: 'Primary calibrated home datum (0, 0, 0) with flattened concrete survey apron.',
    },
    {
      id: 'marker-north-ridge',
      label: 'North Ridge Outcrop',
      category: 'Geological',
      x: -14,
      z: -34,
      yOffset: 0.3,
      notes: 'Elevated terrain ridge crest along the northern survey sector (-Z).',
    },
    {
      id: 'marker-east-basin',
      label: 'East Basin Depression',
      category: 'Survey Point',
      x: 28,
      z: 20,
      yOffset: 0.3,
      notes: 'Local topographic depression calibrated for low-altitude terrain clearance tests.',
    },
    {
      id: 'marker-south-relay',
      label: 'South Telemetry Beacon',
      category: 'Relay',
      x: 8,
      z: 36,
      yOffset: 0.3,
      notes: 'Southern perimeter spatial reference pylon for line-of-sight range checks.',
    },
    {
      id: 'marker-west-crest',
      label: 'West Elevation Crest',
      category: 'Geological',
      x: -36,
      z: 10,
      yOffset: 0.3,
      notes: 'Western undulating slope boundary marker.',
    },
  ];

  return specs.map((s) => ({
    id: s.id,
    label: s.label,
    category: s.category,
    position: {
      x: s.x,
      y: getTerrainHeight(s.x, s.z) + (s.yOffset ?? 0.3),
      z: s.z,
    },
    notes: s.notes,
  }));
}

export interface ExplorerPreset {
  id: string;
  label: string;
  position: Vector3Tuple;
  target: Vector3Tuple;
}

export const EXPLORER_PRESETS: ExplorerPreset[] = [
  {
    id: 'overview',
    label: 'Sector Overview',
    position: { x: 34, y: 24, z: 38 },
    target: { x: 0, y: 1, z: 0 },
  },
  {
    id: 'north-ridge',
    label: 'North Ridge',
    position: { x: -4, y: 18, z: -12 },
    target: { x: -14, y: getTerrainHeight(-14, -34) + 1, z: -34 },
  },
  {
    id: 'east-basin',
    label: 'East Basin',
    position: { x: 46, y: 14, z: 36 },
    target: { x: 28, y: getTerrainHeight(28, 20), z: 20 },
  },
  {
    id: 'top-down',
    label: 'Topographic Top',
    position: { x: 0, y: 68, z: 0.1 },
    target: { x: 0, y: 0, z: 0 },
  },
];
