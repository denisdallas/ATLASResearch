import {
  type ControlInputs,
  type DroneState,
  FlightStatus,
  type SimulationConfig,
  type TelemetrySnapshot,
} from '../types/atlas';
import { getTerrainHeight } from './terrainMath';

export const DRONE_BASE_CLEARANCE = 0.42; // Landing skid offset above terrain

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  maxHorizontalSpeed: 10,
  maxVerticalSpeed: 5,
  boundaryRadius: 55,
  maxAltitude: 42,
  windSpeed: 0,
  cameraMode: 'orbit' as SimulationConfig['cameraMode'],
};

export function createInitialDroneState(): DroneState {
  const groundY = getTerrainHeight(0, 0);
  return {
    position: { x: 0, y: groundY + DRONE_BASE_CLEARANCE, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    headingDeg: 0,
    pitchRad: 0,
    rollRad: 0,
    rotorSpeed: 0,
    batteryPct: 100,
    elapsedFlightSec: 0,
    distanceTraveledM: 0,
    status: FlightStatus.Standby,
    boundaryClamped: false,
  };
}

export function extractTelemetry(state: DroneState): TelemetrySnapshot {
  const groundY = getTerrainHeight(state.position.x, state.position.z);
  const horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
  const speed = Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z);
  const altitudeAgl = Math.max(0, state.position.y - DRONE_BASE_CLEARANCE - groundY);

  return {
    altitudeMsl: state.position.y,
    altitudeAgl,
    speed,
    horizontalSpeed,
    verticalSpeed: state.velocity.y,
    x: state.position.x,
    y: state.position.y,
    z: state.position.z,
    headingDeg: ((state.headingDeg % 360) + 360) % 360,
    batteryPct: state.batteryPct,
    elapsedFlightSec: state.elapsedFlightSec,
    distanceTraveledM: state.distanceTraveledM,
    status: state.status,
    boundaryClamped: state.boundaryClamped,
  };
}

export function hasAnyMovementInput(inputs: ControlInputs): boolean {
  return (
    inputs.forward ||
    inputs.backward ||
    inputs.left ||
    inputs.right ||
    inputs.ascend ||
    inputs.descend ||
    inputs.yawLeft ||
    inputs.yawRight
  );
}

/**
 * Advances simulated quadcopter kinematics by dt seconds (clamped for stability).
 */
