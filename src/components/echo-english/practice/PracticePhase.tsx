'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Eye,
  EyeOff,
  Globe,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DialogueBubble } from './DialogueBubble';
import { GrammarModal } from './GrammarModal';
import { DictionaryModal } from './DictionaryModal';
import { Badge } from '../shared/Badge';
import { PRESET_TOPICS, CEFR_LEVELS } from '@/utils/constants';
import type { DialogueLine } from '@/types';
import { generateSpeech } from '@/services/aiService';
import { saveAudio, getAudio, hasAudio } from '@/services/audioStorage';
import { speakWithBrowser, stopBrowserSpeech, isBrowserSpeaking } from '@/services/browserTTS';

export function PracticePhase() {
  const { state, dispatch } = useApp();
  const { dialogue, settings } = state;

  // Local state
  const [allBlurred, setAllBlurred] = useState(false);
  const [showTranslations, setShowTranslations] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [audioReady, setAudioReady] = useState<Set<string>>(new Set());
  const [audioBlobs, setAudioBlobs] = useState<Map<string, Blob>>(new Map());
  const [linesPlayed, setLinesPlayed] = useState<Set<string>>(new Set());
  const [manuallyUnblurred, setManuallyUnblurred] = useState<Set<string>>(new Set());

  // Modal states
  const [grammarModal, setGrammarModal] = useState<{
    isOpen: boolean;
    tipEn: string;
    tipFa: string;
  }>({ isOpen: false, tipEn: '', tipFa: '' });
  const [dictionaryModal, setDictionaryModal] = useState<{
    isOpen: boolean;
    word: string;
  }>({ isOpen: false, word: '' });

  // Audio refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentPlayIndexRef = useRef<number>(0);
  const playingAllRef = useRef<boolean>(false);

  // Determine if using browser TTS
  const useBrowserTTS = settings.ttsEngine === 'browser';

  // Compute blurred lines from state
  const blurredLines = useMemo(() => {
    if (!allBlurred) return new Set<string>();
    const allIds = dialogue.map(l => l.id);
    // Remove manually unblurred lines
    return new Set(allIds.filter(id => !manuallyUnblurred.has(id)));
  }, [allBlurred, dialogue, manuallyUnblurred]);

  // Generate audio for all lines in background (AI TTS only)
  useEffect(() => {
    if (dialogue.length === 0 || useBrowserTTS) return;

    let cancelled = false;

    const generateAllAudio = async () => {
      for (const line of dialogue) {
        if (cancelled) break;
        
        // Check if already cached
        const cached = await hasAudio(line.id);
        if (cached) {
          const blob = await getAudio(line.id);
          if (blob && !cancelled) {
            setAudioBlobs(prev => new Map(prev).set(line.id, blob));
            setAudioReady(prev => new Set(prev).add(line.id));
          }
          continue;
        }

        // Generate new audio
        try {
          const blob = await generateSpeech(line.text_en, settings.voiceName, settings.autoPlaySpeed);
          if (blob && !cancelled) {
            await saveAudio(line.id, blob);
            setAudioBlobs(prev => new Map(prev).set(line.id, blob));
            setAudioReady(prev => new Set(prev).add(line.id));
          }
        } catch (error) {
          console.error(`Failed to generate audio for line ${line.id}:`, error);
        }

        // Delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    };

    generateAllAudio();

    return () => {
      cancelled = true;
    };
  }, [dialogue, settings.voiceName, settings.autoPlaySpeed, useBrowserTTS]);

  // Audio ready state - all ready immediately for browser TTS
  const audioReadySet = useMemo(() => {
    if (useBrowserTTS) {
      return new Set(dialogue.map(l => l.id));
    }
    return audioReady;
  }, [useBrowserTTS, dialogue, audioReady]);

  // Play a single line
  const playLine = useCallback(async (lineId: string) => {
    const line = dialogue.find(l => l.id === lineId);
    if (!line) return;

    // Stop current audio if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    stopBrowserSpeech();

    if (useBrowserTTS) {
      // Browser TTS
      setCurrentlyPlaying(lineId);
      try {
        await speakWithBrowser(
          line.text_en,
          settings.browserVoiceURI,
          settings.browserSpeechRate
        );
        setLinesPlayed(prev => new Set(prev).add(lineId));
      } catch (error) {
        console.error('Browser TTS error:', error);
      }
      setCurrentlyPlaying(null);
    } else {
      // AI TTS
      const blob = audioBlobs.get(lineId);
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => {
        setCurrentlyPlaying(null);
        setLinesPlayed(prev => new Set(prev).add(lineId));
        URL.revokeObjectURL(url);
      };

      audio.onerror = () => {
        setCurrentlyPlaying(null);
        URL.revokeObjectURL(url);
      };

      setCurrentlyPlaying(lineId);
      await audio.play();
    }
  }, [dialogue, audioBlobs, useBrowserTTS, settings.browserVoiceURI, settings.browserSpeechRate]);

  // Stop playing
  const stopPlaying = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    stopBrowserSpeech();
    setCurrentlyPlaying(null);
    playingAllRef.current = false;
    setPlayingAll(false);
  }, []);

  // Play all lines sequentially
  const playAllLines = useCallback(async () => {
    if (playingAllRef.current) {
      playingAllRef.current = false;
      stopPlaying();
      return;
    }

    playingAllRef.current = true;
    setPlayingAll(true);
    currentPlayIndexRef.current = 0;

    const playNext = async (index: number) => {
      if (index >= dialogue.length || !playingAllRef.current) {
        playingAllRef.current = false;
        setPlayingAll(false);
        setCurrentlyPlaying(null);
        return;
      }

      const line = dialogue[index];
      currentPlayIndexRef.current = index;
      setCurrentlyPlaying(line.id);

      if (useBrowserTTS) {
        // Browser TTS
        try {
          await speakWithBrowser(
            line.text_en,
            settings.browserVoiceURI,
            settings.browserSpeechRate
          );
          setLinesPlayed(prev => new Set(prev).add(line.id));
          if (playingAllRef.current) {
            // Small delay between lines
            await new Promise(resolve => setTimeout(resolve, 300));
            playNext(index + 1);
          }
        } catch (error) {
          console.error('Browser TTS error:', error);
          if (playingAllRef.current) {
            playNext(index + 1);
          }
        }
      } else {
        // AI TTS
        const blob = audioBlobs.get(line.id);
        if (!blob) {
          playNext(index + 1);
          return;
        }

        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          URL.revokeObjectURL(url);
          setLinesPlayed(prev => new Set(prev).add(line.id));
          if (playingAllRef.current) {
            playNext(index + 1);
          }
        };

        audio.onerror = () => {
          URL.revokeObjectURL(url);
          if (playingAllRef.current) {
            playNext(index + 1);
          }
        };

        try {
          await audio.play();
        } catch {
          if (playingAllRef.current) {
            playNext(index + 1);
          }
        }
      }
    };

    await playNext(0);
  }, [dialogue, audioBlobs, stopPlaying, useBrowserTTS, settings.browserVoiceURI, settings.browserSpeechRate]);

  // Stop playing all when component unmounts
  useEffect(() => {
    return () => {
      playingAllRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      stopBrowserSpeech();
    };
  }, []);

  // Handle grammar tip
  const handleGrammarTip = (line: DialogueLine) => {
    setGrammarModal({
      isOpen: true,
      tipEn: line.grammar_tip_en,
      tipFa: line.grammar_tip_fa,
    });
  };

  // Handle word long press
  const handleWordLongPress = (word: string) => {
    setDictionaryModal({ isOpen: true, word });
  };

  // Handle blur toggle for a single line
  const handleLineBlurToggle = (lineId: string) => {
    setManuallyUnblurred(prev => {
      const next = new Set(prev);
      if (next.has(lineId)) {
        next.delete(lineId);
      } else {
        next.add(lineId);
      }
      return next;
    });
  };

  // Toggle all blur
  const toggleAllBlur = () => {
    setAllBlurred(prev => !prev);
    setManuallyUnblurred(new Set());
  };

  // Navigate to next phase
  const handleNextPhase = () => {
    // Check if at least 50% of lines have been played
    const playProgress = linesPlayed.size / dialogue.length;
    if (playProgress < 0.5) {
      return;
    }

    dispatch({ type: 'SET_PHASE', payload: 'shadowing' });
  };

  // Get topic label
  const topicLabel = PRESET_TOPICS.find(t => t.id === settings.topic)?.label_fa || settings.customTopic;
  const levelLabel = CEFR_LEVELS.find(l => l.id === settings.level)?.label_fa || settings.level;

  // Calculate progress
  const playProgress = dialogue.length > 0 ? (linesPlayed.size / dialogue.length) * 100 : 0;
  const canProceed = playProgress >= 50;

  return (
    <div className="min-h-screen pb-36 pt-4 px-4">
      {/* Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 h-1 bg-white/[0.05]">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${playProgress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Header Badges */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <Badge variant="primary">{topicLabel}</Badge>
        <Badge variant="secondary">{levelLabel}</Badge>
        {playingAll && (
          <Badge variant="accent">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              در حال پخش
            </span>
          </Badge>
        )}
      </div>

      {/* Dialogue Chat View */}
      <div className="space-y-2">
        {dialogue.map((line, index) => (
          <DialogueBubble
            key={line.id}
            line={line}
            index={index}
            isActive={currentlyPlaying === line.id}
            isBlurred={blurredLines.has(line.id)}
            showTranslation={showTranslations}
            onPlay={() => playLine(line.id)}
            onStop={stopPlaying}
            audioReady={audioReadySet.has(line.id)}
            audioPlaying={currentlyPlaying === line.id}
            onGrammarTip={() => handleGrammarTip(line)}
            onWordLongPress={handleWordLongPress}
            onBlurToggle={() => handleLineBlurToggle(line.id)}
          />
        ))}
      </div>

      {/* Fixed Action Bar */}
      <div className="fixed bottom-20 left-0 right-0 p-4 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/95 to-transparent">
        <div className="max-w-lg mx-auto">
          {/* Action Buttons Row */}
          <div className="flex gap-2 mb-3">
            {/* Play All Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={playAllLines}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 transition-colors"
            >
              {playingAll ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span className="text-sm font-fa">توقف</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span className="text-sm font-fa">پخش همه</span>
                </>
              )}
            </motion.button>

            {/* Blur Toggle Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={toggleAllBlur}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border transition-colors ${
                allBlurred
                  ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                  : 'bg-white/[0.05] text-white/70 border-white/[0.08] hover:bg-white/[0.08]'
              }`}
            >
              {allBlurred ? (
                <>
                  <Eye className="w-4 h-4" />
                  <span className="text-sm font-fa">نمایش</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span className="text-sm font-fa">مخفی</span>
                </>
              )}
            </motion.button>

            {/* Translation Toggle Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowTranslations(!showTranslations)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border transition-colors ${
                showTranslations
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                  : 'bg-white/[0.05] text-white/70 border-white/[0.08] hover:bg-white/[0.08]'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span className="text-sm font-fa">ترجمه</span>
            </motion.button>
          </div>

          {/* Next Phase Button */}
          <motion.button
            whileHover={{ scale: canProceed ? 1.02 : 1 }}
            whileTap={{ scale: canProceed ? 0.98 : 1 }}
            onClick={handleNextPhase}
            disabled={!canProceed}
            className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-fa transition-colors ${
              canProceed
                ? 'bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30'
                : 'bg-white/[0.03] text-white/30 border border-white/[0.05] cursor-not-allowed'
            }`}
          >
            {canProceed ? (
              <>
                <span>مرحله بعد</span>
                <ArrowLeft className="w-4 h-4" />
              </>
            ) : (
              <>
                <span className="text-white/40">حداقل ۵۰٪ بشنوید</span>
                <span className="text-xs text-white/20">({Math.round(playProgress)}%)</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Grammar Modal */}
      <GrammarModal
        isOpen={grammarModal.isOpen}
        onClose={() => setGrammarModal({ isOpen: false, tipEn: '', tipFa: '' })}
        tipEn={grammarModal.tipEn}
        tipFa={grammarModal.tipFa}
      />

      {/* Dictionary Modal */}
      <DictionaryModal
        isOpen={dictionaryModal.isOpen}
        onClose={() => setDictionaryModal({ isOpen: false, word: '' })}
        word={dictionaryModal.word}
      />
    </div>
  );
}
