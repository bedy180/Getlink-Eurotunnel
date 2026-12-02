'use client';

import * as THREE from 'three';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BORDER_Z, CUT_Z, NORTH_X, SERVICE_X, TUNNEL_LEN as L, TUNNEL_R as R, TUNNEL_Y as Y, frame } from '@/lib/journey';
import { LAMP_SPACING, LAMP_U, SECTION, borderSignTexture, liningTextures, sectionTexture } from './textures';

const LAMP_ANGLE = LAMP_U * Math.PI * 2;
const LAMP_X = R * 0.95 * Math.sin(LAMP_ANGLE);
const LAMP_Y = Y - R * 0.95 * Math.cos(LAMP_ANGLE);

/** Instances of one geometry along the bore, every `step` metres (multiples of the lamp spacing loop seamlessly). */
function Repeat({ geometry, material, step, offset = 0, transform }: { geometry: THREE.BufferGeometry; material: THREE.Material; step: number; offset?: number; transform?: (m: THREE.Object3D) => void }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = Math.floor((L - 30) / step);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, -15 - offset - i * step);
      o.rotation.set(0, 0, 0);
      transform?.(o);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [count, offset, step, transform]);
  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />;
}

export function Tunnel() {
  const parts = useMemo(() => {
    const { map, emissiveMap } = liningTextures();
    for (const t of [map, emissiveMap]) t.repeat.set(1, L / LAMP_SPACING);
    const lining = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: new THREE.Color('#ffd9a8'), emissiveIntensity: 1.4, roughness: 0.9, side: THREE.BackSide, transparent: true });
    const concrete = new THREE.MeshStandardMaterial({ color: '#77746d', roughness: 0.95 });
    const metal = new THREE.MeshStandardMaterial({ color: '#5d6066', roughness: 0.5, metalness: 0.7 });
    const pipe = new THREE.MeshStandardMaterial({ color: '#4f6b76', roughness: 0.45, metalness: 0.3 });
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 4.6, 3.8), toneMapped: false });
    const exit = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 4.2, 1.6), toneMapped: false });
    const door = new THREE.MeshStandardMaterial({ color: '#c9c3b2', roughness: 0.7 });
    const hole = new THREE.MeshBasicMaterial({ color: '#030304' });
    const sign = new THREE.MeshBasicMaterial({ map: borderSignTexture(), toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) });
    const bore = new THREE.CylinderGeometry(R, R, L, 72, 1, true).rotateX(Math.PI / 2).translate(0, Y, -L / 2);
    return { lining, concrete, metal, pipe, lamp, exit, door, hole, sign, bore, emissiveMap, map };
  }, []);

  const geos = useMemo(() => ({
    lamp: new THREE.BoxGeometry(0.12, 0.16, 1.5).translate(LAMP_X, LAMP_Y, 0),
    bracket: new THREE.BoxGeometry(0.07, 0.5, 0.07).translate(0, 6.16, 0),
    door: new THREE.BoxGeometry(0.14, 2.15, 1.5).translate(-3.6, 2.25, 0),
    exit: new THREE.BoxGeometry(0.07, 0.26, 0.72).translate(-3.52, 3.62, 0),
    prd: new THREE.CircleGeometry(0.95, 28),
  }), []);
  const prdTransform = useMemo(() => (o: THREE.Object3D) => {
    const a = LAMP_ANGLE - 0.55;
    o.position.x = R * 0.995 * Math.sin(a); o.position.y = Y - R * 0.995 * Math.cos(a);
    o.lookAt(0, Y, o.position.z);
  }, []);

  const treadmill = useRef<THREE.Group>(null);
  const cruise = useRef(0);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  useFrame((state, dt) => {
    const { lining, emissiveMap, map } = parts;
    // Lights keep streaming past at cruising speed even when the reader stops scrolling.
    const moving = frame.inside > 0.5 && frame.act > 2.9 && frame.act < 8.5 && frame.xray < 0.05 && !frame.reduceMotion;
    cruise.current = (cruise.current + (moving ? 39 * Math.min(dt, 0.05) : 0)) % LAMP_SPACING;
    if (treadmill.current) treadmill.current.position.z = cruise.current;
    map.offset.y = emissiveMap.offset.y = cruise.current / LAMP_SPACING;
    lining.opacity = 1 - frame.xray;
    lining.depthWrite = frame.xray < 0.5;
    lining.visible = frame.xray < 0.99;
    lining.emissiveIntensity = 1.1 + 1.6 * (1 - frame.night);
    // Two real lamps nearest to the camera light up the train as it passes them.
    const j0 = Math.floor(-(state.camera.position.z - cruise.current) / LAMP_SPACING - 0.5);
    lights.current.forEach((light, i) => {
      if (!light) return;
      light.position.set(LAMP_X + 0.4, LAMP_Y, -(j0 + i + 0.5) * LAMP_SPACING + cruise.current);
      light.intensity = frame.inside * (1 - frame.xray) * (14 + 22 * (1 - frame.night));
    });
  });

  return <group>
    <mesh geometry={parts.bore} material={parts.lining} renderOrder={-1} />
    {/* Track slab, walkway (service-tunnel side), cooling pipes, cable trays, catenary */}
    <mesh material={parts.concrete} position={[0, -0.77, -L / 2]}><boxGeometry args={[6.6, 1.24, L]} /></mesh>
    {[-0.7175, 0.7175].map((x) => <mesh key={x} material={parts.metal} position={[x, -0.075, -L / 2]}><boxGeometry args={[0.07, 0.15, L]} /></mesh>)}
    <mesh material={parts.concrete} position={[-2.78, 0.58, -L / 2]}><boxGeometry args={[1.1, 1.17, L]} /></mesh>
    <mesh material={parts.metal} position={[-2.22, 2.12, -L / 2]}><boxGeometry args={[0.05, 0.05, L]} /></mesh>
    {[[3.32, 1.62], [2.98, 0.98]].map(([x, y]) => <mesh key={x} material={parts.pipe} position={[x, y, -L / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, L, 14, 1, true]} /></mesh>)}
    <mesh material={parts.metal} position={[3.0, 4.5, -L / 2]}><boxGeometry args={[0.36, 0.07, L]} /></mesh>
    <mesh material={parts.metal} position={[-3.05, 4.62, -L / 2]}><boxGeometry args={[0.3, 0.07, L]} /></mesh>
    <mesh material={parts.metal} position={[0, 5.92, -L / 2]}><boxGeometry args={[0.025, 0.025, L]} /></mesh>
    <group ref={treadmill}>
      <Repeat geometry={geos.lamp} material={parts.lamp} step={LAMP_SPACING} offset={LAMP_SPACING / 2 - 15} />
      <Repeat geometry={geos.bracket} material={parts.metal} step={LAMP_SPACING * 2} offset={3} />
      <Repeat geometry={geos.door} material={parts.door} step={LAMP_SPACING * 10} offset={40} />
      <Repeat geometry={geos.exit} material={parts.exit} step={LAMP_SPACING * 10} offset={40} />
      <Repeat geometry={geos.prd} material={parts.hole} step={LAMP_SPACING * 7} offset={20} transform={prdTransform} />
    </group>
    {/* Franco-British border marker */}
    <mesh material={parts.sign} position={[-3.32, 4.05, BORDER_Z]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[4.4, 1.1]} /></mesh>
    {[0, 1].map((i) => <pointLight key={i} ref={(l) => { lights.current[i] = l; }} color="#ffe2b8" distance={22} decay={1.6} intensity={0} />)}
  </group>;
}

