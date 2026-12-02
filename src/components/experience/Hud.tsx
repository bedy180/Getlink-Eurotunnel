'use client';

import { useEffect, useState } from 'react';
import type { Copy, Language } from '@/lib/copy';
import type { NetworkState } from '@/data/crossingData';
import { ACT_COUNT, MARKERS, MILESTONES, depthAt, frame, kmAt, kmhAt, ukSide } from '@/lib/journey';
import { scrollToAct } from '@/lib/scroll';
import { FlapText } from './FlapText';
import { Icon } from './Icons';

const STOP_ACTS = [0, MILESTONES.tunnelIn, MILESTONES.border, MILESTONES.tunnelOut, ACT_COUNT];
const clockFor = (uk: boolean) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: uk ? 'Europe/London' : 'Europe/Paris', timeZoneName: 'short' }).format(new Date());

/** Reads the journey a few times a second, without re-rendering the 3D scene. */
function useTelemetry() {
  const [s, set] = useState({ km: 0, depth: 0, kmh: 0, uk: false, act: 0, clock: clockFor(false) });
  useEffect(() => {
    const id = window.setInterval(() => {
      const uk = ukSide(frame.d);
      set({ km: kmAt(frame.d), depth: depthAt(frame.d), kmh: kmhAt(frame.d), uk, act: frame.act, clock: clockFor(uk) });
    }, 150);
    return () => window.clearInterval(id);
  }, []);
  return s;
}

type Props = {
  t: Copy; lang: Language; network: NetworkState; reduceMotion: boolean; found: number;
  autoplay: boolean; live: { started: boolean; timeLabel: string; follow: boolean };
  onLanguage: (l: Language) => void; onMotion: () => void; onEvents: () => void; onFamily: () => void; onAutoplay: () => void; onFollow: () => void; onStopLive: () => void;
};

