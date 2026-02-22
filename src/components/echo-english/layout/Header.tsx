'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Settings, BookOpen, Mic, Users, MessageCircle, BarChart3, Settings as SettingsIcon } from 'lucide-react';
import { useApp } from '@/context/AppContext';

interface HeaderProps {
  onSettingsClick?: () => void;
}

const phaseConfig: Record<string, { title: string; titleFa: string; icon: React.ElementType }> = {
  setup: { title: 'Setup', titleFa: 'تنظیمات', icon: SettingsIcon },
  practice: { title: 'Practice', titleFa: 'تمرین', icon: BookOpen },
  shadowing: { title: 'Shadowing', titleFa: 'شدوینگ', icon: Mic },
  roleplay: { title: 'Role Play', titleFa: 'نقش‌آفرینی', icon: Users },
  conversation: { title: 'Conversation', titleFa: 'مکالمه', icon: MessageCircle },
  summary: { title: 'Summary', titleFa: 'خلاصه', icon: BarChart3 },
  onboarding: { title: 'Welcome', titleFa: 'خوش آمدید', icon: BookOpen },
};

export function Header({ onSettingsClick }: HeaderProps) {
  const { state, dispatch, goBack, canGoBack } = useApp();
  const { phase, dialogue } = state;

  const config = phaseConfig[phase] || phaseConfig.setup;
  const Icon = config.icon;
  const showBack = canGoBack() && phase !== 'summary';

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-40"
      initial={{ y: -60 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="mx-4 mt-2">
        <div
          className="
            flex items-center justify-between
            h-14 px-4
            bg-white/[0.03] backdrop-blur-xl
            border border-white/[0.08]
            rounded-[16px]
            shadow-[0_4px_20px_rgba(0,0,0,0.2)]
          "
        >
          {/* Left: Back Button */}
          <div className="w-10">
            {showBack && (
              <motion.button
                onClick={goBack}
                className="
                  flex items-center justify-center
                  w-10 h-10 rounded-full
                  bg-white/[0.05] border border-white/[0.08]
                  text-white/70 hover:text-white hover:bg-white/[0.1]
                  transition-colors
                "
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <ArrowLeft className="w-5 h-5" />
              </motion.button>
            )}
          </div>

          {/* Center: Title */}
          <div className="flex items-center gap-2">
            <Icon className="w-5 h-5 text-[#6C8EFF]" />
            <span className="text-base font-medium text-white font-fa">
              {config.titleFa}
            </span>
          </div>

          {/* Right: Settings */}
          <div className="w-10">
            {onSettingsClick && dialogue.length > 0 && (
              <motion.button
                onClick={onSettingsClick}
                className="
                  flex items-center justify-center
                  w-10 h-10 rounded-full
                  bg-white/[0.05] border border-white/[0.08]
                  text-white/70 hover:text-white hover:bg-white/[0.1]
                  transition-colors
                "
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Settings className="w-5 h-5" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Safe area spacer for notch devices */}
      <div className="h-safe-top" />
    </motion.header>
  );
}
