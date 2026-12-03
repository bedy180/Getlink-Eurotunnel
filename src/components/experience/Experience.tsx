'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useChannelCrossing } from '@/hooks/useChannelCrossing';
import type { CrossingEvent } from '@/data/crossingData';
import { COPY } from '@/lib/copy';
import { ACT_COUNT, MARKERS, MILESTONES, actForTime, frame, type MarkerId } from '@/lib/journey';
import { ScrollTrigger, haltScroll, scrollToAct, setSmoothWheel, startScroll } from '@/lib/scroll';
import { FamilyBreak } from '@/components/channel-crossing/FamilyBreak';
import { Hud } from './Hud';
import { Story, type FamilyMode } from './Story';
import { Anchors, EventsPanel, Loader, NetworkBanner, Toast } from './Overlays';

const World = dynamic(() => import('@/components/scene/World'), { ssr: false });
const MARKERS_KEY = 'channel-crossing-markers-v1';
const AUTOPLAY_SECONDS = 130; // whole crossing, start to finish
const CACHE = 'channel-crossing-shell-v6';

type Fired = CrossingEvent | 'tunnel_light';

export function Experience() {
  const crossing = useChannelCrossing();
  const t = COPY[crossing.language];
  const [toast, setToast] = useState<{ text: string; stamp: number } | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [family, setFamily] = useState<FamilyMode | null>(null);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [follow, setFollow] = useState(false);
  const [found, setFound] = useState<MarkerId[]>([]);
  const [offlineReady, setOfflineReady] = useState<boolean | null>(null);
  const [storage, setStorage] = useState<string | null>(null);

  const notify = useCallback((text: string) => setToast({ text, stamp: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const closeFamily = useCallback(() => setFamily(null), []);
  const closeEvents = useCallback(() => setEventsOpen(false), []);
  const onSceneReady = useCallback(() => setSceneReady(true), []);

  // One handler for every crossing event, whether it comes from the scroll, the live timer or the events panel.
  const fire = useCallback((event: Fired) => {
    const c = crossing;
    if (event === 'vibration') { c.shake(); frame.shake = c.reduceMotion ? 0 : 2.6; notify(c.reduceMotion ? COPY[c.language].toast.vibrationReduced : COPY[c.language].toast.vibration); }
    if (event === 'tunnel_dark') { c.setDark(true); notify(COPY[c.language].toast.tunnel_dark); }
    if (event === 'tunnel_light') { c.setDark(false); notify(COPY[c.language].toast.tunnel_light); }
    if (event === 'uk_control') { c.setLanguage('en'); notify(COPY.en.toast.uk_control); }
    if (event === 'french_side') { c.setLanguage('fr'); notify(COPY.fr.toast.french_side); }
    if (event === 'family_break') notify(COPY[c.language].toast.family_break);
  }, [crossing, notify]);
  const fireRef = useRef(fire);
  fireRef.current = fire;

  // Scroll engine: Lenis drives the act; crossing a milestone (either way) fires its event.
  useEffect(() => {
    if (!crossing.ready) return;
    let prev = -1;
    const stop = startScroll(!crossing.reduceMotion, (act) => {
      if (prev < 0) {
        // On load or reload, match the theme to where the reader is.
        prev = act;
        return;
      }
      const crossed = (m: number) => (prev < m && act >= m ? 1 : prev >= m && act < m ? -1 : 0);
      const tunnelIn = crossed(MILESTONES.tunnelIn), tunnelOut = crossed(MILESTONES.tunnelOut), border = crossed(MILESTONES.border);
      if (tunnelIn) fireRef.current(tunnelIn > 0 ? 'tunnel_dark' : 'tunnel_light');
      if (tunnelOut) fireRef.current(tunnelOut > 0 ? 'tunnel_light' : 'tunnel_dark');
      if (border) fireRef.current(border > 0 ? 'uk_control' : 'french_side');
      if (crossed(MILESTONES.remous) > 0) fireRef.current('vibration');
      if (crossed(MILESTONES.family) > 0) fireRef.current('family_break');
      prev = act;
    });
    const inside = frame.act > MILESTONES.tunnelIn && frame.act < MILESTONES.tunnelOut;
    if (inside !== crossing.dark) crossing.setDark(inside);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return stop;
    // Built once: rebuilding Lenis would kill a running autoplay. Motion changes go through setSmoothWheel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crossing.ready]);
  useEffect(() => setSmoothWheel(!crossing.reduceMotion), [crossing.reduceMotion]);

  // Theme + motion flags on the document.
  useEffect(() => {
    if (!crossing.ready) return;
    document.documentElement.dataset.theme = crossing.dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', crossing.dark ? '#07080a' : '#ece9e1');
  }, [crossing.dark, crossing.ready]);
  useEffect(() => { frame.reduceMotion = crossing.reduceMotion; }, [crossing.reduceMotion]);
  useEffect(() => { requestAnimationFrame(() => ScrollTrigger.refresh()); }, [crossing.language]);

  // Saved markers, WebGL support, offline readiness.
  useEffect(() => {
    try { setFound(JSON.parse(localStorage.getItem(MARKERS_KEY) ?? '[]')); } catch { /* Start a fresh hunt. */ }
    try { setWebgl(!!document.createElement('canvas').getContext('webgl2')); } catch { setWebgl(false); }
    (async () => {
      try { setOfflineReady('caches' in window ? await caches.has(CACHE) : false); } catch { setOfflineReady(false); }
      try {
        const est = await navigator.storage?.estimate();
        if (est?.usage) setStorage(`${(est.usage / 1048576).toLocaleString(undefined, { maximumFractionDigits: 1 })} MB`);
      } catch { /* Storage estimate is optional. */ }
    })();
  }, []);
  useEffect(() => { if (!webgl) setSceneReady(true); }, [webgl]);
  useEffect(() => { const id = window.setTimeout(() => setSceneReady(true), 6000); return () => window.clearTimeout(id); }, []);

  const onFind = useCallback((id: MarkerId) => {
    setFound((current) => {
      if (current.includes(id)) return current;
      const next = [...current, id];
      try { localStorage.setItem(MARKERS_KEY, JSON.stringify(next)); } catch { /* Kept for this session. */ }
      const c = COPY[crossing.language];
      notify(next.length === MARKERS.length ? c.toast.allMarkers : `${c.toast.marker} ${next.length}/${MARKERS.length} · ${c.markers[id][0]}. ${c.markers[id][1]}`);
      return next;
    });
  }, [crossing.language, notify]);

  // Autoplay: a cinematic crossing at constant pace; any manual scroll takes back control.
  const play = useCallback((target: number = ACT_COUNT) => {
    const from = frame.act >= ACT_COUNT - 0.02 && target === ACT_COUNT ? 0 : frame.act;
    if (from !== frame.act) scrollToAct(0, { immediate: true });
    setFollow(false);
    setAutoplay(true);
    window.setTimeout(() => scrollToAct(target, { duration: Math.max(4, (Math.abs(target - from) / ACT_COUNT) * AUTOPLAY_SECONDS), linear: true, onComplete: () => setAutoplay(false) }), 60);
  }, []);
  const toggleAutoplay = useCallback(() => { if (autoplay) { haltScroll(); setAutoplay(false); } else play(); }, [autoplay, play]);
  useEffect(() => {
    if (!autoplay && !follow) return;
    const takeOver = (e: Event) => {
      if (e instanceof KeyboardEvent && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' ', 'Home', 'End'].includes(e.key)) return;
      // Space on a focused button presses it (e.g. the motion toggle); it does not scroll.
      if (e instanceof KeyboardEvent && e.key === ' ' && (e.target as HTMLElement | null)?.closest?.('button')) return;
      haltScroll(); setAutoplay(false); setFollow(false);
    };
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('touchstart', takeOver, { passive: true });
    window.addEventListener('keydown', takeOver);
    return () => { window.removeEventListener('wheel', takeOver); window.removeEventListener('touchstart', takeOver); window.removeEventListener('keydown', takeOver); };
  }, [autoplay, follow]);

  // Live crossing: the 35-minute timer moves the journey (and fires its events) by itself.
  useEffect(() => {
    if (!follow || !crossing.started) return;
    scrollToAct(actForTime(crossing.progress), { duration: 1.4 });
  }, [follow, crossing.started, crossing.progress]);
  const startLive = useCallback(() => { crossing.start(); setAutoplay(false); setFollow(true); }, [crossing]);

  // Service worker: production only; the dev server retires any stale worker.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV === 'production') {
      const register = () => { navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(() => caches.has(CACHE)).then(setOfflineReady).catch(() => undefined); };
      if (document.readyState === 'complete') register(); else window.addEventListener('load', register, { once: true });
      return;
    }
    navigator.serviceWorker.getRegistrations().then((regs) => Promise.all(regs.filter((r) => r.active?.scriptURL.endsWith('/sw.js')).map((r) => r.unregister()))).catch(() => undefined);
  }, []);

  // Lazy chunks (the whole 3D scene) load before the worker controls the first visit, so the
  // worker never sees them: once the scene is up, copy every loaded build asset into its cache.
  useEffect(() => {
    if (!sceneReady || process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !('caches' in window)) return;
    navigator.serviceWorker.ready.then(async () => {
      const cache = await caches.open(CACHE);
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin) && /\/_next\/static\/|\/images\//.test(u));
      await Promise.all(urls.map(async (u) => { if (!(await cache.match(u))) await cache.add(u).catch(() => undefined); }));
      setOfflineReady(true);
    }).catch(() => undefined);
  }, [sceneReady]);

  if (!crossing.ready) return <main className="min-h-screen bg-bg" aria-busy="true" />;

  return <div className={`${crossing.vibrating ? 'is-shaking' : ''} ${crossing.reduceMotion ? 'reduce-motion' : ''}`} onPointerMove={(e) => { frame.pointerX = (e.clientX / window.innerWidth) * 2 - 1; frame.pointerY = -((e.clientY / window.innerHeight) * 2 - 1); }}>
    <a href="#story" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">{t.skip}</a>
    {webgl ? <World night={crossing.dark} onReady={onSceneReady} /> : <div className="fixed inset-0 bg-[linear-gradient(180deg,rgb(var(--bg-2)),rgb(var(--bg)))]" aria-hidden="true" />}
    <main className="shake-layer relative z-10">
      <Story t={t} lang={crossing.language} reduce={crossing.reduceMotion} offline={crossing.network === 'offline'} offlineReady={offlineReady} storage={storage} found={found.length}
        onPlay={() => play()} onLive={startLive} onFamily={setFamily} onBack={() => play(0)} onReplay={() => scrollToAct(0, { duration: 4 })} />
    </main>
    <Anchors t={t} found={found} onFind={onFind} />
    <Hud t={t} lang={crossing.language} network={crossing.network} reduceMotion={crossing.reduceMotion} found={found.length} autoplay={autoplay}
      live={{ started: crossing.started, timeLabel: crossing.timeLabel, follow }}
      onLanguage={crossing.setLanguage} onMotion={crossing.toggleMotion} onEvents={() => setEventsOpen((o) => !o)} onFamily={() => setFamily('trivia')}
      onAutoplay={toggleAutoplay} onFollow={() => { setAutoplay(false); setFollow(true); }} onStopLive={() => { crossing.stop(); setFollow(false); }} />
    <NetworkBanner t={t} network={crossing.network} />
    {toast && <Toast text={toast.text} stamp={toast.stamp} onClose={closeToast} closeLabel={t.events.close} />}
    {eventsOpen && <EventsPanel t={t} network={crossing.network} simulated={crossing.simulatedNetwork} onClose={closeEvents} onNetwork={crossing.setNetwork}
      onEvent={(e) => { fire(e); if (e === 'family_break') { setEventsOpen(false); setFamily('trivia'); } }} />}
    {family && <FamilyBreak language={crossing.language} initialMode={family} found={found} onClose={closeFamily} />}
    <Loader t={t} done={sceneReady} />
  </div>;
}
