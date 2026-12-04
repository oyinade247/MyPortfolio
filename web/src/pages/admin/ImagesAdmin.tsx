import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, uploadToCloudinary } from '../../lib/api';
import type { ImageAdmin, Signature } from '../../lib/types';
import { ErrorState, Loading } from '../../components/ColdStart';

/** Reads natural size from a URL so stub-mode registration has real dimensions. */
function readImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Could not load that image URL.'));
    img.src = url;
  });
}

function formatOf(url: string): string {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  return ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ? ext : 'png';
}

export function ImagesAdmin() {
  const qc = useQueryClient();
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const images = useQuery({ queryKey: ['admin-images'], queryFn: () => api<ImageAdmin[]>('/api/admin/images') });
  const cv = useQuery({
    queryKey: ['admin-cv'],
    queryFn: async () => {
      try {
        return await api<{ url: string; uploadedAt: string }>('/api/admin/cv');
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });

  const refreshImages = () => qc.invalidateQueries({ queryKey: ['admin-images'] });
  const fail = (e: unknown) => setMessage({ kind: 'err', text: e instanceof ApiError ? e.message : 'Something went wrong.' });

  const [pasteUrl, setPasteUrl] = useState('');
  const [pasteAlt, setPasteAlt] = useState('');
  const [busy, setBusy] = useState(false);

  const registerImage = async (file: File | null, url: string | null, alt: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const sig = await api<Signature>('/api/admin/images/signature', { method: 'POST' });
      if (sig.provider === 'stub') {
        if (!url) throw new ApiError(0, 'Local mode: paste a public image URL instead of uploading.');
        const size = await readImageSize(url);
        await api('/api/admin/images', {
          method: 'POST',
          body: {
            cloudinaryId: `local/${Date.now()}`,
            secureUrl: url,
            width: size.width,
            height: size.height,
            bytes: 0,
            format: formatOf(url),
            altText: alt,
          },
        });
      } else {
        if (!file) throw new ApiError(0, 'Choose a file to upload.');
        const up = await uploadToCloudinary(sig, file);
        await api('/api/admin/images', {
          method: 'POST',
          body: {
            cloudinaryId: up.public_id,
            secureUrl: up.secure_url,
            width: up.width,
            height: up.height,
            bytes: up.bytes,
            format: up.format,
            altText: alt,
          },
        });
      }
      setPasteUrl('');
      setPasteAlt('');
      setMessage({ kind: 'ok', text: 'Image added to the library.' });
      refreshImages();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const onPaste = (e: FormEvent) => {
    e.preventDefault();
    registerImage(null, pasteUrl.trim(), pasteAlt.trim());
  };

  const updateAlt = useMutation({
    mutationFn: ({ id, altText }: { id: string; altText: string }) =>
      api(`/api/admin/images/${id}`, { method: 'PATCH', body: { altText } }),
    onSuccess: refreshImages,
    onError: fail,
  });

  const removeImage = useMutation({
    mutationFn: (id: string) => api(`/api/admin/images/${id}`, { method: 'DELETE' }),
    onSuccess: () => { setMessage({ kind: 'ok', text: 'Image deleted.' }); refreshImages(); },
    onError: fail,
  });

  const uploadCv = async (file: File | null, url: string | null) => {
    setBusy(true);
    setMessage(null);
    try {
      const sig = await api<Signature>('/api/admin/cv/signature', { method: 'POST' });
      let secureUrl: string;
      let cloudinaryId: string;
      let bytes: number;
      if (sig.provider === 'stub') {
        if (!url) throw new ApiError(0, 'Local mode: paste a public PDF URL instead of uploading.');
        secureUrl = url;
        cloudinaryId = `local/cv-${Date.now()}`;
        bytes = 0;
      } else {
        if (!file) throw new ApiError(0, 'Choose a PDF to upload.');
        const up = await uploadToCloudinary(sig, file);
        secureUrl = up.secure_url;
        cloudinaryId = up.public_id;
        bytes = up.bytes;
      }
      await api('/api/admin/cv', { method: 'POST', body: { cloudinaryId, secureUrl, bytes } });
      setPasteUrl('');
      setMessage({ kind: 'ok', text: 'CV updated. Visitors will see the new download link.' });
      qc.invalidateQueries({ queryKey: ['admin-cv'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const removeCv = async () => {
    if (!window.confirm('Remove the CV from the public site?')) return;
    try {
      await api('/api/admin/cv', { method: 'DELETE' });
      setMessage({ kind: 'ok', text: 'CV removed.' });
      qc.invalidateQueries({ queryKey: ['admin-cv'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
    } catch (e) {
      fail(e);
    }
  };

  return (
    <section style={{ paddingBottom: 48 }}>
      <h1 className="heading" style={{ padding: '24px 0 16px' }}>Images &amp; CV</h1>
      {message && (
        <p className={message.kind === 'err' ? 'error-box' : 'notice'} role={message.kind === 'err' ? 'alert' : 'status'}>{message.text}</p>
      )}

      <div className="form-section">
        <p className="mono" style={{ margin: 0 }}>01 // CV (PDF, max 5 MB)</p>
        {cv.isPending ? <Loading pending label="Loading CV" /> : cv.data ? (
          <p style={{ margin: 0 }}>
            Current: <a href={cv.data.url} target="_blank" rel="noopener noreferrer">open PDF ↗</a>
            <span className="mono"> · uploaded {new Date(cv.data.uploadedAt).toLocaleDateString()}</span>
          </p>
        ) : <p className="notice" style={{ padding: 0 }}>No CV uploaded.</p>}
        <CvUploader busy={busy} onUpload={uploadCv} />
        {cv.data && <button type="button" className="btn danger" onClick={removeCv} disabled={busy}>Remove CV</button>}
      </div>

      <div className="form-section" style={{ marginTop: 32 }}>
        <p className="mono" style={{ margin: 0 }}>02 // Add image</p>
        <ImageUploader busy={busy} onFile={(f) => registerImage(f, null, '')} />
        <form onSubmit={onPaste} className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', alignItems: 'end' }}>
          <label className="field"><span>Or paste an image URL (local mode)</span><input type="url" value={pasteUrl} onChange={(e) => setPasteUrl(e.target.value)} placeholder="https://" /></label>
          <label className="field"><span>Alt text</span><input type="text" value={pasteAlt} onChange={(e) => setPasteAlt(e.target.value)} maxLength={300} /></label>
          <button type="submit" className="btn" disabled={busy || !pasteUrl}>Add from URL</button>
        </form>
      </div>

      <div className="form-section" style={{ marginTop: 32 }}>
        <p className="mono" style={{ margin: 0 }}>03 // Library</p>
        <Loading pending={images.isPending} label="Loading images" />
        {images.isError && <ErrorState message={(images.error as Error).message} onRetry={() => images.refetch()} />}
        {images.data && images.data.length === 0 && <p className="notice">No images yet.</p>}
        {images.data && images.data.map((img) => (
          <div key={img.id} className="row-actions" style={{ alignItems: 'flex-start', borderBottom: '1px solid var(--line)', paddingBottom: 12 }}>
            <img src={img.url} alt="" width={96} height={64} style={{ width: 96, height: 64, objectFit: 'cover', border: '1px solid var(--line)' }} loading="lazy" />
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <label className="field">
                <span>Alt text · used by {img.usageCount} project(s)</span>
                <input
                  type="text"
                  defaultValue={img.altText}
                  maxLength={300}
                  onBlur={(e) => { if (e.target.value !== img.altText) updateAlt.mutate({ id: img.id, altText: e.target.value }); }}
                />
              </label>
              <p className="mono" style={{ margin: '6px 0 0', wordBreak: 'break-all' }}>{img.width}×{img.height} · {img.format}</p>
            </div>
            <button
              type="button"
              className="btn danger"
              disabled={img.usageCount > 0 || removeImage.isPending}
              title={img.usageCount > 0 ? 'Remove it from projects first' : 'Delete image'}
              onClick={() => { if (window.confirm('Delete this image?')) removeImage.mutate(img.id); }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function ImageUploader({ busy, onFile }: { busy: boolean; onFile: (f: File) => void }) {
  return (
    <label className="field">
      <span>Upload (jpg, png, webp, gif)</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={busy}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }}
      />
    </label>
  );
}

function CvUploader({ busy, onUpload }: { busy: boolean; onUpload: (f: File | null, url: string | null) => void }) {
  const [url, setUrl] = useState('');
  return (
    <div className="form-grid">
      <label className="field">
        <span>Upload PDF</span>
        <input type="file" accept="application/pdf" disabled={busy} onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f) onUpload(f, null); e.target.value = ''; }} />
      </label>
      <form onSubmit={(e) => { e.preventDefault(); onUpload(null, url.trim()); }} className="row-actions">
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Or paste a PDF URL (local mode)" style={{ flex: '1 1 260px' }} />
        <button type="submit" className="btn" disabled={busy || !url}>Use URL</button>
      </form>
    </div>
  );
}
