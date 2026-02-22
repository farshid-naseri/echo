'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  Mic,
  Square,
  ArrowLeft,
  ArrowRight,
  SkipForward,
  AlertCircle,
  Loader2,
  Keyboard,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { GlassCard } from '../shared/GlassCard';
import { Button } from '../shared/Button';
import { Badge } from '../shared/Badge';
import { Modal } from '../shared/Modal';
import { ScoreDisplay } from './ScoreDisplay';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { calculateScore } from '@/services/pronunciationService';
import { generateSpeech } from '@/services/aiService';
import { saveAudio, getAudio, hasAudio } from '@/services/audioStorage';
import { speakWithBrowser } from '@/services/browserTTS';
import type { ScoringResult, TTSEngine } from '@/types';

type PhaseState = 'idle' | 'playing' | 'ready-to-record' | 'recording' | 'processing' | 'scored';

// Inner component that handles per-line state
function ShadowingLineContent({
  line,
  onNext,
  onSkip,
  onBack,
  canGoBack,
  isLastLine,
  voiceName,
  autoPlaySpeed,
  ttsEngine,
  browserVoiceURI,
  browserSpeechRate,
}: {
  line: typeof dialogue[0];
  onNext: (score: number) => void;
  onSkip: () => void;
  onBack: () => void;
  canGoBack: boolean;
  isLastLine: boolean;
  voiceName: string;
  autoPlaySpeed: number;
  ttsEngine: TTSEngine;
  browserVoiceURI: string;
  browserSpeechRate: number;
}) {
  const { dispatch } = useApp();

  // Audio state
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Recording state
  const [phaseState, setPhaseState] = useState<PhaseState>('idle');
  const [scoringResult, setScoringResult] = useState<ScoringResult | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [textInputMode, setTextInputMode] = useState(false);
  const [textInput, setTextInput] = useState('');

  // Speech recognition with pause tolerance for better capture
  const {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported: speechSupported,
    start: startListening,
    stop: stopListening,
    reset: resetTranscript,
  } = useSpeechRecognition('en-US', true); // Enable pause tolerance

  // Derive showTextInput from speechSupported and textInputMode
  const showTextInput = textInputMode || !speechSupported;

  // Determine if using browser TTS
  const useBrowserTTS = ttsEngine === 'browser';

  // Load audio for this line (AI TTS only)
  useEffect(() => {
    // Skip audio loading for browser TTS - it's instant
    if (useBrowserTTS) {
      return;
    }

    let cancelled = false;

    const loadAudio = async () => {
      setAudioReady(false);

      // Check cache first
      const cached = await hasAudio(line.id);
      if (cached) {
        const blob = await getAudio(line.id);
        if (blob && !cancelled) {
          setAudioBlob(blob);
          setAudioReady(true);
          return;
        }
      }

      // Generate new audio
      try {
        const blob = await generateSpeech(line.text_en, voiceName, autoPlaySpeed);
        if (blob && !cancelled) {
          await saveAudio(line.id, blob);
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
  }, [line, voiceName, autoPlaySpeed, useBrowserTTS]);

  // Audio is always ready for browser TTS
  const isAudioReady = useBrowserTTS || audioReady;

  // Play audio
  const handlePlayAudio = async () => {
    setPhaseState('playing');

    if (useBrowserTTS) {
      // Browser TTS
      try {
        await speakWithBrowser(line.text_en, browserVoiceURI, browserSpeechRate);
        setPhaseState('ready-to-record');
      } catch (error) {
        console.error('Browser TTS error:', error);
        setPhaseState('idle');
      }
    } else {
      // AI TTS
      if (!audioBlob || !audioRef.current) {
        setPhaseState('idle');
        return;
      }

      const url = URL.createObjectURL(audioBlob);
      audioRef.current.src = url;
      
      audioRef.current.onended = () => {
        URL.revokeObjectURL(url);
        setPhaseState('ready-to-record');
      };

      audioRef.current.onerror = () => {
        URL.revokeObjectURL(url);
        setPhaseState('idle');
      };

      await audioRef.current.play();
    }
  };

  // Process and score transcript
  const handleScoreTranscript = useCallback((text: string) => {
    if (!text.trim()) {
      setPhaseState('ready-to-record');
      return;
    }
    
    // Stop and reset to prevent duplication
    stopListening();
    resetTranscript();
    
    // Calculate score
    setPhaseState('processing');
    
    setTimeout(() => {
      const result = calculateScore(line.text_en, text);
      setScoringResult(result);
      setPhaseState('scored');

      // Track weak/strong words
      if (result.overallScore < 60) {
        result.missedWords.forEach(word => {
          dispatch({ type: 'ADD_WEAK_WORD', payload: word });
        });
      } else if (result.overallScore > 85) {
        result.matchedWords.forEach(word => {
          dispatch({ type: 'ADD_STRONG_WORD', payload: word });
        });
      }
    }, 300);
  }, [line.text_en, dispatch, stopListening, resetTranscript]);

  // When speech recognition stops, process the result (same pattern as ConversationPhase)
  useEffect(() => {
    if (!isListening && phaseState === 'recording') {
      const timeout = setTimeout(() => {
        const currentTranscript = transcript || interimTranscript;
        
        if (currentTranscript.trim()) {
          handleScoreTranscript(currentTranscript);
        } else {
          setPhaseState('ready-to-record');
        }
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [isListening, phaseState, transcript, interimTranscript, handleScoreTranscript]);

  // Start recording
  const handleStartRecording = async () => {
    if (!speechSupported) {
      setTextInputMode(true);
      return;
    }

    try {
      setMicPermissionDenied(false);
      resetTranscript();
      setPhaseState('recording');
      
      await startListening();
    } catch (err) {
      console.error('Failed to start recording:', err);
      setMicPermissionDenied(true);
      setTextInputMode(true);
      setPhaseState('ready-to-record');
    }
  };

  // Stop recording manually
  const handleStopRecording = () => {
    stopListening();
    // The effect will process the transcript and reset it
  };

  // Handle text input submit
  const handleTextSubmit = () => {
    if (!textInput.trim()) return;

    const result = calculateScore(line.text_en, textInput.trim());
    setScoringResult(result);
    setPhaseState('scored');

    // Track weak/strong words
    if (result.overallScore < 60) {
      result.missedWords.forEach(word => {
        dispatch({ type: 'ADD_WEAK_WORD', payload: word });
      });
    } else if (result.overallScore > 85) {
      result.matchedWords.forEach(word => {
        dispatch({ type: 'ADD_STRONG_WORD', payload: word });
      });
    }
  };

  // Retry current line
  const handleRetry = () => {
    setScoringResult(null);
    setTextInput('');
    resetTranscript();
    setPhaseState('ready-to-record');
  };

  // Handle next
  const handleNext = () => {
    const score = scoringResult?.overallScore ?? 0;
    onNext(score);
  };

  return (
    <>
      {/* Hidden Audio Element */}
      <audio ref={audioRef} preload="none" />

      <AnimatePresence mode="wait">
        {phaseState === 'scored' && scoringResult ? (
          <motion.div
            key="score"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <GlassCard>
              <ScoreDisplay
                result={scoringResult}
                originalText={line.text_en}
                onRetry={handleRetry}
                onNext={handleNext}
                isLastLine={isLastLine}
              />
            </GlassCard>
          </motion.div>
        ) : (
          <motion.div
            key="practice"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Sentence Card */}
            <GlassCard padding="lg" className="text-center mb-6">
              {/* Speaker Badge */}
              <div className="flex justify-center mb-4">
                <Badge variant={line.speaker === 'A' ? 'primary' : 'secondary'}>
                  Speaker {line.speaker}
                </Badge>
              </div>

              {/* English Text */}
              <p className="text-xl text-white/90 leading-relaxed mb-4">
                {line.text_en}
              </p>

              {/* Farsi Translation */}
              <p className="text-white/50 text-sm font-fa" dir="rtl">
                {line.text_fa}
              </p>

              {/* Grammar Tip */}
              {line.grammar_tip_en && (
                <div className="mt-4 pt-4 border-t border-white/[0.05]">
                  <p className="text-xs text-white/40 mb-1">Grammar tip:</p>
                  <p className="text-sm text-white/60">{line.grammar_tip_en}</p>
                </div>
              )}
            </GlassCard>

            {/* Real-time Transcript - Always show during recording */}
            {phaseState === 'recording' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] min-h-[80px]"
              >
                <p className="text-xs text-white/40 mb-2 font-fa">گفتار شما:</p>
                {transcript || interimTranscript ? (
                  <>
                    <p className="text-white/90 text-lg">{transcript}</p>
                    <p className="text-primary italic">{interimTranscript}</p>
                  </>
                ) : (
                  <p className="text-white/30 italic font-fa">صحبت کنید...</p>
                )}
              </motion.div>
            )}

            {/* Text Input Fallback */}
            {showTextInput && phaseState !== 'recording' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <p className="text-xs text-white/40 mb-2 font-fa text-center">
                  تشخیص صدا پشتیبانی نمی‌شود. تایپ کنید:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="What you heard..."
                    className="flex-1 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50 transition-colors"
                  />
                  <Button
                    variant="primary"
                    onClick={handleTextSubmit}
                    disabled={!textInput.trim()}
                  >
                    ثبت
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Mic Permission Error */}
            {micPermissionDenied && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20"
              >
                <div className="flex items-center gap-2 text-yellow-400">
                  <AlertCircle className="w-5 h-5" />
                  <span className="text-sm font-fa">دسترسی میکروفون داده نشد</span>
                </div>
                <p className="text-xs text-yellow-400/60 mt-1 font-fa">
                  لطفاً دسترسی میکروفون را فعال کنید یا از ورودی متن استفاده کنید.
                </p>
              </motion.div>
            )}

            {/* Control Buttons */}
            <div className="flex flex-col items-center gap-4">
              {/* Play Audio Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handlePlayAudio}
                disabled={!isAudioReady || phaseState === 'playing'}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                  phaseState === 'playing'
                    ? 'bg-primary/30 border-2 border-primary'
                    : isAudioReady
                    ? 'bg-white/[0.08] border border-white/[0.15] hover:bg-white/[0.12]'
                    : 'bg-white/[0.03] border border-white/[0.05] cursor-wait'
                }`}
              >
                {!isAudioReady ? (
                  <Loader2 className="w-6 h-6 text-white/40 animate-spin" />
                ) : phaseState === 'playing' ? (
                  <Pause className="w-6 h-6 text-primary" />
                ) : (
                  <Play className="w-6 h-6 text-white/70 ml-0.5" />
                )}
              </motion.button>
              <span className="text-xs text-white/50 font-fa">پخش</span>

              {/* Recording Section */}
              {(phaseState === 'ready-to-record' || phaseState === 'recording') && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center"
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
                    {isListening ? 'در حال ضبط... (کلیک برای توقف)' : 'شروع ضبط'}
                  </span>

                  {/* Error display */}
                  {error && (
                    <p className="text-xs text-red-400 mt-2 font-fa">
                      خطا: {error}
                    </p>
                  )}

                  {/* Text Input Toggle - Always show */}
                  <button
                    onClick={() => setTextInputMode(true)}
                    className="mt-4 flex items-center gap-2 text-white/40 hover:text-white/60 transition-colors"
                  >
                    <Keyboard className="w-4 h-4" />
                    <span className="text-xs font-fa">ورود متنی</span>
                  </button>
                </motion.div>
              )}

              {/* Processing State */}
              {phaseState === 'processing' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <Loader2 className="w-12 h-12 text-primary animate-spin" />
                  <span className="text-sm text-white/50 font-fa mt-2">
                    در حال بررسی...
                  </span>
                </motion.div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between items-center mt-8">
              <button
                onClick={onBack}
                disabled={!canGoBack}
                className={`flex items-center gap-1 text-sm ${
                  !canGoBack
                    ? 'text-white/20'
                    : 'text-white/50 hover:text-white/70'
                } transition-colors font-fa`}
              >
                <ArrowRight className="w-4 h-4" />
                قبلی
              </button>

              <button
                onClick={onSkip}
                className="flex items-center gap-1 text-sm text-white/40 hover:text-white/60 transition-colors font-fa"
              >
                رد کردن
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function ShadowingPhase() {
  const { state, dispatch } = useApp();
  const { dialogue, settings } = state;

  // Current line tracking
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [lineScores, setLineScores] = useState<Record<string, number>>({});
  const [linesToRepeat, setLinesToRepeat] = useState<number[]>([]);
  const [repeatRound, setRepeatRound] = useState(0);
  const [completedLines, setCompletedLines] = useState<Set<number>>(new Set());

  // Skip confirmation modal
  const [showSkipModal, setShowSkipModal] = useState(false);

  // Current line
  const currentLine = dialogue[currentLineIndex];
  const totalLines = dialogue.length;
  const progressPercent = ((currentLineIndex + 1) / totalLines) * 100;

  // Handle next
  const handleNext = (score: number) => {
    // Mark current line as completed
    setCompletedLines(prev => new Set(prev).add(currentLineIndex));
    setLineScores(prev => ({
      ...prev,
      [currentLine.id]: score,
    }));

    // Check if this line needs to be repeated
    if (score < 60 && repeatRound < 2) {
      setLinesToRepeat(prev => [...prev, currentLineIndex]);
    }

    // Find next line
    if (currentLineIndex < totalLines - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      // Check for lines to repeat
      if (linesToRepeat.length > 0 && repeatRound < 2) {
        const nextRepeatIndex = linesToRepeat[0];
        setLinesToRepeat(prev => prev.slice(1));
        setCurrentLineIndex(nextRepeatIndex);
        setRepeatRound(prev => prev + 1);
      } else {
        // All done - show summary
        handleComplete();
      }
    }
  };

  // Skip line
  const handleSkip = () => {
    setShowSkipModal(false);
    setCompletedLines(prev => new Set(prev).add(currentLineIndex));
    
    if (currentLineIndex < totalLines - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  // Go back
  const handleBack = () => {
    if (currentLineIndex > 0) {
      setCurrentLineIndex(prev => prev - 1);
    }
  };

  // Complete shadowing
  const handleComplete = () => {
    dispatch({ type: 'COMPLETE_SHADOWING' });
    dispatch({ type: 'SET_PHASE', payload: 'roleplay' });
  };

  if (!currentLine) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/50 font-fa">خطایی رخ داده است</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 pt-4 px-4">
      {/* Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-[#0B0F14]/90 backdrop-blur-sm border-b border-white/[0.05] p-3">
        <div className="max-w-lg mx-auto">
          {/* Progress Dots */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-white/50 font-fa">
              جمله {currentLineIndex + 1} از {totalLines}
            </span>
            {linesToRepeat.length > 0 && (
              <span className="text-xs text-yellow-400/70 font-fa">
                {linesToRepeat.length} نیاز به تکرار
              </span>
            )}
          </div>
          
          {/* Progress Bar */}
          <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          
          {/* Line Indicators */}
          <div className="flex justify-between mt-2 px-1">
            {dialogue.map((line, idx) => (
              <div
                key={idx}
                className={`w-2 h-2 rounded-full transition-colors ${
                  completedLines.has(idx)
                    ? lineScores[line.id] >= 85
                      ? 'bg-green-500'
                      : lineScores[line.id] >= 60
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                    : idx === currentLineIndex
                    ? 'bg-primary'
                    : 'bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-24 max-w-lg mx-auto">
        {/* Use key to reset state when line changes */}
        <ShadowingLineContent
          key={currentLine.id}
          line={currentLine}
          onNext={handleNext}
          onSkip={() => setShowSkipModal(true)}
          onBack={handleBack}
          canGoBack={currentLineIndex > 0}
          isLastLine={currentLineIndex >= totalLines - 1 && linesToRepeat.length === 0}
          voiceName={settings.voiceName}
          autoPlaySpeed={settings.autoPlaySpeed}
          ttsEngine={settings.ttsEngine}
          browserVoiceURI={settings.browserVoiceURI}
          browserSpeechRate={settings.browserSpeechRate}
        />
      </div>

      {/* Skip Confirmation Modal */}
      <Modal isOpen={showSkipModal} onClose={() => setShowSkipModal(false)}>
        <div className="p-6 text-center">
          <AlertCircle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white mb-2 font-fa">رد کردن جمله</h3>
          <p className="text-white/60 text-sm font-fa mb-6">
            این جمله بدون امتیاز رد می‌شود. آیا ادامه می‌دهید؟
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setShowSkipModal(false)}
              className="flex-1 py-3 rounded-xl bg-white/[0.05] text-white/70 font-fa hover:bg-white/[0.08] transition-colors"
            >
              انصراف
            </button>
            <button
              onClick={handleSkip}
              className="flex-1 py-3 rounded-xl bg-yellow-500/20 text-yellow-400 font-fa hover:bg-yellow-500/30 transition-colors"
            >
              رد شود
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
