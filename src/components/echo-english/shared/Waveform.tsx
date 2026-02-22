'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface WaveformProps {
  isActive: boolean;
  color?: string;
  barCount?: number;
  className?: string;
}

export function Waveform({
  isActive,
  color = '#6C8EFF',
  barCount = 5,
  className = '',
}: WaveformProps) {
  return (
    <div className={`flex items-center justify-center gap-1 h-8 ${className}`}>
      {Array.from({ length: barCount }).map((_, i) => (
        <motion.div
          key={i}
          className="w-1 rounded-full"
          style={{ backgroundColor: color }}
          animate={
            isActive
              ? {
                  height: ['20%', '100%', '20%'],
                }
              : { height: '20%' }
          }
          transition={{
            duration: 0.5 + Math.random() * 0.3,
            repeat: isActive ? Infinity : 0,
            ease: 'easeInOut',
            delay: i * 0.1,
          }}
        />
      ))}
    </div>
  );
}

export function AudioVisualizer({
  isPlaying,
  isRecording,
  className = '',
}: {
  isPlaying: boolean;
  isRecording?: boolean;
  className?: string;
}) {
  const color = isRecording ? '#EF4444' : '#6C8EFF';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Waveform isActive={isPlaying || isRecording || false} color={color} />
    </div>
  );
}
