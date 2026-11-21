import React, { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectWebGLCapabilities } from './webglCapabilities';

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

interface AtlasCanvasProps {
  children: React.ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
}

export function AtlasCanvas({
  children,
  cameraPosition = [18, 12, 22],
  fov = 50,
  className = '',
}: AtlasCanvasProps) {
  const caps = useMemo(() => detectWebGLCapabilities(), []);
  const [contextLost, setContextLost] = useState(false);

  if (!caps.supported) {
    return (
      <div
        className={`w-full h-full bg-[#0B0E14] border border-[#1E293B] rounded-md flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <p className="text-sm font-semibold text-slate-200">WebGL 3D Context Unavailable</p>
        <p className="text-xs text-slate-400 mt-1 max-w-md">
          Your browser environment does not expose WebGL acceleration. Simulation telemetry and
          controls remain accessible, but 3D viewport rendering is suspended.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0B0E14] ${className}`}>
      {contextLost && (
        <div className="absolute inset-0 z-20 bg-[#0B0E14]/90 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-sm font-semibold text-amber-300">WebGL Context Interrupted</p>
          <p className="text-xs text-slate-400 mt-1">
            Attempting to restore the 3D spatial viewport...
          </p>
        </div>
      )}

      <Canvas
        shadows={!caps.isSoftwareGl}
        dpr={caps.isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: cameraPosition, fov, near: 0.2, far: 350 }}
        gl={{
          antialias: !caps.isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const dom = gl.domElement;
          const onLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const onRestored = () => setContextLost(false);
          dom.addEventListener('webglcontextlost', onLost, false);
          dom.addEventListener('webglcontextrestored', onRestored, false);
        }}
      >
        <color attach="background" args={['#0B0E14']} />
        <fogExp2 attach="fog" args={['#0B0E14', 0.0085]} />

        <StudioEnvironment />

        {/* Three-point aerospace lighting rig */}
        <hemisphereLight args={['#8fb8de', '#1a2230', 0.65]} />
        <directionalLight
          position={[38, 52, 28]}
          intensity={1.75}
          color="#fff3e0"
          castShadow={!caps.isSoftwareGl}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={5}
          shadow-camera-far={160}
          shadow-camera-left={-55}
          shadow-camera-right={55}
          shadow-camera-top={55}
          shadow-camera-bottom={-55}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />
        <directionalLight position={[-32, 20, -28]} intensity={0.45} color="#38bdf8" />

        {children}
      </Canvas>
    </div>
  );
}
