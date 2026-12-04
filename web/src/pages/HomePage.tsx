import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { indexNumber, yearOf, imageUrl } from '../lib/format';
import type { Experience, Profile, ProjectSummary, Sections, SiteLink, TagCount } from '../lib/types';
import { Loading, ErrorState } from '../components/ColdStart';
import { PhotoFrame, Reveal, ScrambleHeading, Timeline } from '../components/Motion';

type Group = { key: string; name: string; projects: { project: ProjectSummary; position: number }[] };

/** Groups projects under their primary stack (first tag). Projects without tags go under "Other". */
function groupByStack(projects: ProjectSummary[]): Group[] {
  const groups = new Map<string, Group>();
  projects.forEach((project, position) => {
    const primary = project.tags[0];
    const key = primary?.slug ?? 'other';
    const name = primary?.name ?? 'Other';
    if (!groups.has(key)) groups.set(key, { key, name, projects: [] });
    groups.get(key)!.projects.push({ project, position });
  });
  return [...groups.values()].sort((a, b) => b.projects.length - a.projects.length || a.name.localeCompare(b.name));
}

const ALL_ON: Sections = { stack: true, works: true, experience: true, contracts: true, links: true, photo: true };

export function HomePage() {
  const projects = useQuery({ queryKey: ['projects', ''], queryFn: () => api<ProjectSummary[]>('/api/v1/projects') });
  const tags = useQuery({ queryKey: ['tags'], queryFn: () => api<TagCount[]>('/api/v1/tags') });
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('/api/v1/profile') });
  const experience = useQuery({ queryKey: ['experience'], queryFn: () => api<Experience[]>('/api/v1/experience') });
  const links = useQuery({ queryKey: ['site-links'], queryFn: () => api<SiteLink[]>('/api/v1/links') });

  // Sections the admin has switched off. Everything is shown until the profile loads.
  const show: Sections = { ...ALL_ON, ...(profile.data?.sections ?? {}) };
  const groups = groupByStack(projects.data ?? []);
  const jobs = (experience.data ?? []).filter((e) => e.kind === 'EMPLOYMENT');
  const contracts = (experience.data ?? []).filter((e) => e.kind === 'CONTRACT');
  const allLinks = [
    ...(profile.data?.github ? [{ id: 'github', label: 'GitHub', url: profile.data.github, sortOrder: -2 }] : []),
    ...(profile.data?.linkedin ? [{ id: 'linkedin', label: 'LinkedIn', url: profile.data.linkedin, sortOrder: -1 }] : []),
    ...(profile.data?.cvUrl ? [{ id: 'cv', label: 'Download CV (PDF)', url: profile.data.cvUrl, sortOrder: -3 }] : []),
    ...(links.data ?? []),
  ];

  return (
    <>
      <section className="hero hairline-bottom" style={{ padding: 'clamp(32px, 6vw, 72px) 0 clamp(28px, 4vw, 56px)' }}>
        <div className="hero-copy">
          <Reveal as="div" variant="rise">
            <p className="mono" style={{ margin: '0 0 16px' }}>
              <span className="live-dot" aria-hidden="true" />
              <span className="caret">{profile.data?.availability ?? ''}</span>
            </p>
          </Reveal>
          <h1 className="display display-sweep"><span>{profile.data?.headingLine1 ?? ''}</span><span>{profile.data?.headingLine2 ?? ''}</span></h1>
          <Reveal variant="rise" delay={160}>
            <p className="lead muted" style={{ marginTop: 20 }}>{profile.data?.headline}</p>
          </Reveal>
          <Reveal variant="rise" delay={240}>
            <div className="row-actions" style={{ marginTop: 20 }}>
              {profile.data?.cvUrl && (
                <a className="btn primary" href={profile.data.cvUrl} target="_blank" rel="noopener noreferrer">Download CV (PDF)</a>
              )}
              {profile.data?.github && <a className="btn" href={profile.data.github} target="_blank" rel="noopener noreferrer">GitHub</a>}
              {profile.data?.linkedin && <a className="btn" href={profile.data.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
            </div>
          </Reveal>
        </div>
        {show.photo && profile.data?.photoUrl && (
          <div className="hero-photo">
            <PhotoFrame url={profile.data.photoUrl} alt={profile.data.photoAlt} name={profile.data.name} />
          </div>
        )}
      </section>

      {show.stack && (
        <section aria-label="Stack" className="hairline-bottom" style={{ padding: '16px 0' }}>
          <p className="mono" style={{ margin: '0 0 10px' }}>Stack</p>
          <ul className="stack-list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {(tags.data ?? []).map((t, i) => (
              <Reveal key={t.slug} as="li" variant="rise" delay={Math.min(i, 10) * 60}>
                <span className="stack-tag">
                  <span>{t.name}</span>
                  <span className="stack-count" aria-hidden="true">{t.count}</span>
                  <span className="sr-only">{t.count} {t.count === 1 ? 'project' : 'projects'}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      {show.works && (
        <section className="section" id="works">
          <div className="section-head">
            <ScrambleHeading text="Works" className="heading" />
            <p className="mono" style={{ margin: 0 }}>{(projects.data ?? []).length} published</p>
          </div>

          <Loading pending={projects.isPending} label="Loading projects" />
          {projects.isError && <ErrorState message={(projects.error as Error).message} onRetry={() => projects.refetch()} />}
          {projects.data && projects.data.length === 0 && <p className="notice">No projects published yet.</p>}

          {groups.map((group) => (
            <div key={group.key} style={{ paddingTop: 28 }}>
              <h3 className="mono" style={{ margin: '0 0 4px' }}>
                {group.name} · {group.projects.length} {group.projects.length === 1 ? 'project' : 'projects'}
              </h3>
              <ol className="index" aria-label={`${group.name} projects`}>
                {group.projects.map(({ project: p, position }) => (
                  <Reveal key={p.id} as="li" variant="wipe" delay={Math.min(position, 6) * 60}>
                    <Link className="index-row" to={`/projects/${p.slug}`}>
                      <span className="idx">{indexNumber(position)}</span>
                      <div>
                        <h4 className="title">{p.title}</h4>
                        <p className="summary">{p.summary}</p>
                        <div className="meta-row">
                          {p.cover && (
                            <img
                              src={imageUrl(p.cover.url, 'w_120,h_80,c_fill,f_auto,q_auto')}
                              alt=""
                              width={120}
                              height={80}
                              loading="lazy"
                              style={{ border: '1px solid var(--line)' }}
                            />
                          )}
                          <span className="tag-strip">
                            {p.tags.map((t) => <span key={t.slug} className="mono-tag">{t.name}</span>)}
                          </span>
                          {yearOf(p) && <span className="mono">{yearOf(p)}</span>}
                        </div>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </ol>
            </div>
          ))}
        </section>
      )}

      {show.experience && jobs.length > 0 && (
        <section className="section" id="experience">
          <div className="section-head">
            <ScrambleHeading text="Experience" className="heading" />
            <p className="mono" style={{ margin: 0 }}>{jobs.length} {jobs.length === 1 ? 'role' : 'roles'}</p>
          </div>
          <Timeline items={jobs} kindLabel="Employment" />
        </section>
      )}

      {show.contracts && contracts.length > 0 && (
        <section className="section" id="contracts">
          <div className="section-head">
            <ScrambleHeading text="Contracts" className="heading" />
            <p className="mono" style={{ margin: 0 }}>{contracts.length} {contracts.length === 1 ? 'engagement' : 'engagements'}</p>
          </div>
          <Timeline items={contracts} kindLabel="Contracts" />
        </section>
      )}

      {show.links && allLinks.length > 0 && (
        <section className="section" id="links">
          <div className="section-head">
            <ScrambleHeading text="Links" className="heading" />
          </div>
          <ul className="links-band">
            {allLinks.map((l, i) => (
              <Reveal key={l.id} as="li" variant="slide-left" delay={Math.min(i, 8) * 90}>
                <a href={l.url} target="_blank" rel="noopener noreferrer">
                  <span>{l.label}</span>
                  <span className="arrow" aria-hidden="true">↗</span>
                </a>
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
