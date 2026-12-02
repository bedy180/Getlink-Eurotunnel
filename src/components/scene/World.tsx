'use client';

import * as THREE from 'three';
import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode, ChromaticAberrationEffect } from 'postprocessing';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CUT_Z, PORTAL_UK, TUNNEL_Y, anchors, clamp, frame, smooth } from '@/lib/journey';
import { Shuttle } from './Train';
import { CrossSection, Tunnel } from './Tunnel';
import { Landscape, SUN_DIR } from './Landscape';

type V3 = [number, number, number];
/** Camera script. `rel` poses are offsets from the train's nose; others are world positions. */
type Key = { a: number; d: number; cam: V3; look: V3; rel?: boolean; fov: number };
const KEYS: Key[] = [
  // Coquelles: low three-quarter on the nose
  { a: 0, d: -430, cam: [7.2, 1.25, -14.5], look: [3.4, 2.4, 4], rel: true, fov: 30 },
  { a: 0.85, d: -418, cam: [13, 2.3, -5], look: [0, 2.6, 7], rel: true, fov: 33 },
  // Side tracking shot: the shuttle slides past
  { a: 1.2, d: -395, cam: [21, 3.1, 14], look: [0, 2.7, 14], rel: true, fov: 28 },
  { a: 1.95, d: -165, cam: [21, 3.1, 300], look: [0, 2.7, 300], rel: true, fov: 28 },
  // Crane over the cutting, then dive ahead of the nose into the bore
  { a: 2.3, d: -110, cam: [34, 27, 135], look: [-4, 3, 0], fov: 36 },
  { a: 2.6, d: -40, cam: [3.5, 7, -7], look: [0, 3, -45], rel: true, fov: 44 },
  { a: 2.85, d: 20, cam: [0, 3.3, -10], look: [0, 2.9, -60], rel: true, fov: 56 },
  // In the bore: turn to face the oncoming nose, ride the roof, squeeze along the side
  { a: 3.08, d: 150, cam: [0.9, 1.9, -36], look: [0, 2.5, 0], rel: true, fov: 34 },
  { a: 3.35, d: 280, cam: [-1.3, 4.0, -9], look: [0.2, 2.6, 3], rel: true, fov: 46 },
  { a: 3.7, d: 440, cam: [0.4, 5.55, 2], look: [0, 4.6, 40], rel: true, fov: 50 },
  { a: 4.0, d: 580, cam: [2.9, 2.3, 30], look: [-1.2, 3.0, 6], rel: true, fov: 50 },
  // X-ray: step out through the lining, pull back to the cross-section
  { a: 4.3, d: 650, cam: [26, 6, 4], look: [0, 2.6, 4], rel: true, fov: 40 },
  { a: 4.7, d: 735, cam: [12, 38, CUT_Z - 140], look: [-4, 27, CUT_Z], fov: 38 },
  { a: 5.05, d: 765, cam: [-1, 7, CUT_Z - 50], look: [-12, 4, CUT_Z], fov: 38 },
  // Border: back on the axis, the nose bursts through the section towards us
  { a: 5.3, d: 805, cam: [0.5, 3.4, CUT_Z - 70], look: [0, 2.8, CUT_Z], fov: 46 },
  { a: 5.65, d: 945, cam: [-2.0, 3.5, -7], look: [1.2, 2.6, 5], rel: true, fov: 48 },
  // History: between train and wall, carriages streaming past
  { a: 6.1, d: 1060, cam: [2.95, 3.8, 6], look: [2.6, 3.3, 40], rel: true, fov: 54 },
  { a: 6.9, d: 1300, cam: [2.95, 3.6, 150], look: [2.6, 3.2, 190], rel: true, fov: 54 },
  // Family break: calm, above the carriage roofs
  { a: 7.3, d: 1380, cam: [0, 5.75, 60], look: [0, 5.2, 110], rel: true, fov: 46 },
  { a: 7.95, d: 1450, cam: [0, 5.75, 30], look: [0, 5.2, 80], rel: true, fov: 46 },
  // Exit: face forward again and chase the light at the end of the bore
  { a: 8.15, d: 1510, cam: [2.6, 4.2, 4], look: [-3.8, 4, 4], rel: true, fov: 50 },
  { a: 8.4, d: 1650, cam: [0, 3.3, -6], look: [0, 3.0, -80], rel: true, fov: 56 },
  { a: 8.7, d: 1800, cam: [0, 3.8, -16], look: [0, 3.4, -90], rel: true, fov: 50 },
  { a: 9.0, d: 1910, cam: [-28, 8, -12], look: [0, 3, -6], rel: true, fov: 38 },
  // Folkestone: crane up over the terminal and the chalk downs
  { a: 9.5, d: 2040, cam: [-34, 26, -60], look: [0, 4, 40], rel: true, fov: 40 },
  { a: 10, d: 2150, cam: [-60, 52, -140], look: [0, 6, 110], rel: true, fov: 42 },
];

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const tmp = { a: new THREE.Vector3(), b: new THREE.Vector3(), la: new THREE.Vector3(), lb: new THREE.Vector3(), da: new THREE.Vector3(), db: new THREE.Vector3(), v: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() };
const resolve = (out: THREE.Vector3, p: V3, rel: boolean | undefined, nose: number) => out.set(p[0], p[1], rel ? nose + p[2] : p[2]);

