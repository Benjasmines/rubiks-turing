import { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getCubieData, FACE_COLORS } from '../utils/cubeState';

const CUBIE_SIZE = 0.95;
const CUBIE_GAP = 0.05;

const blackMaterial = new THREE.MeshStandardMaterial({ color: '#111111', side: THREE.DoubleSide });

const faceConfig = [
  { face: 'front', normal: [0, 0, 1], rotation: [0, 0, 0] },
  { face: 'back', normal: [0, 0, -1], rotation: [0, Math.PI, 0] },
  { face: 'right', normal: [1, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  { face: 'left', normal: [-1, 0, 0], rotation: [0, Math.PI / 2, 0] },
  { face: 'up', normal: [0, 1, 0], rotation: [-Math.PI / 2, 0, 0] },
  { face: 'down', normal: [0, -1, 0], rotation: [Math.PI / 2, 0, 0] },
];

function createFaceMaterial(color, hasFace) {
  if (hasFace) {
    return new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide });
  }
  return blackMaterial;
}

function Cubie({ position, colors, animation }) {
  const groupRef = useRef();
  const { x, y, z } = position;

  useFrame((_state, _delta) => {
    if (!animation?.active) return;

    const { axis, angle, layer, direction, progress, duration } = animation;
    const targetAngle = direction * angle;
    const currentAngle = (progress / duration) * targetAngle;

    let shouldRotate = false;
    if (axis === 'x' && Math.round(x) === layer) shouldRotate = true;
    if (axis === 'y' && Math.round(y) === layer) shouldRotate = true;
    if (axis === 'z' && Math.round(z) === layer) shouldRotate = true;

    if (shouldRotate && groupRef.current) {
      groupRef.current.rotation[axis] = currentAngle;
    }
  });

  return (
    <group ref={groupRef} position={[x * (CUBIE_SIZE + CUBIE_GAP), y * (CUBIE_SIZE + CUBIE_GAP), z * (CUBIE_SIZE + CUBIE_GAP)]}>
      {faceConfig.map(({ face, normal, rotation }) => {
        const hasFace = colors[face];
        const color = hasFace ? FACE_COLORS[colors[face]] || colors[face] : '#111111';
        const material = createFaceMaterial(color, hasFace);
        
        return (
          <mesh
            key={face}
            position={[normal[0] * CUBIE_SIZE / 2, normal[1] * CUBIE_SIZE / 2, normal[2] * CUBIE_SIZE / 2]}
            rotation={rotation}
            geometry={new THREE.PlaneGeometry(CUBIE_SIZE, CUBIE_SIZE)}
            material={material}
          />
        );
      })}
    </group>
  );
}

function AnimationController({ 
  animationQueue, 
  currentAnimation, 
  setCurrentAnimation, 
  queueIndex, 
  setQueueIndex, 
  onQueueComplete 
}) {
  useFrame((_state, delta) => {
    if (!currentAnimation || !currentAnimation.active) return;

    const newProgress = currentAnimation.progress + delta * 1000;
    
    if (newProgress >= currentAnimation.duration) {
      setCurrentAnimation(prev => ({ ...prev, progress: currentAnimation.duration, active: false, completed: true }));
      
      setTimeout(() => {
        if (queueIndex < animationQueue.length - 1) {
          setQueueIndex(q => q + 1);
        } else {
          setCurrentAnimation(null);
          setQueueIndex(0);
          if (onQueueComplete) onQueueComplete();
        }
      }, 100);
    } else {
      setCurrentAnimation(prev => ({ ...prev, progress: newProgress }));
    }
  });

  return null;
}

export function RubiksCube3DAnimated({ cubeState, animationQueue, onQueueComplete }) {
  const [currentAnimation, setCurrentAnimation] = useState(null);
  const [queueIndex, setQueueIndex] = useState(0);
  const cubies = getCubieData(cubeState);

  useEffect(() => {
    if (animationQueue.length === 0) {
      setCurrentAnimation(null);
      setQueueIndex(0);
      return;
    }

    if (queueIndex < animationQueue.length) {
      const anim = animationQueue[queueIndex];
      setCurrentAnimation({ ...anim, active: true, progress: 0, completed: false });
    }
  }, [animationQueue, queueIndex]);

  return (
    <Canvas
      camera={{ position: [3, 3, 5], fov: 40 }}
      style={{ width: '100%', height: '100%', background: '#1a1a2e' }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <directionalLight position={[-5, -5, -5]} intensity={0.5} />
      
      <group>
        {cubies.map((cubie, index) => (
          <Cubie
            key={index}
            position={cubie.position}
            colors={cubie.colors}
            animation={currentAnimation}
          />
        ))}
      </group>
      
      <AnimationController
        animationQueue={animationQueue}
        currentAnimation={currentAnimation}
        setCurrentAnimation={setCurrentAnimation}
        queueIndex={queueIndex}
        setQueueIndex={setQueueIndex}
        onQueueComplete={onQueueComplete}
      />
      
      <OrbitControls 
        enableZoom={true} 
        enablePan={true} 
        autoRotate={!currentAnimation?.active}
        autoRotateSpeed={0.5}
      />
    </Canvas>
  );
}

const MOVE_CONFIG = {
  R: { axis: 'x', layer: 1, angle: Math.PI / 2 },
  'Rprime': { axis: 'x', layer: 1, angle: -Math.PI / 2 },
  R2: { axis: 'x', layer: 1, angle: Math.PI },
  L: { axis: 'x', layer: -1, angle: -Math.PI / 2 },
  'Lprime': { axis: 'x', layer: -1, angle: Math.PI / 2 },
  L2: { axis: 'x', layer: -1, angle: Math.PI },
  U: { axis: 'y', layer: 1, angle: -Math.PI / 2 },
  'Uprime': { axis: 'y', layer: 1, angle: Math.PI / 2 },
  U2: { axis: 'y', layer: 1, angle: Math.PI },
  D: { axis: 'y', layer: -1, angle: Math.PI / 2 },
  'Dprime': { axis: 'y', layer: -1, angle: -Math.PI / 2 },
  D2: { axis: 'y', layer: -1, angle: Math.PI },
  F: { axis: 'z', layer: 1, angle: -Math.PI / 2 },
  'Fprime': { axis: 'z', layer: 1, angle: Math.PI / 2 },
  F2: { axis: 'z', layer: 1, angle: Math.PI },
  B: { axis: 'z', layer: -1, angle: Math.PI / 2 },
  'Bprime': { axis: 'z', layer: -1, angle: -Math.PI / 2 },
  B2: { axis: 'z', layer: -1, angle: Math.PI },
};

function normalizeMove(move) {
  return move
    .replace(/'/g, 'prime')
    .replace(/2/g, '2');
}

export function createAnimationQueue(moves, duration = 500) {
  console.log('Input moves:', moves);
  const result = moves.map(move => {
    const normalized = normalizeMove(move);
    const config = MOVE_CONFIG[normalized];
    if (!config) {
      console.warn('Unknown move:', move, '->', normalized);
      return null;
    }
    return {
      ...config,
      direction: config.angle > 0 ? 1 : -1,
      duration,
      move: normalized,
    };
  }).filter(Boolean);
  console.log('Animation queue:', result);
  return result;
}