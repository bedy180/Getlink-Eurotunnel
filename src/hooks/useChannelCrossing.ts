'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CrossingEvent, Language, NetworkState } from '@/data/crossingData';
import { TRIP_SECONDS } from '@/data/crossingData';

type StoredState = { startedAt: number | null; elapsedBeforePause: number; language: Language; dark: boolean; reduceMotion: boolean; simulatedNetwork: NetworkState | null; languageOverride: Language | null; darkOverride: boolean | null };
type NetworkConnection = { effectiveType?: string; rtt?: number; addEventListener?: (type: 'change', listener: () => void) => void; removeEventListener?: (type: 'change', listener: () => void) => void };
const KEY = 'channel-crossing-state-v1';
const defaults: StoredState = { startedAt: null, elapsedBeforePause: 0, language: 'fr', dark: false, reduceMotion: false, simulatedNetwork: null, languageOverride: null, darkOverride: null };

export function useChannelCrossing() {
  const [stored, setStored] = useState<StoredState>(defaults);
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(Date.now());
  const [browserOnline, setBrowserOnline] = useState(true);
  const [connectionWeak, setConnectionWeak] = useState(false);
  const [vibrating, setVibrating] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setStored({ ...defaults, ...JSON.parse(raw) });
    } catch { /* Keep the in-memory defaults if storage is unavailable. */ }
    setBrowserOnline(navigator.onLine);
    const connection = (navigator as Navigator & { connection?: NetworkConnection; mozConnection?: NetworkConnection; webkitConnection?: NetworkConnection }).connection
      ?? (navigator as Navigator & { mozConnection?: NetworkConnection }).mozConnection
      ?? (navigator as Navigator & { webkitConnection?: NetworkConnection }).webkitConnection;
    const updateConnection = () => setConnectionWeak(Boolean(connection && (
      ['slow-2g', '2g'].includes(connection.effectiveType ?? '') || (connection.rtt ?? 0) > 800
    )));
    updateConnection();
    connection?.addEventListener?.('change', updateConnection);
    setReady(true);
    return () => connection?.removeEventListener?.('change', updateConnection);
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
  useEffect(() => { const id = window.setInterval(() => setTick(Date.now()), 1000); return () => window.clearInterval(id); }, []);

  const elapsed = Math.min(TRIP_SECONDS, stored.elapsedBeforePause + (stored.startedAt ? Math.max(0, (tick - stored.startedAt) / 1000) : 0));
  const progress = Math.min(100, (elapsed / TRIP_SECONDS) * 100);
  const detectedNetwork: NetworkState = !browserOnline ? 'offline' : connectionWeak ? 'degraded' : 'online';
  // Physical connectivity always takes priority over the demo simulator.
  const network: NetworkState = detectedNetwork !== 'online' ? detectedNetwork : stored.simulatedNetwork ?? 'online';
  const patch = useCallback((changes: Partial<StoredState>) => setStored((current) => ({ ...current, ...changes })), []);
  useEffect(() => {
    const automaticLanguage: Language = progress >= 82 ? 'en' : 'fr';
    const automaticDark = progress >= 22 && progress < 80;
    setStored((current) => {
      const language = current.languageOverride ?? automaticLanguage;
      const dark = current.darkOverride ?? automaticDark;
      return current.language === language && current.dark === dark ? current : { ...current, language, dark };
    });
  }, [progress]);
  const start = useCallback(() => { if (!stored.startedAt) patch({ startedAt: Date.now() }); }, [patch, stored.startedAt]);
  const reset = useCallback(() => patch({ startedAt: null, elapsedBeforePause: 0, language: 'fr', dark: false, languageOverride: null, darkOverride: null }), [patch]);
  const scrubTo = useCallback((percent: number) => {
    const elapsedBeforePause = Math.max(0, Math.min(TRIP_SECONDS, (percent / 100) * TRIP_SECONDS));
    patch({ elapsedBeforePause, startedAt: stored.startedAt ? Date.now() : null });
    setTick(Date.now());
  }, [patch, stored.startedAt]);
  const setNetwork = useCallback((simulatedNetwork: NetworkState | null) => patch({ simulatedNetwork }), [patch]);
  const toggleMotion = useCallback(() => patch({ reduceMotion: !stored.reduceMotion }), [patch, stored.reduceMotion]);
  const runEvent = useCallback((event: CrossingEvent) => {
    if (event === 'vibration') { if (!stored.reduceMotion) { setVibrating(true); window.setTimeout(() => setVibrating(false), 3000); } }
    if (event === 'tunnel_dark') patch({ dark: true, darkOverride: true });
    if (event === 'uk_control') patch({ language: 'en', languageOverride: 'en' });
    if (event === 'french_side') patch({ language: 'fr', languageOverride: 'fr', dark: false, darkOverride: false });
  }, [patch, stored.reduceMotion]);
  const useAutomaticMilestones = useCallback(() => patch({ languageOverride: null, darkOverride: null, language: progress >= 82 ? 'en' : 'fr', dark: progress >= 22 && progress < 80 }), [patch, progress]);
  const remainingSeconds = Math.max(0, Math.ceil(TRIP_SECONDS - elapsed));
  const timeLabel = useMemo(() => `${Math.floor(remainingSeconds / 60).toString().padStart(2, '0')}:${(remainingSeconds % 60).toString().padStart(2, '0')}`, [remainingSeconds]);

  return { ready, language: stored.language, dark: stored.dark, reduceMotion: stored.reduceMotion, hasMilestoneOverrides: stored.languageOverride !== null || stored.darkOverride !== null, network, vibrating, elapsed, progress, timeLabel, started: !!stored.startedAt, start, reset, scrubTo, setNetwork, toggleMotion, runEvent, useAutomaticMilestones, setLanguage: (language: Language) => patch({ language, languageOverride: language }), setDark: (dark: boolean) => patch({ dark, darkOverride: dark }) };
}
