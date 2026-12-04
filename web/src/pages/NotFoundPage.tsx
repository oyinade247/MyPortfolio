import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section style={{ padding: '64px 0' }}>
      <p className="mono">404</p>
      <h1 className="heading" style={{ marginTop: 8 }}>Nothing here.</h1>
      <p className="muted" style={{ marginTop: 8 }}>The page or project does not exist, or it is not published.</p>
      <Link className="btn" style={{ marginTop: 20 }} to="/">Back to the index</Link>
    </section>
  );
}
