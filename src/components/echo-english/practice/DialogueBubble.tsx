'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Loader2, Lightbulb, User } from 'lucide-react';
import type { DialogueLine } from '@/types';
import { Waveform } from '../shared/Waveform';

interface DialogueBubbleProps {
  line: DialogueLine;
  index: number;
  isActive: boolean;
  isBlurred: boolean;
  showTranslation: boolean;
  onPlay: () => void;
  onStop: () => void;
  audioReady: boolean;
  audioPlaying: boolean;
  onGrammarTip: () => void;
  onWordLongPress: (word: string) => void;
  onBlurToggle: () => void;
}

export function DialogueBubble({
  line,
  index,
  isActive,
  isBlurred,
  showTranslation,
  onPlay,
  onStop,
  audioReady,
  audioPlaying,
  onGrammarTip,
  onWordLongPress,
  onBlurToggle,
}: DialogueBubbleProps) {
  const isSpeakerA = line.speaker === 'A';
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [localBlurred, setLocalBlurred] = useState(isBlurred);
  const bubbleRef = useRef<HTMLDivElement>(null);

  // Update local blur when global blur changes
  useEffect(() => {
    setLocalBlurred(isBlurred);
  }, [isBlurred]);

  // Scroll into view when active
  useEffect(() => {
    if (isActive && bubbleRef.current) {
      bubbleRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [isActive]);

  // Handle long press for dictionary
  const handleMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const target = e.target as HTMLElement;
    const word = target.getAttribute('data-word');
    
    if (!word) return;
    
    longPressTimerRef.current = setTimeout(() => {
      onWordLongPress(word);
    }, 500);
  }, [onWordLongPress]);

  const handleMouseUp = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // Handle play/pause toggle
  const handlePlayPause = () => {
    if (audioPlaying) {
      onStop();
    } else {
      onPlay();
    }
  };

  // Handle blur toggle
  const handleBlurToggle = () => {
    setLocalBlurred(prev => !prev);
    onBlurToggle();
  };

  // Render English text with word spans for dictionary
  const renderEnglishText = (text: string) => {
    const words = text.split(/\s+/);
    
    return words.map((word, idx) => {
      // Remove punctuation for the word attribute
      const cleanWord = word.replace(/[.,!?;:'"()]/g, '');
      
      return (
        <span
          key={idx}
          data-word={cleanWord}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          className="cursor-pointer hover:text-primary transition-colors select-text"
        >
          {word}
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  return (
    <motion.div
      ref={bubbleRef}
      initial={{ opacity: 0, x: isSpeakerA ? -20 : 20, y: 20 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.3 }}
      className={`flex ${isSpeakerA ? 'justify-start' : 'justify-end'} mb-3`}
    >
      <div
        className={`max-w-[85%] relative ${
          isSpeakerA
            ? 'bg-[#6C8EFF]/10 border-[#6C8EFF]/20'
            : 'bg-[#A78BFA]/10 border-[#A78BFA]/20'
        } border rounded-2xl p-4 backdrop-blur-sm`}
      >
        {/* Speaker Badge */}
        <div
          className={`absolute -top-2 ${isSpeakerA ? 'left-3' : 'right-3'} flex items-center gap-1 px-2 py-0.5 rounded-full ${
            isSpeakerA ? 'bg-[#6C8EFF]/30' : 'bg-[#A78BFA]/30'
          }`}
        >
          <User className={`w-3 h-3 ${isSpeakerA ? 'text-[#6C8EFF]' : 'text-[#A78BFA]'}`} />
          <span className={`text-xs font-medium ${isSpeakerA ? 'text-[#6C8EFF]' : 'text-[#A78BFA]'}`}>
            {line.speaker}
          </span>
        </div>

        {/* English Text */}
        <div
          className={`mt-2 text-white/90 leading-relaxed select-none cursor-pointer ${
            localBlurred ? 'blur-sm' : ''
          } transition-filter duration-300`}
          onClick={handleBlurToggle}
        >
          {renderEnglishText(line.text_en)}
        </div>

        {/* Farsi Translation */}
        <motion.div
          initial={false}
          animate={{
            height: showTranslation ? 'auto' : 0,
            opacity: showTranslation ? 1 : 0,
          }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <p
            className="text-white/50 text-sm mt-2 font-fa leading-relaxed"
            dir="rtl"
          >
            {line.text_fa}
          </p>
        </motion.div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/[0.05]">
          {/* Grammar Tip Button */}
          <button
            onClick={onGrammarTip}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-yellow-500/10 text-yellow-400/70 hover:bg-yellow-500/20 hover:text-yellow-400 transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span className="text-xs">گرامر</span>
          </button>

          {/* Audio Button */}
          <button
            onClick={handlePlayPause}
            disabled={!audioReady}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
              audioReady
                ? 'bg-white/[0.08] hover:bg-white/[0.12]'
                : 'bg-white/[0.03] cursor-wait'
            }`}
          >
            {!audioReady ? (
              <Loader2 className="w-4 h-4 text-white/40 animate-spin" />
            ) : audioPlaying ? (
              <>
                <Pause className="w-4 h-4 text-primary" />
                <Waveform isActive color="#6C8EFF" />
              </>
            ) : (
              <Play className="w-4 h-4 text-white/70" />
            )}
          </button>
        </div>

        {/* Active Indicator */}
        {isActive && (
          <motion.div
            layoutId="activeIndicator"
            className={`absolute inset-0 rounded-2xl border-2 ${
              isSpeakerA ? 'border-[#6C8EFF]/50' : 'border-[#A78BFA]/50'
            }`}
            initial={false}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        )}
      </div>
    </motion.div>
  );
}
