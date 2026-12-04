import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../lib/api';
import { auth, useIsAuthenticated } from '../../lib/auth';
import type { LoginResponse } from '../../lib/types';

export function LoginPage() {
  const authed = useIsAuthenticated();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (authed) return <Navigate to="/admin" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<LoginResponse>('/api/admin/auth/login', { method: 'POST', body: { email, password } });
      auth.set(res.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
      setPassword('');
    }
  };

  return (
    <section style={{ maxWidth: 420, padding: '48px 0' }}>
      <p className="mono">Admin</p>
      <h1 className="heading" style={{ marginTop: 8 }}>Log in</h1>
      <form onSubmit={submit} className="form-grid" style={{ marginTop: 24 }} noValidate>
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error-box" role="alert">{error}</p>}
        <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Checking' : 'Log in'}</button>
      </form>
      <p className="notice">The session lasts 12 hours and survives page reloads in this tab.</p>
    </section>
  );
}
