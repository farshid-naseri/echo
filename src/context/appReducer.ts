// EchoEnglish - App Reducer

import type { AppState, AppAction, UserSettings, SessionProgress, ProgressState, DialogueLine } from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';
import { clearSessionCache, initSessionCache } from '@/services/audioStorage';

// Default session progress
const defaultSessionProgress: SessionProgress = {
  lineScores: {},
  shadowingCompleted: false,
  roleplayCompleted: false,
  conversationCompleted: false,
  weakWords: [],
  strongWords: [],
};

// Default progress state
const defaultProgressState: ProgressState = {
  streak: 0,
  lastSessionDate: '',
  totalSessions: 0,
  wordsLearned: [],
  weakWords: [],
  pronunciationHistory: {},
  sessionHistory: [],
};

// Default app state
export const defaultAppState: AppState = {
  phase: 'conversation', // Start with conversation phase by default
  dialogue: [],
  currentLineIndex: 0,
  userRole: null,
  settings: DEFAULT_SETTINGS,
  sessionProgress: defaultSessionProgress,
  progress: defaultProgressState,
  loading: false,
  loadingMessage: '',
  error: null,
  onboardingComplete: false,
  sessionStartTime: null,
};

// Get initial state
export function getInitialState(): AppState {
  return { ...defaultAppState };
}

// Main reducer function
export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_PHASE':
      return { ...state, phase: action.payload };

    case 'SET_DIALOGUE':
      // Clear old session audio cache and initialize new session
      const sessionId = `session_${Date.now()}`;
      initSessionCache(sessionId);
      
      return { 
        ...state, 
        dialogue: action.payload,
        currentLineIndex: 0,
        sessionProgress: defaultSessionProgress,
      };

    case 'SET_CURRENT_LINE':
      return { ...state, currentLineIndex: action.payload };

    case 'SET_USER_ROLE':
      return { ...state, userRole: action.payload };

    case 'UPDATE_SETTINGS':
      return { 
        ...state, 
        settings: { ...state.settings, ...action.payload } 
      };

    case 'SET_LOADING':
      return { 
        ...state, 
        loading: action.payload.loading,
        loadingMessage: action.payload.message || '',
      };

    case 'SET_ERROR':
      return { ...state, error: action.payload };

    case 'UPDATE_LINE_AUDIO': {
      const { lineId, blob } = action.payload;
      const updatedDialogue = state.dialogue.map(line =>
        line.id === lineId
          ? { ...line, audioBlob: blob, audioCached: true }
          : line
      );
      return { ...state, dialogue: updatedDialogue };
    }

    case 'RECORD_LINE_SCORE': {
      const { lineId, score } = action.payload;
      return {
        ...state,
        sessionProgress: {
          ...state.sessionProgress,
          lineScores: {
            ...state.sessionProgress.lineScores,
            [lineId]: score,
          },
        },
      };
    }

    case 'ADD_WEAK_WORD': {
      if (state.sessionProgress.weakWords.includes(action.payload)) {
        return state;
      }
      return {
        ...state,
        sessionProgress: {
          ...state.sessionProgress,
          weakWords: [...state.sessionProgress.weakWords, action.payload],
        },
        progress: {
          ...state.progress,
          weakWords: [...new Set([...state.progress.weakWords, action.payload])],
        },
      };
    }

    case 'ADD_STRONG_WORD': {
      if (state.sessionProgress.strongWords.includes(action.payload)) {
        return state;
      }
      return {
        ...state,
        sessionProgress: {
          ...state.sessionProgress,
          strongWords: [...state.sessionProgress.strongWords, action.payload],
        },
        progress: {
          ...state.progress,
          wordsLearned: [...new Set([...state.progress.wordsLearned, action.payload])],
        },
      };
    }

    case 'COMPLETE_ONBOARDING':
      return { ...state, onboardingComplete: true };

    case 'COMPLETE_SHADOWING':
      return {
        ...state,
        sessionProgress: {
          ...state.sessionProgress,
          shadowingCompleted: true,
        },
      };

    case 'COMPLETE_ROLEPLAY':
      return {
        ...state,
        sessionProgress: {
          ...state.sessionProgress,
          roleplayCompleted: true,
        },
      };

    case 'COMPLETE_CONVERSATION':
      return {
        ...state,
        sessionProgress: {
          ...state.sessionProgress,
          conversationCompleted: true,
        },
      };

    case 'START_SESSION':
      return {
        ...state,
        sessionStartTime: Date.now(),
        sessionProgress: defaultSessionProgress,
      };

    case 'END_SESSION': {
      const duration = state.sessionStartTime 
        ? Math.round((Date.now() - state.sessionStartTime) / 1000)
        : 0;
      
      const scores = Object.values(state.sessionProgress.lineScores);
      const avgScore = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;
      
      const sessionId = `session_${Date.now()}`;
      const today = new Date().toISOString().split('T')[0];
      
      // Update streak
      let newStreak = state.progress.streak;
      if (state.progress.lastSessionDate !== today) {
        const lastDate = new Date(state.progress.lastSessionDate);
        const todayDate = new Date(today);
        const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
          newStreak = state.progress.streak + 1;
        } else if (diffDays > 1) {
          newStreak = 1;
        }
      } else {
        newStreak = Math.max(1, state.progress.streak);
      }
      
      const sessionRecord = {
        id: sessionId,
        date: today,
        topic: state.settings.topic,
        level: state.settings.level,
        avgScore,
        linesCount: state.dialogue.length,
        duration,
      };
      
      return {
        ...state,
        phase: 'summary',
        sessionStartTime: null,
        progress: {
          ...state.progress,
          streak: newStreak,
          lastSessionDate: today,
          totalSessions: state.progress.totalSessions + 1,
          sessionHistory: [...state.progress.sessionHistory, sessionRecord].slice(-50), // Keep last 50 sessions
        },
      };
    }

    case 'RESTORE_STATE':
      return { ...state, ...action.payload };

    case 'RESET_SESSION':
      // Clear session audio cache
      clearSessionCache();
      
      return {
        ...state,
        phase: 'conversation', // Go back to conversation phase
        dialogue: [],
        currentLineIndex: 0,
        userRole: null,
        sessionProgress: defaultSessionProgress,
        sessionStartTime: null,
        error: null,
      };

    default:
      return state;
  }
}

