'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Copy, Language } from '@/lib/copy';
import { CHANNEL_STORIES } from '@/data/channelStories';
import { ScrollTrigger, gsap } from '@/lib/scroll';
import { Icon, type IconName } from './Icons';
import { FlapText } from './FlapText';

/** Section heights in viewport heights. Each section is one act of the 3D journey. */
const H = { hero: 170, train: 420, portal: 230, tunnel: 340, xray: 340, border: 260, stories: 380, family: 200, exit: 220 };
const pinned = (vh: number) => (vh - 100) / vh;
const STORY_IMAGES = ['/images/eurotunnel-portal.jpg', '/images/leshuttle-carriage-interior.jpg', '/images/leshuttle-terminal.jpg', '/images/leshuttle-9802-pantograph.jpg'];
export type FamilyMode = 'trivia' | 'memory' | 'words' | 'hunt';
const TILE_ICONS: Record<FamilyMode, IconName> = { trivia: 'quiz', memory: 'pairs', words: 'words', hunt: 'marker' };

function useClock(zone: string) {
  const [v, set] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone, timeZoneName: 'short' });
    const tick = () => set(f.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [zone]);
  return v;
}

type Props = {
  t: Copy; lang: Language; reduce: boolean; offline: boolean; offlineReady: boolean | null; storage: string | null; found: number;
  onPlay: () => void; onLive: () => void; onFamily: (mode: FamilyMode) => void; onBack: () => void; onReplay: () => void;
};

