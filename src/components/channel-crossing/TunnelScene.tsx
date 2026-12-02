'use client';

import type { Language } from '@/data/crossingData';

type Props = {
  progress: number;
  language: Language;
  dark: boolean;
  reduceMotion: boolean;
  depth: number;
};

const W = 1000;
const H = 440;
const TUNNEL_X0 = 30;
const TUNNEL_X1 = 970;
const TRAIN_W = 392;
const TRAIN_Y = 268; // top of the train; rails sit at TRAIN_Y + 44
const RING_XS = Array.from({ length: 22 }, (_, i) => TUNNEL_X0 + 22 + i * 43);
const DROPPERS = Array.from({ length: 19 }, (_, i) => TUNNEL_X0 + 30 + i * 50);

function wavePath(y: number, amp: number, wl: number, width: number) {
  let d = `M0 ${y}`;
  for (let x = 0; x < width; x += wl) {
    d += ` q${wl / 4} ${-amp} ${wl / 2} 0 t${wl / 2} 0`;
  }
  return `${d} V${y + 160} H0 Z`;
}

const CAR_COLORS = ['#e8eef2', '#f0b44c', '#5b8fb9', '#d96a52', '#9fb3c0'];

export function TunnelScene({ progress, language, dark, reduceMotion, depth }: Props) {
  const fr = language === 'fr';
  const trainX = TUNNEL_X0 + (progress / 100) * (TUNNEL_X1 - TUNNEL_X0 - TRAIN_W);
  const trainCenter = trainX + TRAIN_W / 2;
  const motionClass = reduceMotion ? 'scene-still' : 'scene-live';

  return (
    <svg
      className={`h-auto w-full ${motionClass} ${dark ? 'scene-dark' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={fr
        ? 'Coupe du tunnel sous la Manche : la navette électrique LeShuttle circule entre Calais / Coquelles et Folkestone, sous la mer, le fond marin et la marne crayeuse.'
        : 'Cross-section of the Channel Tunnel: the electric LeShuttle train runs between Calais / Coquelles and Folkestone beneath the sea, the seabed and chalk marl.'}
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1a33" /><stop offset="1" stopColor="#14365a" /></linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1fa3c4" /><stop offset=".55" stopColor="#0f6c97" /><stop offset="1" stopColor="#0a3f66" /></linearGradient>
        <linearGradient id="sediment" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9a77e" /><stop offset="1" stopColor="#7d7058" /></linearGradient>
        <linearGradient id="marl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b8f9a" /><stop offset="1" stopColor="#2d3d4b" /></linearGradient>
        <linearGradient id="bore" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10222f" /><stop offset=".5" stopColor="#0a1822" /><stop offset="1" stopColor="#13293a" /></linearGradient>
        <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bff6ff" stopOpacity=".5" /><stop offset="1" stopColor="#bff6ff" stopOpacity="0" /></linearGradient>
        <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6f9fb" /><stop offset=".6" stopColor="#c9d6de" /><stop offset="1" stopColor="#8fa3b0" /></linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff6c8" stopOpacity=".75" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></linearGradient>
        <radialGradient id="lampGlow"><stop offset="0" stopColor="#ffffff" /><stop offset=".4" stopColor="#fff2b0" stopOpacity=".7" /><stop offset="1" stopColor="#fff2b0" stopOpacity="0" /></radialGradient>
        <filter id="blur6" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="6" /></filter>
        <clipPath id="boreClip"><rect x={TUNNEL_X0} y="222" width={TUNNEL_X1 - TUNNEL_X0} height="96" rx="48" /></clipPath>
      </defs>

      {/* Sky and land */}
      <rect width={W} height="82" fill="url(#sky)" />
      <g fill="#fff" opacity=".7">
        <circle cx="300" cy="18" r="1.2" /><circle cx="470" cy="30" r="1" /><circle cx="640" cy="14" r="1.3" /><circle cx="780" cy="34" r="1" /><circle cx="210" cy="40" r="1" />
      </g>

      {/* Sea */}
      <rect y="76" width={W} height="110" fill="url(#water)" />
      <g className="rays" style={{ mixBlendMode: 'screen' }}>
        <polygon points="260,76 300,76 380,186 300,186" fill="url(#ray)" />
        <polygon points="450,76 480,76 530,186 470,186" fill="url(#ray)" />
        <polygon points="620,76 665,76 740,186 660,186" fill="url(#ray)" />
      </g>
      <g className="wave wave-a" opacity=".55"><path d={wavePath(78, 4, 80, 2200)} fill="#5fd3ea" opacity=".35" /></g>
      <g className="wave wave-b"><path d={wavePath(84, 5, 110, 2200)} fill="#2aa7c8" opacity=".5" /></g>
      <path d="M0 77 q20 -4 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#c8f6ff" strokeWidth="1.5" opacity=".6" />

      {/* Seabed sediment and chalk marl */}
      <path d="M0 176 Q160 170 300 186 T560 190 T800 180 Q900 172 1000 178 V214 H0 Z" fill="url(#sediment)" />
      <path d="M0 200 Q200 192 380 208 T700 204 T1000 198 V440 H0 Z" fill="url(#marl)" />
      <g fill="none" stroke="#d7e2e8" strokeWidth="1.5" opacity=".22">
        <path d="M0 360 Q250 345 500 362 T1000 352" />
        <path d="M0 395 Q250 382 520 398 T1000 388" />
        <path d="M0 425 Q300 414 560 428 T1000 418" />
      </g>
      <text x="500" y="203" textAnchor="middle" className="scene-label" fill="#2c3b2b" opacity=".75" fontSize="11">{fr ? 'SÉDIMENTS DU FOND MARIN' : 'SEABED SEDIMENT'}</text>
      <text x="500" y="428" textAnchor="middle" className="scene-label" fill="#cfdde5" opacity=".65" fontSize="11">{fr ? 'MARNE CRAYEUSE · ROCHE ÉTANCHE' : 'CHALK MARL · WATERTIGHT ROCK'}</text>

      {/* Land and stations */}
      <path d="M0 52 H96 Q126 56 148 100 Q172 168 236 182 L236 214 H0 Z" fill="#26433d" />
      <path d="M0 52 H96 Q126 56 148 100 Q172 150 214 168" fill="none" stroke="#7fe0bf" strokeWidth="2" opacity=".7" />
      <path d="M1000 52 H904 Q874 56 852 100 Q828 168 764 182 L764 214 H1000 Z" fill="#2b4440" />
      <path d="M1000 52 H904 Q874 56 852 100 Q828 150 786 168" fill="none" stroke="#9fe8ff" strokeWidth="2" opacity=".7" />
      <g>
        <rect x="52" y="30" width="3" height="24" fill="#cfe9ef" /><path d="M55 30 h26 v12 h-26z" fill="#2b6fd1" /><path d="M68 30 h6 v12 h-6z" fill="#fff" /><path d="M55 34 h26 v4 h-26z" fill="#fff" opacity="0" />
        <path d="M81 30 h0" /><circle cx="54" cy="52" r="5" fill="#34e3b4" /><circle cx="54" cy="52" r="10" fill="none" stroke="#34e3b4" strokeOpacity=".5" className="pulse-ring" />
        <text x="40" y="22" className="scene-label" fill="#d7f7ff" fontSize="13" fontWeight="700">CALAIS / COQUELLES</text>
        <text x="40" y="74" className="scene-label" fill="#9cc7d6" fontSize="10">{fr ? 'FRANCE' : 'FRANCE'}</text>
      </g>
      <g>
        <rect x="945" y="30" width="3" height="24" fill="#cfe9ef" /><path d="M948 30 h26 v12 h-26z" fill="#e8eef2" /><path d="M948 34 h26 M948 38 h26" stroke="#d8483c" strokeWidth="3" /><path d="M957 30 v12" stroke="#d8483c" strokeWidth="3" />
        <circle cx="947" cy="52" r="5" fill="#ffb84d" /><circle cx="947" cy="52" r="10" fill="none" stroke="#ffb84d" strokeOpacity=".5" className="pulse-ring" />
        <text x="960" y="22" textAnchor="end" className="scene-label" fill="#ffe6b8" fontSize="13" fontWeight="700">FOLKESTONE</text>
        <text x="960" y="74" textAnchor="end" className="scene-label" fill="#d8b98a" fontSize="10">{fr ? 'ROYAUME-UNI' : 'UNITED KINGDOM'}</text>
      </g>
      <text x="500" y="126" textAnchor="middle" className="scene-label" fill="#d2f5ff" opacity=".85" fontSize="12">{fr ? 'MANCHE · PAS-DE-CALAIS' : 'ENGLISH CHANNEL · STRAIT OF DOVER'}</text>

      {/* Depth gauge following the train */}
      <g style={{ transform: `translateX(${trainCenter}px)` }} className="depth-gauge">
        <line x1="0" y1="82" x2="0" y2="240" stroke="#ffd36b" strokeWidth="1.5" strokeDasharray="4 4" opacity=".85" />
        <circle cx="0" cy="82" r="3" fill="#ffd36b" />
        <g transform="translate(8 140)">
          <rect width="70" height="22" rx="11" fill="#08182a" stroke="#ffd36b" strokeWidth="1.2" />
          <text x="35" y="15" textAnchor="middle" fill="#ffd36b" fontSize="12" fontWeight="700" className="scene-mono">{depth > 0 ? `−${depth}` : '0'} m</text>
        </g>
      </g>

      {/* Service tunnel */}
      <rect x={TUNNEL_X0 + 20} y="340" width={TUNNEL_X1 - TUNNEL_X0 - 40} height="40" rx="20" fill="#0a1822" stroke="#cfd9de" strokeWidth="3" opacity=".95" />
      <line x1={TUNNEL_X0 + 50} y1="368" x2={TUNNEL_X1 - 50} y2="368" stroke="#5f7683" strokeWidth="2" />
      <g fill="#6ee7d4" opacity=".9">
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={90 + i * 75} cy="348" r="2" />)}
      </g>
      <text x="500" y="358" textAnchor="middle" className="scene-label" fill="#7fd9cd" fontSize="10.5">{fr ? 'TUNNEL DE SERVICE · LIAISONS TOUS LES 375 M' : 'SERVICE TUNNEL · CROSS-PASSAGES EVERY 375 M'}</text>
      {[130, 280, 430, 580, 730, 880].map((x) => <rect key={x} x={x} y="318" width="8" height="22" fill="#0a1822" stroke="#cfd9de" strokeWidth="1" opacity=".8" />)}

      {/* Rail tunnel */}
      <rect x={TUNNEL_X0 - 6} y="216" width={TUNNEL_X1 - TUNNEL_X0 + 12} height="108" rx="54" fill="#d9e2e6" opacity=".9" />
      <rect x={TUNNEL_X0} y="222" width={TUNNEL_X1 - TUNNEL_X0} height="96" rx="48" fill="url(#bore)" />
      <g clipPath="url(#boreClip)">
        {RING_XS.map((x) => <path key={x} d={`M${x} 222 V318`} stroke="#3c586a" strokeWidth="2.5" opacity=".75" />)}
        <rect x={TUNNEL_X0} y="226" width={TUNNEL_X1 - TUNNEL_X0} height="6" fill="#6ff0ff" opacity=".22" filter="url(#blur6)" className="bore-glow" />
        <line x1={TUNNEL_X0} y1="228" x2={TUNNEL_X1} y2="228" stroke="#9ff6ff" strokeWidth="1.5" opacity=".85" />
        {RING_XS.filter((_, i) => i % 2 === 0).map((x) => <circle key={x} cx={x + 21} cy="228" r="2.6" fill="#e0ffff" className="bore-lamp" />)}
        {/* Catenary 25 000 V */}
        {DROPPERS.map((x) => <path key={x} d={`M${x} 232 V247`} stroke="#9fb4c0" strokeWidth="1.2" opacity=".7" />)}
        <path d={`M${TUNNEL_X0} 248 H${TUNNEL_X1}`} stroke="#ffd36b" strokeWidth="2" opacity=".95" />
        <path d={`M${TUNNEL_X0} 243 H${TUNNEL_X1}`} stroke="#8fa3b0" strokeWidth="1.2" opacity=".8" />
        {/* Track */}
        <rect x={TUNNEL_X0} y="313" width={TUNNEL_X1 - TUNNEL_X0} height="5" fill="#2c3a44" />
        {Array.from({ length: 46 }, (_, i) => <rect key={i} x={TUNNEL_X0 + 6 + i * 21} y="314" width="9" height="4" fill="#4d6070" />)}
        <path d={`M${TUNNEL_X0} 312 H${TUNNEL_X1}`} stroke="#d5dde2" strokeWidth="2" />
      </g>
      <g className="catenary-tag" transform="translate(66 252)">
        <rect width="86" height="17" rx="8.5" fill="#241b05" stroke="#ffd36b" strokeWidth="1" />
        <text x="43" y="12.5" textAnchor="middle" fill="#ffd36b" fontSize="10.5" fontWeight="700" className="scene-mono">⚡ 25 000 V</text>
      </g>

      {/* Train */}
      <g className="train" style={{ transform: `translate(${trainX}px, ${TRAIN_Y}px)` }}>
        {/* Wind / motion lines behind the train */}
        <g className="wind" stroke="#bff6ff" strokeLinecap="round" strokeWidth="2" opacity=".7">
          <path d="M-14 14 H-60" strokeDasharray="14 10" />
          <path d="M-10 26 H-78" strokeDasharray="20 12" />
          <path d="M-14 38 H-52" strokeDasharray="10 8" />
        </g>
        {/* Headlight beam and glow */}
        <polygon points={`${TRAIN_W - 6},30 ${TRAIN_W + 150},6 ${TRAIN_W + 150},44 ${TRAIN_W - 6},36`} fill="url(#beam)" className="beam" />
        {/* Rear locomotive */}
        <g transform="translate(66 0) scale(-1 1)">
          <path d="M0 8 Q0 0 8 0 H34 Q52 2 60 20 L66 36 Q66 44 56 44 H0 Z" fill="url(#body)" stroke="#8fa3b0" strokeWidth="1" />
          <path d="M6 30 H62" stroke="#0d5fb5" strokeWidth="5" />
          <path d="M36 6 Q50 8 55 20 H36 Z" fill="#12263a" />
        </g>
        <circle cx="6" cy="31" r="2.6" fill="#ff5a4d" />
        {/* Carriages */}
        {Array.from({ length: 6 }, (_, i) => {
          const x = 68 + i * 43;
          return (
            <g key={i} transform={`translate(${x} 0)`}>
              <rect x="0" y="6" width="42" height="38" rx="3" fill="url(#body)" stroke="#8fa3b0" strokeWidth="1" />
              <rect x="0" y="6" width="42" height="5" rx="2" fill="#a9bac4" />
              <rect x="3" y="14" width="36" height="17" rx="2" fill="#0f2233" />
              {/* vehicle silhouette */}
              <g fill={CAR_COLORS[i % CAR_COLORS.length]}>
                {i % 3 === 2
                  ? <><rect x="6" y="19" width="22" height="10" rx="1" /><rect x="28" y="22" width="9" height="7" rx="1" /></>
                  : <><path d="M6 29 V25 Q6 22 10 22 L14 18 H26 L31 22 Q36 22 36 26 V29 Z" /><path d="M15 19.5 H25 L28 22 H13 Z" fill="#12263a" opacity=".8" /></>}
              </g>
              <rect x="3" y="33" width="36" height="1.5" fill="#0d5fb5" />
              <path d="M0 38 H42" stroke="#0d5fb5" strokeWidth="3" />
              <circle cx="9" cy="44" r="3.5" fill="#1d2a33" /><circle cx="33" cy="44" r="3.5" fill="#1d2a33" />
            </g>
          );
        })}
        {/* Front locomotive (aerodynamic nose) */}
        <g transform={`translate(${TRAIN_W - 68} 0)`}>
          <path d="M0 8 Q0 0 8 0 H32 Q52 2 62 20 L68 36 Q68 44 58 44 H0 Z" fill="url(#body)" stroke="#8fa3b0" strokeWidth="1" />
          <path d="M0 30 H66" stroke="#0d5fb5" strokeWidth="5" />
          <path d="M30 5 Q50 8 58 21 H30 Z" fill="#12263a" />
          <path d="M34 8 Q44 10 49 18 H34 Z" fill="#6ff0ff" opacity=".25" />
          <text x="14" y="25" fill="#0d3a73" fontSize="8" fontWeight="800" className="scene-mono">LeShuttle</text>
        </g>
        {/* Pantographs */}
        <g stroke="#1d2a33" strokeWidth="1.6" fill="none">
          <path d="M26 0 L36 -14 L46 0 M36 -14 L36 -20" />
          <path d={`M${TRAIN_W - 50} 0 L${TRAIN_W - 40} -14 L${TRAIN_W - 30} 0 M${TRAIN_W - 40} -14 L${TRAIN_W - 40} -20`} />
          <path d={`M30 -20 H42 M${TRAIN_W - 46} -20 H${TRAIN_W - 34}`} strokeWidth="2.4" stroke="#ffd36b" />
        </g>
        {/* Headlights */}
        <circle cx={TRAIN_W - 5} cy="32" r="14" fill="url(#lampGlow)" className="lamp" />
        <circle cx={TRAIN_W - 5} cy="32" r="3.2" fill="#fff" />
      </g>
    </svg>
  );
}
