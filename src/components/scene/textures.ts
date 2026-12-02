import * as THREE from 'three';
import { NORTH_X, SERVICE_X, TUNNEL_R, TUNNEL_Y } from '@/lib/journey';

/** Every texture is drawn procedurally: the scene needs no network and no asset files. */
function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function grain(g: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 1) {
  const img = g.getImageData(0, 0, w, h);
  let s = seed;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 16807) % 2147483647;
    const n = ((s / 2147483647) - 0.5) * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

function finish(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const LAMP_SPACING = 12.8; // one texture tile = 8 lining rings of 1.6 m
export const LAMP_U = 0.712; // angle (fraction of the circumference) of the wall lamps, service-tunnel side

/** Segmental concrete lining: ring joints, staggered segment joints, bolt pockets and baked lamp pools. */
export function liningTextures() {
  const [c, g] = canvas(512, 1024);
  g.fillStyle = '#8f8c85';
  g.fillRect(0, 0, 512, 1024);
  grain(g, 512, 1024, 26, 7);
  for (let ring = 0; ring < 8; ring++) {
    const y = ring * 128;
    g.fillStyle = 'rgba(18,18,20,.55)';
    g.fillRect(0, y, 512, 3);
    const shift = (ring % 2) * 37;
    for (let s = 0; s < 7; s++) {
      const x = (s * 512 / 7 + shift) % 512;
      g.fillRect(x, y, 2, 128);
      g.fillStyle = 'rgba(18,18,20,.35)';
      g.fillRect(x - 9, y + 20, 5, 7); g.fillRect(x + 6, y + 96, 5, 7);
      g.fillStyle = 'rgba(18,18,20,.55)';
    }
    g.fillStyle = `rgba(255,255,255,${0.02 + (ring % 3) * 0.015})`;
    g.fillRect(0, y + 3, 512, 125);
  }
  // Wet streak and dust near the invert.
  const dirt = g.createLinearGradient(0, 0, 512, 0);
  dirt.addColorStop(0, 'rgba(40,36,30,.35)'); dirt.addColorStop(0.12, 'rgba(40,36,30,0)');
  dirt.addColorStop(0.88, 'rgba(40,36,30,0)'); dirt.addColorStop(1, 'rgba(40,36,30,.35)');
  g.fillStyle = dirt; g.fillRect(0, 0, 512, 1024);
  const map = finish(c);

  const [e, ge] = canvas(256, 512);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 512);
  ge.save();
  ge.translate(LAMP_U * 256, 256);
  ge.scale(1, 4.2);
  const pool = ge.createRadialGradient(0, 0, 0, 0, 0, 34);
  pool.addColorStop(0, 'rgba(255,228,190,1)'); pool.addColorStop(0.35, 'rgba(255,214,160,.45)'); pool.addColorStop(1, 'rgba(255,200,140,0)');
  ge.fillStyle = pool; ge.fillRect(-60, -60, 120, 120);
  ge.restore();
  return { map, emissiveMap: finish(e) };
}

/** Light-grey concrete for portals and platforms. */
export function concreteTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#b9b4a8'; g.fillRect(0, 0, 256, 256);
  grain(g, 256, 256, 30, 3);
  g.fillStyle = 'rgba(0,0,0,.08)';
  for (let i = 0; i < 256; i += 64) g.fillRect(0, i, 256, 2);
  return finish(c);
}