function Director() {
  const { camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const smoothAct = useRef(frame.act);
  const lastD = useRef(KEYS[0].d);
  useFrame((state, dt) => {
    const delta = Math.min(dt, 0.05);
    // A little inertia on top of Lenis keeps the camera cinematic.
    smoothAct.current += (frame.act - smoothAct.current) * (1 - Math.exp(-delta * (frame.reduceMotion ? 30 : 5)));
    const a = clamp(smoothAct.current, 0, KEYS[KEYS.length - 1].a);
    let i = 0;
    while (i < KEYS.length - 2 && a > KEYS[i + 1].a) i++;
    const k0 = KEYS[i], k1 = KEYS[i + 1];
    const t = clamp((a - k0.a) / (k1.a - k0.a));
    const e = ease(t);
    const d = k0.d + (k1.d - k0.d) * t;
    frame.speed = Math.abs(d - lastD.current) / Math.max(delta, 1e-3);
    lastD.current = d;
    frame.d = d;
    const nose = -d;
    resolve(tmp.a, k0.cam, k0.rel, nose); resolve(tmp.b, k1.cam, k1.rel, nose);
    resolve(tmp.la, k0.look, k0.rel, nose); resolve(tmp.lb, k1.look, k1.rel, nose);
    tmp.da.subVectors(tmp.la, tmp.a).normalize();
    tmp.db.subVectors(tmp.lb, tmp.b).normalize();
    camera.position.lerpVectors(tmp.a, tmp.b, e);
    tmp.v.lerpVectors(tmp.da, tmp.db, e).normalize();
    // Hand-held feel: breathing, pointer parallax, and the "remous" shake.
    const time = state.clock.elapsedTime;
    tmp.right.crossVectors(tmp.v, camera.up).normalize();
    tmp.up.crossVectors(tmp.right, tmp.v).normalize();
    const still = frame.reduceMotion ? 0 : 1;
    const scale = clamp(camera.position.distanceTo(tmp.la) * 0.02, 0.06, 1.4);
    camera.position.addScaledVector(tmp.right, (frame.pointerX * 0.5 + Math.sin(time * 0.31) * 0.12) * scale * still);
    camera.position.addScaledVector(tmp.up, (frame.pointerY * 0.3 + Math.sin(time * 0.43) * 0.08) * scale * still);
    if (frame.shake > 0) {
      frame.shake -= delta;
      const s = 0.09 * scale * still;
      camera.position.x += (Math.sin(time * 61) + Math.sin(time * 37)) * s;
      camera.position.y += (Math.sin(time * 53) + Math.cos(time * 29)) * s;
    }
    camera.lookAt(tmp.v.multiplyScalar(30).add(camera.position));
    // Portrait screens: open the vertical FOV so the shot keeps most of its width.
    const widen = Math.pow(Math.max(1, (1.2 * size.height) / size.width), 0.7);
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(k0.fov + (k1.fov - k0.fov) * e) / 2) * widen));
    cam.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // Environment factors derived from where the camera is.
    const p = camera.position;
    const along = smooth(0, 12, -p.z) * smooth(0, 12, p.z - PORTAL_UK);
    const radial = 1 - smooth(3.6, 5.5, Math.hypot(p.x, p.y - TUNNEL_Y));
    frame.xray = smooth(4.12, 4.42, a) * (1 - smooth(5.08, 5.26, a));
    frame.inside = along * radial * (1 - frame.xray);

    // HTML anchors (x-ray callouts, treasure markers) follow their 3D points.
    for (const [, anchor] of anchors) {
      const el = anchor.el;
      if (!el) continue;
      tmp.v.set(anchor.pos[0], anchor.pos[1], anchor.rel ? nose + anchor.pos[2] : anchor.pos[2]).project(camera);
      const visible = a >= anchor.from && a <= anchor.to && tmp.v.z < 1 && Math.abs(tmp.v.x) < 0.94 && Math.abs(tmp.v.y) < 0.9;
      if (visible) el.style.transform = `translate3d(${((tmp.v.x + 1) / 2) * size.width}px, ${((1 - tmp.v.y) / 2) * size.height}px, 0)`;
      if (visible !== anchor.shown) {
        anchor.shown = visible;
        el.dataset.visible = visible ? 'true' : 'false';
      }
    }
  }, -1);
  return null;
}

const C = {
  dayFog: new THREE.Color('#d6cfc2'), nightFog: new THREE.Color('#090c12'), tunnelFog: new THREE.Color('#040405'), litTunnelFog: new THREE.Color('#1a1916'), xray: new THREE.Color('#071420'),
};

