'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Language, NetworkState } from '@/data/crossingData';
import { TRIP_SECONDS } from '@/data/crossingData';

type StoredState = { startedAt: number | null; language: Language; dark: boolean; reduceMotion: boolean; simulatedNetwork: NetworkState | null };
const KEY = 'channel-crossing-state-v2';
const defaults: StoredState = { startedAt: null, language: 'fr', dark: false, reduceMotion: false, simulatedNetwork: null };

/** Crossing state kept on the device: language, theme, live timer, simulated network. Works with no connection at all. */
export function useChannelCrossing() {
  const [stored, setStored] = useState<StoredState>(defaults);
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(Date.now());
  const [browserOnline, setBrowserOnline] = useState(true);
  const [reachable, setReachable] = useState<NetworkState>('online');
  const [vibrating, setVibrating] = useState(false);

  useEffect(() => {
    let next = { ...defaults, reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches };
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) next = { ...next, ...JSON.parse(raw) };
    } catch { /* Keep the in-memory defaults if storage is unavailable. */ }
    // ?lang=en from the museum's link wins over the saved language.
    const asked = new URLSearchParams(location.search).get('lang');
    if (asked === 'fr' || asked === 'en') next.language = asked;
    setStored(next);
    setBrowserOnline(navigator.onLine);
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(stored)); } catch { /* The experience remains usable in memory. */ }
  }, [ready, stored]);
  useEffect(() => { document.documentElement.lang = stored.language; }, [stored.language]);
  useEffect(() => {
    const online = () => setBrowserOnline(true), offline = () => setBrowserOnline(false);
    window.addEventListener('online', online); window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, []);
  // navigator.onLine stays true on a phone with no signal in the tunnel, so ask the server itself.
  // HEAD skips the service worker cache; slow answers count as a weak signal.
  useEffect(() => {
    const check = async () => {
      const t0 = performance.now();
      try {
        await fetch('/', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000) });
        setReachable(performance.now() - t0 > 2500 ? 'degraded' : 'online');
      } catch { setReachable('offline'); }
    };
    check();
    const id = window.setInterval(check, 10000);
    window.addEventListener('online', check);
    return () => { window.clearInterval(id); window.removeEventListener('online', check); };
  }, []);
  useEffect(() => {
    if (!stored.startedAt) return;
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [stored.startedAt]);

  const elapsed = stored.startedAt ? Math.min(TRIP_SECONDS, Math.max(0, (tick - stored.startedAt) / 1000)) : 0;
  const progress = elapsed / TRIP_SECONDS;
  const network: NetworkState = !browserOnline ? 'offline' : stored.simulatedNetwork ?? reachable;
  const patch = useCallback((changes: Partial<StoredState>) => setStored((current) => ({ ...current, ...changes })), []);
  const remainingSeconds = Math.max(0, Math.ceil(TRIP_SECONDS - elapsed));
  const timeLabel = useMemo(() => `${Math.floor(remainingSeconds / 60).toString().padStart(2, '0')}:${(remainingSeconds % 60).toString().padStart(2, '0')}`, [remainingSeconds]);
  const shake = useCallback(() => {
    if (stored.reduceMotion) return;
    setVibrating(true);
    window.setTimeout(() => setVibrating(false), 2600);
  }, [stored.reduceMotion]);

  return {
    ready, network, browserOnline, vibrating, elapsed, progress, timeLabel,
    language: stored.language, dark: stored.dark, reduceMotion: stored.reduceMotion, simulatedNetwork: stored.simulatedNetwork,
    started: !!stored.startedAt,
    start: useCallback(() => { setTick(Date.now()); patch({ startedAt: Date.now() }); }, [patch]),
    stop: useCallback(() => patch({ startedAt: null }), [patch]),
    shake,
    setNetwork: useCallback((simulatedNetwork: NetworkState | null) => patch({ simulatedNetwork }), [patch]),
    toggleMotion: useCallback(() => patch({ reduceMotion: !stored.reduceMotion }), [patch, stored.reduceMotion]),
    setLanguage: useCallback((language: Language) => patch({ language }), [patch]),
    setDark: useCallback((dark: boolean) => patch({ dark }), [patch]),
  };
}