// Action creators
export const actions = {
  setPhase: (phase: AppState['phase']): AppAction => ({
    type: 'SET_PHASE',
    payload: phase,
  }),
  
  setDialogue: (dialogue: DialogueLine[]): AppAction => ({
    type: 'SET_DIALOGUE',
    payload: dialogue,
  }),
  
  setCurrentLine: (index: number): AppAction => ({
    type: 'SET_CURRENT_LINE',
    payload: index,
  }),
  
  setUserRole: (role: 'A' | 'B'): AppAction => ({
    type: 'SET_USER_ROLE',
    payload: role,
  }),
  
  updateSettings: (settings: Partial<UserSettings>): AppAction => ({
    type: 'UPDATE_SETTINGS',
    payload: settings,
  }),
  
  setLoading: (loading: boolean, message?: string): AppAction => ({
    type: 'SET_LOADING',
    payload: { loading, message },
  }),
  
  setError: (error: string | null): AppAction => ({
    type: 'SET_ERROR',
    payload: error,
  }),
  
  updateLineAudio: (lineId: string, blob: Blob): AppAction => ({
    type: 'UPDATE_LINE_AUDIO',
    payload: { lineId, blob },
  }),
  
  recordLineScore: (lineId: string, score: number): AppAction => ({
    type: 'RECORD_LINE_SCORE',
    payload: { lineId, score },
  }),
  
  addWeakWord: (word: string): AppAction => ({
    type: 'ADD_WEAK_WORD',
    payload: word,
  }),
  
  addStrongWord: (word: string): AppAction => ({
    type: 'ADD_STRONG_WORD',
    payload: word,
  }),
  
  completeOnboarding: (): AppAction => ({
    type: 'COMPLETE_ONBOARDING',
  }),
  
  completeShadowing: (): AppAction => ({
    type: 'COMPLETE_SHADOWING',
  }),
  
  completeRoleplay: (): AppAction => ({
    type: 'COMPLETE_ROLEPLAY',
  }),
  
  completeConversation: (): AppAction => ({
    type: 'COMPLETE_CONVERSATION',
  }),
  
  startSession: (): AppAction => ({
    type: 'START_SESSION',
  }),
  
  endSession: (): AppAction => ({
    type: 'END_SESSION',
  }),
  
  restoreState: (state: Partial<AppState>): AppAction => ({
    type: 'RESTORE_STATE',
    payload: state,
  }),
  
  resetSession: (): AppAction => ({
    type: 'RESET_SESSION',
  }),
};