/** Fog, lights and exposure follow the camera (inside/outside) and the UI theme (night). */
function Atmosphere({ night }: { night: boolean }) {
  const { scene, gl } = useThree();
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fog = useMemo(() => new THREE.FogExp2('#d6cfc2', 0.002), []);
  const bg = useMemo(() => new THREE.Color(), []);
  const inner = useMemo(() => new THREE.Color(), []);
  // X-ray section cut: keeps z ≥ CUT_Z. Always one plane (parked far away) so shaders never recompile.
  const cut = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6), []);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.fog = fog;
    scene.background = bg;
    gl.shadowMap.autoUpdate = false;
    gl.clippingPlanes = [cut];
    return () => { env.dispose(); pmrem.dispose(); };
  }, [bg, cut, fog, gl, scene]);
  useFrame((state, dt) => {
    frame.night += ((night ? 1 : 0) - frame.night) * (1 - Math.exp(-Math.min(dt, 0.05) * 2.2));
    const n = frame.night, inside = frame.inside, x = frame.xray;
    cut.constant = x > 0.6 ? -CUT_Z : 1e6;
    // Light at the end of the tunnel: the last few hundred metres fog towards daylight.
    const exit = smooth(PORTAL_UK + 360, PORTAL_UK + 20, state.camera.position.z) * inside;
    inner.copy(C.tunnelFog).lerp(C.litTunnelFog, 1 - n).lerp(C.dayFog, exit * 0.9);
    fog.color.copy(C.dayFog).lerp(C.nightFog, n).lerp(inner, inside);
    fog.density = (0.0019 + n * 0.0012 + inside * 0.03 * (1 - exit * 0.7)) * (1 - x);
    bg.copy(fog.color).lerp(C.xray, x);
    scene.environmentIntensity = (1 - inside * 0.8) * (1 - n * 0.75) * (1 - x * 0.4);
    if (hemi.current) hemi.current.intensity = (1.25 - n * 1.05) * (1 - inside * 0.85) + x * 0.9 + inside * (1 - n) * 0.35;
    if (sun.current) {
      sun.current.intensity = 2.6 * (1 - n * 0.92) * (1 - inside) * (1 - x);
      // Shadow frustum follows the camera's focus; maps only refresh outdoors.
      const focus = tmp.v.set(0, 2, state.camera.position.z - 18);
      sun.current.position.copy(focus).addScaledVector(SUN_DIR, 120);
      sun.current.target.position.copy(focus);
      sun.current.target.updateMatrixWorld();
      gl.shadowMap.needsUpdate = inside < 0.9 && x < 0.5;
    }
  });
  return <>
    <hemisphereLight ref={hemi} args={['#dfe6ee', '#5d5448', 1.2]} />
    <directionalLight ref={sun} color="#ffe2c2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
      shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-near={10} shadow-camera-far={300} />
  </>;
}

function Effects() {
  // The wrapper's ref typing is off by one level; the instance is what we get at runtime.
  const ca = useRef<ChromaticAberrationEffect>(null) as unknown as React.RefObject<typeof ChromaticAberrationEffect> & { current: ChromaticAberrationEffect | null };
  const offset = useMemo(() => new THREE.Vector2(0.0004, 0.0004), []);
  useFrame(() => {
    const k = 0.0003 + Math.min(0.0024, frame.speed * 0.000012) * (0.3 + frame.inside);
    offset.set(k, k);
    if (ca.current) ca.current.offset = offset;
  });
  return <EffectComposer multisampling={0}>
    <Bloom mipmapBlur intensity={0.85} luminanceThreshold={1} luminanceSmoothing={0.2} radius={0.72} />
    <ChromaticAberration ref={ca} offset={offset} radialModulation modulationOffset={0.35} />
    <Vignette offset={0.28} darkness={0.62} />
    <Noise opacity={0.028} />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
  </EffectComposer>;
}

/** Drops resolution when frames get slow, so phones stay smooth. */
function Governor() {
  const { setDpr } = useThree();
  const samples = useRef<number[]>([]);
  const dpr = useRef(Math.min(window.devicePixelRatio, 1.75));
  useFrame((_, dt) => {
    samples.current.push(dt);
    if (samples.current.length < 90) return;
    const avg = samples.current.reduce((s, v) => s + v, 0) / samples.current.length;
    samples.current = [];
    if (avg > 1 / 42 && dpr.current > 0.75) { dpr.current = Math.max(0.75, dpr.current - 0.25); setDpr(dpr.current); }
    else if (avg < 1 / 58 && dpr.current < Math.min(window.devicePixelRatio, 1.75)) { dpr.current += 0.25; setDpr(dpr.current); }
  });
  return null;
}

function World({ night, onReady }: { night: boolean; onReady: () => void }) {
  return <Canvas
    className="!fixed inset-0"
    dpr={[0.75, 1.75]}
    shadows="soft"
    gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
    camera={{ fov: 30, near: 0.1, far: 9000, position: [7, 1.3, 415] }}
    onCreated={({ gl }) => { gl.localClippingEnabled = false; requestAnimationFrame(() => onReady()); }}
    fallback={null}
    aria-hidden
  >
    <Director />
    <Atmosphere night={night} />
    <Landscape />
    <Tunnel />
    <CrossSection />
    <Shuttle live />
    <Governor />
    <Effects />
  </Canvas>;
}

export default memo(World);
