'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface LoadingSkeletonProps {
  lines?: number;
  height?: string | number;
  width?: string | number;
  circle?: boolean;
  className?: string;
}

export function LoadingSkeleton({
  lines = 3,
  height = '1rem',
  width,
  circle = false,
  className = '',
}: LoadingSkeletonProps) {
  const heightStyle = typeof height === 'number' ? `${height}px` : height;
  const widthStyle = width ? (typeof width === 'number' ? `${width}px` : width) : '100%';

  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <motion.div
          key={i}
          className={`
            relative overflow-hidden
            bg-white/[0.05]
            ${circle ? 'rounded-full' : 'rounded-lg'}
          `}
          style={{
            height: circle ? heightStyle : heightStyle,
            width: circle ? heightStyle : i === lines - 1 ? '70%' : widthStyle,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.1 }}
        >
          {/* Shimmer effect */}
          <motion.div
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
            animate={{
              translateX: ['-100%', '100%'],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'linear',
              delay: i * 0.1,
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}

export function SkeletonLine({
  height = '1rem',
  width = '100%',
  circle = false,
}: {
  height?: string | number;
  width?: string | number;
  circle?: boolean;
}) {
  const heightStyle = typeof height === 'number' ? `${height}px` : height;
  const widthStyle = typeof width === 'number' ? `${width}px` : width;

  return (
    <motion.div
      className={`
        relative overflow-hidden
        bg-white/[0.05]
        ${circle ? 'rounded-full' : 'rounded-lg'}
      `}
      style={{
        height: circle ? heightStyle : heightStyle,
        width: circle ? heightStyle : widthStyle,
      }}
    >
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
        animate={{
          translateX: ['-100%', '100%'],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'linear',
        }}
      />
    </motion.div>
  );
}

// Phase loading skeleton for lazy-loaded components
export function PhaseLoadingSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`min-h-screen p-4 ${className}`}>
      <div className="max-w-md mx-auto space-y-4">
        {/* Header skeleton */}
        <div className="flex items-center justify-between mb-6">
          <SkeletonLine height={24} width={120} />
          <SkeletonLine height={40} width={40} circle />
        </div>
        
        {/* Content skeleton */}
        <div className="space-y-4">
          <div className="bg-white/[0.03] rounded-[20px] p-4 border border-white/[0.08]">
            <LoadingSkeleton lines={4} height={16} />
          </div>
          
          <div className="bg-white/[0.03] rounded-[20px] p-4 border border-white/[0.08]">
            <LoadingSkeleton lines={3} height={16} />
          </div>
        </div>
        
        {/* Button skeleton */}
        <div className="pt-4">
          <SkeletonLine height={48} />
        </div>
      </div>
    </div>
  );
}

// Dialogue loading skeleton
export function DialogueLoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
        >
          <div
            className={`
              bg-white/[0.03] rounded-2xl p-4 border border-white/[0.08]
              ${i % 2 === 0 ? 'rounded-tl-sm' : 'rounded-tr-sm'}
            `}
            style={{ width: `${60 + Math.random() * 30}%` }}
          >
            <SkeletonLine height={14} width="100%" />
            <SkeletonLine height={12} width="60%" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// Audio loading skeleton
export function AudioLoadingSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3 bg-white/[0.03] rounded-xl border border-white/[0.08]">
      <SkeletonLine height={40} width={40} circle />
      <div className="flex-1">
        <SkeletonLine height={8} width="100%" />
      </div>
      <SkeletonLine height={24} width={40} />
    </div>
  );
}

// Score loading skeleton
export function ScoreLoadingSkeleton() {
  return (
    <div className="text-center p-6">
      <SkeletonLine height={100} width={100} circle className="mx-auto" />
      <div className="mt-4 space-y-2">
        <SkeletonLine height={16} width={200} className="mx-auto" />
        <SkeletonLine height={12} width={150} className="mx-auto" />
      </div>
    </div>
  );
}
