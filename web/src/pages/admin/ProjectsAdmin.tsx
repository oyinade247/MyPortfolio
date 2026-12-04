import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../lib/api';
import { indexNumber } from '../../lib/format';
import type { ProjectSummary } from '../../lib/types';
import { ErrorState, Loading } from '../../components/ColdStart';
import { useState } from 'react';

export function ProjectsAdmin() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  const list = useQuery({ queryKey: ['admin-projects'], queryFn: () => api<ProjectSummary[]>('/api/admin/projects') });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-projects'] });
    qc.invalidateQueries({ queryKey: ['projects'] });
  };
  const fail = (err: unknown) => setMessage(err instanceof ApiError ? err.message : 'Something went wrong.');

  const publish = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      api(`/api/admin/projects/${id}/${publish ? 'publish' : 'unpublish'}`, { method: 'POST' }),
    onSuccess: () => { setMessage(null); refresh(); },
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/projects/${id}`, { method: 'DELETE' }),
    onSuccess: () => { setMessage(null); refresh(); },
    onError: fail,
  });

  const reorder = useMutation({
    mutationFn: (items: { id: string; sortOrder: number }[]) => api('/api/admin/projects/order', { method: 'PUT', body: items }),
    onSuccess: refresh,
    onError: fail,
  });

  const move = (index: number, dir: -1 | 1) => {
    const rows = list.data ?? [];
    const j = index + dir;
    if (j < 0 || j >= rows.length) return;
    const copy = [...rows];
    [copy[index], copy[j]] = [copy[j], copy[index]];
    reorder.mutate(copy.map((p, i) => ({ id: p.id, sortOrder: i + 1 })));
  };

  return (
    <section>
      <div className="row-actions" style={{ justifyContent: 'space-between', padding: '24px 0 16px' }}>
        <h1 className="heading">Projects</h1>
        <Link className="btn primary" to="/admin/projects/new">New project</Link>
      </div>

      {message && <p className="error-box" role="alert">{message}</p>}
      <Loading pending={list.isPending} label="Loading projects" />
      {list.isError && <ErrorState message={(list.error as Error).message} onRetry={() => list.refetch()} />}

      {list.data && (
        <div style={{ overflowX: 'auto' }}>
          <table className="table-simple">
            <thead>
              <tr>
                <th>No.</th>
                <th>Title</th>
                <th>Status</th>
                <th>Order</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((p, i) => (
                <tr key={p.id}>
                  <td className="mono" data-label="No.">{indexNumber(i)}</td>
                  <td data-label="Title">
                    <Link to={`/admin/projects/${p.id}`}>{p.title}</Link>
                    <div className="mono" style={{ marginTop: 4 }}>{p.slug}</div>
                  </td>
                  <td className="mono" data-label="Status">{p.status}</td>
                  <td data-label="Order">
                    <div className="row-actions">
                      <button type="button" className="btn" aria-label={`Move ${p.title} up`} onClick={() => move(i, -1)} disabled={i === 0 || reorder.isPending}>↑</button>
                      <button type="button" className="btn" aria-label={`Move ${p.title} down`} onClick={() => move(i, 1)} disabled={i === list.data.length - 1 || reorder.isPending}>↓</button>
                    </div>
                  </td>
                  <td>
                    <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => publish.mutate({ id: p.id, publish: p.status !== 'PUBLISHED' })}
                        disabled={publish.isPending}
                      >
                        {p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="btn danger"
                        onClick={() => {
                          if (window.confirm(`Delete "${p.title}"? This cannot be undone.`)) {
                            remove.mutate(p.id, { onSuccess: () => navigate('/admin') });
                          }
                        }}
                        disabled={remove.isPending}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.data.length === 0 && <p className="notice">No projects yet. Create the first one.</p>}
        </div>
      )}
    </section>
  );
}
