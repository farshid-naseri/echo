'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Square,
  Phone,
  PhoneOff,
  Keyboard,
  Send,
  Sparkles,
  Bot,
  Check,
  Smile,
  Ruler,
  Briefcase,
  Radio,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { GlassCard } from '../shared/GlassCard';
import { Badge } from '../shared/Badge';
import { Button } from '../shared/Button';
import { Waveform } from '../shared/Waveform';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { 
  initChatSession, 
  sendChatMessage, 
  generateSpeech,
  generateSuggestions 
} from '@/services/aiService';
import { speakWithBrowser } from '@/services/browserTTS';
import type { TutorPersona, TTSEngine, ConversationMode } from '@/types';

// Types
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  correction?: {
    original: string;
    corrected: string;
    tip?: string;
  };
}

interface ConversationStats {
  duration: number;
  messagesExchanged: number;
  correctionsMade: number;
  newVocabulary: string[];
  fluencyRating: number;
}

// Parse correction from message
function parseCorrection(content: string): { content: string; correction?: { original: string; corrected: string; tip?: string } } {
  const correctionMatch = content.match(/\[CORRECTION:\s*(.+?)\s*→\s*(.+?)\]/);
  
  if (correctionMatch) {
    const cleanContent = content.replace(/\[CORRECTION:.+?\]/, '').trim();
    return {
      content: cleanContent,
      correction: {
        original: correctionMatch[1],
        corrected: correctionMatch[2],
      },
    };
  }
  
  return { content };
}

