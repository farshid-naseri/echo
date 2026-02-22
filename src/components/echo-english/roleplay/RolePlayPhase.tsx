'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Square,
  User,
  Bot,
  Lightbulb,
  Loader2,
  ChevronRight,
  ArrowLeft,
  RefreshCw,
  Check,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { GlassCard } from '../shared/GlassCard';
import { Badge } from '../shared/Badge';
import { Button } from '../shared/Button';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { calculateScore } from '@/services/pronunciationService';
import { generateSpeech } from '@/services/aiService';
import { saveAudio, getAudio, hasAudio } from '@/services/audioStorage';
import { speakWithBrowser } from '@/services/browserTTS';
import type { DialogueLine, ScoringResult, TTSEngine } from '@/types';

type GameMode = 'manual' | 'auto';
type TurnPhase = 'ai-speaking' | 'user-turn' | 'scoring' | 'next-turn';

// Mini score badge component
function MiniScoreBadge({ score }: { score: number }) {
  const getColor = () => {
    if (score >= 85) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className={`absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-xs font-bold text-white ${getColor()}`}>
      {score}%
    </div>
  );
}

// Hint display component
function HintDisplay({ 
  text, 
  level, 
  onReveal 
}: { 
  text: string; 
  level: number; 
  onReveal: () => void;
}) {
  const words = text.split(' ');
  
  const getDisplayText = () => {
    if (level === 0) return '...';
    if (level === 1) return `${words[0]} ...`;
    if (level === 2) return `${words.slice(0, 3).join(' ')} ...`;
    return text;
  };

  const isBlurred = level === 3;

  return (
    <div className="relative">
      <p 
        className={`text-white/60 text-sm ${isBlurred ? 'blur-sm cursor-pointer' : ''}`}
        onClick={isBlurred ? onReveal : undefined}
      >
        {getDisplayText()}
      </p>
      {isBlurred && (
        <p className="text-xs text-white/30 mt-1">برای نمایش کلیک کنید</p>
      )}
    </div>
  );
}

// Role selection screen
function RoleSelectionScreen({
  dialogue,
  onSelectRole,
  selectedRole,
  mode,
  setMode,
  onStart,
}: {
  dialogue: DialogueLine[];
  onSelectRole: (role: 'A' | 'B') => void;
  selectedRole: 'A' | 'B' | null;
  mode: GameMode;
  setMode: (mode: GameMode) => void;
  onStart: () => void;
}) {
  const firstLineA = dialogue.find(l => l.speaker === 'A');
  const firstLineB = dialogue.find(l => l.speaker === 'B');

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6"
      >
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white font-fa mb-2">انتخاب نقش</h2>
          <p className="text-white/50 text-sm font-fa">نقشی که می‌خواهید بازی کنید را انتخاب کنید</p>
        </div>

        {/* Role Cards */}
        <div className="grid grid-cols-2 gap-4">
          {/* Role A */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectRole('A')}
            className={`p-4 rounded-2xl border transition-all text-center ${
              selectedRole === 'A'
                ? 'bg-[#6C8EFF]/20 border-[#6C8EFF]/50 shadow-lg shadow-[#6C8EFF]/20'
                : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.05]'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-[#6C8EFF]/30 flex items-center justify-center mx-auto mb-3">
              <User className="w-6 h-6 text-[#6C8EFF]" />
            </div>
            <span className="text-lg font-bold text-white">نقش A</span>
            {firstLineA && (
              <p className="text-xs text-white/40 mt-2 line-clamp-2">{firstLineA.text_en}</p>
            )}
          </motion.button>

          {/* Role B */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectRole('B')}
            className={`p-4 rounded-2xl border transition-all text-center ${
              selectedRole === 'B'
                ? 'bg-[#A78BFA]/20 border-[#A78BFA]/50 shadow-lg shadow-[#A78BFA]/20'
                : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.05]'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-[#A78BFA]/30 flex items-center justify-center mx-auto mb-3">
              <User className="w-6 h-6 text-[#A78BFA]" />
            </div>
            <span className="text-lg font-bold text-white">نقش B</span>
            {firstLineB && (
              <p className="text-xs text-white/40 mt-2 line-clamp-2">{firstLineB.text_en}</p>
            )}
          </motion.button>
        </div>

        {/* Mode Selector */}
        <div className="mt-6">
          <p className="text-sm text-white/50 mb-3 font-fa text-center">حالت بازی:</p>
          <div className="flex gap-2">
            <button
              onClick={() => setMode('manual')}
              className={`flex-1 py-3 rounded-xl border transition-all font-fa ${
                mode === 'manual'
                  ? 'bg-primary/20 border-primary/30 text-primary'
                  : 'bg-white/[0.03] border-white/[0.08] text-white/60'
              }`}
            >
              🔘 دستی
            </button>
            <button
              onClick={() => setMode('auto')}
              className={`flex-1 py-3 rounded-xl border transition-all font-fa ${
                mode === 'auto'
                  ? 'bg-primary/20 border-primary/30 text-primary'
                  : 'bg-white/[0.03] border-white/[0.08] text-white/60'
              }`}
            >
              🔘 خودکار
            </button>
          </div>
        </div>

        {/* Start Button */}
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!selectedRole}
          onClick={onStart}
          icon={<ChevronRight className="w-5 h-5" />}
        >
          شروع نقش‌آفرینی
        </Button>
      </motion.div>
    </div>
  );
}

