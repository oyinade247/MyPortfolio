import { useState } from 'react';
import type { PayloadExample } from '../lib/types';

/** Display only. Shows a stored request/response pair. Never calls an external API. */
export function PayloadInspector({ examples }: { examples: PayloadExample[] }) {
  const [active, setActive] = useState(0);
  const [tab, setTab] = useState<'request' | 'response'>('request');
  const ex = examples[active];
  if (!ex) return null;
  const body = JSON.stringify(tab === 'request' ? ex.request : ex.response, null, 2) ?? 'null';
  const curl = `curl -X ${ex.method} "https://api.example.com${ex.path}" -H "Content-Type: application/json"${
    tab === 'request' && ex.request !== undefined ? ` -d '${JSON.stringify(ex.request)}'` : ''
  }`;

  return (
    <div>
      <div className="lens-bar" style={{ borderBottom: 0, padding: '0 0 8px' }}>
        <div className="group" role="tablist" aria-label="Examples">
          {examples.map((e, i) => (
            <button key={e.title + i} type="button" role="tab" className="text-toggle" aria-selected={i === active} onClick={() => setActive(i)}>
              {e.title}
            </button>
          ))}
        </div>
        <div className="group" role="tablist" aria-label="Part">
          <button type="button" role="tab" className="text-toggle" aria-selected={tab === 'request'} onClick={() => setTab('request')}>Request</button>
          <button type="button" role="tab" className="text-toggle" aria-selected={tab === 'response'} onClick={() => setTab('response')}>Response</button>
        </div>
      </div>
      <p className="mono" style={{ margin: '4px 0 8px' }}>{ex.method} {ex.path}</p>
      <pre className="code-block" tabIndex={0} aria-label="Payload">{body}</pre>
      <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => navigator.clipboard?.writeText(curl)}>
        Copy as curl
      </button>
    </div>
  );
}
