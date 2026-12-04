import { useEffect, useState, type RefObject } from 'react';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Becomes true once the element has entered the viewport. Stays true. */
export function useInView(ref: RefObject<Element | null>, rootMargin = '0px 0px -12% 0px'): boolean {
  const [seen, setSeen] = useState(prefersReducedMotion());
  useEffect(() => {
    if (seen) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** 0 when the element's top enters the bottom of the viewport, 1 when its bottom leaves the top. Throttled to animation frames. */
export function useScrollProgress(ref: RefObject<Element | null>): number {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setP(1);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height + vh;
      const travelled = vh - r.top;
      setP(Math.min(1, Math.max(0, travelled / total)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
  return p;
}

const GLYPHS = '01/#X*-_+=<>[]{}';

/** Characters resolve left to right from random glyphs. progress runs 0 to 1. */
export function scrambleText(target: string, progress: number, seed = 0): string {
  const resolved = Math.floor(progress * target.length);
  let out = '';
  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    if (ch === ' ' || i < resolved) {
      out += ch;
    } else {
      const idx = (i * 7 + seed * 13 + Math.floor(progress * 40)) % GLYPHS.length;
      out += GLYPHS[idx];
    }
  }
  return out;
}

/** Runs a scramble once when `active` turns true. */
export function useScramble(target: string, active: boolean, durationMs = 900): string {
  const [text, setText] = useState(active || prefersReducedMotion() ? target : scrambleText(target, 0));
  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) {
      setText(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setText(t >= 1 ? target : scrambleText(target, t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target, durationMs]);
  return text;
}
