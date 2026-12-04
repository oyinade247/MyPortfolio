import { useSlowNotice } from '../lib/hooks';

/** Shown while a request is pending. After 2 seconds it explains Render's free-tier wake-up delay. */
export function Loading({ pending, label = 'Loading' }: { pending: boolean; label?: string }) {
  const slow = useSlowNotice(pending);
  if (!pending) return null;
  return (
    <div role="status" aria-live="polite">
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton" aria-hidden="true" style={{ width: '70%' }} />
      <p className="notice">{slow ? 'Server waking up. Usually under a minute.' : label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p style={{ margin: 0 }}>{message}</p>
      {onRetry && (
        <button type="button" className="btn link" onClick={onRetry} style={{ marginTop: 8 }}>
          Retry
        </button>
      )}
    </div>
  );
}
