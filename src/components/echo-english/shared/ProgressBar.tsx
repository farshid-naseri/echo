'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number;
  color?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

const sizeStyles = {
  sm: 'h-1',
  md: 'h-2',
  lg: 'h-3',
};

export function ProgressBar({
  value,
  color,
  showLabel = false,
  size = 'md',
  animated = true,
  className = '',
}: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  const getGradientColor = () => {
    if (color) return color;
    if (clampedValue >= 80) return 'from-green-400 to-emerald-500';
    if (clampedValue >= 60) return 'from-blue-400 to-cyan-500';
    if (clampedValue >= 40) return 'from-yellow-400 to-orange-500';
    return 'from-red-400 to-red-500';
  };

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between mb-1">
          <span className="text-xs text-white/60 font-fa">پیشرفت</span>
          <span className="text-xs text-white/80 font-medium">{clampedValue}%</span>
        </div>
      )}
      <div
        className={`
          relative w-full overflow-hidden
          bg-white/[0.05] rounded-full
          ${sizeStyles[size]}
        `}
      >
        <motion.div
          className={`
            h-full rounded-full
            bg-gradient-to-r ${getGradientColor()}
          `}
          initial={{ width: 0 }}
          animate={{ width: `${clampedValue}%` }}
          transition={{
            duration: animated ? 0.5 : 0,
            ease: 'easeOut',
          }}
        />
        {/* Shimmer effect */}
        {animated && clampedValue > 0 && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{
              x: ['-100%', '100%'],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ width: `${clampedValue}%` }}
          />
        )}
      </div>
    </div>
  );
}
