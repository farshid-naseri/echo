'use client';

// EchoEnglish - Offline Banner

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const { isOnline } = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-50 bg-yellow-500/90 backdrop-blur-sm py-2 px-4"
        >
          <div className="max-w-md mx-auto flex items-center justify-center gap-2 text-yellow-950 font-fa text-sm">
            <WifiOff className="w-4 h-4" />
            <span>آفلاین - برخی امکانات محدود است</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
