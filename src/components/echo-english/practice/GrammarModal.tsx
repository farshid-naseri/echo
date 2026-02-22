'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lightbulb } from 'lucide-react';
import { Modal } from '../shared/Modal';

interface GrammarModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipEn: string;
  tipFa: string;
}

export function GrammarModal({ isOpen, onClose, tipEn, tipFa }: GrammarModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="p-6"
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
            <Lightbulb className="w-5 h-5 text-yellow-400" />
          </div>
          <h2 className="text-lg font-bold text-white font-fa">نکته گرامری</h2>
        </div>

        {/* English Tip */}
        <div className="mb-4">
          <p className="text-white/90 leading-relaxed">{tipEn}</p>
        </div>

        {/* Farsi Tip */}
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]" dir="rtl">
          <p className="text-white/70 font-fa text-sm leading-relaxed">{tipFa}</p>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="mt-6 w-full py-3 rounded-xl bg-white/[0.05] text-white/70 font-fa hover:bg-white/[0.08] transition-colors"
        >
          بستن
        </button>
      </motion.div>
    </Modal>
  );
}
