'use client';

// EchoEnglish - App Context

import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef, useMemo } from 'react';
import type { AppState, AppAction, AppPhase } from '@/types';
import { appReducer, getInitialState, actions } from './appReducer';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '@/utils/constants';

// Context types
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  goToPhase: (phase: AppPhase) => void;
  goBack: () => void;
  canGoBack: () => boolean;
}

// Create context
const AppContext = createContext<AppContextType | null>(null);

// Phase history for back navigation
const PHASE_ORDER: AppPhase[] = ['setup', 'practice', 'shadowing', 'roleplay', 'conversation', 'summary'];

// Provider component
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, null, getInitialState);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Load saved state from localStorage on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    try {
      const savedState = localStorage.getItem(STORAGE_KEYS.APP_STATE);
      if (savedState) {
        const parsed = JSON.parse(savedState);
        // Merge saved settings with defaults to ensure new properties exist
        dispatch(actions.restoreState({
          settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
          progress: parsed.progress || {},
          onboardingComplete: parsed.onboardingComplete || false,
        }));
      }
      
      // Load progress separately
      const savedProgress = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      if (savedProgress) {
        const progress = JSON.parse(savedProgress);
        dispatch(actions.restoreState({ progress }));
      }
    } catch (error) {
      console.error('Failed to load saved state:', error);
    }
  }, []);
  
  // Save state to localStorage (debounced)
  const saveState = useCallback(() => {
    if (typeof window === 'undefined') return;
    
    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      try {
        const stateToSave = {
          settings: state.settings,
          progress: state.progress,
          onboardingComplete: state.onboardingComplete,
        };
        localStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(stateToSave));
        localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(state.progress));
      } catch (error) {
        console.error('Failed to save state:', error);
      }
    }, 500);
  }, [state.settings, state.progress, state.onboardingComplete]);
  
  useEffect(() => {
    saveState();
    
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [saveState]);
  
  // Navigation helpers
  const goToPhase = useCallback((phase: AppPhase) => {
    dispatch(actions.setPhase(phase));
  }, []);
  
  const goBack = useCallback(() => {
    const currentIndex = PHASE_ORDER.indexOf(state.phase);
    if (currentIndex > 0) {
      dispatch(actions.setPhase(PHASE_ORDER[currentIndex - 1]));
    }
  }, [state.phase]);
  
  const canGoBack = useCallback(() => {
    const currentIndex = PHASE_ORDER.indexOf(state.phase);
    return currentIndex > 0;
  }, [state.phase]);
  
  const contextValue = useMemo(() => ({
    state,
    dispatch,
    goToPhase,
    goBack,
    canGoBack,
  }), [state, goToPhase, goBack, canGoBack]);
  
  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

// Hook to use the context
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

// Export actions for direct use
export { actions };
