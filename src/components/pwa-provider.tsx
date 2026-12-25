'use client';

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { X, Share, PlusSquare, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaContextValue {
  canInstall: boolean;
  isStandalone: boolean;
  isIos: boolean;
  promptInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  canInstall: false,
  isStandalone: false,
  isIos: false,
  promptInstall: async () => {},
});

export function usePwaInstall() {
  return useContext(PwaContext);
}

export default function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Register service worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch((err) => console.error('Service worker registration failed:', err));
    }

    // Detect standalone installed mode (iOS & Android/Desktop)
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
    setIsStandalone(standalone);

    // Detect iOS Safari (iPhone / iPad)
    const ua = window.navigator.userAgent;
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowIosGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIos && !isStandalone) {
      setShowIosGuide(true);
    }
  }, [deferredPrompt, isIos, isStandalone]);

  const canInstall = !isStandalone && (Boolean(deferredPrompt) || isIos);

  return (
    <PwaContext.Provider value={{ canInstall, isStandalone, isIos, promptInstall }}>
      {children}

      {/* iOS Safari Add to Home Screen Guide Modal */}
      {showIosGuide && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-4"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="bg-[#14141e] border border-white/[0.12] rounded-3xl shadow-2xl w-full max-w-sm p-6 space-y-5 animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
                  <Smartphone size={19} className="text-amber-400" />
                </div>
                <div>
                  <h2 className="font-display text-2xl text-zinc-50 leading-none">
                    Install PeerRank
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Add to your iPhone Home Screen</p>
                </div>
              </div>
              <button
                onClick={() => setShowIosGuide(false)}
                className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
                aria-label="Close install instructions"
              >
                <X size={18} />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-zinc-300">
              <li className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <span className="w-7 h-7 rounded-full bg-amber-500/15 text-amber-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex-1">
                  Tap the <strong className="text-zinc-100">Share</strong> icon{' '}
                  <Share size={14} className="inline text-sky-400 -mt-0.5" /> in Safari&apos;s
                  bottom bar
                </span>
              </li>
              <li className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <span className="w-7 h-7 rounded-full bg-amber-500/15 text-amber-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="flex-1">
                  Scroll and tap <strong className="text-zinc-100">Add to Home Screen</strong>{' '}
                  <PlusSquare size={14} className="inline text-amber-400 -mt-0.5" />
                </span>
              </li>
            </ol>

            <button
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </PwaContext.Provider>
  );
}
