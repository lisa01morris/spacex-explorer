import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  id: string;
  message: string;
  type: ToastType;
  onClose: (id: string) => void;
  duration?: number;
}

export default function Toast({ id, message, type, onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  const getStyle = () => {
    switch (type) {
      case 'success':
        return {
          bg: 'bg-emerald-950/80 border-emerald-500/30 text-emerald-200',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
        };
      case 'error':
        return {
          bg: 'bg-rose-950/80 border-rose-500/30 text-rose-200',
          icon: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
        };
      default:
        return {
          bg: 'bg-slate-900/90 border-slate-700/30 text-slate-200',
          icon: <Info className="w-5 h-5 text-sky-400 shrink-0" />,
        };
    }
  };

  const { bg, icon } = getStyle();

  return (
    <motion.div
      id={`toast-${id}`}
      layout
      initial={{ opacity: 0, y: 15, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, y: -10 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-lg shadow-black/40 w-full max-w-sm ${bg}`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span className="text-sm font-medium leading-relaxed">{message}</span>
      </div>
      <button
        id={`toast-close-${id}`}
        onClick={() => onClose(id)}
        className="text-slate-400 hover:text-white transition-colors duration-150 p-1 rounded-lg hover:bg-white/5"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
