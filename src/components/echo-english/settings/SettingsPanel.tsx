'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Volume2, Trash2, Info, Smile, ClipboardCheck, Briefcase, Cpu, Globe } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { VOICE_OPTIONS, TUTOR_PERSONAS } from '@/utils/constants';
import { GlassCard } from '../shared/GlassCard';
import { Button } from '../shared/Button';
import { Modal } from '../shared/Modal';
import { useToast } from '../shared/Toast';
import { getEnglishVoices, BrowserVoice } from '@/services/browserTTS';
import { clearSessionCache } from '@/services/audioStorage';
import type { TTSEngine } from '@/types';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const personaIcons = {
  friendly: Smile,
  strict: ClipboardCheck,
  business: Briefcase,
};

export function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { state, dispatch } = useApp();
  const { settings } = state;
  const toast = useToast();

  const [showClearCacheConfirm, setShowClearCacheConfirm] = useState(false);
  const [showClearHistoryConfirm, setShowClearHistoryConfirm] = useState(false);
  const [browserVoices, setBrowserVoices] = useState<BrowserVoice[]>([]);

  // Load browser voices
  useEffect(() => {
    getEnglishVoices().then(voices => {
      setBrowserVoices(voices);
    });
  }, []);

  const handleVoiceChange = (voiceName: string) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { voiceName },
    });
  };

  const handleTTSEngineChange = (engine: TTSEngine) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { ttsEngine: engine },
    });
  };

  const handleBrowserVoiceChange = (voiceURI: string) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { browserVoiceURI: voiceURI },
    });
  };

  const handleBrowserSpeechRateChange = useCallback((rate: number) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { browserSpeechRate: rate },
    });
  }, [dispatch]);

  const handlePersonaChange = (persona: string) => {
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { tutorPersona: persona as never },
    });
  };

  const handleClearCache = async () => {
    try {
      clearSessionCache();
      toast.success('کش صدا پاک شد');
    } catch {
      toast.error('خطا در پاک کردن کش');
    }
    setShowClearCacheConfirm(false);
  };

  const handleClearHistory = () => {
    dispatch({
      type: 'RESTORE_STATE',
      payload: {
        progress: {
          streak: 0,
          lastSessionDate: '',
          totalSessions: 0,
          wordsLearned: [],
          weakWords: [],
          pronunciationHistory: {},
          sessionHistory: [],
        },
      },
    });
    toast.success('تاریخچه پاک شد');
    setShowClearHistoryConfirm(false);
  };

  // Find selected browser voice name
  const selectedBrowserVoice = browserVoices.find(v => v.voiceURI === settings.browserVoiceURI);

  // Safely access browser speech settings with defaults
  const browserSpeechRate = settings.browserSpeechRate ?? 1;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-black/60 backdrop-blur-[8px]"
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            {/* Panel */}
            <motion.div
              className="absolute right-0 top-0 bottom-0 w-full max-w-sm overflow-y-auto scrollbar-thin"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            >
              <GlassCard padding="lg" className="min-h-screen rounded-none border-r-0">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white font-fa">تنظیمات</h2>
                  <button
                    onClick={onClose}
                    className="p-2 rounded-full bg-white/[0.05] text-white/70 hover:text-white hover:bg-white/[0.1] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* TTS Engine Selection */}
                  <section>
                    <h3 className="text-sm font-medium text-white/50 mb-3 font-fa flex items-center gap-2">
                      <Cpu className="w-4 h-4" />
                      موتور تولید صدا
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleTTSEngineChange('ai')}
                        className={`
                          p-3 rounded-xl text-center font-fa
                          transition-colors duration-200
                          ${
                            settings.ttsEngine === 'ai'
                              ? 'bg-[#6C8EFF]/20 border border-[#6C8EFF]/30 text-white'
                              : 'bg-white/[0.03] border border-white/[0.08] text-white/70 hover:bg-white/[0.06]'
                          }
                        `}
                      >
                        <Cpu className="w-5 h-5 mx-auto mb-1" />
                        <span className="text-sm">AI TTS</span>
                        <span className="block text-[10px] text-white/50 mt-1">کیفیت بالا</span>
                      </button>
                      <button
                        onClick={() => handleTTSEngineChange('browser')}
                        className={`
                          p-3 rounded-xl text-center font-fa
                          transition-colors duration-200
                          ${
                            settings.ttsEngine === 'browser'
                              ? 'bg-[#6C8EFF]/20 border border-[#6C8EFF]/30 text-white'
                              : 'bg-white/[0.03] border border-white/[0.08] text-white/70 hover:bg-white/[0.06]'
                          }
                        `}
                      >
                        <Globe className="w-5 h-5 mx-auto mb-1" />
                        <span className="text-sm">Browser TTS</span>
                        <span className="block text-[10px] text-white/50 mt-1">سریع و آفلاین</span>
                      </button>
                    </div>
                  </section>

                  {/* AI Voice Selection - only show when AI TTS is selected */}
                  {settings.ttsEngine === 'ai' && (
                    <section>
                      <h3 className="text-sm font-medium text-white/50 mb-3 font-fa flex items-center gap-2">
                        <Volume2 className="w-4 h-4" />
                        صدا
                      </h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                        {VOICE_OPTIONS.map((voice) => (
                          <button
                            key={voice.id}
                            onClick={() => handleVoiceChange(voice.id)}
                            className={`
                              w-full p-3 rounded-xl text-right font-fa
                              transition-colors duration-200
                              ${
                                settings.voiceName === voice.id
                                  ? 'bg-[#6C8EFF]/20 border border-[#6C8EFF]/30 text-white'
                                  : 'bg-white/[0.03] border border-white/[0.08] text-white/70 hover:bg-white/[0.06]'
                              }
                            `}
                          >
                            {voice.label}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Browser Voice Selection - only show when Browser TTS is selected */}
                  {settings.ttsEngine === 'browser' && (
                    <>
                      <section>
                        <h3 className="text-sm font-medium text-white/50 mb-3 font-fa flex items-center gap-2">
                          <Globe className="w-4 h-4" />
                          صدای مرورگر
                        </h3>
                        {browserVoices.length === 0 ? (
                          <p className="text-sm text-white/40 font-fa p-3 bg-white/[0.03] rounded-xl">
                            صدای انگلیسی یافت نشد
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                            {browserVoices.map((voice) => (
                              <button
                                key={voice.voiceURI}
                                onClick={() => handleBrowserVoiceChange(voice.voiceURI)}
                                className={`
                                  w-full p-3 rounded-xl text-right
                                  transition-colors duration-200
                                  ${
                                    settings.browserVoiceURI === voice.voiceURI
                                      ? 'bg-[#6C8EFF]/20 border border-[#6C8EFF]/30 text-white'
                                      : 'bg-white/[0.03] border border-white/[0.08] text-white/70 hover:bg-white/[0.06]'
                                  }
                                `}
                              >
                                <span className="text-sm">{voice.name}</span>
                                <span className="block text-[10px] text-white/40 mt-0.5">
                                  {voice.lang} {voice.localService ? '(محلی)' : '(آنلاین)'}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </section>

                      {/* Browser Speech Rate */}
                      <section>
                        <h3 className="text-sm font-medium text-white/50 mb-3 font-fa">
                          سرعت گفتار
                        </h3>
                        <div className="space-y-3">
                          <div className="flex justify-center">
                            <span className="text-2xl font-bold text-[#6C8EFF]">
                              {browserSpeechRate.toFixed(1)}x
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0.5"
                            max="2"
                            step="0.1"
                            value={browserSpeechRate}
                            onChange={(e) => handleBrowserSpeechRateChange(parseFloat(e.target.value))}
                            className="w-full h-2 bg-white/[0.1] rounded-full appearance-none cursor-pointer
                              [&::-webkit-slider-thumb]:appearance-none
                              [&::-webkit-slider-thumb]:w-5
                              [&::-webkit-slider-thumb]:h-5
                              [&::-webkit-slider-thumb]:rounded-full
                              [&::-webkit-slider-thumb]:bg-[#6C8EFF]
                              [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(108,142,255,0.5)]
                              [&::-webkit-slider-thumb]:cursor-pointer"
                          />
                          <div className="flex justify-between text-xs text-white/40">
                            <span>آهسته</span>
                            <span>عادی</span>
                            <span>سریع</span>
                          </div>
                        </div>
                      </section>
                    </>
                  )}

                  {/* Tutor Persona */}
                  <section>
                    <h3 className="text-sm font-medium text-white/50 mb-3 font-fa">
                      سبک معلم
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {TUTOR_PERSONAS.map((persona) => {
                        const Icon = personaIcons[persona.id as keyof typeof personaIcons] || Smile;
                        const isActive = settings.tutorPersona === persona.id;

                        return (
                          <button
                            key={persona.id}
                            onClick={() => handlePersonaChange(persona.id)}
                            className={`
                              flex flex-col items-center gap-2 p-3 rounded-xl
                              transition-colors duration-200
                              ${
                                isActive
                                  ? 'bg-[#6C8EFF]/20 border border-[#6C8EFF]/30'
                                  : 'bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.06]'
                              }
                            `}
                          >
                            <Icon
                              className={`w-6 h-6 ${
                                isActive ? 'text-[#6C8EFF]' : 'text-white/50'
                              }`}
                            />
                            <span
                              className={`text-xs font-fa ${
                                isActive ? 'text-[#6C8EFF]' : 'text-white/50'
                              }`}
                            >
                              {persona.label_fa}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Data Management */}
                  <section>
                    <h3 className="text-sm font-medium text-white/50 mb-3 font-fa flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      داده‌ها
                    </h3>
                    <div className="space-y-2">
                      <Button
                        variant="secondary"
                        fullWidth
                        onClick={() => setShowClearCacheConfirm(true)}
                        className="justify-start font-fa"
                      >
                        پاک کردن کش صدا
                      </Button>
                      <Button
                        variant="secondary"
                        fullWidth
                        onClick={() => setShowClearHistoryConfirm(true)}
                        className="justify-start font-fa"
                      >
                        پاک کردن تاریخچه
                      </Button>
                    </div>
                  </section>

                  {/* About */}
                  <section>
                    <h3 className="text-sm font-medium text-white/50 mb-3 font-fa flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      درباره
                    </h3>
                    <GlassCard padding="sm" className="text-center">
                      <p className="text-sm text-white/50 font-fa">
                        EchoEnglish
                      </p>
                      <p className="text-xs text-white/30 mt-1">
                        نسخه 1.0.0
                      </p>
                    </GlassCard>
                  </section>
                </div>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear Cache Confirmation */}
      <Modal
        isOpen={showClearCacheConfirm}
        onClose={() => setShowClearCacheConfirm(false)}
        title="پاک کردن کش صدا"
        size="sm"
      >
        <p className="text-white/70 font-fa mb-4">
          آیا از پاک کردن کش صدا مطمئن هستید؟
        </p>
        <div className="flex gap-2 justify-end">
          <Button
            variant="ghost"
            onClick={() => setShowClearCacheConfirm(false)}
          >
            انصراف
          </Button>
          <Button variant="danger" onClick={handleClearCache}>
            پاک کردن
          </Button>
        </div>
      </Modal>

      {/* Clear History Confirmation */}
      <Modal
        isOpen={showClearHistoryConfirm}
        onClose={() => setShowClearHistoryConfirm(false)}
        title="پاک کردن تاریخچه"
        size="sm"
      >
        <p className="text-white/70 font-fa mb-4">
          آیا از پاک کردن تمام تاریخچه و پیشرفت مطمئن هستید؟
        </p>
        <div className="flex gap-2 justify-end">
          <Button
            variant="ghost"
            onClick={() => setShowClearHistoryConfirm(false)}
          >
            انصراف
          </Button>
          <Button variant="danger" onClick={handleClearHistory}>
            پاک کردن
          </Button>
        </div>
      </Modal>
    </>
  );
}
