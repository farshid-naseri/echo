'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  blur?: number;
  glow?: boolean;
  onClick?: () => void;
  as?: keyof JSX.IntrinsicElements;
}

const paddingStyles = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function GlassCard({
  children,
  className = '',
  padding = 'md',
  blur = 20,
  glow = false,
  onClick,
  as: Component = 'div',
}: GlassCardProps) {
  const baseStyles = `
    relative overflow-hidden
    bg-white/[0.03] 
    border border-white/[0.08]
    rounded-[20px]
    shadow-[0_8px_32px_rgba(0,0,0,0.3)]
    ${paddingStyles[padding]}
    ${onClick ? 'cursor-pointer' : ''}
  `;

  const glowStyles = glow
    ? 'before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/[0.05] before:to-transparent before:opacity-50 before:pointer-events-none'
    : '';

  return (
    <motion.div
      className={`${baseStyles} ${glowStyles} ${className}`}
      style={{
        backdropFilter: `blur(${blur}px)`,
        WebkitBackdropFilter: `blur(${blur}px)`,
      }}
      onClick={onClick}
      whileHover={onClick ? { borderColor: 'rgba(255,255,255,0.15)' } : undefined}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