export function stepDronePhysics(
  prev: DroneState,
  inputs: ControlInputs,
  config: SimulationConfig,
  rawDt: number
): DroneState {
  const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

  if (prev.status === FlightStatus.Paused) {
    return prev;
  }

  // If battery depleted (simulated), gently hold or descend
  const hasPower = prev.batteryPct > 0.1;
  const activeInputs = hasPower
    ? inputs
    : {
        forward: false,
        backward: false,
        left: false,
        right: false,
        ascend: false,
        descend: true,
        yawLeft: false,
        yawRight: false,
      };

  // Standby transitions cleanly to Active when flight keys are pressed or Start was pressed
  if (prev.status === FlightStatus.Standby && !hasAnyMovementInput(activeInputs)) {
    return prev;
  }

  // Yaw control (Q/E or Left/Right arrows)
  const yawRateDeg = 85;
  let headingDeg = prev.headingDeg;
  if (activeInputs.yawLeft) headingDeg -= yawRateDeg * dt;
  if (activeInputs.yawRight) headingDeg += yawRateDeg * dt;
  headingDeg = ((headingDeg % 360) + 360) % 360;

  const headingRad = (headingDeg * Math.PI) / 180;
  // Heading 0 points along -Z (North); +90 points along +X (East)
  const forwardX = Math.sin(headingRad);
  const forwardZ = -Math.cos(headingRad);
  const rightX = Math.cos(headingRad);
  const rightZ = Math.sin(headingRad);

  const forwardAxis = (activeInputs.forward ? 1 : 0) - (activeInputs.backward ? 1 : 0);
  const strafeAxis = (activeInputs.right ? 1 : 0) - (activeInputs.left ? 1 : 0);
  const verticalAxis = (activeInputs.ascend ? 1 : 0) - (activeInputs.descend ? 1 : 0);

  // Normalize horizontal thrust vector so diagonal isn't faster
  const hMag = Math.hypot(forwardAxis, strafeAxis);
  const normFwd = hMag > 0 ? forwardAxis / hMag : 0;
  const normStrafe = hMag > 0 ? strafeAxis / hMag : 0;

  const targetVx =
    (forwardX * normFwd + rightX * normStrafe) * config.maxHorizontalSpeed +
    config.windSpeed * 0.35;
  const targetVz =
    (forwardZ * normFwd + rightZ * normStrafe) * config.maxHorizontalSpeed +
    config.windSpeed * 0.15;
  const targetVy = verticalAxis * config.maxVerticalSpeed;

  // Exponential acceleration / air drag damping
  const horizResponse = 1 - Math.exp(-5.5 * dt);
  const vertResponse = 1 - Math.exp(-6.5 * dt);

  let vx = prev.velocity.x + (targetVx - prev.velocity.x) * horizResponse;
  let vz = prev.velocity.z + (targetVz - prev.velocity.z) * horizResponse;
  let vy = prev.velocity.y + (targetVy - prev.velocity.y) * vertResponse;

  // Enforce hard speed limits
  const hSpeed = Math.hypot(vx, vz);
  if (hSpeed > config.maxHorizontalSpeed) {
    const scale = config.maxHorizontalSpeed / hSpeed;
    vx *= scale;
    vz *= scale;
  }
  vy = Math.min(config.maxVerticalSpeed, Math.max(-config.maxVerticalSpeed, vy));

  let nextX = prev.position.x + vx * dt;
  let nextY = prev.position.y + vy * dt;
  let nextZ = prev.position.z + vz * dt;

  // Environment boundaries (radial cylinder + terrain surface clearance + ceiling)
  let boundaryClamped = false;
  const radialDist = Math.hypot(nextX, nextZ);
  if (radialDist > config.boundaryRadius) {
    const clampScale = config.boundaryRadius / radialDist;
    nextX *= clampScale;
    nextZ *= clampScale;
    vx *= 0.2;
    vz *= 0.2;
    boundaryClamped = true;
  }

  const terrainFloorY = getTerrainHeight(nextX, nextZ) + DRONE_BASE_CLEARANCE;
  if (nextY < terrainFloorY) {
    nextY = terrainFloorY;
    if (vy < 0) vy = 0;
  }
  if (nextY > config.maxAltitude) {
    nextY = config.maxAltitude;
    if (vy > 0) vy = 0;
    boundaryClamped = true;
  }

  const stepDist = Math.hypot(
    nextX - prev.position.x,
    nextY - prev.position.y,
    nextZ - prev.position.z
  );

  // Simulated tilt (pitch forward on +forward, roll right on +strafe)
  const localVx = vx * rightX + vz * rightZ;
  const localVz = vx * forwardX + vz * forwardZ;
  const targetPitch = -(localVz / Math.max(1, config.maxHorizontalSpeed)) * 0.26;
  const targetRoll = -(localVx / Math.max(1, config.maxHorizontalSpeed)) * 0.26;
  const tiltSmooth = 1 - Math.exp(-8 * dt);
  const pitchRad = prev.pitchRad + (targetPitch - prev.pitchRad) * tiltSmooth;
  const rollRad = prev.rollRad + (targetRoll - prev.rollRad) * tiltSmooth;

  // Simulated battery drain (~0.22% base hover + thrust load per second)
  const loadFactor = 1 + (hSpeed / Math.max(1, config.maxHorizontalSpeed)) * 0.65 + Math.abs(vy) * 0.1;
  const drainRate = 0.22 * loadFactor;
  const batteryPct = Math.max(0, prev.batteryPct - drainRate * dt);

  // Rotor visual angular speed
  const airborne = nextY > terrainFloorY + 0.05;
  const targetRotorSpeed = hasPower ? (airborne ? 36 + hSpeed * 1.4 : 26) : 0;
  const rotorSpeed = prev.rotorSpeed + (targetRotorSpeed - prev.rotorSpeed) * (1 - Math.exp(-6 * dt));

  return {
    position: { x: nextX, y: nextY, z: nextZ },
    velocity: { x: vx, y: vy, z: vz },
    headingDeg,
    pitchRad,
    rollRad,
    rotorSpeed,
    batteryPct,
    elapsedFlightSec: prev.elapsedFlightSec + dt,
    distanceTraveledM: prev.distanceTraveledM + stepDist,
    status: boundaryClamped ? FlightStatus.BoundaryHold : FlightStatus.Active,
    boundaryClamped,
  };
}
