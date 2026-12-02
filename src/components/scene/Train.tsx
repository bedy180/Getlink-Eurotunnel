'use client';

import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { frame } from '@/lib/journey';
import { labelTexture } from './textures';

export const LOCO_LEN = 22; // Class 9: ~22 m, three two-axle bogies
export const CAR_PITCH = 26.5; // 26 m carriages + gangway
export const CAR_COUNT = 18;
const LOCO_W = 2.8;

const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const box = (w: number, h: number, l: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);
const wheel = (x: number, y: number, z: number, r: number) => new THREE.CylinderGeometry(r, r, 0.16, 18).rotateZ(Math.PI / 2).translate(x, y, z);

/** Side profile of the cab (x = length from the nose, y = height above rail), extruded across the width. */
function profileExtrude(shape: THREE.Shape, width: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 12, steps: 1 });
  g.rotateY(-Math.PI / 2);
  g.translate((width - bevel * 2) / 2, 0, 0);
  return g;
}

let shared: ReturnType<typeof buildShared> | null = null;
function buildShared() {
  // ---------- Locomotive ----------
  const body = new THREE.Shape();
  body.moveTo(0.06, 1.02);
  body.lineTo(0.02, 1.95);
  body.quadraticCurveTo(0.05, 2.28, 0.34, 2.48);
  body.lineTo(1.32, 3.7);
  body.quadraticCurveTo(1.62, 4.14, 2.15, 4.16);
  body.lineTo(LOCO_LEN - 0.35, 4.16);
  body.quadraticCurveTo(LOCO_LEN, 4.16, LOCO_LEN, 3.82);
  body.lineTo(LOCO_LEN, 1.02);
  body.closePath();
  const locoBody = profileExtrude(body, LOCO_W, 0.12);

  const nose = new THREE.Shape();
  nose.moveTo(0.06, 1.02);
  nose.lineTo(0.02, 1.95);
  nose.quadraticCurveTo(0.05, 2.28, 0.34, 2.48);
  nose.lineTo(0.58, 2.78);
  nose.lineTo(1.55, 2.78);
  nose.lineTo(1.55, 1.02);
  nose.closePath();
  const locoYellow = merge([
    profileExtrude(nose, LOCO_W + 0.03, 0.135),
    box(LOCO_W + 0.03, 0.14, LOCO_LEN - 1.9, 0, 2.18, 1.55 + (LOCO_LEN - 1.9) / 2),
  ]);

  const dark: THREE.BufferGeometry[] = [
    box(LOCO_W + 0.025, 0.62, LOCO_LEN - 1.9, 0, 1.33, 1.55 + (LOCO_LEN - 1.9) / 2), // skirt
    box(LOCO_W + 0.03, 0.62, 1.15, 0, 3.32, 2.45), // cab side windows
    box(LOCO_W + 0.03, 0.5, 0.9, 0, 3.15, LOCO_LEN - 3.2), // engine-room grilles
    box(LOCO_W + 0.03, 0.5, 0.9, 0, 3.15, LOCO_LEN - 7.5),
    box(2.6, 0.32, 0.2, 0, 1.1, -0.02), // buffer beam
    box(1.7, 0.3, 3.6, 0, 4.3, 8.5), // roof equipment
    box(1.2, 0.36, 2.2, 0, 4.32, 12.6),
    box(1.9, 0.22, 4.4, 0, 4.27, 18.6),
  ];
  for (const z of [4.2, 11, 17.8]) {
    dark.push(box(2.3, 0.62, 3.3, 0, 0.66, z));
    for (const dz of [-1.05, 1.05]) for (const x of [-0.78, 0.78]) dark.push(wheel(x, 0.55, z + dz, 0.55));
  }
  // Pantograph (lowered arm + raised head touching the 25 kV contact wire)
  const pz = 15.6;
  dark.push(box(1.3, 0.12, 1.4, 0, 4.36, pz));
  const arm = (y0: number, z0: number, y1: number, z1: number) => {
    const len = Math.hypot(y1 - y0, z1 - z0);
    const g = new THREE.BoxGeometry(0.07, 0.07, len);
    g.rotateX(-Math.atan2(y1 - y0, z1 - z0));
    g.translate(0, (y0 + y1) / 2, (z0 + z1) / 2);
    return g;
  };
  for (const x of [-0.45, 0.45]) {
    const a = arm(4.42, pz + 0.5, 5.15, pz - 0.6); a.translate(x, 0, 0); dark.push(a);
    const b = arm(5.15, pz - 0.6, 5.84, pz + 0.1); b.translate(x, 0, 0); dark.push(b);
  }
  dark.push(box(1.95, 0.05, 0.22, 0, 5.87, pz + 0.1));
  const locoDark = merge(dark);

  // Windscreen: a glossy pane laid on the raked cab front.
  const screen = new THREE.PlaneGeometry(2.25, 1.3);
  const slope = new THREE.Vector2(1.32 - 0.34, 3.7 - 2.48).normalize();
  const n = new THREE.Vector3(0, slope.x, -slope.y);
  screen.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n));
  screen.translate(0, 3.09 + n.y * 0.14, 0.83 + n.z * 0.14);

  // ---------- Double-deck carriage ----------
  const s = new THREE.Shape();
  const w = 2.0, y0 = 1.05, y1 = 5.45, rt = 0.5, rb = 0.12;
  s.moveTo(-w + rb, y0); s.lineTo(w - rb, y0); s.quadraticCurveTo(w, y0, w, y0 + rb);
  s.lineTo(w, y1 - rt); s.quadraticCurveTo(w, y1, w - rt, y1);
  s.lineTo(-w + rt, y1); s.quadraticCurveTo(-w, y1, -w, y1 - rt);
  s.lineTo(-w, y0 + rb); s.quadraticCurveTo(-w, y0, -w + rb, y0);
  const shell = new THREE.ExtrudeGeometry(s, { depth: 25.6, bevelEnabled: false, curveSegments: 8 });
  shell.translate(0, 0, -12.8);
  const ribs = Array.from({ length: 19 }, (_, i) => box(4.05, 3.7, 0.09, 0, 3.2, -11.7 + i * 1.3));
  const carBody = merge([shell, ...ribs, box(4.05, 0.09, 25.6, 0, 1.55, 0)]);
  const carWindows = merge(Array.from({ length: 18 }, (_, i) => box(4.04, 0.44, 0.82, 0, i < 9 ? 2.2 : 4.2, -11 + (i % 9) * 2.75)));
  const carDark = merge([
    box(3.0, 0.42, 25.2, 0, 0.82, 0),
    box(3.45, 4.1, 0.95, 0, 3.15, 13.25), // gangway bellows
    box(3.2, 0.06, 24.8, 0, 5.47, 0),
    ...[-9.6, 9.6].flatMap((z) => [box(2.5, 0.55, 3.0, 0, 0.6, z), ...[-0.95, 0.95].flatMap((dz) => [-0.72, 0.72].map((x) => wheel(x, 0.45, z + dz, 0.42)))]),
  ]);

  const plate = labelTexture([{ text: '9802', size: 76, color: '#f1eee6', y: 66 }], 256, 128, '#15171b');
  const materials = {
    paint: new THREE.MeshPhysicalMaterial({ color: '#f3f2ee', roughness: 0.3, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.14 }),
    yellow: new THREE.MeshPhysicalMaterial({ color: '#f2b705', roughness: 0.38, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    dark: new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.6, metalness: 0.45 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#0a0e13', roughness: 0.04, metalness: 0.6, clearcoat: 1 }),
    carriage: new THREE.MeshStandardMaterial({ color: '#d9dad6', roughness: 0.42, metalness: 0.5 }),
    windows: new THREE.MeshStandardMaterial({ color: '#2a2c30', emissive: '#ffcf8f', emissiveIntensity: 0.2, roughness: 0.2 }),
    plate: new THREE.MeshBasicMaterial({ map: plate }),
    head: new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.6, 6), toneMapped: false }),
    tail: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.3, 0.25), toneMapped: false }),
  };
  return { locoBody, locoYellow, locoDark, screen, carBody, carWindows, carDark, materials };
}
const getShared = () => (shared ??= buildShared());

