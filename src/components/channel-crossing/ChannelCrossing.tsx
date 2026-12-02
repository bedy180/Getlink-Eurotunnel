'use client';

import { useEffect, useRef, useState } from 'react';


import { COPY, EVENT_FEEDBACK, LOCALIZED_EVENT_LABELS, type CrossingEvent, type Language, type NetworkState } from '@/data/crossingData';

import { useChannelCrossing } from '@/hooks/useChannelCrossing';

import { FamilyBreak } from './FamilyBreak';

import { TunnelScene } from './TunnelScene';

import { JourneyCanvas } from './JourneyCanvas';

import { CHANNEL_STORIES } from '@/data/channelStories';

const events: CrossingEvent[] = ['vibration', 'tunnel_dark', 'uk_control', 'french_side', 'family_break'];

const networks: NetworkState[] = ['online', 'degraded', 'offline'];

const glyph: Record<NetworkState, string> = { online: '●', degraded: '◐', offline: '○' };

const TOTAL_KM = 50.45;

const MAX_DEPTH = 75;

const MAX_SPEED = 140;

/** Depth: eases down to −75 m, stays near the bottom mid-crossing, then climbs back to the surface. */

const depthAt = (p: number) => Math.round(MAX_DEPTH * Math.min(1, Math.max(0, Math.sin((Math.PI * p) / 100)) * 1.6));

/** Speed: accelerates over the first 10 %, cruises at 140 km/h, brakes over the last 10 %. */

const speedAt = (p: number) => Math.round(MAX_SPEED * Math.max(0, Math.min(1, p / 10, (100 - p) / 10)));

const btnPrimary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-md transition hover:brightness-110 hover:shadow-lg active:scale-[.98]';

const btnGhost = 'inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/30 bg-white/5 px-5 py-3.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/10';