export function Story({ t, lang, reduce, offline, offlineReady, storage, found, onPlay, onLive, onFamily, onBack, onReplay }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const intro = useRef(false);
  const paris = useClock('Europe/Paris');
  const london = useClock('Europe/London');

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const q = (s: string) => el.querySelector<HTMLElement>(s)!;
      const qa = (s: string) => gsap.utils.toArray<HTMLElement>(s, el);
      const act = (id: keyof typeof H, build: (tl: gsap.core.Timeline, pf: number) => void) => {
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: `#act-${id}`, start: 'top top', end: 'bottom top', scrub: reduce ? true : 0.5, invalidateOnRefresh: true } });
        build(tl, pinned(H[id]));
        tl.set({}, {}, 1); // timeline length 1 == one act
      };

      // Hero: the title arrives by widening its letters, then splits sideways as the train leaves.
      if (!intro.current && !reduce) {
        intro.current = true;
        gsap.fromTo(qa('.hero-char'), { '--wdth': 62, opacity: 0 }, { '--wdth': 112, opacity: 1, duration: 1.5, stagger: 0.045, ease: 'expo.out', delay: 0.5, clearProps: '--wdth' });
        gsap.fromTo(q('.hero-serif'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.3, ease: 'expo.inOut', delay: 0.9 });
        gsap.fromTo(qa('.hero-fade'), { opacity: 0 }, { opacity: 1, duration: 1, stagger: 0.12, delay: 1.3 });
      }
      act('hero', (tl, pf) => {
        tl.to('.hero-fade', { opacity: 0, duration: 0.2 }, 0);
        if (!reduce) {
          // Explicit start values: GSAP reads an unset custom property as 0 after a context rebuild.
          tl.fromTo('.hero-line', { x: 0, '--wdth': 112 }, { x: '-26vw', '--wdth': 62, duration: pf }, 0);
          tl.fromTo('.hero-serif', { x: 0 }, { x: '24vw', duration: pf }, 0);
        }
        tl.fromTo(['.hero-line', '.hero-serif'], { opacity: 1 }, { opacity: 0, duration: pf * 0.45 }, pf * 0.55);
      });

      // Train: the spec plates run left while the shuttle runs right.
      act('train', (tl, pf) => {
        const strip = q('.train-strip');
        tl.fromTo(strip, { x: () => window.innerWidth * 0.08 }, { x: () => -(strip.scrollWidth - window.innerWidth * 0.92), duration: pf - 0.04 }, 0.02);
        tl.fromTo('.train-bar', { scaleX: 0 }, { scaleX: 1, duration: pf }, 0);
        tl.fromTo('.train-head', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0);
      });

      // Portal: the words swell until the camera passes through them into the bore.
      act('portal', (tl, pf) => {
        tl.fromTo('.portal-word', { scale: reduce ? 1 : 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.16 }, 0.02);
        if (!reduce) tl.to('.portal-word', { scale: 16, duration: pf - 0.18, ease: 'power3.in' }, 0.18);
        tl.to('.portal-word', { opacity: 0, duration: 0.1 }, pf - 0.12);
        tl.fromTo('.portal-meta', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.04).to('.portal-meta', { opacity: 0, duration: 0.08 }, 0.36);
      });

      // Tunnel: figures fly out of the dark, straight at the reader.
      act('tunnel', (tl, pf) => {
        const items = qa('.fly');
        const seg = 0.3, gap = (pf - seg) / (items.length - 1);
        items.forEach((item, i) => {
          if (reduce) tl.fromTo(item, { opacity: 0 }, { keyframes: { '0%': { opacity: 0 }, '25%': { opacity: 1 }, '80%': { opacity: 1 }, '100%': { opacity: 0 } }, duration: seg }, i * gap);
          else tl.fromTo(item, { z: -2600, opacity: 0 }, { keyframes: { '0%': { z: -2600, opacity: 0 }, '30%': { opacity: 1 }, '78%': { opacity: 1 }, '100%': { z: 640, opacity: 0 } }, duration: seg }, i * gap);
        });
      });

      // X-ray: copy is wiped in from the left like a drawing being inked.
      act('xray', (tl, pf) => {
        tl.fromTo('.xray-title', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.12 }, 0.12);
        tl.fromTo('.xray-body', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.2);
        qa('.xray-fact').forEach((row, i) => tl.fromTo(row, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.07 }, 0.26 + i * 0.06));
        tl.to('.xray-copy', { opacity: 0, duration: 0.08 }, pf - 0.08);
      });

      // Border: two countries shear past each other on a single line.
      act('border', (tl, pf) => {
        tl.fromTo('.border-line', { scaleY: 0 }, { scaleY: 1, duration: 0.14 }, 0.02);
        // Hidden while the section slides in over the x-ray close-up.
        tl.fromTo(['.border-fr', '.border-uk'], { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.04);
        if (!reduce) {
          tl.fromTo('.border-fr', { yPercent: 26 }, { yPercent: -34, duration: pf }, 0);
          tl.fromTo('.border-uk', { yPercent: -34 }, { yPercent: 26, duration: pf }, 0);
        }
        tl.fromTo('.border-body', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.42);
      });

      // Stories: the timeline runs the other way, right to left in time.
      act('stories', (tl, pf) => {
        const strip = q('.stories-strip');
        tl.fromTo(strip, { x: () => -(strip.scrollWidth - window.innerWidth * 0.92) }, { x: () => window.innerWidth * 0.08, duration: pf - 0.04 }, 0.02);
      });

      // Family: activity cards drop in like departure-board flaps.
      act('family', (tl) => {
        tl.fromTo('.family-head', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0);
        tl.fromTo('.family-tile', { rotateX: reduce ? 0 : -88, opacity: 0, transformPerspective: 1000, transformOrigin: '50% 0%' }, { rotateX: 0, opacity: 1, stagger: 0.05, duration: 0.14, ease: 'power2.out' }, 0.04);
      });

      // Exit: daylight floods in as the camera leaves the bore.
      act('exit', (tl) => {
        tl.fromTo('.exit-title', { opacity: 0, scale: reduce ? 1 : 0.86 }, { opacity: 1, scale: 1, duration: 0.22 }, 0.04);
        tl.to('.exit-title', { opacity: 0, duration: 0.08 }, 0.48);
        tl.fromTo(flash.current, { opacity: 0 }, { opacity: reduce ? 0.4 : 0.92, duration: 0.1, ease: 'power2.in' }, 0.52).to(flash.current, { opacity: 0, duration: 0.18, ease: 'power2.out' }, 0.62);
      });
    }, el);
    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => ctx.revert();
  }, [reduce, lang]);

  const swap = 'lang-swap';
  return <div ref={root} id="story">
    <div ref={flash} className="pointer-events-none fixed inset-0 z-20 bg-[#fffaf0] opacity-0" aria-hidden="true" />

    {/* 0 · HERO */}
    <section id="act-hero" data-act="0" style={{ height: `${H.hero}vh` }} aria-labelledby="hero-title">
      <div className="stage">
        <div className="scrim-l absolute inset-0" aria-hidden="true" />
        <div className="relative flex h-full flex-col justify-end px-5 pb-[clamp(9rem,22vh,14rem)] sm:px-8 lg:px-14">
          <p className="hero-fade label mb-6"><FlapText text={t.hero.kicker} /></p>
          <h1 id="hero-title" className="select-none">
            <span key={lang} className={`hero-line display block whitespace-nowrap text-[clamp(3.2rem,12vw,13rem)] ${swap}`} style={{ '--wdth': 112 } as React.CSSProperties}>
              {t.hero.title.split('').map((c, i) => <span key={i} className="hero-char inline-block" aria-hidden="true">{c === ' ' ? ' ' : c}</span>)}
              <span className="sr-only">{t.hero.title}</span>
            </span>
            <span className="hero-serif serif -mt-[0.06em] block pl-[0.06em] text-[clamp(2.6rem,8.4vw,8rem)] leading-[0.95]">{t.hero.serif}</span>
          </h1>
          <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <p className="hero-fade max-w-[34rem] text-[17px] leading-relaxed text-ink2 sm:text-[19px]">{t.hero.lede}</p>
            <div className="hero-fade flex flex-wrap items-center gap-3">
              <button type="button" className="btn" onClick={onPlay}><Icon name="play" className="h-4 w-4" />{t.hero.play}</button>
              <button type="button" className="btn-line" onClick={onLive}><Icon name="clock" className="h-4 w-4" />{t.hero.live}</button>
            </div>
          </div>
          <div className="hero-fade absolute bottom-[clamp(6.5rem,16vh,9rem)] right-5 hidden items-center gap-3 sm:flex lg:right-14" aria-hidden="true">
            <span className="label">{t.hero.scroll}</span>
            <span className="relative block h-10 w-px overflow-hidden bg-ink/20"><span className="cue-dot absolute inset-x-0 top-0 h-3 bg-ink" /></span>
          </div>
        </div>
      </div>
    </section>

    {/* 1 · TRAIN — sideways */}
    <section id="act-train" data-act="1" style={{ height: `${H.train}vh` }} aria-labelledby="train-title">
      <div className="stage">
        <div className="scrim-t absolute inset-x-0 top-0 h-[42vh]" aria-hidden="true" />
        <div className="scrim-b absolute inset-x-0 bottom-0 h-[62vh]" aria-hidden="true" />
        <div className="train-head relative px-5 pt-24 sm:px-8 lg:px-14">
          <p className="label">{t.train.kicker}</p>
          <h2 id="train-title" key={lang} className={`display mt-3 max-w-[14ch] text-[clamp(2.2rem,5.6vw,5.2rem)] ${swap}`}>{t.train.title}</h2>
        </div>
        <div className="absolute inset-x-0 bottom-[clamp(9.5rem,19vh,12rem)]">
          <ol className="train-strip flex w-max gap-0">
            {t.train.plates.map((p, i) => <li key={i} className="ticks w-[min(78vw,25rem)] border-l border-ink/20 px-6 py-2 first:border-l-0">
              <span className="label">{String(i + 1).padStart(2, '0')} / {String(t.train.plates.length).padStart(2, '0')}</span>
              <p className="mt-3 flex items-baseline gap-2"><span className="display text-[clamp(4rem,8vw,7.5rem)]" style={{ '--wdth': 125 } as React.CSSProperties}>{p.n}</span><span className="num text-[15px] font-semibold text-ink2">{p.u}</span></p>
              <p className="mt-3 max-w-[30ch] text-[16px] leading-relaxed text-ink2">{p.t}</p>
            </li>)}
          </ol>
          <div className="mx-5 mt-8 h-px bg-ink/15 sm:mx-8 lg:mx-14"><div className="train-bar h-px origin-left bg-ink" /></div>
        </div>
      </div>
    </section>

    {/* 2 · PORTAL — in */}
    <section id="act-portal" data-act="2" style={{ height: `${H.portal}vh` }} aria-labelledby="portal-title">
      <div className="stage grid place-items-center">
        <p className="portal-meta label absolute left-5 top-24 sm:left-8 lg:left-14">{t.portal.kicker}</p>
        <h2 id="portal-title" className="portal-word display whitespace-nowrap text-center text-[clamp(3rem,11vw,11rem)] will-change-transform">{t.portal.word}</h2>
        <p className="portal-meta plate absolute bottom-[clamp(10rem,22vh,13rem)] left-5 max-w-[26rem] px-4 py-3 text-[15px] leading-relaxed sm:left-8 lg:left-14"><Icon name="signalLow" className="mb-1 mr-2 inline h-4 w-4" />{t.portal.note}</p>
      </div>
    </section>

    {/* 3 · TUNNEL — depth */}
    <section id="act-tunnel" data-act="3" style={{ height: `${H.tunnel}vh` }} aria-label={t.stops[1]}>
      <div className="stage" style={{ perspective: '900px' }}>
        {t.tunnel.words.map((w, i) => <div key={i} className={`fly absolute max-w-[min(90vw,34rem)] opacity-0 will-change-transform ${['left-[8vw] top-[24vh]', 'right-[8vw] top-[34vh] text-right', 'left-[14vw] top-[46vh]', 'left-1/2 top-[30vh] -translate-x-1/2 text-center'][i]}`}>
          <p className="display text-[clamp(3.4rem,10vw,9rem)]" style={{ '--wdth': 125 } as React.CSSProperties}>{w.n}</p>
          <p className="mt-2 text-[18px] leading-snug text-ink2">{w.t}</p>
        </div>)}
      </div>
    </section>

    {/* 4 · X-RAY — out */}
    <section id="act-xray" data-act="4" style={{ height: `${H.xray}vh` }} aria-labelledby="xray-title">
      <div className="stage">
        <div className="xray-copy relative max-w-[30rem] px-5 pt-24 sm:px-8 lg:px-14">
          <p className="label">{t.xray.kicker}</p>
          <h2 id="xray-title" className="xray-title display mt-3 text-[clamp(2.4rem,5vw,4.6rem)]">{t.xray.title}</h2>
          <p className="xray-body mt-5 text-[16px] leading-relaxed text-ink2">{t.xray.body}</p>
          <dl className="mt-6 border-t border-ink/20">
            {t.xray.facts.map(([n, d]) => <div key={n} className="xray-fact flex items-baseline justify-between gap-6 border-b border-ink/20 py-2.5">
              <dt className="num text-[20px] font-semibold">{n}</dt><dd className="text-right text-[14px] text-ink2">{d}</dd>
            </div>)}
          </dl>
        </div>
      </div>
    </section>

    {/* 5 · BORDER — shear */}
    <section id="act-border" data-act="5" style={{ height: `${H.border}vh` }} aria-labelledby="border-title">
      <div className="stage">
        <h2 id="border-title" className="sr-only">{t.border.kicker}</h2>
        <div className="border-line absolute inset-y-0 left-1/2 w-px origin-top bg-accent" aria-hidden="true" />
        <p className="label absolute left-1/2 top-24 -translate-x-1/2 whitespace-nowrap bg-bg px-3 py-1">{t.border.kicker}</p>
        <div className="border-fr absolute right-1/2 top-[34vh] pr-[4vw] text-right">
          <p className="display text-[clamp(2.6rem,7vw,6.5rem)]">{t.border.fr}</p>
          <p className="num mt-3 text-[clamp(1.4rem,2.6vw,2.2rem)] font-semibold">{paris}</p>
        </div>
        <div className="border-uk absolute left-1/2 top-[34vh] pl-[4vw]">
          <p className="display text-[clamp(2.6rem,7vw,6.5rem)]">{t.border.uk}</p>
          <p className="num mt-3 text-[clamp(1.4rem,2.6vw,2.2rem)] font-semibold">{london}</p>
        </div>
        <div className="border-body plate absolute bottom-[clamp(10rem,22vh,13rem)] left-1/2 w-[min(92vw,40rem)] -translate-x-1/2 px-5 py-4">
          <p className="flex items-center gap-2 text-[15px] font-semibold"><Icon name="clock" className="h-4 w-4" />{t.border.clock}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink2">{t.border.body}</p>
        </div>
      </div>
    </section>

    {/* 6 · STORIES — sideways, reversed */}
    <section id="act-stories" data-act="6" style={{ height: `${H.stories}vh` }} aria-labelledby="stories-title">
      <div className="stage">
        <div className="scrim-t absolute inset-x-0 top-0 h-[40vh]" aria-hidden="true" />
        <div className="relative px-5 pt-24 sm:px-8 lg:px-14">
          <p className="label">{t.stories.kicker}</p>
          <h2 id="stories-title" key={lang} className={`display mt-3 text-[clamp(2.2rem,5vw,4.6rem)] ${swap}`}>{t.stories.title}</h2>
        </div>
        <ol className="stories-strip absolute bottom-[clamp(9rem,18vh,11rem)] flex w-max flex-row-reverse gap-4">
          {CHANNEL_STORIES.map((s, i) => <li key={s.mark} className="plate grid w-[min(84vw,34rem)] grid-cols-[minmax(0,1fr)] gap-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="relative h-36 overflow-hidden bg-bg2 sm:h-full">
              <img src={STORY_IMAGES[i]} alt="" className="absolute inset-0 h-full w-full object-cover grayscale contrast-[1.08]" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <span className="display absolute bottom-2 left-3 text-[3rem] text-[#f4f1ea] mix-blend-difference" style={{ '--wdth': 125 } as React.CSSProperties}>{s.mark}</span>
            </div>
            <div className="p-5">
              <p className="label">{s.date[lang]}</p>
              <h3 className="mt-2 text-[21px] font-bold leading-tight tracking-tight">{s.title[lang]}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink2">{s.body[lang]}</p>
            </div>
          </li>)}
        </ol>
      </div>
    </section>

    {/* 7 · FAMILY — flaps */}
    <section id="act-family" data-act="7" style={{ height: `${H.family}vh` }} aria-labelledby="family-title">
      <div className="stage">
        <div className="scrim-l absolute inset-0" aria-hidden="true" />
        <div className="relative flex h-full flex-col justify-center px-5 pb-28 pt-24 sm:px-8 lg:px-14">
          <div className="family-head max-w-[36rem]">
            <p className="label">{t.family.kicker}</p>
            <h2 id="family-title" key={lang} className={`display mt-3 text-[clamp(2.6rem,6vw,5.6rem)] ${swap}`}>{t.family.title}</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-ink2">{t.family.body}</p>
          </div>
          <ul className="mt-8 grid max-w-[46rem] grid-cols-1 gap-3 sm:grid-cols-2">
            {t.family.tiles.map((tile) => <li key={tile.id} className="family-tile">
              <button type="button" onClick={() => onFamily(tile.id as FamilyMode)} className="plate group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors duration-200 hover:border-ink/60">
                <span className="grid h-11 w-11 shrink-0 place-items-center bg-ink text-bg transition-colors duration-200 group-hover:bg-accent group-hover:text-onaccent"><Icon name={TILE_ICONS[tile.id as FamilyMode]} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold">{tile.t}</span><span className="block text-[14px] text-ink2">{tile.id === 'hunt' ? `${found}/6 · ${tile.d}` : tile.d}</span></span>
                <Icon name="arrowR" className="h-5 w-5 text-ink2" />
              </button>
            </li>)}
          </ul>
        </div>
      </div>
    </section>

    {/* 8 · EXIT — light */}
    <section id="act-exit" data-act="8" style={{ height: `${H.exit}vh` }} aria-labelledby="exit-title">
      <div className="stage grid place-items-center">
        <div className="exit-title px-5 text-center">
          <p className="label">{t.exit.kicker}</p>
          <h2 id="exit-title" className="serif mt-4 text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.95]">{t.exit.title}</h2>
        </div>
      </div>
    </section>

    {/* 9 · ARRIVAL */}
    <section id="act-arrival" data-act="9" className="relative" aria-labelledby="arrival-title">
      <div className="h-[55vh]" aria-hidden="true" />
      <div className="relative bg-bg/90 px-5 pb-52 pt-16 backdrop-blur-xl sm:px-8 lg:px-14 lg:pb-40">
        <p className="label">{t.arrival.kicker}</p>
        <h2 id="arrival-title" key={lang} className={`display mt-3 max-w-[14ch] text-[clamp(2.8rem,8vw,7.4rem)] ${swap}`}>{t.arrival.title}</h2>
        <ul className="mt-10 grid gap-px bg-ink/15 sm:grid-cols-3">
          {t.arrival.checklist.map(([k, v], i) => <li key={k} className="bg-bg p-5">
            <Icon name={(['clock', 'wheel', 'gauge'] as IconName[])[i]} className="h-6 w-6" />
            <p className="mt-4 text-[18px] font-bold">{k}</p>
            <p className="mt-1 text-[15px] leading-relaxed text-ink2">{v}</p>
          </li>)}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn" onClick={onBack}><Icon name="arrowL" className="h-4 w-4" />{t.arrival.back}</button>
          <button type="button" className="btn-line" onClick={onReplay}>{t.arrival.replay}</button>
        </div>
        <div className="mt-16 grid gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="label">{t.arrival.figures}</p>
            <dl className="mt-4 grid grid-cols-2 gap-px bg-ink/15">
              {t.arrival.stats.map(([n, d]) => <div key={d} className="bg-bg py-4 pr-4"><dt className="num text-[clamp(1.6rem,3vw,2.4rem)] font-semibold">{n}</dt><dd className="text-[14px] text-ink2">{d}</dd></div>)}
            </dl>
          </div>
          <div>
            <p className="label">{t.network.mode}</p>
            <p className="mt-4 flex items-start gap-3 text-[16px] leading-relaxed">
              <Icon name={offlineReady ? 'check' : 'offline'} className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{offlineReady ? `${t.network.ready}${storage ? ` · ${storage} ${t.network.storage}` : ''}.` : t.network.notReady}</span>
            </p>
            <p className="label mt-8">{t.arrival.sources}</p>
            <ul className="mt-3 space-y-1.5 text-[14px]">
              {[['LeShuttle · The Channel Tunnel', 'https://www.leshuttle.com/uk-en/discover/why-choose-leshuttle/build/the-channel-tunnel'], ['Getlink · Infrastructure', 'https://www.getlinkgroup.com/en/our-group/eurotunnel/channel-tunnel/'], ['Getlink · Rolling stock', 'https://www.getlinkgroup.com/en/our-group/eurotunnel/rolling-stock/'], ['Wikipedia · Channel Tunnel', 'https://en.wikipedia.org/wiki/Channel_Tunnel']].map(([label, href]) => <li key={href}>
                {offline ? <span className="text-ink2">{label} <span className="label !text-[10px]">· {t.network.linkOffline}</span></span> : <a className="underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink" href={href} target="_blank" rel="noreferrer">{label}</a>}
              </li>)}
            </ul>
          </div>
        </div>
        <div className="mt-14 max-w-[60ch] border-l-4 border-accent pl-4">
          <p className="label">{t.arrival.museum[0]}</p>
          <p className="mt-2 text-[16px] leading-relaxed">{t.arrival.museum[1]}</p>
          {offline
            ? <p className="mt-2 text-[14px] text-ink2">{t.arrival.museum[2]} <span className="label !text-[10px]">· {t.network.linkOffline}</span></p>
            : <a className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-bold underline decoration-ink/30 underline-offset-4 hover:decoration-ink" href={lang === 'en' ? 'https://musee-2046.vercel.app/en' : 'https://musee-2046.vercel.app'} target="_blank" rel="noreferrer">{t.arrival.museum[2]} <span aria-hidden="true">→</span></a>}
        </div>
        <p className="mt-8 max-w-[60ch] text-[13px] leading-relaxed text-ink2">{t.arrival.credit}</p>
      </div>
    </section>
  </div>;
}
