'use client';

// EchoEnglish - Progress Hook with Streak Logic

import { useCallback, useSyncExternalStore } from 'react';
import type { ProgressState, SessionRecord, CEFRLevel } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';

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

// Helper to load progress from localStorage
function loadProgressFromStorage(): ProgressState {
  if (typeof window === 'undefined') return defaultProgressState;
  
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultProgressState, ...parsed };
    }
  } catch (error) {
    console.error('Failed to load progress:', error);
  }
  return defaultProgressState;
}

// Create a simple store for progress
let progressSnapshot = defaultProgressState;
const listeners = new Set<() => void>();

function getProgressSnapshot(): ProgressState {
  return progressSnapshot;
}

function getServerSnapshot(): ProgressState {
  return defaultProgressState;
}

function subscribeToProgress(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function updateProgressSnapshot(newProgress: ProgressState): void {
  progressSnapshot = newProgress;
  listeners.forEach(listener => listener());
  
  // Save to localStorage
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(newProgress));
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  }
}

// Initialize from storage on client
if (typeof window !== 'undefined') {
  progressSnapshot = loadProgressFromStorage();
}

// Helper to get date N days ago
function getDateDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
}

// Helper to format duration
function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} ثانیه`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} دقیقه`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours} ساعت ${remainingMinutes} دقیقه`;
}

// Convert number to Persian
function toPersianNumber(num: number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return num.toString().split('').map(d => persianDigits[parseInt(d)] || d).join('');
}

interface UseProgressReturn {
  progress: ProgressState;
  updateStreak: () => void;
  addSession: (record: SessionRecord) => void;
  addWeakWords: (words: string[]) => void;
  addLearnedWords: (words: string[]) => void;
  removeWeakWord: (word: string) => void;
  recordPronunciation: (word: string, score: number) => void;
  getWeakWords: () => string[];
  getStats: () => {
    totalSessions: number;
    streak: number;
    avgScore: number;
    totalWords: number;
    totalTime: number;
    levelSuggestion: { current: CEFRLevel; suggested: CEFRLevel | null };
  };
  getLast7Days: () => boolean[];
  resetProgress: () => void;
  formatDuration: (seconds: number) => string;
  toPersianNumber: (num: number) => string;
}

export function useProgress(): UseProgressReturn {
  const progress = useSyncExternalStore(
    subscribeToProgress,
    getProgressSnapshot,
    getServerSnapshot
  );

  // Update streak with proper logic
  const updateStreak = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    const prev = progressSnapshot;
    
    // Already practiced today
    if (prev.lastSessionDate === today) {
      return;
    }
    
    let newStreak = prev.streak;
    const yesterday = getDateDaysAgo(1);
    
    if (prev.lastSessionDate === yesterday) {
      // Consecutive day
      newStreak = prev.streak + 1;
    } else if (!prev.lastSessionDate) {
      // First session ever
      newStreak = 1;
    } else {
      // Streak broken
      newStreak = 1;
    }
    
    updateProgressSnapshot({
      ...prev,
      streak: newStreak,
      lastSessionDate: today,
    });
  }, []);

  // Add session record
  const addSession = useCallback((record: SessionRecord) => {
    const prev = progressSnapshot;
    updateProgressSnapshot({
      ...prev,
      totalSessions: prev.totalSessions + 1,
      sessionHistory: [...prev.sessionHistory, record].slice(-50),
    });
  }, []);

  // Add multiple weak words
  const addWeakWords = useCallback((words: string[]) => {
    const prev = progressSnapshot;
    const newWeakWords = [...new Set([...prev.weakWords, ...words])];
    
    updateProgressSnapshot({
      ...prev,
      weakWords: newWeakWords.slice(-100),
    });
  }, []);

  // Add multiple learned words
  const addLearnedWords = useCallback((words: string[]) => {
    const prev = progressSnapshot;
    const newLearnedWords = [...new Set([...prev.wordsLearned, ...words])];
    
    updateProgressSnapshot({
      ...prev,
      wordsLearned: newLearnedWords.slice(-500),
    });
  }, []);

  // Remove weak word (when mastered)
  const removeWeakWord = useCallback((word: string) => {
    const prev = progressSnapshot;
    updateProgressSnapshot({
      ...prev,
      weakWords: prev.weakWords.filter(w => w !== word),
    });
  }, []);

  // Record pronunciation score
  const recordPronunciation = useCallback((word: string, score: number) => {
    const prev = progressSnapshot;
    const wordHistory = prev.pronunciationHistory[word] || [];
    const newHistory = [...wordHistory, score].slice(-10);
    
    updateProgressSnapshot({
      ...prev,
      pronunciationHistory: {
        ...prev.pronunciationHistory,
        [word]: newHistory,
      },
    });
  }, []);

  // Get weak words
  const getWeakWords = useCallback(() => {
    return progress.weakWords;
  }, [progress.weakWords]);

  // Get last 7 days activity
  const getLast7Days = useCallback(() => {
    const days: boolean[] = [];
    const sessionDates = new Set(progress.sessionHistory.map(s => s.date));
    
    for (let i = 6; i >= 0; i--) {
      const date = getDateDaysAgo(i);
      days.push(sessionDates.has(date));
    }
    
    return days;
  }, [progress.sessionHistory]);

  // Get comprehensive stats with level suggestion
  const getStats = useCallback(() => {
    const sessions = progress.sessionHistory;
    
    // Calculate average score
    const avgScore = sessions.length > 0
      ? Math.round(sessions.reduce((sum, s) => sum + s.avgScore, 0) / sessions.length)
      : 0;
    
    // Calculate total time
    const totalTime = sessions.reduce((sum, s) => sum + s.duration, 0);
    
    // Determine level suggestion based on recent sessions
    const recentSessions = sessions.slice(-3);
    let levelSuggestion: { current: CEFRLevel; suggested: CEFRLevel | null } = {
      current: 'A2',
      suggested: null,
    };
    
    if (recentSessions.length >= 3) {
      const recentAvg = recentSessions.reduce((sum, s) => sum + s.avgScore, 0) / recentSessions.length;
      const currentLevel = recentSessions[recentSessions.length - 1].level;
      
      levelSuggestion.current = currentLevel;
      
      const levels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
      const currentIndex = levels.indexOf(currentLevel);
      
      if (recentAvg > 80 && currentIndex < levels.length - 1) {
        levelSuggestion.suggested = levels[currentIndex + 1];
      } else if (recentAvg < 50 && currentIndex > 0) {
        levelSuggestion.suggested = levels[currentIndex - 1];
      }
    }
    
    return {
      totalSessions: progress.totalSessions,
      streak: progress.streak,
      avgScore,
      totalWords: progress.wordsLearned.length,
      totalTime,
      levelSuggestion,
    };
  }, [progress]);

  // Reset progress
  const resetProgress = useCallback(() => {
    updateProgressSnapshot(defaultProgressState);
  }, []);

  return {
    progress,
    updateStreak,
    addSession,
    addWeakWords,
    addLearnedWords,
    removeWeakWord,
    recordPronunciation,
    getWeakWords,
    getStats,
    getLast7Days,
    resetProgress,
    formatDuration,
    toPersianNumber,
  };
}
