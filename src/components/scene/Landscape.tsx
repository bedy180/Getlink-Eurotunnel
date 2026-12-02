'use client';

import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NORTH_X, PORTAL_UK, TUNNEL_R as R, TUNNEL_Y as Y, frame } from '@/lib/journey';
import { concreteTexture } from './textures';
import { Shuttle } from './Train';

export const SUN_DIR = new THREE.Vector3(-0.42, 0.2, 0.88).normalize();
const FR = [0, 1150] as const; // Coquelles terminal, +z of the French portal
const UK = [PORTAL_UK, PORTAL_UK - 1100] as const; // Folkestone terminal

/** Gradient sky with a low dawn sun, blended to night by the UI theme. */
function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uNight: { value: 0 }, uSun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uNight; uniform vec3 uSun; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 dayTop = vec3(0.56,0.66,0.74), dayHor = vec3(0.96,0.86,0.76);
        vec3 nightTop = vec3(0.012,0.016,0.03), nightHor = vec3(0.06,0.08,0.11);
        vec3 col = mix(mix(dayHor, dayTop, smoothstep(-0.02, 0.55, h)), mix(nightHor, nightTop, smoothstep(-0.02, 0.5, h)), uNight);
        float s = max(dot(vDir, uSun), 0.0);
        col += (1.0 - uNight) * (vec3(1.0,0.78,0.52) * pow(s, 9.0) * 0.45 + vec3(1.2,1.0,0.8) * pow(s, 900.0) * 6.0);
        col += uNight * vec3(0.6,0.7,0.9) * pow(s, 1800.0) * 3.0;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }), []);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    mat.uniforms.uNight.value = frame.night;
    mesh.current?.position.copy(state.camera.position);
  });
  return <mesh ref={mesh} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[4500, 32, 16]} /></mesh>;
}

function Ground() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(4200, 6400, 140, 200).rotateX(-Math.PI / 2).translate(-200, -0.42, -900);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const field = Math.sin(x * 0.011 + Math.sin(z * 0.004) * 2) * Math.cos(z * 0.009);
      const chalk = z < PORTAL_UK ? 0.25 : 0;
      c.setRGB(0.52 + field * 0.05 + chalk, 0.53 + field * 0.06 + chalk * 0.9, 0.43 + chalk * 0.8);
      col.set([c.r, c.g, c.b], i * 3);
      // Gentle swell away from the line, flat near the tracks
      const away = Math.min(1, Math.max(0, (Math.abs(x + 10) - 60) / 300));
      pos.setY(i, -0.42 + away * (Math.sin(z * 0.006) * 9 + Math.cos(x * 0.004) * 7 + 8));
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughness={1} /></mesh>;
}

/** Instanced copies of one geometry at given positions. */
function Many({ geometry, material, at, shadow }: { geometry: THREE.BufferGeometry; material: THREE.Material; at: [number, number, number][]; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    at.forEach((p, i) => ref.current!.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])));
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [at]);
  return <instancedMesh ref={ref} args={[geometry, material, at.length]} castShadow={shadow} receiveShadow />;
}

const range = (a: number, b: number, step: number) => Array.from({ length: Math.floor(Math.abs(b - a) / step) + 1 }, (_, i) => a + Math.sign(b - a) * i * step);

function Track({ x, from, to }: { x: number; from: number; to: number }) {
  const len = Math.abs(to - from), mid = (from + to) / 2;
  const m = useMaterials();
  const sleepers = useMemo(() => range(from, to, 0.65).map((z) => [x, -0.09, z] as [number, number, number]), [from, to, x]);
  const masts = useMemo(() => range(from, to, 48).map((z) => [x, 0, z] as [number, number, number]), [from, to, x]);
  return <>
    <mesh material={m.ballast} position={[x, -0.36, mid]} receiveShadow><boxGeometry args={[4.4, 0.5, len]} /></mesh>
    <Many geometry={m.sleeperGeo} material={m.sleeper} at={sleepers} />
    {[-0.7175, 0.7175].map((dx) => <mesh key={dx} material={m.rail} position={[x + dx, -0.075, mid]} castShadow><boxGeometry args={[0.07, 0.15, len]} /></mesh>)}
    <mesh material={m.rail} position={[x, 5.92, mid]}><boxGeometry args={[0.025, 0.025, len]} /></mesh>
    <mesh material={m.rail} position={[x, 7.1, mid]}><boxGeometry args={[0.03, 0.03, len]} /></mesh>
    <Many geometry={m.mastGeo} material={m.mast} at={masts} shadow />
  </>;
}