function Loco({ tail = false, ...props }: { tail?: boolean } & JSX.IntrinsicElements['group']) {
  const g = getShared();
  const m = g.materials;
  return <group {...props}>
    <mesh geometry={g.locoBody} material={m.paint} castShadow receiveShadow />
    <mesh geometry={g.locoYellow} material={m.yellow} castShadow />
    <mesh geometry={g.locoDark} material={m.dark} castShadow />
    <mesh geometry={g.screen} material={m.glass} />
    {[-1, 1].map((side) => <mesh key={side} material={m.plate} position={[side * (LOCO_W / 2 + 0.03), 2.95, 6.2]} rotation={[0, side * Math.PI / 2, 0]}><planeGeometry args={[1.5, 0.75]} /></mesh>)}
    {[-0.82, 0.82].map((x) => <mesh key={x} material={tail ? m.tail : m.head} position={[x, 1.72, -0.16]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.15, 20]} /></mesh>)}
    <mesh material={tail ? m.tail : m.head} position={[0, 3.98, 0.95]} rotation={[0.9, Math.PI, 0]}><circleGeometry args={[0.1, 16]} /></mesh>
  </group>;
}

function Carriages({ count, start }: { count: number; start: number }) {
  const g = getShared();
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (const ref of refs) {
      if (!ref.current) continue;
      for (let i = 0; i < count; i++) ref.current.setMatrixAt(i, m.makeTranslation(0, 0, start + 12.8 + i * CAR_PITCH));
      ref.current.instanceMatrix.needsUpdate = true;
      ref.current.computeBoundingSphere();
    }
  });
  return <>
    <instancedMesh ref={refs[0]} args={[g.carBody, g.materials.carriage, count]} castShadow receiveShadow />
    <instancedMesh ref={refs[1]} args={[g.carWindows, g.materials.windows, count]} />
    <instancedMesh ref={refs[2]} args={[g.carDark, g.materials.dark, count]} castShadow />
  </>;
}

