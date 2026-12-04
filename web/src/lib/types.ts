export type Tag = { slug: string; name: string };
export type ImageDto = { id: string; url: string; width: number; height: number; alt: string };
export type LinkDto = { kind: 'LIVE_DEMO' | 'GITHUB' | 'DOCS' | 'OTHER'; label: string | null; url: string };
export type HeroMode = 'AUTO' | 'SCREENSHOT' | 'TOPOLOGY';
export type LensMode = 'EXECUTIVE' | 'ARCHITECT';

export type ProjectSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  status: 'DRAFT' | 'PUBLISHED';
  version: number;
  sortOrder: number;
  featured: boolean;
  heroMode: HeroMode;
  defaultLens: LensMode;
  startedOn: string | null;
  completedOn: string | null;
  tags: Tag[];
  cover: ImageDto | null;
  topologyNodes: number;
};

export type Adr = { id: string; title: string; status: string; context: string; decision: string; consequences: string };
export type PayloadExample = { title: string; method: string; path: string; request: unknown; response: unknown };
export type Metric = { label: string; value: string };

export type Executive = { headline?: string; businessImpact?: string[]; metrics?: Metric[]; markdown?: string };
export type Architect = {
  markdown?: string;
  adrs?: Adr[];
  schemaHighlights?: { table: string; note: string }[];
  concurrency?: string;
  caching?: string;
  payloadExamples?: PayloadExample[];
};

export type TopoNode = {
  id: string;
  type: 'service' | 'db' | 'cache' | 'queue' | 'client' | 'external' | string;
  label: string;
  position: { x: number; y: number };
  data?: { tech?: string[]; description?: string; link?: string | null };
};
export type TopoEdge = { id: string; source: string; target: string; label?: string | null; protocol?: string | null };
export type Topology = { schemaVersion?: number; nodes: TopoNode[]; edges: TopoEdge[] };

export type ProjectDetail = Omit<ProjectSummary, 'topologyNodes'> & {
  links: LinkDto[];
  gallery: ImageDto[];
  executive: Executive;
  architect: Architect;
  topology: Topology;
  updatedAt: string;
};

export type Profile = {
  name: string;
  headline: string;
  github: string | null;
  linkedin: string | null;
  cvUrl: string | null;
  headingLine1: string;
  headingLine2: string;
  availability: string;
  theme: SiteTheme;
  photoUrl: string | null;
  photoAlt: string;
  soundEnabled: boolean;
  soundUrl: string | null;
  sections: Sections;
};

export type Sections = { stack: boolean; works: boolean; experience: boolean; contracts: boolean; links: boolean; photo: boolean };
export type SoundSignature = { provider: 'cloudinary' | 'stub'; cloudName: string | null; apiKey: string | null; folder: string | null; uploadPreset: string | null; timestamp: number; signature: string | null };

export type SiteTheme = {
  headlineScale: number;
  bodyPx: number;
  canvas: string | null;
  text: string | null;
  meta: string | null;
  accent: string | null;
};
export type TagCount = { slug: string; name: string; count: number };
export type ImageAdmin = { id: string; url: string; width: number; height: number; format: string; altText: string; bytes: number; createdAt: string; usageCount: number };
export type Signature = { provider: 'cloudinary' | 'stub'; cloudName: string | null; apiKey: string | null; folder: string | null; uploadPreset: string | null; timestamp: number; signature: string | null };
export type LoginResponse = { token: string; expiresAt: string };

export type ExperienceKind = 'EMPLOYMENT' | 'CONTRACT';
export type Experience = {
  id: string;
  kind: ExperienceKind;
  organization: string;
  role: string;
  location: string | null;
  startsOn: string;
  endsOn: string | null;
  summary: string | null;
  stack: string[];
  sortOrder: number;
};
export type SiteLink = { id: string; label: string; url: string; sortOrder: number };
