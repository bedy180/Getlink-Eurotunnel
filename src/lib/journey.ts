/**
 * Shared journey state. `frame` is mutated by the scroll engine and the 3D director
 * every frame and read without React re-renders (HUD polls it a few times a second).
 */
export const ACTS = ['hero', 'train', 'portal', 'tunnel', 'xray', 'border', 'stories', 'family', 'exit', 'arrival'] as const;
export const ACT_COUNT = ACTS.length;

/** World layout, in metres. The train runs towards −z; its nose sits at z = −d. */
export const TUNNEL_LEN = 1800;
export const PORTAL_UK = -TUNNEL_LEN;
export const TUNNEL_R = 3.8;
export const TUNNEL_Y = 2.6; // bore centre above rail level
export const SERVICE_X = -15; // service tunnel (4.80 m)
export const NORTH_X = -30; // running tunnel north (UK → FR)
export const CUT_Z = -800; // x-ray cross-section plane
export const BORDER_Z = -955;
export const D_START = -430;
export const D_END = 2150;

/** Real-world figures used by the telemetry. */
export const TOTAL_KM = 50.45;

export const frame = {
  act: 0, // 0 … ACT_COUNT, continuous journey coordinate driven by scroll
  d: D_START, // damped train distance, written by the director
  speed: 0, // m/s in world units, written by the director
  inside: 0, // camera inside the bore (0..1)
  xray: 0, // cross-section mode (0..1)
  night: 0, // 3D darkness that follows the UI theme (0..1)
  shake: 0, // seconds of camera shake left
  pointerX: 0,
  pointerY: 0,
  reduceMotion: false,
};

/** Acts at which crossing events fire, in either scroll direction. */
export const MILESTONES = { tunnelIn: 2.8, remous: 4.55, border: 5.5, family: 7.2, tunnelOut: 8.62 } as const;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Distance along the tunnel, from the French portal. */
export const kmAt = (d: number) => clamp(d / TUNNEL_LEN) * TOTAL_KM;
/** Schematic depth below sea level: −75 m at the lowest point. */
export const depthAt = (d: number) => {
  const p = clamp(d / TUNNEL_LEN);
  return p <= 0 || p >= 1 ? 0 : Math.round(75 * Math.pow(Math.sin(Math.PI * p), 0.55));
};
/** Speed profile: accelerate through the terminal, cruise at 140 km/h, brake into Folkestone. */
export const kmhAt = (d: number) => {
  if (d < 0) return Math.round(20 + 60 * smooth(D_START, 0, d));
  if (d < TUNNEL_LEN) return Math.round(80 + 60 * smooth(0, 160, d) - 30 * smooth(TUNNEL_LEN - 200, TUNNEL_LEN, d));
  return Math.round(110 * (1 - smooth(TUNNEL_LEN, D_END, d)));
};
export const ukSide = (d: number) => d > -BORDER_Z;

/** Live crossing: fraction of the 35 minutes → journey act (terminal, tunnel, arrival). */
const LIVE_MAP: [number, number][] = [[0, 0], [0.05, 1.9], [0.11, 2.85], [0.87, 8.6], [1, ACT_COUNT]];
export const actForTime = (p: number) => {
  for (let i = 1; i < LIVE_MAP.length; i++) {
    const [t0, a0] = LIVE_MAP[i - 1], [t1, a1] = LIVE_MAP[i];
    if (p <= t1) return a0 + ((p - t0) / (t1 - t0)) * (a1 - a0);
  }
  return ACT_COUNT;
};

/** HTML elements pinned to 3D points (x-ray callouts, treasure markers). Positioned by the director. */
export type Anchor = { el: HTMLElement | null; pos: [number, number, number]; rel?: boolean; from: number; to: number; shown?: boolean };
export const anchors = new Map<string, Anchor>();
export const registerAnchor = (id: string, def: Omit<Anchor, 'el'>) => (el: HTMLElement | null) => {
  if (el) anchors.set(id, { ...def, el });
  else anchors.delete(id);
};

/** Treasure hunt: six markers hidden along the journey. */
export const MARKERS = [
  { id: 'quai', pos: [-5.2, 3.4, 18] as [number, number, number], rel: true, from: 0, to: 1.05 },
  { id: 'portail', pos: [-30, 9.5, 3.4] as [number, number, number], from: 2.05, to: 2.62 },
  { id: 'pantographe', pos: [0, 5.6, 15] as [number, number, number], rel: true, from: 3.55, to: 3.98 },
  { id: 'service', pos: [SERVICE_X, TUNNEL_Y, CUT_Z] as [number, number, number], from: 4.5, to: 5.12 },
  { id: 'frontiere', pos: [-3.5, 3.6, BORDER_Z] as [number, number, number], from: 5.3, to: 5.85 },
  { id: 'falaises', pos: [-130, 46, -1620] as [number, number, number], from: 8.85, to: 9.3 }, // the arrival panel covers the sky after 9.3
] as const;
export type MarkerId = (typeof MARKERS)[number]['id'];
