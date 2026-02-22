'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Settings, BookOpen, Mic, Users, MessageCircle, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';

interface BottomNavProps {
  onItemClick?: (phase: string) => void;
}

const navItems = [
  { id: 'setup', icon: Plus, label: 'جدید', labelEn: 'New' },
  { id: 'practice', icon: BookOpen, label: 'تمرین', labelEn: 'Practice' },
  { id: 'shadowing', icon: Mic, label: 'شدوینگ', labelEn: 'Shadowing' },
  { id: 'roleplay', icon: Users, label: 'نقش‌آفرینی', labelEn: 'Role Play' },
  { id: 'conversation', icon: MessageCircle, label: 'مکالمه', labelEn: 'Chat' },
];

export function BottomNav({ onItemClick }: BottomNavProps) {
  const { state, dispatch } = useApp();
  const { phase, dialogue } = state;

  // Always show bottom nav
  const hasDialogue = dialogue.length > 0;

  const handleItemClick = (itemId: string) => {
    // Setup/New - always accessible
    if (itemId === 'setup') {
      dispatch({ type: 'SET_PHASE', payload: 'setup' });
      return;
    }
    
    // Other phases require dialogue
    if (!hasDialogue) return;
    
    // Allow free navigation to any phase once dialogue exists
    dispatch({ type: 'SET_PHASE', payload: itemId as never });
  };

  // Check if a phase is accessible
  const isPhaseAccessible = (itemId: string) => {
    // Setup is always accessible
    if (itemId === 'setup') return true;
    
    // Other phases need dialogue
    return hasDialogue;
  };

  return (
    <motion.nav
      className="fixed bottom-0 left-0 right-0 z-40"
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="mx-4 mb-2">
        <div
          className="
            flex items-center justify-around
            h-[68px] px-2
            bg-white/[0.03] backdrop-blur-xl
            border border-white/[0.08]
            rounded-[20px]
            shadow-[0_-4px_20px_rgba(0,0,0,0.2)]
          "
        >
          {navItems.map((item) => {
            const isActive = phase === item.id;
            const isAccessible = isPhaseAccessible(item.id);
            const Icon = item.icon;

            return (
              <motion.button
                key={item.id}
                onClick={() => isAccessible && handleItemClick(item.id)}
                className={`
                  relative flex flex-col items-center justify-center
                  w-14 h-14 rounded-xl
                  transition-colors duration-200
                  ${!isAccessible ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
                `}
                whileHover={isAccessible ? { scale: 1.05 } : undefined}
                whileTap={isAccessible ? { scale: 0.95 } : undefined}
                aria-label={item.labelEn}
                aria-disabled={!isAccessible}
              >
                {/* Active indicator */}
                {isActive && (
                  <motion.div
                    className="absolute -top-1 w-8 h-1 bg-[#6C8EFF] rounded-full"
                    layoutId="activeIndicator"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}

                <Icon
                  className={`w-5 h-5 mb-1 ${
                    isActive ? 'text-[#6C8EFF]' : isAccessible ? 'text-white/70' : 'text-white/30'
                  }`}
                />
                <span
                  className={`text-[10px] font-fa ${
                    isActive ? 'text-[#6C8EFF]' : isAccessible ? 'text-white/70' : 'text-white/30'
                  }`}
                >
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Safe area spacer for home indicator */}
      <div className="h-safe-bottom" />
    </motion.nav>
  );
}
