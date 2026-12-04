import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTheme } from '../theme';

export const OPEN_PALETTE = 'open-command-palette';

export function PublicLayout() {
  const { theme, toggle } = useTheme();
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="frame">
          <Link className="wordmark" to="/">Favour Adedokun</Link>
          <nav className="topbar-actions" aria-label="Site">
            <button
              type="button"
              className="text-toggle"
              onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE))}
              aria-label="Search projects and commands"
            >
              Search <span className="sr-only">(Ctrl or Command K)</span>
            </button>
            <button type="button" className="text-toggle" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </nav>
        </div>
      </header>
      <main id="main" className="frame" style={{ paddingBottom: 'max(48px, env(safe-area-inset-bottom))' }}>
        <Outlet />
      </main>
    </>
  );
}

export function AdminLayout({ onLogout }: { onLogout: () => void }) {
  const { theme, toggle } = useTheme();
  return (
    <>
      <a className="skip-link" href="#admin-main">Skip to content</a>
      <header className="topbar">
        <div className="frame">
          <Link className="wordmark" to="/admin">Admin</Link>
          <nav className="topbar-actions" aria-label="Admin">
            <NavLink className="text-toggle" to="/admin" end>Projects</NavLink>
            <NavLink className="text-toggle" to="/admin/images">Images &amp; CV</NavLink>
            <NavLink className="text-toggle" to="/admin/experience">Experience</NavLink>
            <NavLink className="text-toggle" to="/admin/site">Site text</NavLink>
            <Link className="text-toggle" to="/">View site</Link>
            <button type="button" className="text-toggle" onClick={toggle}>{theme === 'dark' ? 'Light' : 'Dark'}</button>
            <button type="button" className="text-toggle" onClick={onLogout}>Log out</button>
          </nav>
        </div>
      </header>
      <main id="admin-main" className="frame" style={{ paddingBottom: 'max(48px, env(safe-area-inset-bottom))' }}>
        <Outlet />
      </main>
    </>
  );
}
