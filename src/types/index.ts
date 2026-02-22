// EchoEnglish - All Types for the Application

export type AppPhase = 'onboarding' | 'setup' | 'practice' | 'shadowing' | 'roleplay' | 'conversation' | 'summary';

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type ToneType = 'friendly' | 'formal' | 'casual' | 'business' | 'academic';

export type TutorPersona = 'friendly' | 'strict' | 'business';

export type TTSEngine = 'ai' | 'browser';

export type ConversationMode = 'normal' | 'stream';

export type GrammarFocus =
  | 'present_simple' | 'present_continuous' | 'past_simple'
  | 'past_continuous' | 'present_perfect' | 'past_perfect'
  | 'future_simple' | 'future_continuous' | 'conditionals'
  | 'passive_voice' | 'reported_speech' | 'modals'
  | 'relative_clauses' | 'articles' | 'prepositions'
  | 'phrasal_verbs' | 'gerunds_infinitives' | 'comparatives';

export interface DialogueLine {
  id: string;
  speaker: 'A' | 'B';
  text_en: string;
  text_fa: string;
  grammar_tip_en: string;
  grammar_tip_fa: string;
  audioBlob?: Blob;
  audioCached: boolean;
}

export interface UserSettings {
  level: CEFRLevel;
  topic: string;
  customTopic: string;
  tone: ToneType;
  grammarFocus: GrammarFocus[];
  dialogueLength: number;
  tutorPersona: TutorPersona;
  voiceName: string;
  autoPlaySpeed: number;
  ttsEngine: TTSEngine;
  browserVoiceURI: string;
  browserSpeechRate: number;
  conversationMode: ConversationMode;
}

export interface ScoringResult {
  overallScore: number;
  matchedWords: string[];
  missedWords: string[];
  extraWords: string[];
  transcript: string;
}

export interface SessionProgress {
  lineScores: Record<string, number>;
  shadowingCompleted: boolean;
  roleplayCompleted: boolean;
  conversationCompleted: boolean;
  weakWords: string[];
  strongWords: string[];
}

export interface ProgressState {
  streak: number;
  lastSessionDate: string;
  totalSessions: number;
  wordsLearned: string[];
  weakWords: string[];
  pronunciationHistory: Record<string, number[]>;
  sessionHistory: SessionRecord[];
}

export interface SessionRecord {
  id: string;
  date: string;
  topic: string;
  level: CEFRLevel;
  avgScore: number;
  linesCount: number;
  duration: number;
}

export interface AppState {
  phase: AppPhase;
  dialogue: DialogueLine[];
  currentLineIndex: number;
  userRole: 'A' | 'B' | null;
  settings: UserSettings;
  sessionProgress: SessionProgress;
  progress: ProgressState;
  loading: boolean;
  loadingMessage: string;
  error: string | null;
  onboardingComplete: boolean;
  sessionStartTime: number | null;
}

export type AppAction =
  | { type: 'SET_PHASE'; payload: AppPhase }
  | { type: 'SET_DIALOGUE'; payload: DialogueLine[] }
  | { type: 'SET_CURRENT_LINE'; payload: number }
  | { type: 'SET_USER_ROLE'; payload: 'A' | 'B' }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<UserSettings> }
  | { type: 'SET_LOADING'; payload: { loading: boolean; message?: string } }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'UPDATE_LINE_AUDIO'; payload: { lineId: string; blob: Blob } }
  | { type: 'RECORD_LINE_SCORE'; payload: { lineId: string; score: number } }
  | { type: 'ADD_WEAK_WORD'; payload: string }
  | { type: 'ADD_STRONG_WORD'; payload: string }
  | { type: 'COMPLETE_ONBOARDING' }
  | { type: 'COMPLETE_SHADOWING' }
  | { type: 'COMPLETE_ROLEPLAY' }
  | { type: 'COMPLETE_CONVERSATION' }
  | { type: 'START_SESSION' }
  | { type: 'END_SESSION' }
  | { type: 'RESTORE_STATE'; payload: Partial<AppState> }
  | { type: 'RESET_SESSION' };

export interface DictionaryResult {
  word: string;
  phonetic: string;
  meanings: {
    partOfSpeech: string;
    definitions: {
      definition: string;
      example?: string;
    }[];
  }[];
  audioUrl?: string;
}

export interface VoiceOption {
  id: string;
  label: string;
}

export interface TopicOption {
  id: string;
  label_en: string;
  label_fa: string;
}

export interface GrammarOption {
  id: GrammarFocus;
  label_en: string;
  label_fa: string;
}