// Mode selection screen
function ModeSelection({
  onSelectMode,
}: {
  onSelectMode: (mode: ConversationMode) => void;
}) {
  const modes = [
    {
      id: 'normal' as const,
      icon: MessageCircle,
      title: 'حالت نرمال',
      description: 'مکالمه با نمایش پیام‌ها و پیشنهادات',
      features: ['نمایش کامل مکالمه', 'پیشنهاد جملات', 'امکان تایپ'],
    },
    {
      id: 'stream' as const,
      icon: Radio,
      title: 'حالت استریم',
      description: 'مکالمه زنده بدون نمایش متن',
      features: ['تجربه واقعی‌تر', 'بدون نمایش متن', 'فقط صدا'],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center mx-auto mb-4">
            <Bot className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white font-fa mb-2">مکالمه با Echo</h2>
          <p className="text-white/50 text-sm font-fa">حالت مکالمه را انتخاب کنید</p>
        </div>

        {/* Mode options */}
        <div className="space-y-4">
          {modes.map((mode, index) => {
            const Icon = mode.icon;
            
            return (
              <motion.button
                key={mode.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectMode(mode.id)}
                className="w-full p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.06] hover:border-primary/30 transition-all text-right"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-white mb-1">{mode.title}</h3>
                    <p className="text-sm text-white/50 font-fa mb-3">{mode.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {mode.features.map((feature, i) => (
                        <span
                          key={i}
                          className="text-xs px-2 py-1 rounded-full bg-white/[0.05] text-white/40"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

// Typing indicator
function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-2">
      <span className="text-white/50 text-sm font-fa">Echo در حال فکر کردن</span>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full bg-primary"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
          />
        ))}
      </div>
    </div>
  );
}

// Message bubble
function MessageBubble({ message, isPlaying, onPlay }: {
  message: Message;
  isPlaying: boolean;
  onPlay?: () => void;
}) {
  const isUser = message.role === 'user';
  const parsed = useMemo(() => 
    isUser ? { content: message.content } : parseCorrection(message.content),
    [message.content, isUser]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}
    >
      <div
        className={`max-w-[85%] relative ${
          isUser
            ? 'bg-[#6C8EFF]/10 border border-[#6C8EFF]/20'
            : 'bg-white/[0.05] border border-white/[0.08]'
        } rounded-2xl p-4`}
      >
        {!isUser && (
          <div className="flex items-center gap-2 mb-2">
            <Bot className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary">Echo</span>
          </div>
        )}

        <p className="text-white/90">{parsed.content}</p>

        {parsed.correction && (
          <div className="mt-3 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <p className="text-xs text-yellow-400 font-fa mb-1">اصلاح:</p>
            <p className="text-sm text-yellow-400/80">
              <span className="line-through text-red-400">{parsed.correction.original}</span>
              {' → '}
              <span className="text-green-400">{parsed.correction.corrected}</span>
            </p>
          </div>
        )}

        <p className="text-xs text-white/30 mt-2">
          {message.timestamp.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
        </p>

        {!isUser && onPlay && (
          <button
            onClick={onPlay}
            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center"
          >
            {isPlaying ? (
              <Waveform isActive color="#6C8EFF" size="sm" />
            ) : (
              <Sparkles className="w-4 h-4 text-primary" />
            )}
          </button>
        )}
      </div>
    </motion.div>
  );
}

// Suggestions
function Suggestions({
  suggestions,
  onSelect,
}: {
  suggestions: string[];
  onSelect: (text: string) => void;
}) {
  if (suggestions.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-2 justify-center flex-wrap"
    >
      {suggestions.map((suggestion, idx) => (
        <motion.button
          key={idx}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelect(suggestion)}
          className="px-3 py-2 rounded-full bg-white/[0.05] border border-white/[0.1] text-white/70 text-sm hover:bg-white/[0.1] transition-colors"
        >
          {suggestion}
        </motion.button>
      ))}
    </motion.div>
  );
}

// Duration counter component
function DurationCounter({ startTime }: { startTime: number }) {
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  return (
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mt-2 text-sm text-white/40 font-mono"
    >
      {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
    </motion.p>
  );
}

// Stream mode live conversation UI
function StreamModeConversation({
  onEnd,
  voiceName,
  autoPlaySpeed,
  ttsEngine,
  browserVoiceURI,
  browserSpeechRate,
  persona,
}: {
  onEnd: (stats: ConversationStats) => void;
  voiceName: string;
  autoPlaySpeed: number;
  ttsEngine: TTSEngine;
  browserVoiceURI: string;
  browserSpeechRate: number;
  persona: TutorPersona;
}) {
  const { state, dispatch } = useApp();
  const { settings, dialogue } = state;

  // Conversation state
  const [isActive, setIsActive] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListeningState] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isStopping, setIsStopping] = useState(false);

  // Stats
  const startTime = useRef(Date.now());
  const messagesCount = useRef(0);

  // Audio
  const audioRef = useRef<HTMLAudioElement>(null);

  // Speech recognition
  const {
    isListening: micIsActive,
    transcript,
    interimTranscript,
    isSupported: speechSupported,
    start: startListening,
    stop: stopListening,
    reset: resetTranscript,
  } = useSpeechRecognition('en-US', true);

  // Determine if using browser TTS
  const useBrowserTTS = ttsEngine === 'browser';

  // Initialize chat session
  useEffect(() => {
    initChatSession(settings, dialogue);
  }, [settings, dialogue]);

  // Update listening state
  useEffect(() => {
    setIsListeningState(micIsActive);
  }, [micIsActive]);

  // Play audio
  const playAudio = useCallback(async (text: string): Promise<void> => {
    return new Promise(async (resolve, reject) => {
      try {
        setIsSpeaking(true);

        if (useBrowserTTS) {
          await speakWithBrowser(text, browserVoiceURI, browserSpeechRate);
          setIsSpeaking(false);
          resolve();
        } else {
          const blob = await generateSpeech(text, voiceName, autoPlaySpeed);
          if (blob && audioRef.current) {
            const url = URL.createObjectURL(blob);
            audioRef.current.src = url;
            audioRef.current.onended = () => {
              URL.revokeObjectURL(url);
              setIsSpeaking(false);
              resolve();
            };
            audioRef.current.onerror = () => {
              URL.revokeObjectURL(url);
              setIsSpeaking(false);
              reject();
            };
            await audioRef.current.play();
          } else {
            setIsSpeaking(false);
            reject();
          }
        }
      } catch (error) {
        console.error('TTS error:', error);
        setIsSpeaking(false);
        reject();
      }
    });
  }, [voiceName, autoPlaySpeed, useBrowserTTS, browserVoiceURI, browserSpeechRate]);

  // Process user speech and get AI response
  const processUserSpeech = useCallback(async (text: string) => {
    if (!text.trim()) return;

    setIsThinking(true);
    messagesCount.current += 1;

    try {
      const response = await sendChatMessage(text, {
        ...settings,
        tutorPersona: persona,
      });

      messagesCount.current += 1;
      setIsThinking(false);

      const parsed = parseCorrection(response);
      if (parsed.content) {
        await playAudio(parsed.content);
      }

      // Continue listening after AI speaks (if still active)
      if (isActive && !isStopping) {
        setTimeout(() => {
          if (isActive && !isThinking && !isSpeaking) {
            startListening();
          }
        }, 500);
      }
    } catch (error) {
      console.error('Chat error:', error);
      setIsThinking(false);
    }
  }, [settings, persona, playAudio, isActive, isStopping, startListening, isThinking, isSpeaking]);

  // Handle transcript when speech ends
  useEffect(() => {
    if (!micIsActive && isActive && !isThinking && !isSpeaking && !isStopping) {
      const timeout = setTimeout(() => {
        const currentTranscript = transcript || interimTranscript;
        if (currentTranscript.trim()) {
          processUserSpeech(currentTranscript);
          resetTranscript();
        }
      }, 500);

      return () => clearTimeout(timeout);
    }
  }, [micIsActive, isActive, isThinking, isSpeaking, isStopping, transcript, interimTranscript, processUserSpeech, resetTranscript]);

  // Start/stop conversation
  const toggleConversation = useCallback(async () => {
    if (isActive) {
      // Stop conversation
      setIsStopping(true);
      stopListening();
      setIsActive(false);

      const stats: ConversationStats = {
        duration: Date.now() - startTime.current,
        messagesExchanged: messagesCount.current,
        correctionsMade: 0,
        newVocabulary: [],
        fluencyRating: 75,
      };

      dispatch({ type: 'COMPLETE_CONVERSATION' });
      dispatch({ type: 'END_SESSION' });
      onEnd(stats);
    } else {
      // Start conversation
      setIsStopping(false);
      setIsActive(true);
      setHasStarted(true);

      // Play welcome message FIRST, then start listening
      const welcomeText = `Hello! I'm Echo. Let's have a conversation. How are you today?`;
      
      try {
        await playAudio(welcomeText);
        
        // Now start listening after welcome is done
        setTimeout(() => {
          startListening();
        }, 300);
      } catch (error) {
        console.error('Welcome audio failed:', error);
        // Still try to start listening
        startListening();
      }
    }
  }, [isActive, stopListening, playAudio, startListening, dispatch, onEnd]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {/* Hidden Audio */}
      <audio ref={audioRef} preload="none" />

      {/* Main circle */}
      <div className="relative flex flex-col items-center">
        {/* Outer rings animation */}
        <AnimatePresence>
          {isActive && hasStarted && (
            <>
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 1, opacity: 0.3 }}
                  animate={{ 
                    scale: [1, 1.5, 1],
                    opacity: [0.3, 0, 0.3],
                  }}
                  transition={{ 
                    duration: 3,
                    repeat: Infinity,
                    delay: i * 1,
                  }}
                  className="absolute w-48 h-48 rounded-full border-2 border-primary/30"
                />
              ))}
            </>
          )}
        </AnimatePresence>

        {/* Main button */}
        <motion.button
          onClick={toggleConversation}
          animate={{
            scale: isActive ? [1, 1.05, 1] : 1,
          }}
          transition={{
            duration: 2,
            repeat: isActive ? Infinity : 0,
          }}
          className={`relative w-48 h-48 rounded-full flex items-center justify-center transition-all ${
            isActive
              ? isListening
                ? 'bg-gradient-to-br from-red-500/30 to-red-600/30 border-2 border-red-500/50'
                : isThinking
                ? 'bg-gradient-to-br from-yellow-500/30 to-yellow-600/30 border-2 border-yellow-500/50'
                : isSpeaking
                ? 'bg-gradient-to-br from-green-500/30 to-green-600/30 border-2 border-green-500/50'
                : 'bg-gradient-to-br from-primary/30 to-purple-500/30 border-2 border-primary/50'
              : 'bg-gradient-to-br from-primary/20 to-purple-500/20 border-2 border-white/[0.15] hover:border-primary/50'
          }`}
        >
          {/* Inner glow */}
          <div className={`absolute inset-4 rounded-full ${
            isActive
              ? isListening
                ? 'bg-red-500/10'
                : isThinking
                ? 'bg-yellow-500/10'
                : isSpeaking
                ? 'bg-green-500/10'
                : 'bg-primary/10'
              : 'bg-white/[0.02]'
          }`} />

          {/* Icon */}
          {isActive ? (
            <motion.div
              animate={{ rotate: isThinking ? 360 : 0 }}
              transition={{ duration: 2, repeat: isThinking ? Infinity : 0, ease: 'linear' }}
            >
              {isListening ? (
                <Mic className="w-16 h-16 text-red-400" />
              ) : isThinking ? (
                <Bot className="w-16 h-16 text-yellow-400" />
              ) : isSpeaking ? (
                <Bot className="w-16 h-16 text-green-400" />
              ) : (
                <PhoneOff className="w-16 h-16 text-white/70" />
              )}
            </motion.div>
          ) : (
            <Phone className="w-16 h-16 text-white/70" />
          )}
        </motion.button>

        {/* Status text */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 text-lg font-fa text-white/70"
        >
          {!isActive
            ? 'برای شروع مکالمه کلیک کنید'
            : isListening
            ? 'در حال گوش دادن...'
            : isThinking
            ? 'در حال فکر کردن...'
            : isSpeaking
            ? 'در حال صحبت...'
            : 'کلیک برای پایان'}
        </motion.p>

        {/* Duration */}
        {isActive && <DurationCounter startTime={startTime.current} />}
      </div>
    </div>
  );
}

