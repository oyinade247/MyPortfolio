import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { useInView, useScrollProgress, useScramble } from '../lib/motion';
import { sfx } from '../lib/sound';
import type { Experience } from '../lib/types';
import { indexNumber } from '../lib/format';

/** Reveals children on scroll. `variant` picks the entrance. */
export function Reveal({
  children,
  variant = 'rise',
  delay = 0,
  as: Tag = 'div',
  className = '',
  onEnter,
  style,
}: {
  children: ReactNode;
  variant?: 'rise' | 'wipe' | 'curtain' | 'tilt' | 'slide-left' | 'slide-right';
  delay?: number;
  as?: 'div' | 'li' | 'section' | 'article' | 'header';
  className?: string;
  onEnter?: () => void;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const seen = useInView(ref);
  const fired = useRef(false);
  if (seen && !fired.current) {
    fired.current = true;
    onEnter?.();
  }
  const Comp = Tag as 'div';
  return (
    <Comp
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`sr sr-${variant} ${seen ? 'is-in' : ''} ${className}`}
      style={{ ['--d' as string]: `${delay}ms`, ...style }}
    >
      {children}
    </Comp>
  );
}

/** Heading whose letters resolve out of random glyphs when scrolled into view. */
export function ScrambleHeading({ text, className = 'heading', id }: { text: string; className?: string; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref);
  const shown = useScramble(text, seen, 1100);
  return (
    <h2 ref={ref} id={id} className={className} aria-label={text}>
      <span aria-hidden="true">{shown}</span>
    </h2>
  );
}

/** Thin progress line across the top of the page, driven by overall scroll position. */
export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return <div className="scroll-progress" style={{ ['--p' as string]: p }} aria-hidden="true" />;
}

/** Vertical timeline. The spine draws as you scroll. Entries alternate sides on wide screens. */
export function Timeline({ items, kindLabel }: { items: Experience[]; kindLabel: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const p = useScrollProgress(ref);
  if (items.length === 0) return null;
  return (
    <ol ref={ref} className="timeline" style={{ ['--p' as string]: p }} aria-label={kindLabel}>
      {items.map((e, i) => {
        const current = e.endsOn === null;
        return (
          <Reveal key={e.id} as="li" variant={i % 2 ? 'slide-right' : 'slide-left'} delay={Math.min(i, 4) * 80} className={`tl-item ${i % 2 ? 'right' : 'left'}`} onEnter={() => sfx.chime(i)}>
            <span className={`tl-dot ${current ? 'current' : ''}`} aria-hidden="true" />
            <div className="tl-card">
              <p className="mono" style={{ margin: 0 }}>
                {indexNumber(i)} {e.kind === 'CONTRACT' ? 'Contract' : 'Employment'}
                {' · '}{e.startsOn.slice(0, 4)}–{current ? 'now' : e.endsOn!.slice(0, 4)}
                {e.location ? ` · ${e.location}` : ''}
              </p>
              <h3 className="tl-role">{e.role}</h3>
              <p className="tl-org">{e.organization}</p>
              {e.summary && <p className="muted" style={{ margin: '8px 0 0' }}>{e.summary}</p>}
              {e.stack.length > 0 && (
                <div className="tag-strip" style={{ marginTop: 10 }}>
                  {e.stack.map((s) => <span key={s} className="mono-tag">{s}</span>)}
                </div>
              )}
            </div>
          </Reveal>
        );
      })}
    </ol>
  );
}

/** Profile photo: curtain reveal, grayscale until hovered, gentle scroll-linked zoom. */
export function PhotoFrame({ url, alt, name }: { url: string; alt: string; name: string }) {
  const ref = useRef<HTMLElement | null>(null);
  const p = useScrollProgress(ref);
  const seen = useInView(ref);
  return (
    <figure ref={ref as React.RefObject<HTMLElement>} className={`photo sr sr-curtain ${seen ? 'is-in' : ''}`} style={{ margin: 0 }}>
      <div className="photo-frame">
        <img src={url} alt={alt || name} width={640} height={800} loading="eager" decoding="async" style={{ transform: `scale(${1 + (1 - p) * 0.08})` }} />
      </div>
      <figcaption className="hero-caption">{name}</figcaption>
    </figure>
  );
}