/** Engineering x-ray: the cut face at CUT_Z, three bores drawn as light, sea above. */
export function CrossSection() {
  const group = useRef<THREE.Group>(null);
  const card = useRef<THREE.MeshBasicMaterial>(null);
  const lines = useMemo(() => {
    const p: number[] = [];
    const seg = (a: number[], b: number[]) => p.push(...a, ...b);
    const ring = (x: number, y: number, z: number, r: number, n = 40) => {
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
        seg([x + Math.cos(a0) * r, y + Math.sin(a0) * r, z], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z]);
      }
    };
    const z0 = CUT_Z + 0.4, z1 = CUT_Z + 420; // just behind the section cut, which clips z < CUT_Z
    for (const [x, r] of [[0, R], [SERVICE_X, 2.4], [NORTH_X, R]]) {
      for (let z = z0; z <= z1; z += 7) ring(x, Y, z, r, 36);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; seg([x + Math.cos(a) * r, Y + Math.sin(a) * r, z0], [x + Math.cos(a) * r, Y + Math.sin(a) * r, z1]); }
    }
    // Cross-passages (every 375 m in reality) linking each running tunnel to the service tunnel.
    for (let z = z0 + 40; z < z1; z += 125) {
      for (const [xa, xb] of [[-R, SERVICE_X + 2.4], [SERVICE_X - 2.4, NORTH_X + R]]) {
        for (const [dy, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) seg([xa, Y + dy, z + dz], [xb, Y + dy, z + dz]);
      }
    }
    // Piston-relief ducts (every 250 m) arching over the service tunnel between the running tunnels.
    for (let z = z0 + 83; z < z1; z += 83) {
      for (const dz of [-1, 1]) {
        let prev: number[] | null = null;
        for (let i = 0; i <= 24; i++) {
          const t = i / 24, x = NORTH_X * t, y = Y + R + Math.sin(Math.PI * t) * 4.2;
          const pt = [x, y, z + dz];
          if (prev) seg(prev, pt);
          prev = pt;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  const lineMat = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color(2.3, 1.65, 0.3), toneMapped: false, transparent: true, opacity: 0, depthWrite: false }), []);
  const sectionMap = useMemo(sectionTexture, []);
  const wave = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(161 * 3), 3));
    return g;
  }, []);
  const ferry = useRef<THREE.Group>(null);
  useFrame((state) => {
    const x = frame.xray;
    if (group.current) group.current.visible = x > 0.01;
    if (x <= 0.01) return;
    lineMat.opacity = x;
    if (card.current) card.current.opacity = x;
    const t = state.clock.elapsedTime;
    const rough = frame.shake > 0 ? 2.6 : 0.6;
    const pos = wave.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= 160; i++) {
      const wx = SECTION.x0 + (i / 160) * (SECTION.x1 - SECTION.x0);
      pos.setXYZ(i, wx, SECTION.sea + Math.sin(wx * 0.12 + t * 1.4) * rough * 0.5 + Math.sin(wx * 0.31 - t * 2.1) * rough * 0.25, CUT_Z + 0.1);
    }
    pos.needsUpdate = true;
    if (ferry.current) {
      ferry.current.position.x = -70 + ((t * 2.2) % 120);
      ferry.current.rotation.z = Math.sin(t * 1.3) * 0.012 * rough;
    }
  });
  return <group ref={group} visible={false}>
    <lineSegments geometry={lines} material={lineMat} />
    <mesh position={[(SECTION.x0 + SECTION.x1) / 2, (SECTION.y0 + SECTION.y1) / 2, CUT_Z + 0.3]}>
      <planeGeometry args={[SECTION.x1 - SECTION.x0, SECTION.y1 - SECTION.y0]} />
      <meshBasicMaterial ref={card} map={sectionMap} transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
    </mesh>
    <line>
      <primitive object={wave} attach="geometry" />
      <lineBasicMaterial color={new THREE.Color(0.9, 2.2, 2.4)} toneMapped={false} />
    </line>
    <group ref={ferry} position={[-40, SECTION.sea, CUT_Z + 14]}>
      <mesh position={[0, -1.2, 0]}><boxGeometry args={[30, 5, 7]} /><meshStandardMaterial color="#0d1a22" roughness={0.6} /></mesh>
      <mesh position={[-2, 3.4, 0]}><boxGeometry args={[17, 4.4, 6]} /><meshStandardMaterial color="#e8e6df" roughness={0.6} /></mesh>
      <mesh position={[-2, 3.6, -3.05]}><boxGeometry args={[15, 0.5, 0.05]} /><meshBasicMaterial color={new THREE.Color(3, 2.6, 1.8)} toneMapped={false} /></mesh>
      <mesh position={[3, 7, 0]}><boxGeometry args={[1.6, 3, 1.6]} /><meshStandardMaterial color="#c2352b" roughness={0.5} /></mesh>
    </group>
  </group>;
}
