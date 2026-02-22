'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { BookOpen, Mic, Users, MessageCircle, Sparkles, ArrowLeft, Check } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { GlassCard } from '../shared/GlassCard';
import { Button } from '../shared/Button';

const slides = [
  {
    id: 1,
    title: 'به EchoEnglish خوش آمدید',
    subtitle: 'یادگیری انگلیسی با هوش مصنوعی',
    icon: Sparkles,
    content: 'logo',
  },
  {
    id: 2,
    title: 'چطور کار می‌کنه؟',
    subtitle: '',
    features: [
      { icon: BookOpen, label: 'تمرین مکالمه', labelEn: 'Practice' },
      { icon: Mic, label: 'تکرار و تلفظ', labelEn: 'Pronunciation' },
      { icon: Users, label: 'نقش‌آفرینی', labelEn: 'Role Play' },
      { icon: MessageCircle, label: 'مکالمه با AI', labelEn: 'AI Chat' },
    ],
  },
  {
    id: 3,
    title: 'آماده‌اید؟',
    subtitle: 'همه چیز آماده است. شروع کنید!',
    cta: 'شروع کنید',
  },
];

const variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
  }),
};

export function OnboardingScreen() {
  const { dispatch } = useApp();
  const [[page, direction], setPage] = useState([0, 0]);

  const paginate = (newDirection: number) => {
    const newPage = page + newDirection;
    if (newPage >= 0 && newPage < slides.length) {
      setPage([newPage, newDirection]);
    }
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -50) {
      paginate(1);
    } else if (info.offset.x > 50) {
      paginate(-1);
    }
  };

  const handleStart = () => {
    dispatch({ type: 'COMPLETE_ONBOARDING' });
  };

  const handleSkip = () => {
    dispatch({ type: 'COMPLETE_ONBOARDING' });
  };

  const currentSlide = slides[page];
  const isLastSlide = page === slides.length - 1;

  return (
    <div className="min-h-screen bg-[#0B0F14] flex flex-col items-center justify-center p-4 overflow-hidden">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(108,142,255,0.4) 0%, transparent 70%)',
            top: '20%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            filter: 'blur(60px)',
          }}
          animate={{
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-sm">
        <AnimatePresence custom={direction} mode="wait">
          <motion.div
            key={page}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="cursor-grab active:cursor-grabbing"
          >
            <GlassCard padding="lg" glow className="text-center">
              {/* Slide 1: Logo */}
              {currentSlide.content === 'logo' && (
                <motion.div
                  className="mb-6"
                  animate={{
                    y: [0, -10, 0],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-[#6C8EFF] to-[#A78BFA] flex items-center justify-center shadow-[0_8px_32px_rgba(108,142,255,0.3)]">
                    <currentSlide.icon className="w-12 h-12 text-white" />
                  </div>
                </motion.div>
              )}

              {/* Slide 2: Features */}
              {currentSlide.features && (
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {currentSlide.features.map((feature, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/[0.03]"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#6C8EFF]/20 flex items-center justify-center">
                        <feature.icon className="w-5 h-5 text-[#6C8EFF]" />
                      </div>
                      <span className="text-xs text-white/70 font-fa">{feature.label}</span>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Title & Subtitle */}
              <h1 className="text-2xl font-bold text-white mb-2 font-fa">
                {currentSlide.title}
              </h1>
              {currentSlide.subtitle && (
                <p className="text-white/50 font-fa mb-6">{currentSlide.subtitle}</p>
              )}

              {/* CTA Button (Last slide) */}
              {isLastSlide && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={handleStart}
                    icon={<Check className="w-5 h-5" />}
                  >
                    {currentSlide.cta}
                  </Button>
                </motion.div>
              )}
            </GlassCard>
          </motion.div>
        </AnimatePresence>

        {/* Dot Indicators */}
        <div className="flex items-center justify-center gap-2 mt-6">
          {slides.map((_, index) => (
            <motion.button
              key={index}
              onClick={() => setPage([index, index > page ? 1 : -1])}
              className={`
                w-2 h-2 rounded-full transition-colors
                ${index === page ? 'bg-[#6C8EFF] w-6' : 'bg-white/20'}
              `}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
            />
          ))}
        </div>

        {/* Skip Button */}
        {!isLastSlide && (
          <motion.button
            onClick={handleSkip}
            className="w-full mt-4 py-2 text-white/40 hover:text-white/60 font-fa text-sm transition-colors"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            رد شدن
          </motion.button>
        )}
      </div>

      {/* Navigation arrows */}
      {page > 0 && (
        <motion.button
          onClick={() => paginate(-1)}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/[0.05] border border-white/[0.08] text-white/50 hover:text-white hover:bg-white/[0.1] transition-colors"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>
      )}
    </div>
  );
}