// Main game component
function RolePlayGame({
  dialogue,
  userRole,
  mode,
  onComplete,
  voiceName,
  autoPlaySpeed,
  ttsEngine,
  browserVoiceURI,
  browserSpeechRate,
}: {
  dialogue: DialogueLine[];
  userRole: 'A' | 'B';
  mode: GameMode;
  onComplete: (stats: { scores: Record<string, number>; hintsUsed: Record<string, number> }) => void;
  voiceName: string;
  autoPlaySpeed: number;
  ttsEngine: TTSEngine;
  browserVoiceURI: string;
  browserSpeechRate: number;
}) {
  const { dispatch } = useApp();
  
  // Game state
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('ai-speaking');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [hintsUsed, setHintsUsed] = useState<Record<string, number>>({});
  const [currentHintLevel, setCurrentHintLevel] = useState(0);
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);
  
  // Audio state
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Recording state
  const [transcript, setTranscript] = useState('');
  const [scoringResult, setScoringResult] = useState<ScoringResult | null>(null);
  
  // Speech recognition with pause tolerance
  const {
    isListening,
    transcript: speechTranscript,
    interimTranscript,
    isSupported: speechSupported,
    start: startListening,
    stop: stopListening,
    reset: resetTranscript,
  } = useSpeechRecognition('en-US', true); // Enable pause tolerance

  // Auto mode control
  const autoModeRef = useRef(mode === 'auto');
  const [autoPaused, setAutoPaused] = useState(false);

  // Determine if using browser TTS
  const useBrowserTTS = ttsEngine === 'browser';

  // Current line
  const currentLine = dialogue[currentTurnIndex];
  const isUserTurn = currentLine?.speaker === userRole;
  const aiRole = userRole === 'A' ? 'B' : 'A';

  useEffect(() => {
    autoModeRef.current = mode === 'auto';
  }, [mode]);

  // Sync transcript from speech recognition
  useEffect(() => {
    setTranscript(speechTranscript + interimTranscript);
  }, [speechTranscript, interimTranscript]);

  // Process and score transcript (same pattern as ConversationPhase)
  const handleScoreTranscript = useCallback((text: string) => {
    if (!text.trim()) return;
    
    // Stop and reset to prevent duplication
    stopListening();
    resetTranscript();
    
    // Process the score
    setTurnPhase('scoring');
    
    const hintLevel = currentHintLevel;
    const hintPenalty = hintLevel === 3 ? 0.3 : hintLevel === 2 ? 0.15 : hintLevel === 1 ? 0.05 : 0;
    
    const result = calculateScore(currentLine.text_en, text);
    const adjustedScore = Math.round(result.overallScore * (1 - hintPenalty));
    
    setScoringResult({ ...result, overallScore: adjustedScore });
    setScores(prev => ({ ...prev, [currentLine.id]: adjustedScore }));
    setHintsUsed(prev => ({ ...prev, [currentLine.id]: hintLevel }));

    if (adjustedScore < 60) {
      result.missedWords.forEach(word => {
        dispatch({ type: 'ADD_WEAK_WORD', payload: word });
      });
    } else if (adjustedScore > 85) {
      result.matchedWords.forEach(word => {
        dispatch({ type: 'ADD_STRONG_WORD', payload: word });
      });
    }

    if (adjustedScore < 30) {
      setShowCorrectAnswer(true);
    } else if (autoModeRef.current && !autoPaused) {
      setTimeout(() => setTurnPhase('next-turn'), 1500);
    }
  }, [currentLine, currentHintLevel, dispatch, autoPaused, stopListening, resetTranscript]);

  // When speech recognition stops, process the result (same pattern as ConversationPhase)
  useEffect(() => {
    if (!isListening && turnPhase === 'user-turn') {
      const timeout = setTimeout(() => {
        const currentTranscript = speechTranscript || interimTranscript;
        
        if (currentTranscript.trim()) {
          handleScoreTranscript(currentTranscript);
        }
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [isListening, turnPhase, speechTranscript, interimTranscript, handleScoreTranscript]);

  // Start recording
  const handleStartRecording = useCallback(async () => {
    if (!speechSupported) return;

    try {
      resetTranscript();
      await startListening();
    } catch {
      console.error('Mic permission denied');
    }
  }, [speechSupported, resetTranscript, startListening]);

  // Stop recording
  const handleStopRecording = useCallback(() => {
    stopListening();
  }, [stopListening]);

  // Auto-activate mic for user turns in auto mode - uses handleStartRecording
  useEffect(() => {
    if (isUserTurn && turnPhase === 'user-turn' && autoModeRef.current && !autoPaused && speechSupported) {
      const timer = setTimeout(() => {
        handleStartRecording();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isUserTurn, turnPhase, autoPaused, speechSupported, handleStartRecording]);

  // Load audio for AI's turn (AI TTS only)
  useEffect(() => {
    // Skip audio loading for browser TTS
    if (useBrowserTTS) {
      return;
    }

    if (!currentLine || isUserTurn) {
      return;
    }

    let cancelled = false;

    const loadAudio = async () => {
      setAudioReady(false);

      const cached = await hasAudio(currentLine.id);
      if (cached) {
        const blob = await getAudio(currentLine.id);
        if (blob && !cancelled) {
          setAudioBlob(blob);
          setAudioReady(true);
          return;
        }
      }

      try {
        const blob = await generateSpeech(currentLine.text_en, voiceName, autoPlaySpeed);
        if (blob && !cancelled) {
          await saveAudio(currentLine.id, blob);
          setAudioBlob(blob);
          setAudioReady(true);
        }
      } catch (error) {
        console.error('Failed to load audio:', error);
      }
    };

    loadAudio();

    return () => {
      cancelled = true;
    };
  }, [currentLine, isUserTurn, voiceName, autoPlaySpeed, useBrowserTTS]);

  // Audio is always ready for browser TTS
  const isAudioReady = useBrowserTTS || audioReady;

  // Play AI audio when ready
  useEffect(() => {
    if (!isUserTurn && isAudioReady && turnPhase === 'ai-speaking') {
      const playAudio = async () => {
        setIsPlaying(true);

        if (useBrowserTTS) {
          // Browser TTS
          try {
            await speakWithBrowser(currentLine.text_en, browserVoiceURI, browserSpeechRate);
            setIsPlaying(false);
            setTurnPhase('next-turn');
          } catch (error) {
            console.error('Browser TTS error:', error);
            setIsPlaying(false);
            setTurnPhase('next-turn');
          }
        } else {
          // AI TTS
          if (!audioBlob || !audioRef.current) {
            setIsPlaying(false);
            return;
          }
          const url = URL.createObjectURL(audioBlob);
          audioRef.current.src = url;
          
          audioRef.current.onended = () => {
            URL.revokeObjectURL(url);
            setIsPlaying(false);
            setTurnPhase('next-turn');
          };

          audioRef.current.onerror = () => {
            URL.revokeObjectURL(url);
            setIsPlaying(false);
            setTurnPhase('next-turn');
          };

          await audioRef.current.play();
        }
      };

      // Small delay for smoother experience
      const timer = setTimeout(playAudio, 300);
      return () => clearTimeout(timer);
    }
  }, [isUserTurn, isAudioReady, audioBlob, turnPhase, useBrowserTTS, currentLine, browserVoiceURI, browserSpeechRate]);

  // Handle turn transitions
  useEffect(() => {
    if (turnPhase === 'next-turn') {
      const timer = setTimeout(() => {
        if (currentTurnIndex < dialogue.length - 1) {
          setCurrentTurnIndex(prev => prev + 1);
          setTurnPhase('ai-speaking');
          resetTranscript();
          setTranscript('');
          setScoringResult(null);
          setCurrentHintLevel(0);
          setShowCorrectAnswer(false);
        } else {
          // Game complete
          onComplete({ scores, hintsUsed });
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [turnPhase, currentTurnIndex, dialogue.length, onComplete, scores, hintsUsed, resetTranscript]);

  // Set turn phase for user turns
  useEffect(() => {
    if (isUserTurn && turnPhase === 'ai-speaking') {
      setTurnPhase('user-turn');
    }
  }, [isUserTurn, turnPhase]);

  // Handle hint
  const handleGetHint = () => {
    if (currentHintLevel < 3) {
      setCurrentHintLevel(prev => prev + 1);
    }
  };

  // Handle retry
  const handleRetry = () => {
    setShowCorrectAnswer(false);
    setScoringResult(null);
    resetTranscript();
    setTranscript('');
    setTurnPhase('user-turn');
  };

  // Handle manual next
  const handleNext = () => {
    setTurnPhase('next-turn');
  };

  // Toggle auto pause
  const toggleAutoPause = () => {
    setAutoPaused(prev => !prev);
  };

  // Progress
  const progressPercent = ((currentTurnIndex + 1) / dialogue.length) * 100;

  return (
    <div className="min-h-screen pb-24 pt-4 px-4">
      {/* Hidden Audio Element */}
      <audio ref={audioRef} preload="none" />

      {/* Top Progress */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-[#0B0F14]/90 backdrop-blur-sm border-b border-white/[0.05] p-3">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-white/50 font-fa">
              نوبت {currentTurnIndex + 1} از {dialogue.length}
            </span>
            <Badge variant={isUserTurn ? 'primary' : 'secondary'}>
              {isUserTurn ? 'نوبت شما' : `نوبت ${aiRole}`}
            </Badge>
          </div>
          <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              animate={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-20 max-w-lg mx-auto">
        {/* AI's Turn */}
        {!isUserTurn && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start mb-4"
          >
            <div className="max-w-[85%] bg-[#A78BFA]/10 border border-[#A78BFA]/20 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Bot className="w-4 h-4 text-[#A78BFA]" />
                <span className="text-xs text-[#A78BFA]">{aiRole}</span>
              </div>
              <p className="text-white/90">{currentLine.text_en}</p>
              <p className="text-white/50 text-sm font-fa mt-2" dir="rtl">{currentLine.text_fa}</p>
              
              {/* Audio indicator */}
              <div className="mt-3 flex items-center gap-2">
                {isPlaying ? (
                  <div className="flex items-center gap-1 text-primary">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs">در حال پخش...</span>
                  </div>
                ) : audioReady ? (
                  <div className="flex items-center gap-1 text-green-400">
                    <Check className="w-4 h-4" />
                    <span className="text-xs">پخش شد</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-white/40">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs">در حال بارگذاری...</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* User's Turn */}
        {isUserTurn && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-end mb-4"
          >
            <div className="max-w-[85%] relative">
              <div className="bg-[#6C8EFF]/10 border border-[#6C8EFF]/20 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#6C8EFF]">{userRole}</span>
                  <User className="w-4 h-4 text-[#6C8EFF]" />
                </div>

                {/* Transcript or placeholder */}
                {transcript ? (
                  <p className="text-white/90">{transcript}</p>
                ) : scoringResult ? (
                  <p className="text-white/90">{scoringResult.transcript}</p>
                ) : (
                  <p className="text-white/30 italic">نوبت شماست...</p>
                )}

                {/* Score badge */}
                {scoringResult && (
                  <MiniScoreBadge score={scoringResult.overallScore} />
                )}
              </div>

              {/* Hint System */}
              {turnPhase === 'user-turn' && !scoringResult && (
                <div className="mt-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-white/40">راهنمایی (سطح {currentHintLevel})</span>
                    {currentHintLevel < 3 && (
                      <button
                        onClick={handleGetHint}
                        className="flex items-center gap-1 text-xs text-yellow-400 hover:text-yellow-300"
                      >
                        <Lightbulb className="w-3 h-3" />
                        راهنمایی بیشتر
                      </button>
                    )}
                  </div>
                  {currentHintLevel > 0 && (
                    <HintDisplay 
                      text={currentLine.text_en} 
                      level={currentHintLevel}
                      onReveal={() => setCurrentHintLevel(3)}
                    />
                  )}
                </div>
              )}

              {/* Wrong answer feedback */}
              {showCorrectAnswer && scoringResult && scoringResult.overallScore < 30 && (
                <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                  <p className="text-xs text-red-400 mb-2">پاسخ صحیح:</p>
                  <p className="text-white/90">{currentLine.text_en}</p>
                  <p className="text-white/50 text-sm font-fa mt-1" dir="rtl">{currentLine.text_fa}</p>
                  
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={handleRetry}
                      className="flex-1 py-2 rounded-lg bg-white/[0.05] text-white/70 text-sm font-fa hover:bg-white/[0.08]"
                    >
                      تلاش مجدد
                    </button>
                    <button
                      onClick={handleNext}
                      className="flex-1 py-2 rounded-lg bg-primary/20 text-primary text-sm font-fa hover:bg-primary/30"
                    >
                      ادامه
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Mic Button (for user turns) */}
        {isUserTurn && turnPhase === 'user-turn' && !scoringResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-24 left-0 right-0 flex flex-col items-center"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={isListening ? handleStopRecording : handleStartRecording}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                isListening
                  ? 'bg-red-500/30 border-2 border-red-500'
                  : 'bg-gradient-to-br from-primary to-purple-500 border-2 border-primary/50'
              }`}
              animate={isListening ? { scale: [1, 1.05, 1] } : {}}
              transition={{ repeat: Infinity, duration: 1 }}
            >
              {isListening ? (
                <Square className="w-8 h-8 text-red-400" />
              ) : (
                <Mic className="w-8 h-8 text-white" />
              )}
            </motion.button>
            <span className="text-sm text-white/50 font-fa mt-2">
              {isListening ? 'در حال ضبط...' : 'شروع ضبط'}
            </span>
          </motion.div>
        )}

        {/* Processing indicator */}
        {turnPhase === 'scoring' && !showCorrectAnswer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed bottom-24 left-0 right-0 flex justify-center"
          >
            <div className="flex items-center gap-2 text-white/50">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm font-fa">در حال بررسی...</span>
            </div>
          </motion.div>
        )}

        {/* Auto mode controls */}
        {mode === 'auto' && (
          <div className="fixed bottom-4 left-0 right-0 flex justify-center">
            <button
              onClick={toggleAutoPause}
              className={`px-4 py-2 rounded-full text-sm font-fa ${
                autoPaused
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-red-500/20 text-red-400'
              }`}
            >
              {autoPaused ? 'ادامه خودکار' : 'توقف خودکار'}
            </button>
          </div>
        )}

        {/* Manual mode next button */}
        {mode === 'manual' && scoringResult && !showCorrectAnswer && (
          <div className="fixed bottom-4 left-0 right-0 flex justify-center">
            <Button variant="primary" onClick={handleNext} icon={<ArrowLeft className="w-4 h-4" />}>
              ادامه
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// Completion summary screen
function CompletionSummary({
  scores,
  hintsUsed,
  onContinue,
}: {
  scores: Record<string, number>;
  hintsUsed: Record<string, number>;
  onContinue: () => void;
}) {
  const stats = useMemo(() => {
    const scoreValues = Object.values(scores);
    const avgScore = scoreValues.length > 0
      ? Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length)
      : 0;
    
    const noHintsCount = Object.values(hintsUsed).filter(h => h === 0).length;
    const totalHints = Object.values(hintsUsed).reduce((a, b) => a + b, 0);

    return { avgScore, noHintsCount, totalHints, linesCompleted: scoreValues.length };
  }, [scores, hintsUsed]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <GlassCard padding="lg" className="text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-400" />
          </div>
          
          <h2 className="text-2xl font-bold text-white font-fa mb-2">آفرین!</h2>
          <p className="text-white/50 text-sm font-fa mb-6">نقش‌آفرینی با موفقیت تمام شد</p>

          <div className="space-y-4">
            {/* Average Score */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <p className="text-xs text-white/40 mb-1 font-fa">میانگین امتیاز</p>
              <p className={`text-3xl font-bold ${
                stats.avgScore >= 85 ? 'text-green-400' : 
                stats.avgScore >= 60 ? 'text-yellow-400' : 'text-red-400'
              }`}>
                {stats.avgScore}%
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <p className="text-2xl font-bold text-white">{stats.linesCompleted}</p>
                <p className="text-xs text-white/40 font-fa">جمله</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <p className="text-2xl font-bold text-white">{stats.noHintsCount}</p>
                <p className="text-xs text-white/40 font-fa">بدون راهنما</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <p className="text-2xl font-bold text-white">{stats.totalHints}</p>
                <p className="text-xs text-white/40 font-fa">راهنما</p>
              </div>
            </div>

            {/* Achievement */}
            {stats.noHintsCount > 0 && (
              <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <p className="text-sm text-yellow-400 font-fa">
                  🏆 {stats.noHintsCount} جمله بدون راهنمایی!
                </p>
              </div>
            )}
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            className="mt-6"
            onClick={onContinue}
            icon={<ArrowLeft className="w-5 h-5" />}
          >
            مرحله بعد: مکالمه آزاد
          </Button>
        </GlassCard>
      </motion.div>
    </div>
  );
}

// Main component
export function RolePlayPhase() {
  const { state, dispatch } = useApp();
  const { dialogue } = state;

  // Game state
  const [selectedRole, setSelectedRole] = useState<'A' | 'B' | null>(null);
  const [mode, setMode] = useState<GameMode>('manual');
  const [gameStarted, setGameStarted] = useState(false);
  const [gameComplete, setGameComplete] = useState(false);
  const [finalStats, setFinalStats] = useState<{
    scores: Record<string, number>;
    hintsUsed: Record<string, number>;
  } | null>(null);

  // Handle role selection
  const handleSelectRole = (role: 'A' | 'B') => {
    setSelectedRole(role);
    dispatch({ type: 'SET_USER_ROLE', payload: role });
  };

  // Handle game start
  const handleStart = () => {
    if (selectedRole) {
      setGameStarted(true);
    }
  };

  // Handle game complete
  const handleComplete = (stats: { scores: Record<string, number>; hintsUsed: Record<string, number> }) => {
    setFinalStats(stats);
    setGameComplete(true);
    dispatch({ type: 'COMPLETE_ROLEPLAY' });
  };

  // Handle continue to conversation
  const handleContinue = () => {
    dispatch({ type: 'SET_PHASE', payload: 'conversation' });
  };

  if (!dialogue || dialogue.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/50 font-fa">خطایی رخ داده است</p>
      </div>
    );
  }

  // Show completion summary
  if (gameComplete && finalStats) {
    return (
      <CompletionSummary
        scores={finalStats.scores}
        hintsUsed={finalStats.hintsUsed}
        onContinue={handleContinue}
      />
    );
  }

  // Show game
  if (gameStarted && selectedRole) {
    return (
      <RolePlayGame
        dialogue={dialogue}
        userRole={selectedRole}
        mode={mode}
        onComplete={handleComplete}
        voiceName={state.settings.voiceName}
        autoPlaySpeed={state.settings.autoPlaySpeed}
        ttsEngine={state.settings.ttsEngine}
        browserVoiceURI={state.settings.browserVoiceURI}
        browserSpeechRate={state.settings.browserSpeechRate}
      />
    );
  }

  // Show role selection
  return (
    <RoleSelectionScreen
      dialogue={dialogue}
      onSelectRole={handleSelectRole}
      selectedRole={selectedRole}
      mode={mode}
      setMode={setMode}
      onStart={handleStart}
    />
  );
}
