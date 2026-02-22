'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Plane, Utensils, Hotel, ShoppingCart, Stethoscope, Briefcase, 
  MapPin, Phone, Building, Users, MessageCircle, Compass,
  Smile, User, Building2, GraduationCap,
  Sparkles, Loader2, AlertCircle
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { 
  PRESET_TOPICS, 
  GRAMMAR_OPTIONS, 
  CEFR_LEVELS, 
  TONE_OPTIONS,
  type GrammarFocus,
  type CEFRLevel,
  type ToneType,
} from '@/utils/constants';
import { GlassCard } from '../shared/GlassCard';
import { Button } from '../shared/Button';
import { Badge } from '../shared/Badge';
import { useToast } from '../shared/Toast';
import { generateDialogue } from '@/services/aiService';

// Topic icons mapping
const topicIcons: Record<string, React.ElementType> = {
  airport: Plane,
  restaurant: Utensils,
  hotel: Hotel,
  shopping: ShoppingCart,
  doctor: Stethoscope,
  interview: Briefcase,
  directions: MapPin,
  phone: Phone,
  bank: Building,
  meeting: Users,
  smalltalk: MessageCircle,
  travel: Compass,
};

// Level descriptions
const levelDescriptions: Record<CEFRLevel, string> = {
  A1: 'مبتدی - جملات ساده و کوتاه',
  A2: 'مقدماتی - مکالمات روزمره',
  B1: 'متوسط - بیان نظرات و احساسات',
  B2: 'بالاتر از متوسط - بحث و استدلال',
  C1: 'پیشرفته - مکالمه روان و پیچیده',
  C2: 'حرفه‌ای - تسلط کامل',
};

// Tone icons mapping
const toneIcons: Record<ToneType, { icon: React.ElementType; emoji: string }> = {
  friendly: { icon: Smile, emoji: '😊' },
  formal: { icon: User, emoji: '👔' },
  casual: { icon: MessageCircle, emoji: '😎' },
  business: { icon: Building2, emoji: '💼' },
  academic: { icon: GraduationCap, emoji: '🎓' },
};

