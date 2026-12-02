'use client';

import { useEffect, useRef, useState } from 'react';
import type { Copy } from '@/lib/copy';
import type { CrossingEvent, NetworkState } from '@/data/crossingData';
import { CUT_Z, MARKERS, NORTH_X, SERVICE_X, TUNNEL_R, TUNNEL_Y, registerAnchor, type MarkerId } from '@/lib/journey';
import { FlapText } from './FlapText';
import { Icon, type IconName } from './Icons';

/** X-ray callouts and treasure markers, pinned to points of the 3D scene. */
export function Anchors({ t, found, onFind }: { t: Copy; found: MarkerId[]; onFind: (id: MarkerId) => void }) {
  const L = t.xray.labels;
  const callouts: [string, string, [number, number, number], 'r' | 'l'][] = [
    ['south', L.south, [TUNNEL_R * 0.7, TUNNEL_Y + TUNNEL_R * 0.7, CUT_Z], 'l'],
    ['service', L.service, [SERVICE_X, TUNNEL_Y + 2.6, CUT_Z], 'r'],
    ['north', L.north, [NORTH_X - 2.6, TUNNEL_Y + 2.7, CUT_Z], 'r'],
    ['marl', L.marl, [-110, 0, CUT_Z], 'r'],
    ['chalk', L.chalk, [-110, 25, CUT_Z], 'r'],
    ['seabed', L.seabed, [-110, 40.5, CUT_Z], 'r'],
    ['sea', L.sea, [-110, 75, CUT_Z], 'r'],
    ['passage', L.passage, [-9, TUNNEL_Y + 1.6, CUT_Z + 165], 'r'],
    ['prd', L.prd, [-15, TUNNEL_Y + TUNNEL_R + 4.2, CUT_Z + 166], 'r'],
  ];
  return <div aria-hidden="true">
    {callouts.map(([id, text, pos, side]) => <div key={id} ref={registerAnchor(`x-${id}`, { pos, from: 4.52, to: 5.04 })} className="anchor pointer-events-none">
      <div className={`absolute top-0 flex -translate-y-1/2 items-center gap-2 ${side === 'r' ? 'left-0' : 'right-0 flex-row-reverse'}`}>
        <span className="-ml-[3px] h-[7px] w-[7px] shrink-0 rounded-full bg-accent" />
        <span className="h-px w-8 bg-accent" />
        <span className="label whitespace-nowrap bg-[#071420]/80 px-2 py-1 !text-[10px] !text-[#e9e6dd]">{text}</span>
      </div>
    </div>)}
    {MARKERS.filter((m) => !found.includes(m.id)).map((m) => <div key={m.id} ref={registerAnchor(`m-${m.id}`, { pos: m.pos, rel: 'rel' in m ? m.rel : false, from: m.from, to: m.to })} className="anchor" aria-hidden="false">
      <button type="button" onClick={() => onFind(m.id)} className="group absolute -left-6 -top-6 grid h-12 w-12 place-items-center" aria-label={`${t.markerFind} · ${t.markers[m.id][0]}`}>
        <span className="marker-ring absolute inset-0 rounded-full border-2 border-accent" />
        <span className="relative grid h-7 w-7 place-items-center rounded-full bg-accent text-onaccent ring-2 ring-[#101216]/70 transition-colors duration-200 group-hover:bg-[#ffe082]"><Icon name="marker" className="h-4 w-4" /></span>
      </button>
    </div>)}
  </div>;
}

export function Toast({ text, stamp, onClose, closeLabel }: { text: string; stamp: number; onClose: () => void; closeLabel: string }) {
  useEffect(() => {
    const id = window.setTimeout(onClose, 5200);
    return () => window.clearTimeout(id);
  }, [stamp, onClose]);
  return <div key={stamp} className="toast-in plate fixed left-1/2 top-20 z-40 flex w-[min(92vw,36rem)] -translate-x-1/2 items-start gap-3 border-l-4 !border-l-accent py-3 pl-4 pr-2" role="status" aria-live="polite">
    <p className="flex-1 text-[15px] font-medium leading-snug">{text}</p>
    <button type="button" className="grid h-9 w-9 shrink-0 place-items-center text-ink2 transition-colors hover:text-ink" onClick={onClose} aria-label={closeLabel}><Icon name="close" className="h-4 w-4" /></button>
  </div>;
}

