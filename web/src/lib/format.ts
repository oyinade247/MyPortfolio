import type { HeroMode, ProjectSummary, Topology } from './types';

/** "01 //", "02 //" from the position in the published list. */
export function indexNumber(position: number): string {
  return `${String(position + 1).padStart(2, '0')} //`;
}

/** Inserts Cloudinary transformations into a delivery URL. Non-Cloudinary URLs are returned unchanged. */
export function imageUrl(url: string, transform: string): string {
  const marker = '/image/upload/';
  const i = url.indexOf(marker);
  if (i === -1) return url;
  return url.slice(0, i + marker.length) + transform + '/' + url.slice(i + marker.length);
}

export type Hero = 'SCREENSHOT' | 'TOPOLOGY' | 'NONE';

/** Mirrors docs/lld/12-design-system.md §12.8. */
export function resolveHero(p: { heroMode: HeroMode; cover: unknown | null }, topologyNodes: number): Hero {
  const hasCover = p.cover !== null;
  const hasTopology = topologyNodes >= 2;
  switch (p.heroMode) {
    case 'SCREENSHOT':
      return hasCover ? 'SCREENSHOT' : 'NONE';
    case 'TOPOLOGY':
      return hasTopology ? 'TOPOLOGY' : hasCover ? 'SCREENSHOT' : 'NONE';
    default:
      if (hasCover) return 'SCREENSHOT';
      return hasTopology ? 'TOPOLOGY' : 'NONE';
  }
}

export function topologyCount(t: Topology | undefined | null): number {
  return t?.nodes?.length ?? 0;
}

export function yearOf(summary: Pick<ProjectSummary, 'startedOn' | 'completedOn'>): string {
  const d = summary.completedOn ?? summary.startedOn;
  return d ? d.slice(0, 4) : '';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });
}