/** Terrain above the bores: fragments inside either running tunnel are discarded, so hills never block the view inside. */
function drill<M extends THREE.Material>(material: M) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDrill;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvDrill = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDrill;')
      .replace('void main() {', `void main() {
        if (vDrill.z < 0.5 && vDrill.z > ${(PORTAL_UK - 0.5).toFixed(1)} && (distance(vDrill.xy, vec2(0.0, ${Y.toFixed(2)})) < ${(R + 0.08).toFixed(2)} || distance(vDrill.xy, vec2(${NORTH_X.toFixed(1)}, ${Y.toFixed(2)})) < ${(R + 0.08).toFixed(2)})) discard;`);
  };
  return material;
}

let materials: ReturnType<typeof makeMaterials> | null = null;
function makeMaterials() {
  const concrete = concreteTexture();
  concrete.repeat.set(8, 2);
  return {
    ballast: new THREE.MeshStandardMaterial({ color: '#6d665d', roughness: 1 }),
    sleeper: new THREE.MeshStandardMaterial({ color: '#8b877e', roughness: 0.95 }),
    rail: new THREE.MeshStandardMaterial({ color: '#8a8d92', roughness: 0.3, metalness: 0.9 }),
    mast: new THREE.MeshStandardMaterial({ color: '#6c7076', roughness: 0.6, metalness: 0.6 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#c9c4b8', map: concrete, roughness: 0.92 }),
    canopy: new THREE.MeshStandardMaterial({ color: '#e9e7e1', roughness: 0.5, metalness: 0.2 }),
    edge: new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: 0.6 }),
    grass: drill(new THREE.MeshStandardMaterial({ color: '#7e8466', roughness: 1 })),
    chalk: drill(new THREE.MeshStandardMaterial({ color: '#e8e4d8', roughness: 0.95 })),
    lampHead: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 3.4), toneMapped: false }),
    sleeperGeo: new THREE.BoxGeometry(2.5, 0.16, 0.26),
    mastGeo: mergeGeometries([new THREE.BoxGeometry(0.28, 7.8, 0.28).translate(3.7, 3.9, 0), new THREE.BoxGeometry(4.3, 0.12, 0.12).translate(1.6, 7.3, 0)]),
    poleGeo: new THREE.CylinderGeometry(0.22, 0.32, 24, 10).translate(0, 12, 0),
    headGeo: new THREE.BoxGeometry(1.8, 0.35, 1.0).translate(0, 24.1, 0),
  };
}
const useMaterials = () => (materials ??= makeMaterials());

/** Portal headwall with the two running-tunnel mouths. Faces +z (France) or −z (England). */
function Portal({ z, facing }: { z: number; facing: 1 | -1 }) {
  const m = useMaterials();
  const geo = useMemo(() => {
    // Built mirrored for England, then turned round, so the bores keep their x positions.
    const X = (x: number) => x * facing;
    const s = new THREE.Shape();
    s.moveTo(X(-52), -1); s.lineTo(X(22), -1); s.lineTo(X(22), 13.5); s.lineTo(X(-52), 13.5); s.closePath();
    const theta = Math.asin(Y / R);
    for (const cx of [X(0), X(NORTH_X)]) {
      const h = new THREE.Path();
      h.moveTo(cx + R * Math.cos(-theta), 0);
      h.absarc(cx, Y, R, -theta, Math.PI + theta, false);
      h.closePath();
      s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 2 });
    if (facing === -1) g.rotateY(Math.PI);
    return g;
  }, [facing]);
  return <group position={[0, 0, z]}>
    <mesh geometry={geo} material={m.concrete} castShadow receiveShadow />
    {/* Cutting behind the headwall and the hill the bores dive into */}
    <mesh material={facing === 1 ? m.grass : m.chalk} position={[-15, 6, -facing * 34]} receiveShadow><boxGeometry args={[78, 14, 62]} /></mesh>
    <mesh material={facing === 1 ? m.grass : m.chalk} position={[-15, -6, -facing * 330]} scale={[150, 34, 300]} receiveShadow><sphereGeometry args={[1, 40, 20]} /></mesh>
    {[-1, 1].map((side) => <mesh key={side} material={m.concrete} position={[side === 1 ? 26 : -56, 3, facing * 18]} rotation={[0, side * facing * 0.35, 0]} castShadow receiveShadow><boxGeometry args={[2, 9, 34]} /></mesh>)}
  </group>;
}

