import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Profile } from '../lib/types';
import { isSoundEnabled, setSoundEnabled, sfx, unlockAudio } from '../lib/sound';

/**
 * Applies the admin's sound switch and wires the sounds to interaction.
 * Visitors cannot change it. Nothing plays until the admin turns sound on.
 */
export function SoundBridge() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('/api/v1/profile') });
  const on = profile.data?.soundEnabled ?? false;
  const trackUrl = profile.data?.soundUrl ?? null;
  const trackRef = useRef<HTMLAudioElement | null>(null);

  // Background track: loops quietly once the visitor has interacted with the page (browsers block autoplay before that).
  useEffect(() => {
    if (!on || !trackUrl) return;
    const audio = new Audio(trackUrl);
    audio.loop = true;
    audio.volume = 0.22;
    audio.preload = 'auto';
    trackRef.current = audio;
    const start = () => { void audio.play().catch(() => {}); };
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
      audio.pause();
      trackRef.current = null;
    };
  }, [on, trackUrl]);

  useEffect(() => {
    setSoundEnabled(on);
    if (!on) return;

    const onPointer = () => unlockAudio();
    const onOver = (e: PointerEvent) => {
      if (!isSoundEnabled() || e.pointerType !== 'mouse') return;
      if ((e.target as Element | null)?.closest?.('.index-row, .links-band a, .tl-card')) sfx.tick();
    };
    const onClick = (e: MouseEvent) => {
      if (!isSoundEnabled()) return;
      if ((e.target as Element | null)?.closest?.('button, a.btn')) sfx.click();
    };

    window.addEventListener('pointerdown', onPointer, { passive: true });
    document.addEventListener('pointerover', onOver as EventListener, { passive: true });
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('pointerover', onOver as EventListener);
      document.removeEventListener('click', onClick);
    };
  }, [on]);

  return null;
}
