'use client';

import React, { useEffect, useState, useMemo, useRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import type { ScoringResult } from '@/types';
import { getScoreColor, getScoreBgColor } from '@/services/pronunciationService';

interface ScoreDisplayProps {
  result: ScoringResult;
  originalText: string;
  onRetry: () => void;
  onNext: () => void;
  isLastLine: boolean;
}

// Animated circular progress
function CircularProgress({ 
  score, 
  size = 120, 
  strokeWidth = 8 
}: { 
  score: number; 
  size?: number; 
  strokeWidth?: number;
}) {
  const [displayScore, setDisplayScore] = useState(0);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (displayScore / 100) * circumference;

  useEffect(() => {
    // Animate count up
    const duration = 1000;
    const startTime = Date.now();
    let animationId: number;
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(score * eased));
      
      if (progress < 1) {
        animationId = requestAnimationFrame(animate);
      }
    };
    
    animationId = requestAnimationFrame(animate);
    
    return () => cancelAnimationFrame(animationId);
  }, [score]);

  const getMessage = () => {
    if (score >= 85) return { text: 'عالی! 🎉', color: 'text-green-400' };
    if (score >= 60) return { text: 'خوب! 👍', color: 'text-yellow-400' };
    return { text: 'تلاش بیشتر 💪', color: 'text-red-400' };
  };

  const message = getMessage();

  // Get glow color based on score
  const getGlowColor = () => {
    if (score >= 85) return 'rgba(34, 197, 94, 0.5)';
    if (score >= 60) return 'rgba(234, 179, 8, 0.5)';
    return 'rgba(239, 68, 68, 0.5)';
  };

  return (
    <div className="relative flex flex-col items-center">
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={score >= 85 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            strokeDasharray: circumference,
            filter: `drop-shadow(0 0 10px ${getGlowColor()})`,
          }}
        />
      </svg>
      
      {/* Score text in center */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${getScoreColor(score)}`}>
          {displayScore}
        </span>
        <span className={`text-sm font-fa mt-1 ${message.color}`}>
          {message.text}
        </span>
      </div>
    </div>
  );
}

// Word breakdown display
function WordBreakdown({ 
  originalText, 
  result 
}: { 
  originalText: string; 
  result: ScoringResult;
}) {
  const words = useMemo(() => {
    const wordList = originalText.split(/\s+/);
    const matchedSet = new Set(result.matchedWords.map(w => w.toLowerCase()));
    const missedSet = new Set(result.missedWords.map(w => w.toLowerCase()));
    
    return wordList.map(word => {
      const cleanWord = word.replace(/[.,!?;:'"()]/g, '').toLowerCase();
      const isMatched = matchedSet.has(cleanWord);
      const isMissed = missedSet.has(cleanWord);
      
      return {
        text: word,
        status: isMatched ? 'matched' as const : isMissed ? 'missed' as const : 'normal' as const,
      };
    });
  }, [originalText, result]);

  return (
    <div className="mt-4">
      <p className="text-xs text-white/40 mb-2 font-fa">تحلیل کلمات:</p>
      <div className="flex flex-wrap gap-1.5">
        {words.map((word, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
            className={`px-2 py-1 rounded-lg text-sm ${
              word.status === 'matched'
                ? 'bg-green-500/20 text-green-400'
                : word.status === 'missed'
                ? 'bg-red-500/20 text-red-400 line-through'
                : 'bg-white/[0.05] text-white/70'
            }`}
          >
            {word.text}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

// Separate countdown component that manages its own state via key remount
function AutoAdvanceCountdown({
  onNext
}: {
  onNext: () => void;
}) {
  const [countdown, setCountdown] = useState(3);
  const calledNextRef = useRef(false);

  // Countdown interval
  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Call onNext when countdown reaches 0 (using ref to avoid double-calls)
  useEffect(() => {
    if (countdown <= 0 && !calledNextRef.current) {
      calledNextRef.current = true;
      onNext();
    }
  }, [countdown, onNext]);

  if (countdown <= 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="mt-4 text-sm text-white/50 font-fa"
    >
      ادامه خودکار در {countdown} ثانیه...
    </motion.div>
  );
}

export function ScoreDisplay({ 
  result, 
  originalText, 
  onRetry, 
  onNext, 
  isLastLine 
}: ScoreDisplayProps) {
  const [cancelled, setCancelled] = useState(false);
  const shouldAutoAdvance = result.overallScore >= 85 && !cancelled;
  const countdownKey = useId(); // Unique key for each mount

  const handleRetry = () => {
    setCancelled(true);
    onRetry();
  };

  const handleNext = () => {
    setCancelled(true);
    onNext();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="p-6 text-center"
    >
      {/* Score Circle */}
      <CircularProgress score={result.overallScore} />

      {/* Word Breakdown */}
      <WordBreakdown originalText={originalText} result={result} />

      {/* Transcript */}
      {result.transcript && (
        <div className="mt-4 p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
          <p className="text-xs text-white/40 mb-1 font-fa">تلفظ شما:</p>
          <p className="text-white/60 text-sm italic">"{result.transcript}"</p>
        </div>
      )}

      {/* Extra Words */}
      {result.extraWords.length > 0 && (
        <div className="mt-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
          <p className="text-xs text-yellow-400/70 mb-1 font-fa">کلمات اضافی:</p>
          <p className="text-yellow-400/90 text-sm">
            {result.extraWords.join(', ')}
          </p>
        </div>
      )}

      {/* Auto-advance countdown */}
      <AnimatePresence>
        {shouldAutoAdvance && (
          <AutoAdvanceCountdown 
            key={countdownKey}
            onNext={onNext} 
          />
        )}
      </AnimatePresence>

      {/* Action Buttons */}
      <div className="mt-6 flex gap-3">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleRetry}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] text-white/70 border border-white/[0.08] hover:bg-white/[0.08] transition-colors font-fa"
        >
          <RefreshCw className="w-4 h-4" />
          تلاش مجدد
        </motion.button>
        
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleNext}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 transition-colors font-fa"
        >
          {isLastLine ? 'اتمام' : 'بعدی'}
          <ArrowLeft className="w-4 h-4" />
        </motion.button>
      </div>
    </motion.div>
  );
}
