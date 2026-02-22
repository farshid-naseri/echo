'use client';

// EchoEnglish - Summary Phase Component

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, Flame, Clock, TrendingUp, Target, 
  RotateCcw, Home, History, ChevronDown, ChevronUp,
  Sparkles, Award, BookOpen, AlertTriangle
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useProgress } from '@/hooks/useProgress';
import { GlassCard } from '@/components/echo-english/shared/GlassCard';
import { Badge } from '@/components/echo-english/shared/Badge';
import { PRESET_TOPICS, CEFR_LEVELS } from '@/utils/constants';
import type { SessionRecord } from '@/types';

// Animated checkmark with celebration
function AnimatedCheckmark() {
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ 
        type: 'spring', 
        stiffness: 200, 
        damping: 15,
        delay: 0.2 
      }}
      className="relative"
    >
      <motion.div
        className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center"
        animate={{ 
          boxShadow: [
            '0 0 0 0 rgba(34, 197, 94, 0.4)',
            '0 0 0 20px rgba(34, 197, 94, 0)',
          ]
        }}
        transition={{ 
          duration: 1,
          repeat: 2,
          repeatDelay: 0.5
        }}
      >
        <CheckCircle2 className="w-12 h-12 text-green-400" />
      </motion.div>
      
      {/* Confetti particles */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full"
          style={{
            background: ['#fbbf24', '#f472b6', '#60a5fa', '#34d399'][i % 4],
            top: '50%',
            left: '50%',
          }}
          initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{ 
            x: Math.cos(i * Math.PI / 4) * 60,
            y: Math.sin(i * Math.PI / 4) * 60,
            opacity: 0,
          }}
          transition={{ 
            duration: 0.8,
            delay: 0.5 + i * 0.05,
            ease: 'easeOut'
          }}
        />
      ))}
    </motion.div>
  );
}

// Circular progress with animation
function CircularProgress({ 
  score, 
  size = 80, 
  strokeWidth = 6,
  label,
  color,
}: { 
  score: number; 
  size?: number; 
  strokeWidth?: number;
  label: string;
  color?: string;
}) {
  const [displayScore, setDisplayScore] = useState(0);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (displayScore / 100) * circumference;

  useEffect(() => {
    const duration = 1000;
    const startTime = Date.now();
    let animationId: number;
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(score * eased));
      
      if (progress < 1) {
        animationId = requestAnimationFrame(animate);
      }
    };
    
    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [score]);

  const scoreColor = color || (score >= 85 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444');

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={scoreColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{ strokeDasharray: circumference }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold" style={{ color: scoreColor }}>
            {displayScore}%
          </span>
        </div>
      </div>
      <span className="text-xs text-white/60 mt-2 font-fa">{label}</span>
    </div>
  );
}