export function SetupPhase() {
  const { state, dispatch } = useApp();
  const { settings } = state;
  const toast = useToast();

  // Local state
  const [selectedTopic, setSelectedTopic] = useState<string>(settings.topic);
  const [customTopic, setCustomTopic] = useState<string>(settings.customTopic);
  const [level, setLevel] = useState<CEFRLevel>(settings.level);
  const [tone, setTone] = useState<ToneType>(settings.tone);
  const [grammarFocus, setGrammarFocus] = useState<GrammarFocus[]>(settings.grammarFocus);
  const [dialogueLength, setDialogueLength] = useState<number>(settings.dialogueLength);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Determine if using custom topic
  const useCustomTopic = customTopic.trim().length > 0;

  // Handle topic selection
  const handleTopicSelect = (topicId: string) => {
    if (customTopic.trim()) {
      setCustomTopic('');
    }
    setSelectedTopic(topicId);
  };

  // Handle custom topic change
  const handleCustomTopicChange = (value: string) => {
    setCustomTopic(value);
    if (value.trim()) {
      setSelectedTopic('');
    }
  };

  // Handle grammar toggle
  const handleGrammarToggle = (grammarId: GrammarFocus) => {
    if (grammarFocus.includes(grammarId)) {
      setGrammarFocus(grammarFocus.filter(id => id !== grammarId));
    } else if (grammarFocus.length < 3) {
      setGrammarFocus([...grammarFocus, grammarId]);
    } else {
      toast.warning('حداکثر ۳ مورد قابل انتخاب است');
    }
  };

  // Clear grammar focus
  const handleClearGrammar = () => {
    setGrammarFocus([]);
  };

  // Validate and generate
  const handleGenerate = async () => {
    // Validation
    if (!selectedTopic && !customTopic.trim()) {
      setError('لطفاً یک موضوع انتخاب کنید یا موضوع دلخواه وارد کنید');
      return;
    }

    setError(null);
    setIsGenerating(true);

    // Update settings
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: {
        topic: selectedTopic,
        customTopic: customTopic.trim(),
        level,
        tone,
        grammarFocus,
        dialogueLength,
      },
    });

    try {
      // Generate dialogue
      const dialogue = await generateDialogue({
        ...settings,
        topic: selectedTopic,
        customTopic: customTopic.trim(),
        level,
        tone,
        grammarFocus,
        dialogueLength,
      });

      // Save dialogue to state
      dispatch({ type: 'SET_DIALOGUE', payload: dialogue });
      dispatch({ type: 'START_SESSION' });
      
      // Move to practice phase
      dispatch({ type: 'SET_PHASE', payload: 'practice' });
      
      toast.success('مکالمه با موفقیت ساخته شد!');
    } catch (err) {
      console.error('Failed to generate dialogue:', err);
      setError('خطا در ساخت مکالمه. لطفاً دوباره تلاش کنید.');
      toast.error('خطا در ساخت مکالمه');
    } finally {
      setIsGenerating(false);
    }
  };

  // Get level suggestion text
  const getLevelSuggestion = () => {
    if (level === 'A1' || level === 'A2') {
      return 'پیشنهاد: ۴ تا ۸ جمله';
    } else if (level === 'B1' || level === 'B2') {
      return 'پیشنهاد: ۸ تا ۱۴ جمله';
    } else {
      return 'پیشنهاد: ۱۲ تا ۲۰ جمله';
    }
  };

  return (
    <div className="min-h-screen pb-[180px] pt-4 px-4">
      <div className="max-w-lg mx-auto space-y-4">
        
        {/* Section 1: Topic Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <GlassCard padding="md">
            <h2 className="text-lg font-bold text-white mb-4 font-fa">
              موضوع مکالمه
            </h2>
            
            {/* Topic Grid */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {PRESET_TOPICS.map((topic) => {
                const Icon = topicIcons[topic.id] || MessageCircle;
                const isSelected = selectedTopic === topic.id && !useCustomTopic;
                
                return (
                  <motion.button
                    key={topic.id}
                    onClick={() => handleTopicSelect(topic.id)}
                    className={`
                      flex flex-col items-center gap-2 p-3 rounded-xl
                      border transition-all duration-200
                      ${isSelected 
                        ? 'bg-[#6C8EFF]/20 border-[#6C8EFF]/50 scale-[1.02]' 
                        : 'bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.05]'
                      }
                    `}
                    whileHover={{ scale: isSelected ? 1.02 : 1.01 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Icon className={`w-6 h-6 ${isSelected ? 'text-[#6C8EFF]' : 'text-white/50'}`} />
                    <span className={`text-xs text-center font-fa ${isSelected ? 'text-[#6C8EFF]' : 'text-white/70'}`}>
                      {topic.label_fa}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Custom Topic Input */}
            <div className="mt-4">
              <p className="text-xs text-white/40 mb-2 font-fa">
                یا موضوع دلخواه بنویسید:
              </p>
              <input
                type="text"
                value={customTopic}
                onChange={(e) => handleCustomTopicChange(e.target.value)}
                placeholder="مثلاً: سفارش قهوه در کافه"
                className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-white/30 font-fa text-right focus:outline-none focus:border-[#6C8EFF]/50 transition-colors"
                dir="rtl"
              />
            </div>
          </GlassCard>
        </motion.div>

        {/* Section 2: Level */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <GlassCard padding="md">
            <h2 className="text-lg font-bold text-white mb-4 font-fa">
              سطح زبان
            </h2>
            
            {/* Level Chips */}
            <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
              {CEFR_LEVELS.map((lvl) => {
                const isSelected = level === lvl.id;
                
                return (
                  <motion.button
                    key={lvl.id}
                    onClick={() => setLevel(lvl.id as CEFRLevel)}
                    className={`
                      flex-shrink-0 px-4 py-2 rounded-full
                      border transition-all duration-200
                      ${isSelected 
                        ? 'bg-[#6C8EFF] border-[#6C8EFF] text-white' 
                        : 'bg-white/[0.03] border-white/[0.08] text-white/70 hover:bg-white/[0.06]'
                      }
                    `}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="font-medium">{lvl.id}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Level Description */}
            <p className="text-sm text-white/50 mt-3 font-fa text-right">
              {levelDescriptions[level]}
            </p>
          </GlassCard>
        </motion.div>

        {/* Section 3: Grammar Focus */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <GlassCard padding="md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white font-fa">
                تمرکز گرامری
              </h2>
              {grammarFocus.length > 0 && (
                <button
                  onClick={handleClearGrammar}
                  className="text-xs text-white/40 hover:text-white/60 font-fa"
                >
                  پاک کردن
                </button>
              )}
            </div>
            
            {/* Grammar Chips */}
            <div className="flex flex-wrap gap-2">
              {GRAMMAR_OPTIONS.map((grammar) => {
                const isSelected = grammarFocus.includes(grammar.id);
                
                return (
                  <motion.button
                    key={grammar.id}
                    onClick={() => handleGrammarToggle(grammar.id)}
                    className={`
                      px-3 py-1.5 rounded-full text-sm
                      border transition-all duration-200
                      ${isSelected 
                        ? 'bg-[#6C8EFF]/20 border-[#6C8EFF]/30 text-[#6C8EFF]' 
                        : 'bg-white/[0.02] border-white/[0.08] text-white/60 hover:bg-white/[0.05]'
                      }
                    `}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <span className="font-fa">{grammar.label_fa}</span>
                  </motion.button>
                );
              })}
            </div>

            {grammarFocus.length === 3 && (
              <p className="text-xs text-yellow-400/70 mt-2 font-fa">
                حداکثر ۳ مورد قابل انتخاب است
              </p>
            )}
          </GlassCard>
        </motion.div>

        {/* Section 4: Tone */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <GlassCard padding="md">
            <h2 className="text-lg font-bold text-white mb-4 font-fa">
              لحن مکالمه
            </h2>
            
            {/* Tone Cards */}
            <div className="grid grid-cols-5 gap-2">
              {TONE_OPTIONS.map((t) => {
                const isSelected = tone === t.id;
                const { emoji } = toneIcons[t.id as ToneType];
                
                return (
                  <motion.button
                    key={t.id}
                    onClick={() => setTone(t.id as ToneType)}
                    className={`
                      flex flex-col items-center gap-1 p-2 rounded-xl
                      border transition-all duration-200
                      ${isSelected 
                        ? 'bg-[#6C8EFF]/20 border-[#6C8EFF]/30' 
                        : 'bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.05]'
                      }
                    `}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span className="text-xl">{emoji}</span>
                    <span className={`text-[10px] font-fa ${isSelected ? 'text-[#6C8EFF]' : 'text-white/60'}`}>
                      {t.label_fa}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* Section 5: Dialogue Length */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <GlassCard padding="md">
            <h2 className="text-lg font-bold text-white mb-4 font-fa">
              تعداد جملات
            </h2>
            
            {/* Slider */}
            <div className="space-y-4">
              <div className="flex justify-center">
                <span className="text-4xl font-bold text-[#6C8EFF]">
                  {dialogueLength}
                </span>
              </div>
              
              <input
                type="range"
                min="4"
                max="20"
                step="2"
                value={dialogueLength}
                onChange={(e) => setDialogueLength(parseInt(e.target.value))}
                className="w-full h-2 bg-white/[0.1] rounded-full appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-6
                  [&::-webkit-slider-thumb]:h-6
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-[#6C8EFF]
                  [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(108,142,255,0.5)]
                  [&::-webkit-slider-thumb]:cursor-pointer"
              />
              
              <div className="flex justify-between text-xs text-white/40">
                <span>۴</span>
                <span className="font-fa">{getLevelSuggestion()}</span>
                <span>۲۰</span>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20"
          >
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span className="text-sm text-red-400 font-fa">{error}</span>
          </motion.div>
        )}

      </div>

      {/* Fixed Bottom Button - positioned above bottom nav */}
      <div className="fixed bottom-[80px] left-0 right-0 p-4 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14] to-transparent">
        <div className="max-w-lg mx-auto">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleGenerate}
            loading={isGenerating}
            icon={isGenerating ? undefined : <Sparkles className="w-5 h-5" />}
          >
            {isGenerating ? 'در حال ساخت مکالمه...' : 'ساخت مکالمه'}
          </Button>
        </div>
      </div>
    </div>
  );
}
