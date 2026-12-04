import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Profile } from '../lib/types';

const COLOR_VARS: Array<[keyof Colors, string]> = [
  ['canvas', '--canvas'],
  ['text', '--text'],
  ['meta', '--meta'],
  ['accent', '--signal'],
];
type Colors = { canvas: string | null; text: string | null; meta: string | null; accent: string | null };

/**
 * Applies the admin's size and colour choices to the document root.
 * Inline styles win over the theme tokens in tokens.css, so overrides apply in both light and dark.
 */
export function SiteTheme() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('/api/v1/profile') });
  const theme = profile.data?.theme;

  useEffect(() => {
    const root = document.documentElement.style;
    if (!theme) return;
    root.setProperty('--body-px', `${theme.bodyPx}px`);
    root.setProperty('--headline-scale', String(theme.headlineScale));
    for (const [key, cssVar] of COLOR_VARS) {
      const value = theme[key];
      if (value) root.setProperty(cssVar, value);
      else root.removeProperty(cssVar);
    }
    return () => {
      ['--body-px', '--headline-scale', ...COLOR_VARS.map(([, v]) => v)].forEach((v) => root.removeProperty(v));
    };
  }, [theme]);

  return null;
}