export function ChannelCrossing() {

  const crossing = useChannelCrossing();

  const [open, setOpen] = useState(false);

  const [demoOpen, setDemoOpen] = useState(false);

  const [toast, setToast] = useState('');

  const [toastKey, setToastKey] = useState(0);

  const [toastVisible, setToastVisible] = useState(false);

  const [camera, setCamera] = useState<'pov' | 'profile' | 'cabin'>('pov');

  const [cameraReady, setCameraReady] = useState(false);

  const [lightMode, setLightMode] = useState(false);

  const [appearanceReady, setAppearanceReady] = useState(false);

  const [showExperience, setShowExperience] = useState(false);

  const [stillProgress, setStillProgress] = useState(crossing.progress);

  const wasReducedMotion = useRef(false);

  const previousNetwork = useRef<NetworkState | null>(null);

  useEffect(() => {

    try {

      const savedCamera = localStorage.getItem('channel-crossing-camera-v1');

      if (savedCamera === 'pov' || savedCamera === 'profile' || savedCamera === 'cabin') setCamera(savedCamera);

    } catch { /* Camera selection remains available for this session. */ }

    setCameraReady(true);

  }, []);

  useEffect(() => {

    if (!cameraReady) return;

    try { localStorage.setItem('channel-crossing-camera-v1', camera); } catch { /* Keep the selected view in memory. */ }

  }, [camera, cameraReady]);

  useEffect(() => {
    try { setLightMode(localStorage.getItem('channel-crossing-appearance-v1') === 'light'); } catch { /* Use dark appearance when storage is unavailable. */ }
    setAppearanceReady(true);
  }, []);

  useEffect(() => {
    if (!appearanceReady) return;
    document.documentElement.style.colorScheme = lightMode ? 'light' : 'dark';
    try { localStorage.setItem('channel-crossing-appearance-v1', lightMode ? 'light' : 'dark'); } catch { /* Keep the appearance preference in memory. */ }
  }, [appearanceReady, lightMode]);

  useEffect(() => {

    if (!crossing.reduceMotion || !wasReducedMotion.current) setStillProgress(crossing.progress);

    wasReducedMotion.current = crossing.reduceMotion;

  }, [crossing.progress, crossing.reduceMotion]);

  useEffect(() => {

    if (!('serviceWorker' in navigator)) return;

    if (process.env.NODE_ENV === 'production') {

      const register = () => { navigator.serviceWorker.register('/sw.js').catch(() => undefined); };

      if (document.readyState === 'complete') register();

      else window.addEventListener('load', register, { once: true });

      return;

    }

    // A production service worker can return stale HTML/chunks to next dev.

    // Retire only this app's worker and cache when running the dev server.

    let cancelled = false;

    void (async () => {

      try {

        const registrations = await navigator.serviceWorker.getRegistrations();

        const isCrossingWorker = (url?: string) => !!url && new URL(url).pathname === '/sw.js';

        const ownRegistrations = registrations.filter((registration) =>

          isCrossingWorker(registration.active?.scriptURL) ||

          isCrossingWorker(registration.waiting?.scriptURL) ||

          isCrossingWorker(registration.installing?.scriptURL),

        );

        await Promise.all(ownRegistrations.map((registration) => registration.unregister()));

        const cacheKeys = await caches.keys();

        await Promise.all(cacheKeys.filter((key) => key.startsWith('channel-crossing-shell-')).map((key) => caches.delete(key)));

        if (cancelled) return;

        if (isCrossingWorker(navigator.serviceWorker.controller?.scriptURL)) {

          const reloadKey = 'channel-crossing-dev-sw-cleanup';

          if (sessionStorage.getItem(reloadKey) !== 'done') {

            sessionStorage.setItem(reloadKey, 'done');

            window.location.reload();

          }

        } else {

          sessionStorage.removeItem('channel-crossing-dev-sw-cleanup');

        }

      } catch { /* Dev mode still runs if browser storage or SW cleanup is unavailable. */ }

    })();

    return () => { cancelled = true; };

  }, []);

  useEffect(() => {

    if (!toast) { setToastVisible(false); return; }
    setToastVisible(false);
    const frame = window.requestAnimationFrame(() => setToastVisible(true));
    let removeTimeout = 0;
    const timeout = window.setTimeout(() => {
      setToastVisible(false);
      removeTimeout = window.setTimeout(() => setToast(''), crossing.reduceMotion ? 0 : 300);
    }, 3000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      window.clearTimeout(removeTimeout);
    };

  }, [toastKey, toast, crossing.reduceMotion]);

  useEffect(() => {
    if (!crossing.ready) return;
    const previous = previousNetwork.current;
    previousNetwork.current = crossing.network;
    if (previous === null || previous === crossing.network) return;

    const message = crossing.network === 'offline'
      ? (crossing.language === 'fr'
        ? 'Connexion interrompue. Le voyage continue hors ligne ; les activités et vos données restent disponibles sur cet appareil.'
        : 'Connection lost. The crossing continues offline; activities and your data remain available on this device.')
      : crossing.network === 'degraded'
        ? (crossing.language === 'fr'
          ? 'Connexion faible. Le voyage continue normalement et reste disponible hors ligne.'
          : 'Weak connection. The crossing continues as usual and remains available offline.')
        : (crossing.language === 'fr'
          ? 'Connexion rétablie. Vous pouvez poursuivre votre voyage.'
          : 'Connection restored. You can carry on with your journey.');
    setToast(message);
    setToastKey((key) => key + 1);
  }, [crossing.language, crossing.network, crossing.ready]);

  if (!crossing.ready) return <main className="crossing-shell" aria-busy="true" />;

  const lang: Language = crossing.language;

  const fr = lang === 'fr';

  const text = COPY[lang];

  const triggerEvent = (event: CrossingEvent) => {

    const feedbackLanguage: Language = event === 'uk_control' ? 'en' : event === 'french_side' ? 'fr' : lang;

    const feedback = event === 'vibration' && crossing.reduceMotion

      ? (feedbackLanguage === 'fr' ? 'La réduction des animations est activée : l’effet de vibration a été ignoré.' : 'Reduce motion is on, so the vibration animation was skipped.')

      : EVENT_FEEDBACK[feedbackLanguage][event];

    setToast(feedback);

    setToastKey((key) => key + 1);

    if (event === 'family_break') setOpen(true);

    else crossing.runEvent(event);

  };

  const offline = crossing.network === 'offline';

  const networkLabel = crossing.network === 'online' ? text.online : crossing.network === 'degraded' ? text.degraded : text.offline;

  const progress = crossing.progress;

  const sceneProgress = crossing.reduceMotion ? stillProgress : progress;

  const depth = depthAt(progress);

  const sceneDepth = depthAt(sceneProgress);

  const speed = speedAt(progress);

  const distance = (TOTAL_KM * progress) / 100;

  const elapsedMin = Math.floor(crossing.elapsed / 60);

  // Use one formatted value everywhere the remaining time is shown.
  const remainingTime = crossing.timeLabel;

  const netTone = offline ? 'border-amber-400/40 bg-amber-400/10 text-amber-200' : crossing.network === 'degraded' ? 'border-yellow-300/40 bg-yellow-300/10 text-yellow-100' : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200';

  const telemetry = [

    { key: 'depth', label: fr ? 'PROFONDEUR' : 'DEPTH', value: depth > 0 ? `−${depth}` : '0', unit: 'm', sub: fr ? 'max. −75 m sous la mer' : 'max. −75 m below sea level', accent: 'text-cyan-300', bar: (depth / MAX_DEPTH) * 100, barColor: 'bg-cyan-300' },

    { key: 'speed', label: fr ? 'VITESSE' : 'SPEED', value: String(speed), unit: 'km/h', sub: fr ? 'jusqu’à 140 km/h' : 'up to 140 km/h', accent: 'text-emerald-300', bar: (speed / MAX_SPEED) * 100, barColor: 'bg-emerald-300' },

    { key: 'distance', label: 'DISTANCE', value: distance.toFixed(1), unit: 'km', sub: fr ? 'sur 50,45 km · Coquelles ↔ Folkestone' : 'of 50.45 km · Coquelles ↔ Folkestone', accent: 'text-sky-300', bar: progress, barColor: 'bg-sky-300' },

    { key: 'time', label: fr ? 'TEMPS RESTANT' : 'TIME REMAINING', value: remainingTime, unit: 'min:s', sub: fr ? 'traversée type · 35 min' : 'typical crossing · 35 min', accent: 'text-amber-300', bar: 100 - progress, barColor: 'bg-amber-300' },

  ];

  const milestones = [

    { at: 0, label: fr ? 'Départ' : 'Departure' },

    { at: 22, label: fr ? 'Sous la mer' : 'Undersea' },

    { at: 82, label: fr ? 'Contrôle UK' : 'UK control' },

    { at: 100, label: fr ? 'Arrivée' : 'Arrival' },

  ];

  return <main className={`crossing-shell w-full overflow-x-clip ${showExperience ? 'pb-28' : 'pb-4'} ${crossing.dark ? 'theme-dark' : ''} ${lightMode ? 'light-mode' : ''} ${crossing.vibrating ? 'vibration' : ''} ${crossing.reduceMotion ? 'reduce-motion' : ''}`}>

    {/* Header */}

    <header className="sticky top-0 z-40 flex w-full flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/85 px-4 py-2.5 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-10 xl:px-14">

      <a className="flex items-center gap-3" href="#home" aria-label="Getlink LeShuttle">

        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-teal-300 shadow-glow" aria-hidden="true">

          <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-950" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3 18a9 9 0 0 1 18 0" /><path d="M7 18a5 5 0 0 1 10 0" /><path d="M2 21h20" /></svg>

        </span>

        <span className="leading-tight"><span className="block text-sm font-extrabold tracking-[.12em]">Getlink<span className="font-medium text-cyan-300"> / Eurotunnel</span></span><span className="block font-mono text-[10px] tracking-[.2em] text-slate-400">LeShuttle · Channel Crossing</span></span>

      </a>

      <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:gap-3">

        <div className="flex overflow-hidden rounded-full border border-white/15 font-mono text-[11px] font-bold" role="group" aria-label={text.language}>

          {(['fr', 'en'] as Language[]).map((code) => <button key={code} aria-pressed={lang === code} onClick={() => crossing.setLanguage(code)} className={`px-3 py-1.5 transition ${lang === code ? 'bg-cyan-300 text-slate-950' : 'text-slate-300 hover:bg-white/10'}`}>{code.toUpperCase()}</button>)}

        </div>

        {showExperience && <button type="button" onClick={() => setShowExperience(false)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-100">{fr ? 'Accueil & Histoire' : 'Welcome & Stories'}</button>}

        <button type="button" role="switch" aria-checked={lightMode} aria-label={lightMode ? (fr ? 'Passer en mode sombre' : 'Switch to dark mode') : (fr ? 'Passer en mode clair' : 'Switch to light mode')} onClick={() => setLightMode((current) => !current)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10">
          <span aria-hidden="true">{lightMode ? '☾' : '☀'}</span><span>{lightMode ? (fr ? 'Sombre' : 'Dark') : (fr ? 'Clair' : 'Light')}</span>
        </button>
        <button type="button" role="switch" aria-checked={crossing.reduceMotion} onClick={crossing.toggleMotion} className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800">

          <span className={`relative h-4 w-7 shrink-0 rounded-full ${crossing.reduceMotion ? 'bg-cyan-300' : 'bg-white/20'}`}><i className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${crossing.reduceMotion ? 'left-[14px]' : 'left-0.5'}`} /></span>{text.motion}

        </button>

      </div>

    </header>

    {showExperience && <div className="journey-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden="true"><div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900 to-cyan-950" /><img src="/images/eurotunnel-portal.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" onError={(event) => { event.currentTarget.style.display = 'none'; }} /><div className="absolute inset-0 bg-slate-950/85" /></div>}

    {crossing.network !== 'online' && !toast && <div className={`fixed right-3 top-[4.75rem] z-40 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] font-semibold shadow-lg backdrop-blur-md sm:right-6 ${netTone}`} role="status" aria-live="polite"><span aria-hidden="true">{glyph[crossing.network]}</span>{networkLabel}</div>}

    {!showExperience && <section className="relative z-10 flex min-h-[calc(100svh-5rem)] w-full items-center overflow-hidden px-4 py-8 sm:px-6 lg:px-10 xl:px-14">

      <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950" aria-hidden="true" />

      <img src="/images/leshuttle-depot.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center" onError={(event) => { event.currentTarget.style.display = 'none'; }} />

      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/60" aria-hidden="true" />

      <div className="welcome-card relative w-full overflow-hidden rounded-[2rem] border border-cyan-100/10 bg-slate-950/25 px-5 py-7 shadow-[0_30px_100px_rgba(0,0,0,.35)] backdrop-blur-[2px] sm:px-10 sm:py-10 lg:px-12 lg:py-12">

        <div className="relative mb-4 ml-auto w-fit rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-md"><strong className="block">{fr ? 'Préparation & Sérénité' : 'Preparation & Calm'}</strong><span className="font-mono text-[10px] text-slate-400">LeShuttle 9013</span></div>

        <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-cyan-300/10 blur-3xl" />

        <span className="relative inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.06] px-3 py-1.5 font-mono text-[10px] tracking-[.2em] text-emerald-200"><i className="h-1.5 w-1.5 rounded-full bg-emerald-300" />{fr ? 'À BORD · CALAIS → FOLKESTONE' : 'ON BOARD · CALAIS → FOLKESTONE'}</span>

        <h1 className="relative mt-7 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl">{fr ? <>Bienvenue à bord.<br /><span className="font-light text-cyan-200">La traversée commence ici.</span></> : <>Welcome aboard.<br /><span className="font-light text-cyan-200">Your crossing starts here.</span></>}</h1>

        <p className="relative mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">{fr ? 'Installez-vous confortablement. Votre voyage sous la Manche se déroule à votre rythme, dans une ambiance paisible.' : 'Settle in and make yourself comfortable. Your journey beneath the Channel unfolds at your own pace in a calm, peaceful atmosphere.'}</p>

        <div className="relative mt-7 flex max-w-2xl items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-cyan-300/10 text-cyan-200" aria-hidden="true">⌁</span><p className="text-sm leading-relaxed text-slate-300">{fr ? 'Le signal peut diminuer sous la Manche : votre voyage et les activités restent disponibles hors ligne. Vous pouvez profiter de cette traversée sereinement, même sans réseau.' : 'Signal may drop beneath the Channel. Your journey and activities remain available offline, so you can enjoy a calm crossing even without a connection.'}</p></div>

        <div className="relative mt-5 flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center">
          <button className={`${btnPrimary} min-h-[46px] w-full px-6 lg:w-auto`} onClick={() => { setShowExperience(true); crossing.start(); }}>{fr ? 'Commencer le voyage' : 'Start Journey'} <span aria-hidden="true">→</span></button>
          <span className="font-mono text-[11px] text-slate-300">35 min <span className="mx-1.5 text-slate-500">·</span> 50.45 km <span className="mx-1.5 text-slate-500">·</span> {fr ? 'Disponible hors ligne' : 'Offline-ready'}</span>
        </div>

        <div className="relative mt-10 border-t border-white/10 pt-7">

          <div className="mb-4 flex items-end justify-between gap-4"><div><span className="font-mono text-[10px] tracking-[.25em] text-cyan-300">{fr ? 'HISTOIRE DU TUNNEL' : 'CHANNEL TUNNEL STORIES'}</span><h2 className="mt-1 text-xl font-semibold text-white">{fr ? 'Quelques repères avant le départ' : 'A few moments before we set off'}</h2></div><span className="hidden font-mono text-[10px] text-slate-500 sm:block">{fr ? 'À LIRE À VOTRE RYTHME' : 'TAKE YOUR TIME'}</span></div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{CHANNEL_STORIES.map((story) => <article key={story.mark} className="rounded-2xl border border-slate-800 bg-slate-950/65 p-4 sm:p-5">

            {story.mark === '04' && <div className="relative mb-4 h-32 overflow-hidden rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950"><img src="/images/leshuttle-9802-pantograph.jpg" alt={fr ? 'Locomotive LeShuttle 9802 et pantographe électrique' : 'LeShuttle 9802 locomotive and electric pantograph'} className="absolute inset-0 h-full w-full object-cover object-center" onError={(event) => { event.currentTarget.style.display = 'none'; }} /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" /><span className="absolute bottom-2 left-3 font-mono text-[9px] tracking-[.16em] text-cyan-100">9802 · 25 kV ELECTRIC TRACTION</span></div>}

            {story.mark === '01' && <div className="relative mb-4 h-32 overflow-hidden rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950"><img src="/images/eurotunnel-portal.jpg" alt={fr ? 'Portail du tunnel sous la Manche et navette LeShuttle' : 'Channel Tunnel portal and LeShuttle train'} className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" /><span className="absolute bottom-2 left-3 font-mono text-[9px] tracking-[.16em] text-cyan-100">{fr ? 'D’UN PROJET À LA RÉALITÉ' : 'FROM DREAM TO REALITY'}</span></div>}

            {story.mark === '02' && <div className="relative mb-4 h-32 overflow-hidden rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950"><img src="/images/leshuttle-carriage-interior.jpg" alt={fr ? 'Intérieur de la navette avec des voitures à bord' : 'Inside the shuttle carriage with vehicles on board'} className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" /><span className="absolute bottom-2 left-3 font-mono text-[9px] tracking-[.16em] text-cyan-100">{fr ? 'À BORD DE LA NAVETTE' : 'INSIDE THE SHUTTLE'}</span></div>}

            {story.mark === '03' && <div className="relative mb-4 h-32 overflow-hidden rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950"><img src="/images/leshuttle-terminal.jpg" alt={fr ? 'LeShuttle au terminal lors de la mise en service' : 'LeShuttle at the terminal during its opening era'} className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" /><span className="absolute bottom-2 left-3 font-mono text-[9px] tracking-[.16em] text-cyan-100">{fr ? 'LE TUNNEL EN SERVICE' : 'THE TUNNEL OPENS'}</span></div>}

            <div className="flex items-center justify-between gap-3"><span className="font-mono text-[10px] font-bold tracking-[.18em] text-cyan-300">{story.mark} / 04</span><span className="text-right font-mono text-[9px] tracking-wider text-slate-500">{story.date[lang]}</span></div>

            <h3 className="mt-3 text-base font-semibold text-slate-100">{story.title[lang]}</h3><p className="mt-2 text-sm leading-relaxed text-slate-400">{story.body[lang]}</p>

          </article>)}</div>

        </div>


      </div>

    </section>}

    {showExperience && <>

    {/* Hero */}

    <section id="home" className="experience-entry relative z-10 w-full px-4 pt-4 sm:px-6 lg:px-10 xl:px-14">

      <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">

        <div className="max-w-2xl">

          <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[.3em] text-cyan-300"><span className="h-px w-8 bg-cyan-300" />{text.crossing.toUpperCase()}</span>

          <h1 className="mt-3 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">{fr ? <>La Manche,<br /><span className="bg-gradient-to-r from-cyan-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">par le rail.</span></> : <>Across the Channel,<br /><span className="bg-gradient-to-r from-cyan-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">by rail.</span></>}</h1>

          <p className="mt-4 max-w-xl text-base text-slate-300 sm:text-lg">{fr ? '35 minutes à bord de la navette électrique, 75 mètres sous le niveau de la mer.' : '35 minutes aboard the electric shuttle, up to 75 metres below sea level.'}</p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button className={btnPrimary} onClick={crossing.started ? crossing.reset : crossing.start}>{crossing.started ? `↺ ${text.reset}` : <>{text.start} <span aria-hidden="true">→</span></>}</button>

          <button className={btnGhost} onClick={() => setOpen(true)}>🎲 {text.family}</button>

        </div>

      </div>

      {/* Telemetry strip */}

      <section className="glass mt-6 grid telemetry-grid grid-cols-1 overflow-hidden rounded-2xl sm:grid-cols-2 lg:grid-cols-4" aria-label={fr ? 'Télémétrie simulée du trajet' : 'Simulated crossing telemetry'}>

        {telemetry.map((cell, i) => <article key={cell.key} className={`relative p-4 sm:p-5 ${i % 2 === 1 ? 'sm:border-l sm:border-white/10' : ''} ${i > 1 ? 'border-t border-white/10 lg:border-t-0' : ''} ${i > 0 ? 'lg:border-l lg:border-white/10' : ''}`}>

          <p className="font-mono text-[10px] tracking-[.25em] text-slate-400">{cell.label}</p>

          <p className={`mt-1 flex items-baseline gap-1.5 font-mono font-bold tabular-nums ${cell.accent}`}><span className="text-3xl sm:text-4xl">{cell.value}</span><span className="text-sm text-slate-400">{cell.unit}</span></p>

          <p className="mt-1 truncate text-[11px] text-slate-400">{cell.sub}</p>

          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"><span className={`block h-full rounded-full ${cell.barColor} transition-all duration-700`} style={{ width: `${cell.bar}%` }} /></div>

        </article>)}

      </section>

      <p className="mt-2 text-[11px] text-slate-500">{fr ? 'Simulation pédagogique liée au curseur — aucune donnée de localisation en temps réel.' : 'Illustrative simulation linked to the slider — no live train location data.'}</p>

      {/* Tunnel scene */}

      <div className="mt-5 grid w-full grid-cols-1 gap-4 lg:grid-cols-12">

      <div className="shake-target tunnel-frame overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-950/75 p-2 shadow-[0_20px_80px_rgba(0,0,0,.5)] backdrop-blur-md transition-shadow sm:p-3 lg:col-span-9">

        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-2 pt-1 font-mono text-[10px] tracking-[.25em] text-slate-400"><span>{fr ? 'PROFIL GÉOLOGIQUE · SCHÉMA' : 'GEOLOGICAL PROFILE · SCHEMATIC'}</span><div className="flex items-center gap-3">

          <span className="flex items-center gap-2 text-cyan-300"><i className={`inline-block h-2 w-2 rounded-full ${crossing.started ? 'bg-emerald-400 animate-rail-pulse' : 'bg-slate-500'}`} />{crossing.started ? (fr ? 'EN COURS' : 'RUNNING') : (fr ? 'PRÊT' : 'READY')}</span></div></div>

        <div className="mb-2 flex min-w-0 flex-wrap gap-2 px-2" role="group" aria-label={fr ? 'Vue caméra' : 'Camera view'}>

          {([{ id: 'pov', fr: 'Tunnel POV', en: 'Tunnel POV' }, { id: 'profile', fr: 'Profil 3D', en: '3D Depth Profile' }, { id: 'cabin', fr: 'Ambiance cabine', en: 'Cabin Atmosphere' }] as const).map((view) => <button key={view.id} type="button" aria-pressed={camera === view.id} onClick={() => setCamera(view.id)} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition ${camera === view.id ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/10'}`}>{fr ? view.fr : view.en}</button>)}

        </div>

        {camera === 'profile' ? <TunnelScene progress={sceneProgress} language={lang} dark={crossing.dark} reduceMotion={crossing.reduceMotion} depth={sceneDepth} /> : <JourneyCanvas mode={camera} progress={sceneProgress} dark={crossing.dark} reduceMotion={crossing.reduceMotion} language={lang} isRunning={crossing.started} remaining={remainingTime} depth={sceneDepth} />}

      </div>

      <aside className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/85 shadow-xl backdrop-blur-md lg:col-span-3">

        <div className="relative h-40 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 sm:h-52 lg:h-48">

          <img src="/images/eurotunnel-portal.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" onError={(event) => { event.currentTarget.style.display = 'none'; }} />

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />

          <p className="absolute bottom-4 left-4 right-4 text-sm font-bold leading-snug text-white">{fr ? 'Portail du Tunnel · Getlink / Eurotunnel' : 'Tunnel Portal · Getlink / Eurotunnel'}</p>

        </div>

        <div className="p-4 sm:p-5"><p className="font-mono text-[10px] tracking-[.2em] text-cyan-300">{fr ? 'LE LIEN SOUS LA MANCHE' : 'THE CHANNEL LINK'}</p><p className="mt-2 text-sm leading-relaxed text-slate-300">{fr ? 'Deux tunnels ferroviaires et une galerie de service relient Coquelles à Folkestone.' : 'Two rail tunnels and a service tunnel connect Coquelles with Folkestone.'}</p><div className="relative mt-4 h-28 overflow-hidden rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950"><img src="/images/leshuttle-vehicle-shuttle.jpg" alt={fr ? 'Voitures embarquant à bord de la navette LeShuttle' : 'Cars boarding a LeShuttle vehicle shuttle'} className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} /><div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" /><span className="absolute bottom-2 left-3 font-mono text-[9px] tracking-[.15em] text-cyan-100">{fr ? 'VOTRE VÉHICULE VOYAGE AVEC VOUS' : 'YOUR VEHICLE TRAVELS WITH YOU'}</span></div><div className="mt-4 grid grid-cols-2 gap-2"><span className="rounded-xl border border-slate-800 bg-slate-900/80 p-3"><b className="block font-mono text-lg text-cyan-200">50.45</b><small className="text-[10px] text-slate-400">km</small></span><span className="rounded-xl border border-slate-800 bg-slate-900/80 p-3"><b className="block font-mono text-lg text-emerald-200">35</b><small className="text-[10px] text-slate-400">minutes</small></span></div></div>

      </aside>

      </div>



    </section>

    {/* Journey slider */}

    <section className="glass relative z-10 mt-6 w-full rounded-2xl p-4 sm:p-6 lg:px-10 xl:px-14" aria-labelledby="journey-heading">

      <figure className="relative mb-5 h-32 overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950 sm:h-44">
        <img src="/images/channel-route-map.jpg" alt={fr ? 'Carte du trajet ferroviaire entre Coquelles et Folkestone sous la Manche' : 'Map of the rail route beneath the Channel between Coquelles and Folkestone'} className="absolute inset-0 h-full w-full object-cover object-center" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/35 to-slate-950/70" />
        <figcaption className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2 sm:inset-x-6 sm:bottom-4"><span><b className="block text-sm text-white sm:text-base">{fr ? 'Votre itinéraire sous la Manche' : 'Your route beneath the Channel'}</b><small className="font-mono text-[10px] text-slate-300">COQUELLES · FR  ↔  FOLKESTONE · UK</small></span><span className="rounded-full border border-white/15 bg-slate-950/60 px-3 py-1 font-mono text-xs text-cyan-100 backdrop-blur">{Math.round(progress)}%</span></figcaption>
      </figure>

      <div className="flex items-end justify-between gap-4">

        <div><span className="font-mono text-[11px] tracking-[.3em] text-cyan-300">{text.crossing.toUpperCase()}</span><h2 id="journey-heading" className="mt-1 text-xl font-extrabold sm:text-2xl">{text.journey}</h2></div>

        <div className="text-right"><strong className="block font-mono text-3xl font-bold tabular-nums text-amber-300 sm:text-4xl">{remainingTime}</strong><span className="font-mono text-[10px] tracking-widest text-slate-400">{text.remaining.toUpperCase()}</span></div>

      </div>

      <div className="relative mt-6 px-3">

        <div className="relative h-11">

          <div className="absolute inset-x-0 top-[18px] h-2 rounded-full bg-white/10" />

          <div className="absolute left-0 top-[18px] h-2 rounded-full bg-gradient-to-r from-cyan-400 to-teal-300 shadow-glow" style={{ width: `${progress}%` }} />

          {milestones.map((m) => <span key={m.at} className="absolute top-[14px] h-4 w-0.5 -translate-x-1/2 bg-white/30" style={{ left: `${m.at}%` }} />)}

          <input className="crossing-range absolute inset-x-0 top-0" type="range" min="0" max="100" step="1" value={Math.round(progress)} onChange={(event) => crossing.scrubTo(Number(event.target.value))} aria-label={fr ? 'Position sur la traversée, de Calais à Folkestone' : 'Crossing position, from Calais to Folkestone'} aria-valuetext={`${elapsedMin} minutes ${text.elapsed}; ${remainingTime} ${text.remaining}`} />

        </div>

        <div className="relative mt-1 h-5 font-mono text-[10px] text-slate-400">

          {milestones.map((m) => <span key={m.at} className={`absolute whitespace-nowrap ${m.at === 0 ? '' : m.at === 100 ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: `${m.at}%` }}>{m.label}</span>)}

        </div>

      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">

        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" /><b>{text.from}</b><small className="font-mono text-slate-500">FR</small></span>

        <span className="font-mono text-xs text-slate-400">{elapsedMin} min {text.elapsed} · {Math.round(progress)}% {text.complete} · <i className="not-italic text-slate-500">{text.scrubHint}</i></span>

        <span className="flex items-center gap-2"><small className="font-mono text-slate-500">UK</small><b>{text.to}</b><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /></span>

      </div>

      {crossing.hasMilestoneOverrides && <button className="mt-3 text-xs font-semibold text-cyan-300 underline-offset-2 hover:underline" onClick={crossing.useAutomaticMilestones}>{text.automatic}</button>}

    </section>

    {/* Comfort strip */}

    <section className="glass relative z-10 mt-4 flex w-full flex-wrap items-center gap-4 rounded-2xl p-4 sm:p-5 lg:px-10 xl:px-14">

      <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300" aria-hidden="true">✳</span>

      <div className="min-w-[200px] flex-1"><strong className="block">{fr ? 'À bord, à votre façon.' : 'Make yourself at home.'}</strong><p className="text-sm text-slate-400">{text.status}</p></div>

    </section>

    <footer className="relative z-10 mt-6 flex w-full justify-between px-4 font-mono text-[10px] tracking-widest text-slate-500 sm:px-6"><span>Channel Crossing · LeShuttle</span><span>{text.localShort} <span className="text-emerald-400">●</span></span></footer>

    {/* Toast (top, never overlaps the demo panel) */}

    {toast && <div key={toastKey} className={`fixed top-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm items-start gap-3 rounded-2xl border border-cyan-300/40 bg-[#0a2036]/95 px-4 py-3 text-sm text-slate-100 shadow-lg backdrop-blur sm:right-6 sm:w-auto ${crossing.reduceMotion ? 'transition-none' : 'transition-[transform,opacity] duration-300 ease-out'} ${toastVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`} role="status" aria-live="polite"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400 text-xs font-bold text-slate-950">✓</span><span className="flex-1">{toast}</span><button className="min-h-6 text-lg leading-none text-slate-400 hover:text-white" onClick={() => { setToastVisible(false); setToast(''); }} aria-label={fr ? 'Fermer la notification' : 'Dismiss notification'}>×</button></div>}

    {/* Demo controls */}

    <aside className={`relative z-30 ml-auto mr-2 mt-6 mb-3 ${demoOpen ? 'w-[min(22rem,calc(100vw-1rem))]' : 'w-[min(14rem,calc(100vw-1rem))]'} lg:fixed lg:bottom-2 lg:right-2 lg:ml-0 lg:mr-0 lg:mt-0 lg:mb-0`}>

      <div className="overflow-hidden rounded-2xl border border-cyan-300/25 bg-[#071a2e]/95 shadow-[0_10px_50px_rgba(0,0,0,.6)] backdrop-blur">

        <button className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-bold" aria-expanded={demoOpen} aria-label={demoOpen ? text.hideControls : text.showControls} onClick={() => setDemoOpen(!demoOpen)}>

          <span aria-hidden="true">☷</span><span className="flex-1">{text.controls}</span><span className="rounded bg-amber-300/20 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-amber-200">DEMO</span><span className="w-4 text-center text-cyan-300" aria-hidden="true">{demoOpen ? '−' : '+'}</span>

        </button>

        {demoOpen && <div className="max-h-[60vh] space-y-3 overflow-y-auto border-t border-white/10 p-4">

          <span className="font-mono text-[10px] tracking-[.25em] text-slate-400">{fr ? 'ÉVÉNEMENTS' : 'EVENTS'}</span>

          <div className="grid gap-2">{events.map((event) => <button key={event} className="rounded-xl border border-cyan-300/20 bg-white/[0.04] px-3 py-2.5 text-left text-sm font-semibold transition hover:border-cyan-300/60 hover:bg-cyan-300/10" onClick={() => triggerEvent(event)}>{LOCALIZED_EVENT_LABELS[lang][event]}</button>)}</div>

          <span className="block font-mono text-[10px] tracking-[.25em] text-slate-400">{text.network.toUpperCase()}</span>

          <div className="grid grid-cols-3 gap-2">{networks.map((network) => <button key={network} aria-pressed={crossing.network === network} className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${crossing.network === network ? 'border-cyan-300 bg-cyan-300/20 text-cyan-50' : 'border-white/10 text-slate-300 hover:bg-white/5'}`} onClick={() => crossing.setNetwork(network)}><span aria-hidden="true">{glyph[network]}</span> {network === 'online' ? text.online : network === 'degraded' ? text.degraded : text.offline}</button>)}</div>

          <button className="w-full text-left text-xs text-cyan-300 underline-offset-2 hover:underline" onClick={() => crossing.setNetwork(null)}>{fr ? 'Utiliser le vrai état du réseau' : 'Use real network status'} · {crossing.network === 'offline' && !navigator.onLine ? (fr ? 'réellement hors ligne' : 'actually offline') : (fr ? 'simulé' : 'simulated')}</button>

        </div>}

      </div>

    </aside>

    {open && <FamilyBreak language={lang} onClose={() => setOpen(false)} />}

    </>}

  </main>;

}

