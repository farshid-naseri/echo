// EchoEnglish - Constants

import type { TopicOption, GrammarOption, VoiceOption, GrammarFocus } from '@/types';

export const PRESET_TOPICS: TopicOption[] = [
  { id: 'airport', label_en: 'At the Airport', label_fa: 'در فرودگاه' },
  { id: 'restaurant', label_en: 'Ordering Food', label_fa: 'سفارش غذا' },
  { id: 'hotel', label_en: 'Hotel Check-in', label_fa: 'ورود به هتل' },
  { id: 'shopping', label_en: 'Shopping', label_fa: 'خرید' },
  { id: 'doctor', label_en: 'At the Doctor', label_fa: 'پیش دکتر' },
  { id: 'interview', label_en: 'Job Interview', label_fa: 'مصاحبه کاری' },
  { id: 'directions', label_en: 'Asking Directions', label_fa: 'پرسیدن مسیر' },
  { id: 'phone', label_en: 'Phone Call', label_fa: 'مکالمه تلفنی' },
  { id: 'bank', label_en: 'At the Bank', label_fa: 'در بانک' },
  { id: 'meeting', label_en: 'Business Meeting', label_fa: 'جلسه کاری' },
  { id: 'smalltalk', label_en: 'Small Talk', label_fa: 'گپ و گفت' },
  { id: 'travel', label_en: 'Travel Planning', label_fa: 'برنامه‌ریزی سفر' },
];

export const GRAMMAR_OPTIONS: GrammarOption[] = [
  { id: 'present_simple', label_en: 'Present Simple', label_fa: 'حال ساده' },
  { id: 'present_continuous', label_en: 'Present Continuous', label_fa: 'حال استمراری' },
  { id: 'past_simple', label_en: 'Past Simple', label_fa: 'گذشته ساده' },
  { id: 'past_continuous', label_en: 'Past Continuous', label_fa: 'گذشته استمراری' },
  { id: 'present_perfect', label_en: 'Present Perfect', label_fa: 'ماضی نقلی' },
  { id: 'past_perfect', label_en: 'Past Perfect', label_fa: 'ماضی بعید' },
  { id: 'future_simple', label_en: 'Future Simple', label_fa: 'آینده ساده' },
  { id: 'future_continuous', label_en: 'Future Continuous', label_fa: 'آینده استمراری' },
  { id: 'conditionals', label_en: 'Conditionals', label_fa: 'جملات شرطی' },
  { id: 'passive_voice', label_en: 'Passive Voice', label_fa: 'مجهول' },
  { id: 'reported_speech', label_en: 'Reported Speech', label_fa: 'گزارش گفتار' },
  { id: 'modals', label_en: 'Modal Verbs', label_fa: 'افعال ناقص' },
  { id: 'relative_clauses', label_en: 'Relative Clauses', label_fa: 'جملات موصولی' },
  { id: 'articles', label_en: 'Articles (a/an/the)', label_fa: 'حروف تعریف' },
  { id: 'prepositions', label_en: 'Prepositions', label_fa: 'حروف اضافه' },
  { id: 'phrasal_verbs', label_en: 'Phrasal Verbs', label_fa: 'افعال عبارتی' },
  { id: 'gerunds_infinitives', label_en: 'Gerunds & Infinitives', label_fa: 'اسم مصدر و مصدر' },
  { id: 'comparatives', label_en: 'Comparatives & Superlatives', label_fa: 'درجه‌بندی صفات' },
];

// z.ai TTS voices
export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'tongtong', label: 'TongTong (Warm & Friendly)' },
  { id: 'chuichui', label: 'ChuiChui (Lively & Cute)' },
  { id: 'xiaochen', label: 'XiaoChen (Calm & Professional)' },
  { id: 'jam', label: 'Jam (British Gentleman)' },
  { id: 'kazi', label: 'KaZi (Clear & Standard)' },
  { id: 'douji', label: 'DouJi (Natural & Smooth)' },
  { id: 'luodo', label: 'LuoDo (Expressive)' },
];

export const CEFR_LEVELS = [
  { id: 'A1', label_en: 'Beginner', label_fa: 'مبتدی' },
  { id: 'A2', label_en: 'Elementary', label_fa: 'پایه' },
  { id: 'B1', label_en: 'Intermediate', label_fa: 'متوسط' },
  { id: 'B2', label_en: 'Upper Intermediate', label_fa: 'فرامتوسط' },
  { id: 'C1', label_en: 'Advanced', label_fa: 'پیشرفته' },
  { id: 'C2', label_en: 'Proficient', label_fa: 'مسلط' },
] as const;

export const TONE_OPTIONS = [
  { id: 'friendly', label_en: 'Friendly', label_fa: 'دوستانه' },
  { id: 'formal', label_en: 'Formal', label_fa: 'رسمی' },
  { id: 'casual', label_en: 'Casual', label_fa: 'غیررسمی' },
  { id: 'business', label_en: 'Business', label_fa: 'تجاری' },
  { id: 'academic', label_en: 'Academic', label_fa: 'آکادمیک' },
] as const;

export const TUTOR_PERSONAS = [
  { id: 'friendly', label_en: 'Friendly & Encouraging', label_fa: 'دوستانه و تشویق‌کننده' },
  { id: 'strict', label_en: 'Strict & Detailed', label_fa: 'سخت‌گیر و دقیق' },
  { id: 'business', label_en: 'Professional', label_fa: 'حرفه‌ای' },
] as const;

export const DIALOGUE_LENGTHS = [
  { value: 4, label: '4 lines (Quick)' },
  { value: 6, label: '6 lines (Standard)' },
  { value: 8, label: '8 lines (Extended)' },
  { value: 10, label: '10 lines (Full)' },
] as const;

export const AUTO_PLAY_SPEEDS = [
  { value: 0.75, label: '0.75x (Slower)' },
  { value: 1, label: '1x (Normal)' },
  { value: 1.25, label: '1.25x (Faster)' },
] as const;

export const STORAGE_KEYS = {
  APP_STATE: 'echoEnglish_state',
  PROGRESS: 'echoEnglish_progress',
  DICTIONARY_CACHE: 'echoEnglish_dictionary',
} as const;

export const PHASE_NAMES: Record<string, { en: string; fa: string }> = {
  onboarding: { en: 'Welcome', fa: 'خوش آمدید' },
  setup: { en: 'Setup', fa: 'تنظیمات' },
  practice: { en: 'Practice', fa: 'تمرین' },
  shadowing: { en: 'Shadowing', fa: 'شادوینگ' },
  roleplay: { en: 'Role Play', fa: 'ایفای نقش' },
  conversation: { en: 'Conversation', fa: 'مکالمه' },
  summary: { en: 'Summary', fa: 'خلاصه' },
};

export const DEFAULT_SETTINGS = {
  level: 'A2' as const,
  topic: 'restaurant',
  customTopic: '',
  tone: 'friendly' as const,
  grammarFocus: [] as GrammarFocus[],
  dialogueLength: 6,
  tutorPersona: 'friendly' as const,
  voiceName: 'tongtong',
  autoPlaySpeed: 1,
  ttsEngine: 'ai' as const,
  browserVoiceURI: '',
  browserSpeechRate: 1,
  conversationMode: 'normal' as const,
};