export function Hud({ t, lang, network, reduceMotion, found, autoplay, live, onLanguage, onMotion, onEvents, onFamily, onAutoplay, onFollow, onStopLive }: Props) {
  const tel = useTelemetry();
  const netIcon = network === 'online' ? 'signal' : network === 'degraded' ? 'signalLow' : 'offline';
  const netDot = network === 'online' ? 'bg-[#2f9e6b]' : network === 'degraded' ? 'bg-accent' : 'bg-[#d1432f]';
  const progress = tel.act / ACT_COUNT;
  const stop = STOP_ACTS.reduce((last, a, i) => (tel.act >= a - 0.01 ? i : last), 0);
  return <>
    {/* Top bar */}
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 px-4 pt-4 sm:px-6 lg:px-8">
      <a href="#act-hero" onClick={(e) => { e.preventDefault(); scrollToAct(0, { duration: 2.6 }); }} className="pointer-events-auto flex items-center gap-3" aria-label="Getlink · Eurotunnel · LeShuttle">
        <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true"><rect width="40" height="40" fill="rgb(var(--ink))" /><path d="M9 30V21a11 11 0 0 1 22 0v9" fill="none" stroke="rgb(var(--bg))" strokeWidth="2.4" /><path d="M15 30v-8a5 5 0 0 1 10 0v8" fill="none" stroke="rgb(var(--accent))" strokeWidth="2.4" /></svg>
        <span className="hidden leading-tight sm:block"><span className="label block !text-[10px]">Getlink · Eurotunnel</span><span className="block text-[15px] font-bold tracking-tight">LeShuttle <span className="font-normal text-ink2">/ {t.brand}</span></span></span>
      </a>
      <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
        <span className="chip text-[13px] font-semibold" role="status"><span className={`h-2 w-2 rounded-full ${netDot}`} aria-hidden="true" /><Icon name={netIcon} className="h-4 w-4" /><span className="hidden sm:inline">{t.network[network]}</span><span className="sr-only sm:hidden">{t.network[network]}</span></span>
        <div className="chip !gap-0 !p-0" role="group" aria-label={t.hud.language}>
          {(['fr', 'en'] as Language[]).map((code) => <button key={code} type="button" aria-pressed={lang === code} onClick={() => onLanguage(code)} className={`num h-9 min-w-[44px] px-3 text-[12px] font-bold transition-colors duration-200 ${lang === code ? 'bg-ink text-bg' : 'text-ink2 hover:text-ink'}`}>{code.toUpperCase()}</button>)}
        </div>
        <button type="button" onClick={onMotion} aria-pressed={reduceMotion} className={`chip h-9 text-[13px] font-semibold ${reduceMotion ? '!bg-ink !text-bg' : ''}`} title={t.hud.motion}><Icon name="motion" className="h-4 w-4" /><span className="hidden lg:inline">{t.hud.motion}</span><span className="sr-only lg:hidden">{t.hud.motion}</span></button>
        <button type="button" onClick={onEvents} className="chip h-9 text-[13px] font-semibold"><Icon name="sliders" className="h-4 w-4" /><span className="hidden sm:inline">{t.hud.events}</span><span className="sr-only sm:hidden">{t.hud.events}</span></button>
      </div>
    </header>

    {/* Bottom instruments */}
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-3 px-4 pb-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:pb-6">
      <dl className="plate pointer-events-auto grid grid-cols-4 gap-x-5 gap-y-1 px-4 py-3 sm:w-fit lg:grid-cols-2 lg:gap-x-8" aria-label={t.hud.telemetry}>
        {[[t.hud.km, tel.km.toFixed(1), '/ 50.45'], [t.hud.depth, tel.depth ? `−${tel.depth}` : '0', 'm'], [t.hud.speed, String(tel.kmh), 'km/h'], [t.hud.time, tel.clock.slice(0, 5), tel.clock.slice(6)]].map(([k, v, u]) => <div key={k} className="min-w-0">
          <dt className="label !text-[10px]">{k}</dt>
          <dd className="num whitespace-nowrap text-[15px] font-semibold sm:text-[17px]">{v} <span className={`text-[11px] font-normal text-ink2 ${u === '/ 50.45' ? 'hidden sm:inline' : ''}`}>{u}</span></dd>
        </div>)}
      </dl>

      <nav className="plate pointer-events-auto hidden px-4 pb-2 pt-3 sm:block lg:w-[min(560px,42vw)]" aria-label={t.hud.route}>
        <div className="relative h-5">
          <div className="absolute inset-x-1 top-1/2 h-px bg-ink/25" />
          <div className="absolute left-1 top-1/2 h-[2px] -translate-y-1/2 bg-ink" style={{ width: `calc(${progress * 100}% - ${progress * 8}px)` }} />
          <div className="absolute top-1/2 h-3 w-5 -translate-x-1/2 -translate-y-1/2 bg-accent ring-2 ring-bg" style={{ left: `calc(4px + ${progress} * (100% - 8px))` }} aria-hidden="true" />
          {STOP_ACTS.map((a, i) => <button key={i} type="button" onClick={() => scrollToAct(a, { duration: 3 })} className="group absolute top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `calc(4px + ${a / ACT_COUNT} * (100% - 8px))` }} aria-label={t.stops[i]}>
            <span className={`h-2.5 w-2.5 rounded-full border-2 border-ink transition-colors duration-200 ${tel.act >= a - 0.01 ? 'bg-ink' : 'bg-bg group-hover:bg-ink/40'}`} />
          </button>)}
        </div>
        <p className="label mt-1 hidden justify-between gap-4 !text-[10px] sm:flex" aria-hidden="true">
          <span className="text-ink">{t.stops[stop]}</span>
          {stop < STOP_ACTS.length - 1 && <span>→ {t.stops[stop + 1]}</span>}
        </p>
      </nav>

      <div className="pointer-events-auto flex flex-wrap items-center gap-2 lg:justify-end">
        {live.started && <div className="plate flex items-center gap-3 py-1 pl-3 pr-1">
          <span className="leading-tight"><span className="label block !text-[10px]">{live.follow ? t.hud.following : t.hud.live}</span><span className="num text-[15px] font-semibold"><FlapText text={live.timeLabel} /> <span className="text-[11px] font-normal text-ink2">{t.hud.remaining}</span></span></span>
          {!live.follow && <button type="button" className="btn-line !min-h-[40px] !px-3 !text-[13px]" onClick={onFollow}>{t.hud.follow}</button>}
          <button type="button" className="grid h-10 w-10 place-items-center text-ink2 transition-colors hover:text-ink" onClick={onStopLive} aria-label={t.hud.stop}><Icon name="close" className="h-4 w-4" /></button>
        </div>}
        <button type="button" className="btn-line !min-h-[44px]" onClick={onAutoplay} aria-pressed={autoplay}><Icon name={autoplay ? 'pause' : 'play'} className="h-4 w-4" /><span className="sr-only sm:not-sr-only">{autoplay ? t.hud.pause : t.hud.play}</span></button>
        <button type="button" className="btn !min-h-[44px]" onClick={onFamily}><Icon name="dice" className="h-4 w-4" />{t.hud.family}<span className="num rounded-sm bg-bg/15 px-1.5 text-[12px]">{found}/{MARKERS.length}</span></button>
      </div>
    </div>
  </>;
}