/** Cross-section at the x-ray cut: sea, seabed, grey chalk, blue chalk marl (the tunnel horizon), gault clay. */
export const SECTION = { x0: -150, x1: 90, y0: -40, y1: 80, sea: 75, seabed: 40 };
export function sectionTexture() {
  const W = 2048, H = 1024;
  const [c, g] = canvas(W, H);
  const px = (x: number) => ((x - SECTION.x0) / (SECTION.x1 - SECTION.x0)) * W;
  const py = (y: number) => ((SECTION.y1 - y) / (SECTION.y1 - SECTION.y0)) * H;
  const wavy = (y: number, amp: number, phase: number) => {
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, py(y) + Math.sin(x / 140 + phase) * amp + Math.sin(x / 37 + phase * 2) * amp * 0.3 + (x / W) * 14);
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  // Water column
  const sea = g.createLinearGradient(0, py(SECTION.sea), 0, py(SECTION.seabed));
  sea.addColorStop(0, 'rgba(32,86,104,.78)'); sea.addColorStop(1, 'rgba(8,34,48,.92)');
  g.fillStyle = sea; g.fillRect(0, py(SECTION.sea), W, py(SECTION.seabed) - py(SECTION.sea) + 30);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const x = (i / 9) * W + 60;
    const ray = g.createLinearGradient(0, py(SECTION.sea), 0, py(SECTION.seabed));
    ray.addColorStop(0, 'rgba(140,210,220,.10)'); ray.addColorStop(1, 'rgba(140,210,220,0)');
    g.fillStyle = ray;
    g.beginPath(); g.moveTo(x, py(SECTION.sea)); g.lineTo(x + 40, py(SECTION.sea)); g.lineTo(x + 150, py(SECTION.seabed)); g.lineTo(x + 70, py(SECTION.seabed)); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#5c5444'; wavy(SECTION.seabed + 1.5, 6, 0.4); // sediment
  g.fillStyle = '#c4c0b2'; wavy(SECTION.seabed - 1, 5, 1.1); // grey chalk
  g.fillStyle = '#8e9a9f'; wavy(11, 4, 2.3); // blue chalk marl
  g.fillStyle = '#4b5155'; wavy(-11, 4, 3.1); // gault clay
  grain(g, W, H, 22, 11);
  // Flint bands in the chalk
  g.fillStyle = 'rgba(40,40,44,.35)';
  for (let i = 0; i < 260; i++) {
    const x = (i * 197) % W, y = py(18 + ((i * 53) % 18));
    g.fillRect(x, y, 6 + (i % 5), 2);
  }
  // Bores: concrete lining ring, then a clean hole.
  const bore = (x: number, r: number) => {
    g.fillStyle = '#d8d4ca';
    g.beginPath(); g.arc(px(x), py(TUNNEL_Y), ((r + 0.45) / (SECTION.x1 - SECTION.x0)) * W, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(px(x), py(TUNNEL_Y), (r / (SECTION.x1 - SECTION.x0)) * W, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
  };
  bore(0, TUNNEL_R); bore(SERVICE_X, 2.4); bore(NORTH_X, TUNNEL_R);
  const t = finish(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Number plate and border sign textures. */
export function labelTexture(lines: { text: string; size: number; color: string; y: number; font?: string }[], w = 512, h = 128, bg = '#101114') {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (const l of lines) {
    g.fillStyle = l.color;
    g.font = `${l.font ?? '700'} ${l.size}px "Archivo", Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(l.text, w / 2, l.y);
  }
  const t = finish(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function borderSignTexture() {
  const [c, g] = canvas(1024, 256);
  g.fillStyle = '#0c0d10'; g.fillRect(0, 0, 1024, 256);
  // French tricolour, left
  g.fillStyle = '#1f3fbf'; g.fillRect(40, 70, 40, 116); g.fillStyle = '#f2f0ea'; g.fillRect(80, 70, 40, 116); g.fillStyle = '#d4202c'; g.fillRect(120, 70, 40, 116);
  // UK flag, simplified, right
  g.fillStyle = '#1b2f80'; g.fillRect(864, 70, 120, 116);
  g.strokeStyle = '#f2f0ea'; g.lineWidth = 22; g.beginPath(); g.moveTo(864, 70); g.lineTo(984, 186); g.moveTo(984, 70); g.lineTo(864, 186); g.stroke();
  g.strokeStyle = '#d4202c'; g.lineWidth = 8; g.beginPath(); g.moveTo(864, 70); g.lineTo(984, 186); g.moveTo(984, 70); g.lineTo(864, 186); g.stroke();
  g.fillStyle = '#f2f0ea'; g.fillRect(864, 112, 120, 32); g.fillRect(908, 70, 32, 116);
  g.fillStyle = '#d4202c'; g.fillRect(864, 119, 120, 18); g.fillRect(915, 70, 18, 116);
  g.fillStyle = '#ffc629'; g.fillRect(511, 30, 3, 196);
  g.fillStyle = '#f2f0ea'; g.font = '800 54px "Archivo", Arial, sans-serif'; g.textBaseline = 'middle';
  g.textAlign = 'right'; g.fillText('FRANCE', 486, 128);
  g.textAlign = 'left'; g.fillText('UK', 540, 128);
  g.font = '600 22px "JetBrains Mono", monospace'; g.fillStyle = '#9ca2ab';
  g.textAlign = 'right'; g.fillText('UTC+1', 486, 182); g.textAlign = 'left'; g.fillText('UTC+0', 540, 182);
  const t = finish(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
