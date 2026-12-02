import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ACT_COUNT, clamp, frame } from './journey';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let tops: number[] = [];
let heights: number[] = [];

/** Section geometry, re-measured on every ScrollTrigger refresh (resize, fonts, language). */
function measure() {
  const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-act]'));
  tops = sections.map((el) => el.getBoundingClientRect().top + window.scrollY);
  heights = sections.map((el) => el.offsetHeight);
}

const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

/** Each section spans one act; the last one ends exactly at the bottom of the page. */
export function actFromScroll(y: number) {
  if (!tops.length) return 0;
  const last = tops.length - 1;
  for (let i = 0; i < last; i++) if (y < tops[i + 1]) return i + clamp((y - tops[i]) / heights[i]);
  return last + clamp((y - tops[last]) / Math.max(1, maxScroll() - tops[last]));
}

export function scrollForAct(act: number) {
  if (!tops.length) return 0;
  const a = clamp(act, 0, ACT_COUNT);
  const last = tops.length - 1;
  const i = Math.min(Math.floor(a), last);
  const f = a - i;
  const span = i === last ? maxScroll() - tops[last] : heights[i];
  return Math.min(maxScroll(), tops[i] + f * span);
}

export function startScroll(smoothWheel: boolean, onAct: (act: number) => void) {
  lenis = new Lenis({ smoothWheel, lerp: 0.075, wheelMultiplier: 0.85, touchMultiplier: 1.2 });
  const raf = (time: number) => lenis?.raf(time * 1000);
  const update = () => { frame.act = actFromScroll(window.scrollY); onAct(frame.act); };
  lenis.on('scroll', () => { ScrollTrigger.update(); update(); });
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  ScrollTrigger.addEventListener('refresh', measure);
  ScrollTrigger.addEventListener('refresh', update);
  measure();
  update();
  return () => {
    gsap.ticker.remove(raf);
    ScrollTrigger.removeEventListener('refresh', measure);
    ScrollTrigger.removeEventListener('refresh', update);
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollToAct(act: number, opts: { duration?: number; linear?: boolean; immediate?: boolean; onComplete?: () => void } = {}) {
  const y = scrollForAct(act);
  if (!lenis) { window.scrollTo({ top: y, behavior: opts.immediate ? 'auto' : 'smooth' }); return; }
  lenis.scrollTo(y, {
    duration: opts.duration ?? 2.4,
    immediate: opts.immediate,
    force: true,
    easing: opts.linear ? (t: number) => t : (t: number) => 1 - Math.pow(1 - t, 3),
    onComplete: opts.onComplete,
  });
}

/** Switches wheel smoothing live (Lenis reads the option on every wheel event), so a running autoplay survives. */
export function setSmoothWheel(on: boolean) { if (lenis) lenis.options.smoothWheel = on; }

/** Freezes any programmatic scroll where it is. */
export function haltScroll() { lenis?.scrollTo(window.scrollY, { immediate: true, force: true }); }

export { gsap, ScrollTrigger };
