'use client';

import { useEffect, useState } from 'react';
import { frame } from '@/lib/journey';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', LOWER = 'abcdefghijklmnopqrstuvwxyz', DIGITS = '0123456789';
const scramble = (c: string) => {
  const set = DIGITS.includes(c) ? DIGITS : c.toLowerCase() !== c ? UPPER : c.toUpperCase() !== c ? LOWER : '';
  return set ? set[Math.floor(Math.random() * set.length)] : c;
};

/** Split-flap departure-board text: characters spin before settling whenever the text changes. */
export function FlapText({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (frame.reduceMotion) { setShown(text); return; }
    let step = 0;
    const id = window.setInterval(() => {
      step++;
      setShown(text.split('').map((c, i) => (step > 4 + i * 0.7 ? c : scramble(c))).join(''));
      if (step > 6 + text.length * 0.7) { window.clearInterval(id); setShown(text); }
    }, 42);
    return () => window.clearInterval(id);
  }, [text]);
  return <span className={className}><span className="sr-only">{text}</span><span aria-hidden="true">{shown}</span></span>;
}