// Normal mode conversation
function NormalModeConversation({
  onEnd,
  voiceName,
  autoPlaySpeed,
  ttsEngine,
  browserVoiceURI,
  browserSpeechRate,
  persona,
}: {
  onEnd: (stats: ConversationStats) => void;
  voiceName: string;
  autoPlaySpeed: number;
  ttsEngine: TTSEngine;
  browserVoiceURI: string;
  browserSpeechRate: number;
  persona: TutorPersona;
}) {
  const { state, dispatch } = useApp();
  const { settings, dialogue } = state;

  // Messages
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [currentAudio, setCurrentAudio] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Mode
  const [textMode, setTextMode] = useState(false);
  const [textInput, setTextInput] = useState('');

  // Stats
  const startTime = useRef(Date.now());
  const messagesRef = useRef<Message[]>([]);

  // Audio
  const audioRef = useRef<HTMLAudioElement>(null);

  // Speech recognition - with pause tolerance for normal mode too
  const {
    isListening,
    transcript,
    interimTranscript,
    isSupported: speechSupported,
    start: startListening,
    stop: stopListening,
    reset: resetTranscript,
  } = useSpeechRecognition('en-US', true);

  // Determine if using browser TTS
  const useBrowserTTS = ttsEngine === 'browser';

  // Initialize chat session
  useEffect(() => {
    initChatSession(settings, dialogue);
    
    const welcomeMessage: Message = {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I'm Echo, your English tutor. Let's talk about ${settings.topic || 'various topics'}. How are you feeling today?`,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
    messagesRef.current = [welcomeMessage];
  }, [settings, dialogue]);

  // Play audio
  const playAudio = useCallback(async (text: string) => {
    try {
      setCurrentAudio(text);
      setIsPlaying(true);

      if (useBrowserTTS) {
        try {
          await speakWithBrowser(text, browserVoiceURI, browserSpeechRate);
          setIsPlaying(false);
          setCurrentAudio(null);
        } catch (error) {
          console.error('Browser TTS error:', error);
          setIsPlaying(false);
          setCurrentAudio(null);
        }
      } else {
        const blob = await generateSpeech(text, voiceName, autoPlaySpeed);
        if (blob && audioRef.current) {
          const url = URL.createObjectURL(blob);
          audioRef.current.src = url;
          audioRef.current.onended = () => {
            URL.revokeObjectURL(url);
            setIsPlaying(false);
            setCurrentAudio(null);
          };
          await audioRef.current.play();
        }
      }
    } catch (error) {
      console.error('TTS error:', error);
      setIsPlaying(false);
      setCurrentAudio(null);
    }
  }, [voiceName, autoPlaySpeed, useBrowserTTS, browserVoiceURI, browserSpeechRate]);

  // End conversation
  const endConversation = useCallback(() => {
    const stats: ConversationStats = {
      duration: Date.now() - startTime.current,
      messagesExchanged: messagesRef.current.length,
      correctionsMade: messagesRef.current.filter(m => 
        m.role === 'assistant' && parseCorrection(m.content).correction
      ).length,
      newVocabulary: [],
      fluencyRating: 75,
    };
    
    dispatch({ type: 'COMPLETE_CONVERSATION' });
    dispatch({ type: 'END_SESSION' });
    onEnd(stats);
  }, [dispatch, onEnd]);

  // Send message
  const handleSendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;

    if (isListening) {
      stopListening();
    }
    resetTranscript();
    setSuggestions([]);

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    messagesRef.current = [...messagesRef.current, userMessage];
    setIsTyping(true);

    try {
      const response = await sendChatMessage(text, {
        ...settings,
        tutorPersona: persona,
      });

      const aiMessage: Message = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, aiMessage]);
      messagesRef.current = [...messagesRef.current, aiMessage];
      setIsTyping(false);

      const parsed = parseCorrection(response);
      if (parsed.content) {
        playAudio(parsed.content);
      }

      if (messagesRef.current.length >= 20) {
        setTimeout(() => endConversation(), 2000);
      }
    } catch (error) {
      console.error('Chat error:', error);
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'پاسخی دریافت نشد. دوباره تلاش کنید.',
        timestamp: new Date(),
      }]);
    }
  }, [isListening, stopListening, resetTranscript, settings, persona, playAudio, endConversation]);

  // Generate contextual suggestions
  const generateContextualSuggestions = useCallback(async () => {
    const lastMessages = messages.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n');
    const result = await generateSuggestions(lastMessages, settings.level);
    setSuggestions(result);
  }, [messages, settings.level]);

  // When speech recognition stops, process the result
  useEffect(() => {
    if (!isListening) {
      const timeout = setTimeout(() => {
        const currentTranscript = transcript || interimTranscript;
        
        if (currentTranscript.trim()) {
          handleSendMessage(currentTranscript);
        }
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [isListening, transcript, interimTranscript, handleSendMessage]);

  // Show suggestions after delay
  useEffect(() => {
    if (!isTyping && messages.length > 0 && !isListening) {
      const timer = setTimeout(() => {
        generateContextualSuggestions();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isTyping, messages.length, isListening, generateContextualSuggestions]);

  // Start recording
  const handleStartRecording = useCallback(async () => {
    if (!speechSupported) {
      setTextMode(true);
      return;
    }
    
    try {
      resetTranscript();
      await startListening();
    } catch {
      setTextMode(true);
    }
  }, [speechSupported, resetTranscript, startListening]);

  // Stop recording
  const handleStopRecording = useCallback(() => {
    stopListening();
  }, [stopListening]);

  // Select suggestion
  const handleSelectSuggestion = useCallback((text: string) => {
    setSuggestions([]);
    handleSendMessage(text);
  }, [handleSendMessage]);

  // Scroll to bottom
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hidden Audio */}
      <audio ref={audioRef} preload="none" />

      {/* Header */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-[#0B0F14]/90 backdrop-blur-sm border-b border-white/[0.05] p-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div
              animate={isPlaying ? { scale: [1, 1.1, 1] } : {}}
              transition={{ repeat: Infinity, duration: 1 }}
              className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center"
            >
              <Bot className="w-6 h-6 text-white" />
            </motion.div>
            <div>
              <p className="text-white font-medium">Echo</p>
              <p className="text-xs text-white/50">
                {isTyping ? 'در حال تایپ...' : isPlaying ? 'در حال صحبت...' : isListening ? 'گوش می‌دهد...' : 'آماده'}
              </p>
            </div>
          </div>
          <button
            onClick={endConversation}
            className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center"
          >
            <PhoneOff className="w-5 h-5 text-red-400" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto pt-24 pb-48 px-4">
        <div className="max-w-lg mx-auto">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isPlaying={currentAudio === parseCorrection(message.content).content}
              onPlay={() => {
                const parsed = parseCorrection(message.content);
                if (parsed.content) playAudio(parsed.content);
              }}
            />
          ))}
          
          {isTyping && (
            <div className="flex justify-start mb-3">
              <GlassCard padding="sm">
                <TypingIndicator />
              </GlassCard>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggestions */}
      {!isTyping && !isListening && suggestions.length > 0 && (
        <div className="fixed bottom-36 left-0 right-0 px-4">
          <div className="max-w-lg mx-auto">
            <Suggestions suggestions={suggestions} onSelect={handleSelectSuggestion} />
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#0B0F14] to-transparent">
        <div className="max-w-lg mx-auto">
          {textMode ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-3 rounded-xl bg-white/[0.05] border border-white/[0.1] text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && textInput.trim()) {
                    handleSendMessage(textInput);
                    setTextInput('');
                  }
                }}
              />
              <Button
                variant="primary"
                onClick={() => {
                  handleSendMessage(textInput);
                  setTextInput('');
                }}
                disabled={!textInput.trim()}
              >
                <Send className="w-5 h-5" />
              </Button>
              <button
                onClick={() => setTextMode(false)}
                className="w-12 h-12 rounded-xl bg-white/[0.05] flex items-center justify-center"
              >
                <Mic className="w-5 h-5 text-white/50" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setTextMode(true)}
                className="w-12 h-12 rounded-xl bg-white/[0.05] flex items-center justify-center"
              >
                <Keyboard className="w-5 h-5 text-white/50" />
              </button>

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

              {(transcript || interimTranscript) && (
                <div className="absolute bottom-28 left-4 right-4">
                  <div className="max-w-lg mx-auto p-3 rounded-xl bg-white/[0.05] border border-white/[0.1]">
                    <p className="text-white/70">{transcript}</p>
                    <p className="text-white/40 italic">{interimTranscript}</p>
                  </div>
                </div>
              )}

              <div className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Summary screen
function ConversationSummary({
  stats,
  onContinue,
}: {
  stats: ConversationStats;
  onContinue: () => void;
}) {
  const durationMinutes = Math.round(stats.duration / 60000);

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
          
          <h2 className="text-2xl font-bold text-white font-fa mb-2">مکالمه تمام شد!</h2>
          <p className="text-white/50 text-sm font-fa mb-6">آفرین! یک مکالمه کامل داشتید</p>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <p className="text-xs text-white/40 mb-1 font-fa">مدت مکالمه</p>
              <p className="text-2xl font-bold text-white">{durationMinutes} دقیقه</p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <p className="text-2xl font-bold text-white">{stats.messagesExchanged}</p>
                <p className="text-xs text-white/40 font-fa">پیام</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <p className="text-2xl font-bold text-white">{stats.correctionsMade}</p>
                <p className="text-xs text-white/40 font-fa">اصلاح</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                <p className="text-2xl font-bold text-white">{stats.fluencyRating}%</p>
                <p className="text-xs text-white/40 font-fa">روانی</p>
              </div>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            className="mt-6"
            onClick={onContinue}
          >
            مشاهده خلاصه کامل
          </Button>
        </GlassCard>
      </motion.div>
    </div>
  );
}

// Main component
export function ConversationPhase() {
  const { state, dispatch } = useApp();
  const [selectedMode, setSelectedMode] = useState<ConversationMode | null>(null);
  const [completed, setCompleted] = useState(false);
  const [stats, setStats] = useState<ConversationStats | null>(null);

  const { settings } = state;

  const handleSelectMode = useCallback((mode: ConversationMode) => {
    setSelectedMode(mode);
    dispatch({ type: 'UPDATE_SETTINGS', payload: { conversationMode: mode } });
  }, [dispatch]);

  const handleEnd = useCallback((conversationStats: ConversationStats) => {
    setStats(conversationStats);
    setCompleted(true);
  }, []);

  const handleContinue = useCallback(() => {
    dispatch({ type: 'SET_PHASE', payload: 'summary' });
  }, [dispatch]);

  // Show summary
  if (completed && stats) {
    return <ConversationSummary stats={stats} onContinue={handleContinue} />;
  }

  // Show mode selection if no mode selected
  if (!selectedMode) {
    return <ModeSelection onSelectMode={handleSelectMode} />;
  }

  // Stream mode
  if (selectedMode === 'stream') {
    return (
      <StreamModeConversation
        onEnd={handleEnd}
        voiceName={settings.voiceName}
        autoPlaySpeed={settings.autoPlaySpeed}
        ttsEngine={settings.ttsEngine}
        browserVoiceURI={settings.browserVoiceURI}
        browserSpeechRate={settings.browserSpeechRate}
        persona={settings.tutorPersona}
      />
    );
  }

  // Normal mode
  return (
    <NormalModeConversation
      onEnd={handleEnd}
      voiceName={settings.voiceName}
      autoPlaySpeed={settings.autoPlaySpeed}
      ttsEngine={settings.ttsEngine}
      browserVoiceURI={settings.browserVoiceURI}
      browserSpeechRate={settings.browserSpeechRate}
      persona={settings.tutorPersona}
    />
  );
}
