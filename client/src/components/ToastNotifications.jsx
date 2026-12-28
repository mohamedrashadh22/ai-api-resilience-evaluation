import { useCallback, useEffect, useRef, useState } from 'react';

const icons = {
  success: <path d="m5 12 4 4L19 6" />,
  error: <path d="M18 6 6 18M6 6l12 12" />,
  warning: <path d="M12 9v4m0 4h.01M10.3 3.9 2.7 17.1a1 1 0 0 0 .9 1.5h16.8a1 1 0 0 0 .9-1.5L13.2 3.9a1.4 1.4 0 0 0-2.9 0Z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
};

function ToastItem({ toast, onDismiss }) {
  const [isExiting, setIsExiting] = useState(false);
  const isExitingRef = useRef(false);
  const exitTimer = useRef(null);

  const dismiss = useCallback(() => {
    if (isExitingRef.current) return;
    isExitingRef.current = true;
    setIsExiting(true);
    exitTimer.current = window.setTimeout(() => onDismiss(toast.id), 280);
  }, [onDismiss, toast.id]);

  useEffect(() => {
    const timer = window.setTimeout(dismiss, toast.duration || 4500);
    return () => {
      window.clearTimeout(timer);
      if (exitTimer.current) window.clearTimeout(exitTimer.current);
    };
  }, [dismiss, toast.duration]);

  return (
    <article
      className={`toast-notification toast-${toast.type}${isExiting ? ' is-exiting' : ''}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
    >
      <span className="toast-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {icons[toast.type] || icons.info}
        </svg>
      </span>
      <div className="toast-content">
        <strong className="toast-title">{toast.title}</strong>
        {toast.message && <p>{toast.message}</p>}
      </div>
      <button className="toast-close" type="button" onClick={dismiss} aria-label="Dismiss notification" title="Dismiss">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      <span className="toast-progress" aria-hidden="true" style={{ animationDuration: `${toast.duration || 4500}ms` }} />
    </article>
  );
}

function ToastNotifications({ toasts, onDismiss }) {
  return (
    <div className="toast-viewport" aria-label="Notifications">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export default ToastNotifications;
