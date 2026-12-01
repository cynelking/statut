'use client';
import { useEffect, useRef } from 'react';

type T3 = typeof import('three');

const TILT_SEL = '.card, .ad, .kpi, .landing-role, .landing-benefits, .banner, .stats, .hero, .landing-hero';
const BLOCK_SEL = 'input, textarea, select, [contenteditable="true"], iframe, video';

const css = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

function roundedRect(T: T3, w: number, h: number, r: number) {
  const s = new T.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function slab(T: T3, w: number, h: number, d: number, r: number) {
  const g = new T.ExtrudeGeometry(roundedRect(T, w, h, r), {
    depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8,
  });
  g.translate(0, 0, -d / 2);
  return g;
}

function texture(T: T3, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function initScene(T: T3, canvas: HTMLCanvasElement, reduced: boolean) {
  const low = (navigator.hardwareConcurrency || 4) <= 4 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 4) <= 2;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !low, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 60);
  camera.position.set(0, 0, 9);

  scene.add(new T.HemisphereLight(0xffffff, 0x9bb7a8, 1.05));
  const sun = new T.DirectionalLight(0xffffff, 1.5);
  sun.position.set(4, 6, 8);
  scene.add(sun);
  const glow = new T.PointLight(0x69c58b, 18, 24);
  glow.position.set(-4, 2, 4);
  scene.add(glow);

  // Matériaux (couleurs synchronisées avec le thème)
  const mBrand = new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  const mBody = new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.45 });
  const mGold = new T.MeshStandardMaterial({ color: 0xf2b21a, roughness: 0.28, metalness: 0.85 });
  const mWhite = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const mAdSide = new T.MeshStandardMaterial({ roughness: 0.5 });
  const applyTheme = () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    mBrand.color.set(css('--brand', '#287D50'));
    mAdSide.color.set(css('--acc', '#A9D977'));
    mBody.color.set(dark ? '#3A6F69' : '#17323F');
    glow.color.set(css('--brand', '#287D50'));
    scene.fog = new T.Fog(css('--bg', '#F5F7F4'), 9, 30);
  };
  applyTheme();

  const screenTex = texture(T, 256, 512, (c) => {
    c.fillStyle = '#F5F7F4'; c.fillRect(0, 0, 256, 512);
    c.fillStyle = '#287D50'; c.fillRect(0, 0, 256, 92);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(40, 52, 16, 0, 7); c.fill();
    c.fillRect(70, 44, 110, 10); c.globalAlpha = 0.6; c.fillRect(70, 62, 70, 8); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const y = 112 + i * 112;
      c.fillStyle = '#fff'; rr(c, 16, y, 224, 98, 14); c.fill();
      c.strokeStyle = '#E3E9E3'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#A9D977'; rr(c, 28, y + 14, 60, 36, 8); c.fill();
      c.fillStyle = '#E3E9E3'; c.fillRect(100, y + 18, 120, 9); c.fillRect(100, y + 36, 80, 9);
      c.fillStyle = '#287D50'; rr(c, 28, y + 62, 90, 24, 12); c.fill();
    }
  });
  const adTex = texture(T, 320, 200, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 320, 200);
    c.fillStyle = '#287D50'; c.fillRect(0, 0, 320, 54);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 27, 12, 0, 7); c.fill(); c.fillRect(54, 22, 120, 10);
    c.fillStyle = '#E3E9E3'; c.fillRect(20, 78, 280, 12); c.fillRect(20, 102, 210, 12);
    c.fillStyle = '#A9D977'; rr(c, 20, 140, 120, 36, 18); c.fill();
    c.fillStyle = '#17232F'; c.font = '800 20px sans-serif'; c.textAlign = 'center'; c.fillText('+ F', 80, 166);
  });
  const coinTex = texture(T, 128, 128, (c) => {
    const g = c.createRadialGradient(48, 44, 6, 64, 64, 64);
    g.addColorStop(0, '#FFEAA2'); g.addColorStop(0.65, '#FFBC18'); g.addColorStop(1, '#D88A00');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(120,80,0,.55)'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.stroke();
    c.fillStyle = '#614100'; c.font = '900 64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('F', 64, 68);
  });
  const mCoinFace = new T.MeshStandardMaterial({ map: coinTex, roughness: 0.3, metalness: 0.6 });
  const mScreen = new T.MeshBasicMaterial({ map: screenTex });
  const mAdFace = new T.MeshBasicMaterial({ map: adTex });

  const geos: import('three').BufferGeometry[] = [];
  const keep = <G extends import('three').BufferGeometry>(g: G) => { geos.push(g); return g; };

  const makers: Record<string, () => import('three').Object3D> = {
    phone: () => {
      const g = new T.Group();
      g.add(new T.Mesh(keep(slab(T, 1.05, 2.1, 0.12, 0.17)), mBody));
      const s = new T.Mesh(keep(new T.PlaneGeometry(0.93, 1.86)), mScreen);
      s.position.z = 0.075; g.add(s);
      return g;
    },
    ad: () => {
      const g = new T.Group();
      g.add(new T.Mesh(keep(slab(T, 1.7, 1.06, 0.08, 0.1)), mAdSide));
      const f = new T.Mesh(keep(new T.PlaneGeometry(1.62, 1.0)), mAdFace);
      f.position.z = 0.05; g.add(f);
      return g;
    },
    coin: () => {
      const geo = keep(new T.CylinderGeometry(0.4, 0.4, 0.07, 48));
      geo.rotateX(Math.PI / 2);
      const m = new T.Mesh(geo, [mGold, mCoinFace, mCoinFace]);
      const g = new T.Group(); g.add(m);
      return g;
    },
    megaphone: () => {
      const g = new T.Group();
      const horn = new T.Mesh(keep(new T.CylinderGeometry(0.46, 0.14, 0.8, 28, 1, true)), mBrand);
      (horn.material as import('three').MeshStandardMaterial).side = T.DoubleSide;
      horn.rotation.z = Math.PI / 2; horn.position.x = 0.25; g.add(horn);
      const back = new T.Mesh(keep(new T.CylinderGeometry(0.16, 0.16, 0.3, 24)), mWhite);
      back.rotation.z = Math.PI / 2; back.position.x = -0.3; g.add(back);
      const handle = new T.Mesh(keep(slab(T, 0.16, 0.42, 0.14, 0.05)), mBody);
      handle.position.set(-0.1, -0.35, 0); g.add(handle);
      g.rotation.z = 0.35;
      return g;
    },
  };

  const kinds = ['phone', 'coin', 'ad', 'coin', 'megaphone', 'coin', 'ad', 'phone', 'coin', 'ad', 'coin', 'phone'];
  const count = low ? 8 : kinds.length;
  const WORLD_H = 16;
  type Item = { g: import('three').Object3D; nx: number; z: number; baseY: number; spin: number; ph: number; f: number; k: number; extra: number; rx: number; ry: number };
  const items: Item[] = [];
  for (let i = 0; i < count; i++) {
    const kind = kinds[i % kinds.length];
    const g = makers[kind]();
    const side = i % 2 ? 1 : -1;
    const rnd = Math.sin(i * 12.9898) * 43758.5453; const r = rnd - Math.floor(rnd);
    const z = -3.5 + r * 5;
    const baseY = 1.6 - (i / count) * WORLD_H - r * 0.8;
    g.scale.setScalar(kind === 'coin' ? 0.9 + r * 0.5 : 0.8 + r * 0.45);
    const it: Item = { g, nx: side * (0.62 + r * 0.33), z, baseY, spin: (kind === 'coin' ? 0.9 : 0.25) * (side), ph: i * 1.7, f: 0.6 + r * 0.5, k: kind === 'coin' ? 1 : 0.35, extra: 0, rx: (r - 0.5) * 0.5, ry: (r - 0.5) * 1.2 };
    scene.add(g);
    items.push(it);
  }

  const pCount = low ? 60 : 140;
  const pos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26;
    pos[i * 3 + 1] = 3 - Math.random() * 20;
    pos[i * 3 + 2] = -7 + Math.random() * 9;
  }
  const pGeo = new T.BufferGeometry();
  pGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const pMat = new T.PointsMaterial({ size: 0.07, transparent: true, opacity: 0.65, sizeAttenuation: true, depthWrite: false });
  const points = new T.Points(pGeo, pMat);
  scene.add(points);
  const applyPoints = () => pMat.color.set(css('--acc', '#A9D977'));
  applyPoints();

  const layout = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const tanH = Math.tan((camera.fov * Math.PI) / 360);
    for (const it of items) {
      const dist = camera.position.z - it.z;
      it.g.position.x = it.nx * tanH * dist * camera.aspect;
      it.g.position.z = it.z;
    }
  };

  const scroller = () => {
    const m = document.querySelector('main') as HTMLElement | null;
    return m && getComputedStyle(m).overflowY === 'auto' ? m : null;
  };
  const posY = () => scroller()?.scrollTop ?? window.scrollY;
  let targetP = 0, camP = 0, px = 0, py = 0, boost = 0, lastY = posY();
  const progress = () => {
    const el = scroller();
    const max = Math.max(1, el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, posY() / max));
  };
  };
  const clock = new T.Clock();
  let raf = 0, running = true;

  const render = () => {
    const t = clock.getElapsedTime();
    camP += (targetP - camP) * 0.06;
    camera.position.y = -camP * (WORLD_H - 3);
    camera.position.x += (px * 0.5 - camera.position.x) * 0.04;
    camera.lookAt(0, camera.position.y - py * 0.3, 0);
    points.position.y = -camera.position.y * 0.35;
    boost *= 0.94;
    for (const it of items) {
      it.extra += boost * it.k;
      it.g.position.y = it.baseY + Math.sin(t * it.f + it.ph) * 0.22;
      it.g.rotation.y = it.ry + t * it.spin + it.extra;
      it.g.rotation.x = it.rx + Math.sin(t * 0.5 + it.ph) * 0.12;
    }
    renderer.render(scene, camera);
  };
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !running) return;
    render();
  };

  const onScroll = (e: Event) => {
    if (e.target instanceof HTMLElement && e.target.tagName !== 'MAIN') return;
    const y = posY();
    boost = Math.max(-0.35, Math.min(0.35, boost + (y - lastY) * 0.0035));
    lastY = y;
    targetP = progress();
  };
  const onPointer = (e: PointerEvent) => {
    px = (e.clientX / window.innerWidth) * 2 - 1;
    py = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onResize = () => { layout(); if (reduced) render(); };
  const onLost = (e: Event) => { e.preventDefault(); running = false; };
  const mo = new MutationObserver(() => { applyTheme(); applyPoints(); if (reduced) render(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  layout();
  window.addEventListener('resize', onResize);
  canvas.addEventListener('webglcontextlost', onLost);
  if (reduced) {
    render();
  } else {
    targetP = camP = progress();
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    frame();
  }

  return () => {
    cancelAnimationFrame(raf);
    mo.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('pointermove', onPointer);
    canvas.removeEventListener('webglcontextlost', onLost);
    geos.forEach((g) => g.dispose());
    pGeo.dispose(); pMat.dispose();
    [mBrand, mBody, mGold, mWhite, mAdSide, mCoinFace, mScreen, mAdFace].forEach((m) => m.dispose());
    [screenTex, adTex, coinTex].forEach((tx) => tx.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };
}

function initTilt() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  let cur: HTMLElement | null = null;
  let raf = 0;
  let ev: PointerEvent | null = null;

  const reset = () => {
    if (!cur) return;
    cur.classList.remove('tilt-active');
    for (const k of ['--rx', '--ry', '--px', '--py']) cur.style.removeProperty(k);
    cur = null;
  };
  const eligible = (el: HTMLElement) => !el.closest('.sheet') && !el.querySelector(BLOCK_SEL);

  const apply = () => {
    raf = 0;
    const e = ev;
    if (!e) return;
    const found = (e.target as Element | null)?.closest?.(TILT_SEL) as HTMLElement | null;
    const target = found && eligible(found) ? found : null;
    if (target !== cur) {
      reset();
      if (!target) return;
      cur = target;
      cur.classList.add('tilt-active');
    }
    if (!cur) return;
    const r = cur.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    const max = r.width > 640 || r.height > 420 ? 2.2 : 5;
    cur.style.setProperty('--ry', `${(nx * 2 * max).toFixed(2)}deg`);
    cur.style.setProperty('--rx', `${(-ny * 2 * max).toFixed(2)}deg`);
    cur.style.setProperty('--px', (nx * 2).toFixed(2));
    cur.style.setProperty('--py', (ny * 2).toFixed(2));
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    ev = e;
    if (!raf) raf = requestAnimationFrame(apply);
  };
  const onLeave = () => { ev = null; reset(); };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('scroll', onLeave, { passive: true });
  return () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('scroll', onLeave);
    if (raf) cancelAnimationFrame(raf);
    reset();
  };
}

export default function Immersive3D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      try {
        const T = await import('three');
        if (disposed) return;
        cleanup = initScene(T, canvas, reduced);
      } catch {
        /* WebGL indisponible : l'app reste intacte */
      }
    })();
    const stopTilt = reduced ? () => {} : initTilt();
    const onTap = (e: Event) => {
      const hit = (e.target as Element | null)?.closest?.('.mobile-nav button, button.p, .iconbtn');
      if (hit && 'vibrate' in navigator) navigator.vibrate(8);
    };
    document.addEventListener('click', onTap, true);
    return () => {
      disposed = true;
      cleanup();
      stopTilt();
      document.removeEventListener('click', onTap, true);
    };
  }, []);

  return <canvas ref={ref} className="scene3d" aria-hidden="true" />;
}
