'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { SettingsPanel } from '@/components/echo-english/settings';

interface MainLayoutProps {
  children: React.ReactNode;
  showHeader?: boolean;
  showBottomNav?: boolean;
  showBackground?: boolean;
}

// Floating gradient orbs for background decoration
function BackgroundOrbs() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Primary orb */}
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(108,142,255,0.3) 0%, transparent 70%)',
          top: '-10%',
          right: '-20%',
          filter: 'blur(60px)',
        }}
        animate={{
          x: [0, 30, 0],
          y: [0, 20, 0],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Secondary orb */}
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full opacity-15"
        style={{
          background: 'radial-gradient(circle, rgba(167,139,250,0.3) 0%, transparent 70%)',
          bottom: '10%',
          left: '-15%',
          filter: 'blur(60px)',
        }}
        animate={{
          x: [0, -20, 0],
          y: [0, 30, 0],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Accent orb */}
      <motion.div
        className="absolute w-[300px] h-[300px] rounded-full opacity-10"
        style={{
          background: 'radial-gradient(circle, rgba(103,232,249,0.3) 0%, transparent 70%)',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          filter: 'blur(60px)',
        }}
        animate={{
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  );
}

export function MainLayout({
  children,
  showHeader = true,
  showBottomNav = true,
  showBackground = true,
}: MainLayoutProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B0F14]">
      {/* Background */}
      {showBackground && <BackgroundOrbs />}

      {/* Radial gradient overlay */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(11,15,20,0) 0%, #0B0F14 70%)',
        }}
      />

      {/* Header */}
      {showHeader && (
        <Header onSettingsClick={() => setSettingsOpen(true)} />
      )}

      {/* Main Content */}
      <main
        className={`
          relative z-10
          ${showHeader ? 'pt-[76px]' : ''}
          ${showBottomNav ? 'pb-[92px]' : ''}
          min-h-screen
        `}
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {children}
        </motion.div>
      </main>

      {/* Bottom Navigation */}
      {showBottomNav && <BottomNav />}

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
