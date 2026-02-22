'use client';

// EchoEnglish - PWA Install Prompt

import React, { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Share, Plus } from 'lucide-react';
import { GlassCard } from './GlassCard';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Check if running as standalone PWA
function getStandaloneSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches 
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function getServerSnapshot(): boolean {
  return false;
}

// Check if iOS device
function isIOSDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

// Deferred prompt store
let deferredPromptStore: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function getDeferredPrompt(): BeforeInstallPromptEvent | null {
  return deferredPromptStore;
}

function setDeferredPrompt(prompt: BeforeInstallPromptEvent | null): void {
  deferredPromptStore = prompt;
  promptListeners.forEach(listener => listener());
}

function subscribeToPrompt(callback: () => void): () => void {
  promptListeners.add(callback);
  return () => promptListeners.delete(callback);
}

export function InstallPrompt() {
  const isStandalone = useSyncExternalStore(
    () => () => {}, // No subscription needed for standalone check
    getStandaloneSnapshot,
    getServerSnapshot
  );
  
  const deferredPrompt = useSyncExternalStore(
    subscribeToPrompt,
    getDeferredPrompt,
    getServerSnapshot as () => BeforeInstallPromptEvent | null
  );
  
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS] = useState(isIOSDevice);

  // Listen for beforeinstallprompt event
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Show prompt after 2nd visit
  useEffect(() => {
    if (isStandalone) return;
    if (!deferredPrompt && !isIOS) return;

    const checkVisitCount = () => {
      try {
        const visitCount = parseInt(localStorage.getItem('echoEnglish_visits') || '0');
        const dismissed = localStorage.getItem('echoEnglish_install_dismissed');
        
        if (visitCount >= 2 && !dismissed) {
          setTimeout(() => setShowPrompt(true), 2000);
        }
        
        localStorage.setItem('echoEnglish_visits', String(visitCount + 1));
      } catch {
        // Ignore storage errors
      }
    };

    checkVisitCount();
  }, [deferredPrompt, isIOS, isStandalone]);

  const handleInstall = useCallback(async () => {
    if (isIOS) {
      return;
    }

    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      
      setDeferredPrompt(null);
    } catch (error) {
      console.error('Install prompt error:', error);
    }
  }, [deferredPrompt, isIOS]);

  const handleDismiss = useCallback(() => {
    setShowPrompt(false);
    try {
      localStorage.setItem('echoEnglish_install_dismissed', 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Don't show if already installed
  if (isStandalone) return null;

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="fixed bottom-20 left-4 right-4 z-50"
        >
          <GlassCard padding="md" className="border-primary/20">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Download className="w-6 h-6 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-white font-fa">نصب اپلیکیشن</h3>
                <p className="text-sm text-white/60 font-fa mt-1">
                  {isIOS 
                    ? 'از طریق Safari، Share → Add to Home Screen'
                    : 'برای دسترسی سریع‌تر، اپ را نصب کنید'
                  }
                </p>
              </div>

              <button
                onClick={handleDismiss}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Dismiss"
              >
                <X className="w-5 h-5 text-white/50" />
              </button>
            </div>

            {!isIOS && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleInstall}
                className="w-full mt-4 py-3 rounded-xl bg-primary text-primary-foreground font-medium font-fa flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" />
                نصب
              </motion.button>
            )}

            {isIOS && (
              <div className="flex gap-2 mt-4">
                <div className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] text-white/70 font-fa text-sm">
                  <Share className="w-4 h-4" />
                  Share
                </div>
                <div className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] text-white/70 font-fa text-sm">
                  <Plus className="w-4 h-4" />
                  Add to Home
                </div>
              </div>
            )}
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