function Terminal({ from, to, side }: { from: number; to: number; side: 1 | -1 }) {
  const m = useMaterials();
  const len = Math.abs(to - from), mid = (from + to) / 2;
  const poles = useMemo(() => range(from, to, 70).flatMap((z) => [[-9.5, 0, z], [8.5, 0, z], [-21, 0, z + 35]] as [number, number, number][]), [from, to]);
  const columns = useMemo(() => range(from + 20, to - 20 * side, 14).map((z) => [-7.4, 3, z] as [number, number, number]), [from, to, side]);
  const colGeo = useMemo(() => new THREE.BoxGeometry(0.35, 6, 0.35), []);
  return <group>
    <mesh material={m.concrete} position={[-5.6, 0.45, mid]} receiveShadow castShadow><boxGeometry args={[6.4, 0.9, len]} /></mesh>
    <mesh material={m.edge} position={[-2.44, 0.91, mid]}><boxGeometry args={[0.16, 0.02, len]} /></mesh>
    <mesh material={m.canopy} position={[-6.2, 6.2, mid]} castShadow receiveShadow><boxGeometry args={[8.2, 0.35, len - 40]} /></mesh>
    <Many geometry={colGeo} material={m.mast} at={columns} shadow />
    <Many geometry={m.poleGeo} material={m.mast} at={poles} shadow />
    <Many geometry={m.headGeo} material={m.lampHead} at={poles} />
  </group>;
}

export function Landscape() {
  const group = useRef<THREE.Group>(null);
  const m = useMaterials();
  useFrame(() => {
    if (group.current) group.current.visible = frame.xray < 0.6;
    const glow = 0.6 + frame.night * 4.4;
    m.lampHead.color.setRGB(glow, glow * 0.88, glow * 0.7);
  });
  return <group ref={group}>
    <Sky />
    <Ground />
    {/* Main line, plus the parallel loading tracks at each terminal */}
    <Track x={0} from={FR[1]} to={0} />
    <Track x={0} from={UK[0]} to={UK[1]} />
    <Track x={13} from={FR[1]} to={120} />
    <Track x={-15} from={FR[1]} to={200} />
    <Track x={13} from={UK[0] - 120} to={UK[1]} />
    {/* Parked clear of the act-1 side shot, which films the live train from x 13–21 */}
    <Shuttle x={13} front={640} cars={16} />
    <Shuttle x={-15} front={290} cars={14} />
    <Shuttle x={13} front={PORTAL_UK - 640} cars={12} />
    <Terminal from={380} to={980} side={1} />
    <Terminal from={PORTAL_UK - 60} to={PORTAL_UK - 380} side={-1} />
    <Portal z={0} facing={1} />
    <Portal z={PORTAL_UK} facing={-1} />
    {/* Ridge over the bores between the portals */}
    <mesh material={m.grass} position={[-15, 3, PORTAL_UK / 2]} receiveShadow><boxGeometry args={[160, 12, -PORTAL_UK - 300]} /></mesh>
    {/* North Downs above Folkestone: chalk scarps */}
    {[[-130, -1620, 110, 52], [95, -1700, 90, 36], [-260, -2300, 160, 70], [180, -2500, 140, 45]].map(([x, z, r, h]) => <mesh key={x + z} material={m.chalk} position={[x, -8, z]} scale={[r, h, r * 1.3]} receiveShadow><sphereGeometry args={[1, 36, 18]} /></mesh>)}
  </group>;
}
