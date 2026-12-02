'use client';

import { useEffect, useState } from 'react';
import { COPY, EVENT_FEEDBACK, LOCALIZED_EVENT_LABELS, type CrossingEvent, type NetworkState } from '@/data/crossingData';
import { useChannelCrossing } from '@/hooks/useChannelCrossing';
import { FamilyBreak } from './FamilyBreak';

const events: CrossingEvent[] = ['vibration', 'tunnel_dark', 'uk_control', 'french_side', 'family_break'];
const networks: NetworkState[] = ['online', 'degraded', 'offline'];
const glyph: Record<NetworkState, string> = { online: '●', degraded: '◒', offline: '○' };

export function ChannelCrossing() {
  const crossing = useChannelCrossing();
  const [open, setOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [toastKey, setToastKey] = useState(0);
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
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 5000);
    return () => window.clearTimeout(timeout);
  }, [toastKey, toast]);
  if (!crossing.ready) return <main className="crossing-shell" aria-busy="true" />;
  const text = COPY[crossing.language];
  const activeLanguage = crossing.language;
  const triggerEvent = (event: CrossingEvent) => {
    const feedbackLanguage = event === 'uk_control' ? 'en' : event === 'french_side' ? 'fr' : activeLanguage;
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

  return <main className={`crossing-shell ${crossing.dark ? 'theme-dark' : ''} ${crossing.vibrating ? 'vibration' : ''} ${crossing.reduceMotion ? 'reduce-motion' : ''}`}>
    <header className="site-header"><a className="brand" href="#home" aria-label="Channel Crossing home"><span className="brand-mark"><span></span><span></span><span></span></span><span>channel<span className="brand-light">crossing</span></span></a><div className="header-right"><span className="header-duration"><span className="live-dot"></span>{text.duration} <span>·</span> {text.onboard}</span><button className="header-cta" onClick={() => setOpen(true)}>{text.family}<span>↗</span></button></div></header>
    <div className={`network-banner ${offline ? 'banner-offline' : crossing.network === 'degraded' ? 'banner-degraded' : ''}`} role="status"><span className="network-icon">{glyph[crossing.network]}</span><span><strong>{networkLabel}</strong><span className="banner-copy"> {text.local}</span></span><span className="banner-check">✓</span></div>
    <section id="home" className="hero"><div className="hero-copy"><span className="eyebrow"><span className="eyebrow-line"></span>{text.eyebrow}</span><h1>{crossing.language === 'fr' ? <>La Manche,<br/><em>en toute sérénité.</em></> : <>Cross the Channel,<br/><em>calmly.</em></>}</h1><p>{text.subtitle}</p><div className="hero-actions"><button className="button-primary" onClick={crossing.started ? crossing.reset : crossing.start}>{crossing.started ? (crossing.language === 'fr' ? '↺ Recommencer' : '↺ Start again') : (crossing.language === 'fr' ? 'Commencer la traversée' : 'Start crossing')} {!crossing.started && <span>→</span>}</button><button className="text-button" onClick={() => setOpen(true)}><span className="play-icon">▶</span>{crossing.language === 'fr' ? 'Une pause en famille' : 'Family break'}</button></div></div>
      <div className={`crossing-art ${crossing.dark ? 'art-undersea' : ''}`} role="img" aria-label={crossing.language === 'fr' ? 'Illustration de la traversée de la Manche' : 'Illustration of the Channel crossing'}><div className="art-sky"></div><div className="sun"></div><div className="far-shore"></div><div className="sea sea-back animate-channel-wave"></div><div className="sea sea-front animate-channel-wave"></div><div className="tunnel-glow"></div><div className="light-particles"><i className="animate-particle-drift"></i><i className="animate-particle-drift"></i><i className="animate-particle-drift"></i><i className="animate-particle-drift"></i><i className="animate-particle-drift"></i></div><div className="route route-left"></div><div className="route route-right"></div><div className="ferry animate-vessel-bob" style={{ left: `${12 + crossing.progress * .76}%` }}><div className="ferry-windows"></div><div className="ferry-hull"></div><div className="ferry-wake"></div></div><div className="coast-label france-label"><span></span>FRANCE</div><div className="coast-label uk-label">{crossing.language === 'fr' ? 'ROYAUME-UNI' : 'UNITED KINGDOM'}<span></span></div><div className="art-caption">{crossing.language === 'fr' ? 'PAS-DE-CALAIS · MANCHE' : 'PAS-DE-CALAIS · ENGLISH CHANNEL'}</div><div className="art-badge"><span>35</span><small>{crossing.language === 'fr' ? <>MIN<br/>TRAVERSÉE</> : <>MIN<br/>CROSSING</>}</small></div></div></section>
    <section className="journey-card" aria-labelledby="journey-heading"><div className="journey-top"><div><span className="eyebrow"><span className="journey-pulse"></span>{text.crossing}</span><h2 id="journey-heading">{text.journey}</h2></div><div className="time-remaining"><strong>{crossing.timeLabel}</strong><span>{text.remaining}</span></div></div><div className="timeline-wrap"><div className="milestone-captions"><span>{crossing.language === 'fr' ? 'Départ' : 'Departure'}</span><span>{crossing.language === 'fr' ? 'Sous la mer' : 'Undersea'}</span><span>{crossing.language === 'fr' ? 'Contrôle UK' : 'UK control'}</span><span>{crossing.language === 'fr' ? 'Arrivée' : 'Arrival'}</span></div><div className="progress-track"><span style={{ width: `${crossing.progress}%` }}></span><i className="progress-marker" style={{ left: `${crossing.progress}%` }}></i><input type="range" min="0" max="100" step="1" value={Math.round(crossing.progress)} onChange={(event) => crossing.scrubTo(Number(event.target.value))} aria-label={crossing.language === 'fr' ? 'Position sur la traversée, de Calais à Folkestone' : 'Crossing position, from Calais to Folkestone'} aria-valuetext={`${Math.floor(crossing.elapsed / 60)} minutes ${text.elapsed}; ${crossing.timeLabel} ${text.remaining}`} /></div><div className="timeline-controls"><span>{text.scrubHint}</span>{crossing.hasMilestoneOverrides && <button onClick={crossing.useAutomaticMilestones}>{text.automatic}</button>}</div></div><div className="journey-bottom"><div className="destination"><span className="destination-dot origin"></span><span><b>{text.from}</b><small>FRANCE</small></span></div><div className="journey-meta"><span>{Math.floor(crossing.elapsed / 60)} min {text.elapsed}</span><span className="journey-line"></span><span>{Math.round(crossing.progress)}% {text.complete}</span></div><div className="destination destination-end"><span className="destination-dot finish"></span><span><b>{text.to}</b><small>{crossing.language === 'fr' ? 'ROYAUME-UNI' : 'UNITED KINGDOM'}</small></span></div></div></section>
    <section className="comfort-strip"><div className="comfort-icon">✳</div><div><strong>{crossing.language === 'fr' ? 'À bord, à votre façon.' : 'Make yourself at home.'}</strong><p>{text.status}</p></div><button className={`motion-toggle ${crossing.reduceMotion ? 'motion-on' : ''}`} aria-pressed={crossing.reduceMotion} onClick={crossing.toggleMotion}><span className="toggle-track"><i></i></span><span>{text.motion}</span></button></section>
    <footer className="site-footer"><span>✳ <b>CHANNEL CROSSING</b> <span className="footer-muted">· LE SHUTTLE EXPERIENCE</span></span><span>{text.localShort} <span className="footer-dot">●</span></span></footer>
    <aside className={`demo-panel ${demoOpen ? 'demo-expanded' : 'demo-collapsed'}`}><button className="demo-toggle" aria-expanded={demoOpen} aria-label={demoOpen ? text.hideControls : text.showControls} onClick={() => setDemoOpen(!demoOpen)}><span className="demo-sliders">☷</span>{demoOpen && <span>{text.controls}</span>}<span className="demo-tag">DEMO</span><span className="demo-chevron">{demoOpen ? '−' : '+'}</span></button>{demoOpen && <div className="demo-content"><span className="demo-label">{crossing.language === 'fr' ? 'ÉVÉNEMENTS' : 'EVENTS'}</span><div className="demo-events">{events.map((event) => <button key={event} onClick={() => triggerEvent(event)}>{LOCALIZED_EVENT_LABELS[crossing.language][event]}</button>)}</div><span className="demo-label network-label">{text.network}</span><div className="network-options">{networks.map((network) => <button key={network} aria-pressed={crossing.network === network} className={crossing.network === network ? 'selected-network' : ''} onClick={() => crossing.setNetwork(network)}><span>{glyph[network]}</span>{network === 'online' ? text.online : network === 'degraded' ? text.degraded : text.offline}</button>)}</div><button className="network-auto" onClick={() => crossing.setNetwork(null)}>{crossing.language === 'fr' ? 'Utiliser le vrai état du réseau' : 'Use real network status'} · {crossing.network === 'offline' && !navigator.onLine ? (crossing.language === 'fr' ? 'réellement hors ligne' : 'actually offline') : (crossing.language === 'fr' ? 'simulé' : 'simulated')}</button></div>}</aside>
    {toast && <div key={toastKey} className="event-toast" role="status" aria-live="polite"><span>✓</span>{toast}<button onClick={() => setToast('')} aria-label={crossing.language === 'fr' ? 'Fermer le message' : 'Dismiss message'}>×</button></div>}
    {open && <FamilyBreak language={crossing.language} onClose={() => setOpen(false)} />}
  </main>;
}