export function NetworkBanner({ t, network }: { t: Copy; network: NetworkState }) {
  if (network === 'online') return null;
  return <p className="plate fixed left-1/2 top-[4.6rem] z-30 flex w-[min(92vw,40rem)] -translate-x-1/2 items-start gap-3 px-4 py-2.5 text-[14px] leading-snug sm:top-20" role="status">
    <Icon name={network === 'offline' ? 'offline' : 'signalLow'} className="mt-0.5 h-4 w-4 shrink-0" />
    <span>{network === 'offline' ? t.network.offlineMsg : t.network.degradedMsg}</span>
  </p>;
}

const EVENT_ICONS: Record<CrossingEvent, IconName> = { vibration: 'wave', tunnel_dark: 'tunnel', uk_control: 'border', french_side: 'home', family_break: 'dice' };

export function EventsPanel({ t, network, simulated, onEvent, onNetwork, onClose }: { t: Copy; network: NetworkState; simulated: NetworkState | null; onEvent: (e: CrossingEvent) => void; onNetwork: (n: NetworkState | null) => void; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('button')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return <aside ref={panel} className="plate fixed right-4 top-[4.4rem] z-40 w-[min(92vw,22rem)] p-4 sm:right-6 lg:right-8" aria-labelledby="events-title" data-lenis-prevent>
    <div className="flex items-start justify-between gap-3">
      <div><h2 id="events-title" className="text-[17px] font-bold">{t.events.title}</h2><p className="mt-1 text-[13px] leading-snug text-ink2">{t.events.hint}</p></div>
      <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center text-ink2 transition-colors hover:text-ink" aria-label={t.events.close}><Icon name="close" className="h-4 w-4" /></button>
    </div>
    <ul className="mt-4 grid gap-px bg-ink/15">
      {(Object.keys(t.events.list) as CrossingEvent[]).map((e) => <li key={e} className="bg-bg">
        <button type="button" onClick={() => onEvent(e)} className="flex w-full items-center gap-3 px-3 py-3 text-left text-[15px] font-semibold transition-colors duration-150 hover:bg-ink hover:text-bg">
          <Icon name={EVENT_ICONS[e]} className="h-5 w-5 shrink-0" />{t.events.list[e]}
        </button>
      </li>)}
    </ul>
    <p className="label mt-5">{t.events.network}</p>
    <div className="mt-2 grid grid-cols-3 gap-px bg-ink/15" role="group" aria-label={t.events.network}>
      {(['online', 'degraded', 'offline'] as NetworkState[]).map((n) => <button key={n} type="button" aria-pressed={simulated === n} onClick={() => onNetwork(n)} className={`min-h-[44px] px-2 text-[13px] font-semibold transition-colors duration-150 ${simulated === n ? 'bg-ink text-bg' : 'bg-bg hover:bg-bg2'}`}>{t.network[n]}</button>)}
    </div>
    <button type="button" onClick={() => onNetwork(null)} aria-pressed={simulated === null} className="mt-2 min-h-[44px] w-full text-left text-[13px] font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">{t.events.real} · {t.network[network]}</button>
  </aside>;
}

/** Departure board shown while the 3D scene compiles. */
export function Loader({ t, done }: { t: Copy; done: boolean }) {
  const [gone, setGone] = useState(false);
  useEffect(() => { if (done) { const id = window.setTimeout(() => setGone(true), 900); return () => window.clearTimeout(id); } }, [done]);
  if (gone) return null;
  return <div className={`fixed inset-0 z-[60] grid place-items-center bg-[#0b0c0f] text-[#efece4] transition-[clip-path] duration-[900ms] ease-[cubic-bezier(.7,0,.2,1)] ${done ? '[clip-path:inset(0_0_100%_0)]' : '[clip-path:inset(0_0_0_0)]'}`} aria-hidden={done}>
    <div className="w-[min(88vw,30rem)]">
      <p className="label !text-[#8f949c]">LeShuttle · Departures</p>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 border-y border-[#efece4]/20 py-4 font-mono text-[clamp(1rem,3.2vw,1.35rem)] font-semibold tracking-[.08em]">
        <FlapText text={`${t.loading[0]} → ${t.loading[1]}`} />
        <FlapText text={t.loading[2]} className="text-right" />
        <span className="text-[#8f949c]"><FlapText text="9802 · 25 kV" /></span>
        <FlapText text={t.loading[3]} className="text-right text-[#ffc629]" />
      </div>
    </div>
  </div>;
}
