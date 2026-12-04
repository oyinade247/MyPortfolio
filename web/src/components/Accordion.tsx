import { useState, type ReactNode } from 'react';

type Props = { id: string; index: number; title: string; defaultOpen?: boolean; children: ReactNode };

/** Inline accordion section. Open state is mirrored to the URL hash so a section can be linked. */
export function AccordionSection({ id, index, title, defaultOpen = false, children }: Props) {
  const fromHash = typeof window !== 'undefined' && window.location.hash === `#${id}`;
  const [open, setOpen] = useState(defaultOpen || fromHash);
  const panelId = `panel-${id}`;
  const num = `${String(index).padStart(2, '0')} //`;

  return (
    <section className="accordion-item" id={id}>
      <h3 style={{ margin: 0 }}>
        <button
          type="button"
          className="accordion-head"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            const next = !open;
            setOpen(next);
            const url = new URL(window.location.href);
            url.hash = next ? id : '';
            window.history.replaceState(null, '', url);
          }}
        >
          <span className="acc-idx">{num}</span>
          <span className="acc-title">{title}</span>
          <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
      </h3>
      <div id={panelId} hidden={!open} className="accordion-body">
        {children}
      </div>
    </section>
  );
}
