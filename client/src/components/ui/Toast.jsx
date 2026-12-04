import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import Button from './Button';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, message, title) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message, title }]);

      setTimeout(() => {
        dismiss(id);
      }, 4200);

      return id;
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (message, title = 'Success') => push('success', message, title),
      error: (message, title = 'Error') => push('error', message, title),
      warning: (message, title = 'Warning') => push('warning', message, title),
      info: (message, title = 'Info') => push('info', message, title),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        className="ui-toast-region"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((item) => {
          const Icon = ICONS[item.type] || Info;
          return (
            <div
              key={item.id}
              className={`ui-toast ui-toast-${item.type}`}
              role="status"
            >
              <Icon size={18} className="ui-toast-icon" aria-hidden="true" />
              <div className="ui-toast-content">
                {item.title && (
                  <div className="ui-toast-title">{item.title}</div>
                )}
                <div className="ui-toast-message">{item.message}</div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="ui-btn-icon"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </Button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