// Streak display with calendar dots
function StreakDisplay({ 
  streak, 
  last7Days,
  toPersianNumber,
  showCelebration,
}: { 
  streak: number; 
  last7Days: boolean[];
  toPersianNumber: (n: number) => string;
  showCelebration: boolean;
}) {
  const dayNames = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

  return (
    <div className="text-center">
      <motion.div
        className="flex items-center justify-center gap-2 mb-4"
        animate={showCelebration ? { scale: [1, 1.2, 1] } : {}}
        transition={{ duration: 0.5 }}
      >
        <motion.span
          animate={showCelebration ? { 
            rotate: [0, -10, 10, -10, 0],
          } : {}}
          transition={{ duration: 0.5 }}
          className="text-4xl"
        >
          🔥
        </motion.span>
        <span className="text-5xl font-bold text-orange-400">
          {toPersianNumber(streak)}
        </span>
      </motion.div>
      
      <p className="text-white/70 font-fa mb-4">
        {streak === 1 ? 'روز اول!' : `${toPersianNumber(streak)} روز متوالی!`}
      </p>

      {/* Last 7 days */}
      <div className="flex justify-center gap-2">
        {last7Days.map((active, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-white/40">{dayNames[i]}</span>
            <motion.div
              className={`w-6 h-6 rounded-full ${
                active 
                  ? 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]' 
                  : 'bg-white/10'
              }`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.05 + 0.3 }}
            />
          </div>
        ))}
      </div>

      {/* Celebration overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-xl"
          >
            <div className="text-center">
              <Sparkles className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
              <p className="text-lg font-fa text-white">عالی! استریک ادامه داره!</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Word analysis section
function WordAnalysis({ 
  strongWords, 
  weakWords,
  toPersianNumber,
}: { 
  strongWords: string[]; 
  weakWords: string[];
  toPersianNumber: (n: number) => string;
}) {
  if (strongWords.length === 0 && weakWords.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Strong words */}
      {strongWords.length > 0 && (
        <div>
          <p className="text-xs text-white/40 mb-2 font-fa flex items-center gap-1">
            <Award className="w-3 h-3 text-green-400" />
            کلمات قوی ({toPersianNumber(strongWords.length)})
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto scrollbar-thin">
            {strongWords.map((word, i) => (
              <Badge key={i} variant="success" size="sm">
                {word}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Weak words */}
      {weakWords.length > 0 && (
        <div>
          <p className="text-xs text-white/40 mb-2 font-fa flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-400" />
            کلمات ضعیف ({toPersianNumber(weakWords.length)})
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto scrollbar-thin">
            {weakWords.map((word, i) => (
              <Badge key={i} variant="error" size="sm">
                {word}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Expandable line scores
function LineScoresAccordion({ 
  lineScores, 
  dialogue,
}: { 
  lineScores: Record<string, number>;
  dialogue: { id: string; text_en: string }[];
}) {
  const [expanded, setExpanded] = useState(false);
  const scores = Object.entries(lineScores);
  
  if (scores.length === 0) return null;

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between text-white/70 hover:text-white transition-colors"
      >
        <span className="font-fa text-sm flex items-center gap-2">
          <BookOpen className="w-4 h-4" />
          جزئیات خطوط
        </span>
        {expanded ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-2 max-h-60 overflow-y-auto scrollbar-thin pr-2">
              {scores.map(([lineId, score], idx) => {
                const line = dialogue.find(d => d.id === lineId);
                const scoreColor = score >= 85 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400';
                const bgColor = score >= 85 ? 'bg-green-500/20' : score >= 60 ? 'bg-yellow-500/20' : 'bg-red-500/20';
                
                return (
                  <motion.div
                    key={lineId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-white/60 truncate">
                        {line?.text_en || `Line ${idx + 1}`}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${scoreColor} ${bgColor}`}>
                      {score}%
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Recommendations section
function Recommendations({ 
  avgScore, 
  weakWords,
  levelSuggestion,
}: { 
  avgScore: number;
  weakWords: string[];
  levelSuggestion: { current: string; suggested: string | null };
}) {
  const recommendations: { icon: React.ReactNode; text: string; type: 'success' | 'warning' | 'info' }[] = [];

  if (avgScore < 60) {
    recommendations.push({
      icon: <RotateCcw className="w-4 h-4 text-yellow-400" />,
      text: 'پیشنهاد: این مکالمه را دوباره تمرین کنید',
      type: 'warning',
    });
  }

  if (weakWords.length > 5) {
    recommendations.push({
      icon: <Target className="w-4 h-4 text-red-400" />,
      text: `پیشنهاد: روی تلفظ این کلمات تمرین کنید: ${weakWords.slice(0, 5).join(', ')}`,
      type: 'warning',
    });
  }

  if (avgScore >= 85) {
    recommendations.push({
      icon: <Sparkles className="w-4 h-4 text-green-400" />,
      text: 'عالی! آماده سطح بالاتر هستید!',
      type: 'success',
    });
  }

  if (levelSuggestion.suggested) {
    const levels: Record<string, string> = {
      A1: 'مبتدی', A2: 'پایه', B1: 'متوسط', B2: 'فرامتوسط', C1: 'پیشرفته', C2: 'مسلط',
    };
    recommendations.push({
      icon: <TrendingUp className="w-4 h-4 text-blue-400" />,
      text: `سطح فعلی: ${levels[levelSuggestion.current]} → پیشنهاد: ${levels[levelSuggestion.suggested]}`,
      type: 'info',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      icon: <CheckCircle2 className="w-4 h-4 text-green-400" />,
      text: 'عملکرد خوب! به تمرین ادامه دهید.',
      type: 'success',
    });
  }

  return (
    <div className="space-y-2">
      {recommendations.map((rec, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 + i * 0.1 }}
          className={`flex items-start gap-2 p-3 rounded-lg ${
            rec.type === 'success' ? 'bg-green-500/10 border border-green-500/20' :
            rec.type === 'warning' ? 'bg-yellow-500/10 border border-yellow-500/20' :
            'bg-blue-500/10 border border-blue-500/20'
          }`}
        >
          {rec.icon}
          <span className="text-sm font-fa">{rec.text}</span>
        </motion.div>
      ))}
    </div>
  );
}

// Progress History Modal
function ProgressHistoryModal({ 
  isOpen, 
  onClose,
  progress,
  formatDuration,
  toPersianNumber,
}: { 
  isOpen: boolean;
  onClose: () => void;
  progress: ReturnType<typeof useProgress>['progress'];
  formatDuration: (s: number) => string;
  toPersianNumber: (n: number) => string;
}) {
  const sessions = [...progress.sessionHistory].reverse();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="w-full max-w-md max-h-[80vh] bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-white/10 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-lg font-bold font-fa">تاریخچه جلسات</h3>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
            </div>

            {/* Stats */}
            <div className="p-4 border-b border-white/10 grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-primary">{toPersianNumber(progress.totalSessions)}</p>
                <p className="text-xs text-white/50 font-fa">جلسه</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-400">{toPersianNumber(progress.streak)}</p>
                <p className="text-xs text-white/50 font-fa">استریک</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-400">{toPersianNumber(progress.wordsLearned.length)}</p>
                <p className="text-xs text-white/50 font-fa">کلمه</p>
              </div>
            </div>

            {/* Session list */}
            <div className="p-4 max-h-80 overflow-y-auto scrollbar-thin">
              {sessions.length === 0 ? (
                <p className="text-center text-white/50 font-fa py-8">
                  هنوز جلسه‌ای ندارید
                </p>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session, idx) => {
                    const topic = PRESET_TOPICS.find(t => t.id === session.topic);
                    return (
                      <motion.div
                        key={session.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.05]"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">
                            {topic?.label_fa || session.topic}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            session.avgScore >= 85 ? 'bg-green-500/20 text-green-400' :
                            session.avgScore >= 60 ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-red-500/20 text-red-400'
                          }`}>
                            {session.avgScore}%
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-white/50">
                          <span className="font-fa">{session.date}</span>
                          <span>•</span>
                          <span className="font-fa">{formatDuration(session.duration)}</span>
                          <span>•</span>
                          <span>{session.level}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Main Summary Phase Component
export function SummaryPhase() {
  const { state, dispatch } = useApp();
  const { progress: savedProgress, addSession, addWeakWords, addLearnedWords, getStats, getLast7Days, formatDuration, toPersianNumber } = useProgress();
  const { sessionProgress, settings, dialogue, sessionStartTime } = state;
  const [showHistory, setShowHistory] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const prevStreakRef = useRef(0);

  // Calculate session stats
  const stats = useMemo(() => {
    const scores = Object.values(sessionProgress.lineScores);
    const avgScore = scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;

    const duration = sessionStartTime
      ? Math.round((Date.now() - sessionStartTime) / 1000)
      : 0;

    return { scores, avgScore, duration };
  }, [sessionProgress.lineScores, sessionStartTime]);

  // Get topic label
  const topicLabel = useMemo(() => {
    const topic = PRESET_TOPICS.find(t => t.id === settings.topic);
    return topic?.label_fa || settings.topic;
  }, [settings.topic]);

  // Get level label
  const levelLabel = useMemo(() => {
    const level = CEFR_LEVELS.find(l => l.id === settings.level);
    return level?.label_fa || settings.level;
  }, [settings.level]);

  // Save session on mount
  useEffect(() => {
    if (hasSaved) return;

    const sessionRecord: SessionRecord = {
      id: `session_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      topic: settings.topic,
      level: settings.level,
      avgScore: stats.avgScore,
      linesCount: dialogue.length,
      duration: stats.duration,
    };

    addSession(sessionRecord);
    
    if (sessionProgress.weakWords.length > 0) {
      addWeakWords(sessionProgress.weakWords);
    }
    
    if (sessionProgress.strongWords.length > 0) {
      addLearnedWords(sessionProgress.strongWords);
    }

    setHasSaved(true);
  }, [hasSaved, settings, stats, sessionProgress, addSession, addWeakWords, addLearnedWords, dialogue.length]);

  // Get saved stats
  const savedStats = getStats();
  const last7Days = getLast7Days();

  // Check for streak celebration
  useEffect(() => {
    if (savedStats.streak > prevStreakRef.current && savedStats.streak > 1) {
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 3000);
      return () => clearTimeout(timer);
    }
    prevStreakRef.current = savedStats.streak;
  }, [savedStats.streak]);

  // Navigation handlers
  const handleNewSession = () => {
    dispatch({ type: 'RESET_SESSION' });
  };

  const handleRepeatSession = () => {
    dispatch({ type: 'SET_PHASE', payload: 'practice' });
  };

  return (
    <div className="min-h-screen pb-24 pt-4">
      <div className="max-w-md mx-auto px-4 space-y-4">
        
        {/* Section 1: Session Overview */}
        <GlassCard padding="lg" className="text-center">
          <div className="flex flex-col items-center">
            <AnimatedCheckmark />
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl font-bold mt-4 font-fa"
            >
              جلسه تمام شد! 🎉
            </motion.h1>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex items-center gap-2 mt-3"
            >
              <Badge variant="info" size="md">{topicLabel}</Badge>
              <Badge variant="neutral" size="md">{levelLabel}</Badge>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex items-center gap-2 mt-3 text-white/60 text-sm"
            >
              <Clock className="w-4 h-4" />
              <span className="font-fa">{formatDuration(stats.duration)}</span>
            </motion.div>
          </div>
        </GlassCard>

        {/* Section 2: Scores Breakdown */}
        <GlassCard padding="md">
          <h3 className="text-sm text-white/50 mb-4 font-fa">تحلیل امتیازات</h3>
          <div className="grid grid-cols-3 gap-4">
            <CircularProgress 
              score={stats.avgScore} 
              label="شادوینگ"
            />
            <CircularProgress 
              score={sessionProgress.roleplayCompleted ? stats.avgScore : 0} 
              label="ایفای نقش"
              color={sessionProgress.roleplayCompleted ? undefined : '#6b7280'}
            />
            <CircularProgress 
              score={sessionProgress.conversationCompleted ? Math.min(stats.avgScore + 10, 100) : 0} 
              label="مکالمه"
              color={sessionProgress.conversationCompleted ? undefined : '#6b7280'}
            />
          </div>
        </GlassCard>

        {/* Section 3: Word Analysis */}
        <GlassCard padding="md">
          <h3 className="text-sm text-white/50 mb-3 font-fa">تحلیل کلمات</h3>
          <WordAnalysis 
            strongWords={sessionProgress.strongWords}
            weakWords={sessionProgress.weakWords}
            toPersianNumber={toPersianNumber}
          />
          {sessionProgress.strongWords.length > 0 && (
            <p className="text-xs text-green-400/70 mt-3 font-fa flex items-center gap-1">
              <Award className="w-3 h-3" />
              {toPersianNumber(sessionProgress.strongWords.length)} کلمه جدید یاد گرفتید!
            </p>
          )}
        </GlassCard>

        {/* Section 4: Streak */}
        <GlassCard padding="md" className="relative overflow-hidden">
          <StreakDisplay 
            streak={savedStats.streak}
            last7Days={last7Days}
            toPersianNumber={toPersianNumber}
            showCelebration={showCelebration}
          />
        </GlassCard>

        {/* Section 5: Detailed Line Scores */}
        {Object.keys(sessionProgress.lineScores).length > 0 && (
          <GlassCard padding="md">
            <LineScoresAccordion 
              lineScores={sessionProgress.lineScores}
              dialogue={dialogue}
            />
          </GlassCard>
        )}

        {/* Section 6: Recommendations */}
        <GlassCard padding="md">
          <h3 className="text-sm text-white/50 mb-3 font-fa flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            پیشنهادات
          </h3>
          <Recommendations 
            avgScore={stats.avgScore}
            weakWords={sessionProgress.weakWords}
            levelSuggestion={savedStats.levelSuggestion}
          />
        </GlassCard>

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleNewSession}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-primary text-primary-foreground font-medium font-fa"
          >
            <Home className="w-5 h-5" />
            مکالمه جدید
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleRepeatSession}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] text-white/70 border border-white/[0.08] hover:bg-white/[0.08] transition-colors font-fa"
          >
            <RotateCcw className="w-4 h-4" />
            تمرین دوباره همین مکالمه
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowHistory(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white/50 hover:text-white/70 hover:bg-white/[0.03] transition-colors font-fa"
          >
            <History className="w-4 h-4" />
            مشاهده تاریخچه
          </motion.button>
        </div>
      </div>

      {/* History Modal */}
      <ProgressHistoryModal 
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        progress={savedProgress}
        formatDuration={formatDuration}
        toPersianNumber={toPersianNumber}
      />
    </div>
  );
}
