'use client';

import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
  const styles = {
    success: {
      border: 'border-emerald-500/35',
      glow: 'shadow-emerald-950/50',
      icon: <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />,
    },
    error: {
      border: 'border-rose-500/35',
      glow: 'shadow-rose-950/50',
      icon: <AlertCircle size={18} className="text-rose-400 shrink-0 mt-0.5" />,
    },
    info: {
      border: 'border-amber-500/35',
      glow: 'shadow-amber-950/50',
      icon: <Info size={18} className="text-amber-400 shrink-0 mt-0.5" />,
    },
  };

  const current = styles[type];

  return (
    <div
      className={`fixed top-20 right-5 z-[100] w-auto max-w-md px-4 py-3.5 rounded-2xl bg-[#161622]/95 backdrop-blur-xl border ${current.border} shadow-2xl ${current.glow} text-zinc-100 flex items-start gap-3 animate-fade-in-down`}
    >
      {current.icon}
      <div className="flex-1 whitespace-pre-line text-sm leading-relaxed pr-2 text-zinc-200">
        {message}
      </div>
      <button
        onClick={onClose}
        className="flex-shrink-0 p-1 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/10 transition-colors cursor-pointer"
        aria-label="Close notification"
      >
        <X size={15} />
      </button>
    </div>
  );
}