/** Soft additive cone, visible in the dark bore. */
function Beam() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uStrength: { value: 0 } },
    vertexShader: 'varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = -position.z / 46.0; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uStrength; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float a = uStrength * pow(1.0 - clamp(vZ,0.0,1.0), 2.2) * edge * 0.16; gl_FragColor = vec4(vec3(1.0,0.95,0.85) * a, a); }',
  }), []);
  const geo = useMemo(() => new THREE.ConeGeometry(3.4, 46, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -23), []);
  useFrame(() => { material.uniforms.uStrength.value = Math.max(frame.inside, frame.night * 0.7) * (1 - frame.xray * 0.7); });
  return <mesh geometry={geo} material={material} position={[0, 1.9, -0.3]} />;
}

export function Shuttle({ x = 0, front = 0, live = false, cars = CAR_COUNT }: { x?: number; front?: number; live?: boolean; cars?: number }) {
  const group = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);
  const spark = useRef<THREE.Mesh>(null);
  const rearStart = LOCO_LEN + 0.6 + cars * CAR_PITCH;
  useLayoutEffect(() => { if (spot.current && target.current) spot.current.target = target.current; }, []);
  useFrame(() => {
    if (!live || !group.current) return;
    group.current.position.z = -frame.d;
    const dark = Math.max(frame.inside, frame.night, frame.xray);
    const m = getShared().materials;
    m.windows.emissiveIntensity = 0.25 + 2.2 * dark;
    if (spot.current) spot.current.intensity = 40 + 900 * dark;
    if (spark.current) {
      const on = frame.inside > 0.5 && Math.random() < 0.06 + Math.min(0.2, frame.speed / 400);
      spark.current.visible = on;
      if (on) spark.current.scale.setScalar(0.5 + Math.random() * 1.4);
    }
  });
  return <group ref={group} position={[x, 0, live ? -frame.d : front]}>
    <Loco />
    <Carriages count={cars} start={LOCO_LEN + 0.6} />
    <Loco tail position={[0, 0, rearStart + LOCO_LEN]} rotation={[0, Math.PI, 0]} />
    {live && <>
      <spotLight ref={spot} position={[0, 2.2, -0.6]} angle={0.55} penumbra={0.75} distance={160} decay={1.4} color="#fff1dc" />
      <object3D ref={target} position={[0, 1.4, -40]} />
      <Beam />
      <mesh ref={spark} position={[0, 5.9, 15.7]} visible={false}><sphereGeometry args={[0.09, 8, 8]} /><meshBasicMaterial color={new THREE.Color(4, 6, 12)} toneMapped={false} /></mesh>
    </>}
  </group>;
}
