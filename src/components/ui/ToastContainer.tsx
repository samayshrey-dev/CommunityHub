import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useHub } from '../../context/HubContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useHub();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 right-6 z-[100] flex max-w-sm flex-col gap-3"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto glass-panel flex items-start gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_20px_50px_rgba(69,33,143,0.16)]"
          >
            <div className="mt-0.5 shrink-0">
              {toast.variant === 'success' && (
                <CheckCircle2 className="h-4 w-4 text-[#7047EB]" />
              )}
              {toast.variant === 'warning' && (
                <AlertTriangle className="h-4 w-4 text-[#45218F]" />
              )}
              {(!toast.variant || toast.variant === 'info') && (
                <Info className="h-4 w-4 text-[#777180]" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#211B2B]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#777180]">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#777180] transition-colors hover:bg-[#EDE6FF] hover:text-[#211B2B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
