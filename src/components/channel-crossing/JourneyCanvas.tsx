'use client';

import { useEffect, useRef } from 'react';

type Props = { mode: 'pov' | 'cabin'; progress: number; reduceMotion: boolean; dark: boolean; language: 'fr' | 'en'; isRunning: boolean; remaining: string; depth: number };

/** Procedural canvas scenery: deliberately uses no images, models, or network resources. */
export function JourneyCanvas({ mode, progress, reduceMotion, dark, language, isRunning, remaining, depth }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderRef = useRef<((schedule?: boolean) => void) | null>(null);
  const latest = useRef({ mode, progress, reduceMotion, dark, language, remaining, depth });
  latest.current = { mode, progress, reduceMotion, dark, language, remaining, depth };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    let raf = 0;
    let width = 0;
    let height = 0;
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = box.width; height = box.height;
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const draw = (schedule = true) => {
      const s = latest.current;
      const w = width, h = height;
      const phase = s.progress < 12 ? 'coast' : s.progress > 88 ? 'arrival' : 'undersea';
      const shift = s.reduceMotion ? 0 : frame * (s.mode === 'pov' ? .045 : .008);
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      if (phase === 'coast') { gradient.addColorStop(0, '#91b9c6'); gradient.addColorStop(1, '#1b5871'); }
      else if (phase === 'arrival') { gradient.addColorStop(0, '#839eac'); gradient.addColorStop(1, '#344e62'); }
      else { gradient.addColorStop(0, '#071a32'); gradient.addColorStop(.58, '#09253b'); gradient.addColorStop(1, '#020811'); }
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
      if (s.mode === 'pov') {
        const cx = w / 2, horizon = h * .46;
        ctx.fillStyle = phase === 'coast' ? '#a6d0d8' : phase === 'arrival' ? '#ffd28a' : '#102739';
        ctx.beginPath(); ctx.ellipse(cx, horizon, w * .46, h * .78, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(128,222,229,.24)'; ctx.lineWidth = 2;
        for (let i = 0; i < 13; i++) {
          const t = ((i / 13 + (shift % 1)) % 1);
          const y = horizon + t * t * (h * .55);
          const half = (y - horizon) * 1.58;
          ctx.beginPath(); ctx.ellipse(cx, y, half, Math.max(2, half * .24), 0, Math.PI, Math.PI * 2); ctx.stroke();
        }
        // Rails and sleepers converge at the vanishing point.
        ctx.strokeStyle = '#9baab0'; ctx.lineWidth = 3;
        for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + side * 5, horizon + 15); ctx.lineTo(cx + side * w * .38, h); ctx.stroke(); }
        for (let i = 0; i < 15; i++) {
          const t = ((i / 15 + (shift * 1.8 % 1)) % 1);
          const y = horizon + 20 + t * t * h * .53;
          const half = 7 + t * w * .29;
          ctx.strokeStyle = `rgba(146,166,173,${.22 + t * .48})`; ctx.lineWidth = 1 + t * 4;
          ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y); ctx.stroke();
        }
        // Overhead catenary and safety lamps.
        ctx.strokeStyle = 'rgba(248,198,95,.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, horizon + 10); ctx.lineTo(cx, h * .28); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const t = ((i / 8 + shift * 1.3 % 1) % 1);
          const y = horizon + t * t * h * .55;
          const x = cx + (i % 2 ? -1 : 1) * (8 + t * w * .31);
          ctx.fillStyle = i % 2 ? '#42f2cf' : '#8ff9ff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(x, y, 1.5 + t * 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowBlur = 0;
        if (phase !== 'undersea') { ctx.fillStyle = 'rgba(255,198,110,.12)'; ctx.fillRect(0, horizon, w, h - horizon); }
        ctx.fillStyle = 'rgba(4,12,23,.62)'; ctx.fillRect(16, 16, 190, 58);
        ctx.fillStyle = '#d9f6ff'; ctx.font = '600 11px ui-monospace, monospace';
        ctx.fillText('25 kV  ·  LeShuttle', 28, 39); ctx.fillStyle = '#91bac8';
        ctx.fillText(s.reduceMotion ? (s.language === 'fr' ? 'VUE FIXE' : 'STATIC VIEW') : '140 km/h  ·  TUNNEL POV', 28, 58);
      } else {
        // Dark cabin shell, inset window, then a legible passenger telemetry panel.
        ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, w, h);
        const margin = Math.max(14, w * .045), windowTop = 15, windowHeight = h * .43;
        ctx.fillStyle = '#0b1220'; ctx.strokeStyle = '#273449'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(margin, windowTop, w - margin * 2, windowHeight, 18); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.roundRect(margin + 7, windowTop + 7, w - margin * 2 - 14, windowHeight - 14, 13); ctx.clip();
        const wx = margin + 7, wy = windowTop + 7, ww = w - margin * 2 - 14, wh = windowHeight - 14;
        const viewGradient = ctx.createLinearGradient(0, wy, 0, wy + wh);
        viewGradient.addColorStop(0, phase === 'coast' ? '#183445' : phase === 'arrival' ? '#33291f' : '#071522');
        viewGradient.addColorStop(1, '#020711'); ctx.fillStyle = viewGradient; ctx.fillRect(wx, wy, ww, wh);
        const cx = w / 2, hy = wy + wh * .53;
        ctx.strokeStyle = 'rgba(93,210,218,.3)';
        for (let i = 0; i < 9; i++) {
          const t = ((i / 9 + shift % 1) % 1); const rx = 8 + t * ww * .52; const ry = 4 + t * wh * .63;
          ctx.lineWidth = 1 + t * 2; ctx.beginPath(); ctx.ellipse(cx, hy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
        }
        for (let i = 0; i < 7; i++) {
          const t = ((i / 7 + shift * .7 % 1) % 1); const y = hy + 4 + t * t * wh * .46;
          const x = cx + (i % 2 ? -1 : 1) * (12 + t * ww * .38);
          ctx.fillStyle = i % 2 ? '#42f2cf' : '#8ff9ff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 11;
          ctx.beginPath(); ctx.arc(x, y, 1.4 + t * 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowBlur = 0; ctx.restore();
        const panelY = windowTop + windowHeight + 12;
        ctx.fillStyle = '#080e1b'; ctx.strokeStyle = '#263244'; ctx.beginPath(); ctx.roundRect(margin, panelY, w - margin * 2, h - panelY - 14, 16); ctx.fill(); ctx.stroke();
        const left = margin + 16;
        ctx.fillStyle = '#dbeafe'; ctx.font = '700 14px ui-sans-serif, system-ui'; ctx.fillText('LeShuttle', left, panelY + 26);
        ctx.fillStyle = '#8292a8'; ctx.font = '10px ui-monospace, monospace'; ctx.fillText(`COQUELLES  →  FOLKESTONE  ·  ${Math.round(s.progress)}%`, left, panelY + 43);
        const arrived = s.progress >= 100;
        const status = arrived ? (s.language === 'fr' ? 'ARRIVÉ' : 'ARRIVED') : s.progress >= 12 ? (s.language === 'fr' ? 'SOUS LA MANCHE' : 'IN TUNNEL') : (s.language === 'fr' ? 'DÉPART' : 'DEPARTING');
        ctx.fillStyle = arrived ? '#fbbf24' : '#34d399'; ctx.beginPath(); ctx.arc(w - margin - 82, panelY + 22, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = arrived ? '#fde68a' : '#a7f3d0'; ctx.font = '700 9px ui-monospace, monospace'; ctx.fillText(status, w - margin - 73, panelY + 25);
        const cols = [left, left + (w - margin * 2 - 32) / 3, left + 2 * (w - margin * 2 - 32) / 3];
        const labels = s.language === 'fr' ? ['VITESSE', 'PROFONDEUR', 'RESTANT'] : ['SPEED', 'DEPTH', 'REMAINING'];
        const values = [`${arrived ? 0 : 140} km/h`, `${s.depth > 0 ? '−' : ''}${s.depth} m`, s.remaining];
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = '#728197'; ctx.font = '8px ui-monospace, monospace'; ctx.fillText(labels[i], cols[i], panelY + 65);
          ctx.fillStyle = '#e2e8f0'; ctx.font = '700 11px ui-monospace, monospace'; ctx.fillText(values[i], cols[i], panelY + 82);
        }
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(left, h - 27, w - margin * 2 - 32, 3, 2); ctx.fill();
        ctx.fillStyle = '#5eead4'; ctx.beginPath(); ctx.roundRect(left, h - 27, (w - margin * 2 - 32) * s.progress / 100, 3, 2); ctx.fill();
      }
      if (s.dark) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, 0, w, h); }
      if (schedule && !s.reduceMotion && isRunning) {
        frame++;
        raf = requestAnimationFrame(() => draw());
      }
    };
    renderRef.current = draw;
    resize(); draw();
    const observer = new ResizeObserver(() => { resize(); draw(false); }); observer.observe(canvas);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); };
  }, [reduceMotion, isRunning, mode]);

  useEffect(() => {
    if (reduceMotion || !isRunning) renderRef.current?.(false);
  }, [progress, dark, language, reduceMotion, isRunning, remaining, depth]);

  return <canvas ref={canvasRef} className="block h-[clamp(250px,42vw,480px)] w-full" role="img" aria-label={language === 'fr' ? (mode === 'pov' ? 'Vue immersive du tunnel depuis le train' : 'Ambiance intérieure de la navette LeShuttle') : (mode === 'pov' ? 'Immersive forward view through the Channel Tunnel' : 'LeShuttle cabin atmosphere')} />;
}
