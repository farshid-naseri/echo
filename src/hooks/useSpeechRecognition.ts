'use client';

// EchoEnglish - Speech Recognition Hook with Pause Tolerance
// Fixed version to prevent word repetition

import { useState, useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

// Check if speech recognition is supported
function checkSpeechSupport(): boolean {
  if (typeof window === 'undefined') return false;
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}

// For useSyncExternalStore
function subscribe(): () => void {
  return () => {};
}

function getServerSnapshot(): boolean {
  return false;
}

function getClientSnapshot(): boolean {
  return checkSpeechSupport();
}

// Filler sounds that should be ignored when detecting end of speech
const FILLER_SOUNDS = [
  'um', 'umm', 'ummm', 'uh', 'uhh', 'uhhh',
  'er', 'err', 'ah', 'ahh', 'eh', 'ehh',
  'hmm', 'hm', 'mm', 'mmm',
  'like', 'you know', 'i mean', 'so', 'well',
];

// Check if text is mostly filler sounds
function isMostlyFiller(text: string): boolean {
  const words = text.toLowerCase().trim().split(/\s+/);
  if (words.length === 0) return true;
  
  const fillerCount = words.filter(word => 
    FILLER_SOUNDS.some(filler => word === filler || word.startsWith(filler))
  ).length;
  
  return fillerCount / words.length > 0.7;
}

interface UseSpeechRecognitionReturn {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  isSupported: boolean;
  hasSpeech: boolean;
  start: () => Promise<void>;
  stop: () => void;
  reset: () => void;
}

export function useSpeechRecognition(
  language: string = 'en-US',
  toleratePauses: boolean = false
): UseSpeechRecognitionReturn {
  const isSupported = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasSpeech, setHasSpeech] = useState(false);

  // Refs for tracking state
  const processedFinalTextRef = useRef<string>('');
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isStoppingRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const sessionIdRef = useRef<number>(0);

  // Silence duration before stopping (in ms) - longer for better experience
  const SILENCE_DURATION = toleratePauses ? 3000 : 0;

  // Clear silence timeout
  const clearSilenceTimeout = useCallback(() => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
  }, []);

  // Initialize on mount
  useEffect(() => {
    return () => {
      clearSilenceTimeout();
      isStoppingRef.current = true;
      sessionIdRef.current++;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearSilenceTimeout]);

  // Public start function
  const start = useCallback(async () => {
    // Request microphone permission first
    try {
      console.log('Requesting microphone permission...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('Microphone permission granted');
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      console.error('Microphone permission denied:', err);
      setError('Microphone permission denied');
      return;
    }

    // Increment session ID to invalidate any pending callbacks
    const currentSessionId = ++sessionIdRef.current;

    // Reset state
    setError(null);
    setHasSpeech(false);
    isStoppingRef.current = false;
    processedFinalTextRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    clearSilenceTimeout();

    // Create recognition
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    
    // Use CONTINUOUS mode for smooth, long speech recognition
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      // Ignore results from old sessions
      if (currentSessionId !== sessionIdRef.current) {
        return;
      }

      const results = event.results;
      const resultLength = results.length;
      
      // Collect ALL final text from results
      let allFinalText = '';
      for (let i = 0; i < resultLength; i++) {
        const result = results[i];
        if (result.isFinal) {
          allFinalText += (allFinalText ? ' ' : '') + result[0].transcript;
        }
      }

      // Get current interim (last non-final result, if any)
      let currentInterim = '';
      if (resultLength > 0) {
        const lastResult = results[resultLength - 1];
        if (!lastResult.isFinal) {
          currentInterim = lastResult[0].transcript;
        }
      }

      // Only update if we have NEW final text
      if (allFinalText && allFinalText !== processedFinalTextRef.current) {
        processedFinalTextRef.current = allFinalText;
        setTranscript(allFinalText);
        setHasSpeech(true);
        console.log('Final transcript:', allFinalText);
      }

      // Update interim display
      setInterimTranscript(currentInterim);
      
      if (currentInterim) {
        setHasSpeech(true);
      }

      // Silence detection for pause tolerance
      if (toleratePauses) {
        clearSilenceTimeout();
        
        silenceTimeoutRef.current = setTimeout(() => {
          // Check session ID is still valid
          if (currentSessionId !== sessionIdRef.current) {
            return;
          }
          
          // Check if we have meaningful content
          const fullText = allFinalText || currentInterim;
          const wordCount = fullText.trim().split(/\s+/).filter(w => w.length > 0).length;
          
          if (wordCount >= 2 && !isMostlyFiller(fullText)) {
            console.log('Silence timeout - stopping, words:', wordCount);
            isStoppingRef.current = true;
            try {
              recognitionRef.current?.stop();
            } catch {
              // Ignore
            }
          }
        }, SILENCE_DURATION);
      }
    };

    recognition.onerror = (event) => {
      console.log('Speech error:', event.error);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(event.error);
      }
    };

    recognition.onstart = () => {
      // Check session ID
      if (currentSessionId !== sessionIdRef.current) {
        return;
      }
      console.log('Recognition started');
      setIsListening(true);
      setError(null);
    };

    recognition.onend = () => {
      // Check session ID
      if (currentSessionId !== sessionIdRef.current) {
        return;
      }
      console.log('Recognition ended');
      setIsListening(false);
      clearSilenceTimeout();
    };

    recognition.onspeechstart = () => {
      if (currentSessionId !== sessionIdRef.current) {
        return;
      }
      console.log('Speech detected');
      setHasSpeech(true);
    };

    recognition.onspeechend = () => {
      console.log('Speech segment ended');
      // Don't stop - let silence timeout handle it
    };

    recognitionRef.current = recognition;
    
    try {
      recognition.start();
    } catch (err) {
      console.error('Failed to start:', err);
    }
  }, [language, toleratePauses, clearSilenceTimeout, SILENCE_DURATION]);

  // Public stop function
  const stop = useCallback(() => {
    console.log('Manual stop');
    isStoppingRef.current = true;
    sessionIdRef.current++; // Invalidate current session
    clearSilenceTimeout();
    setIsListening(false);
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
  }, [clearSilenceTimeout]);

  // Reset function
  const reset = useCallback(() => {
    processedFinalTextRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setError(null);
    setHasSpeech(false);
    clearSilenceTimeout();
  }, [clearSilenceTimeout]);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    hasSpeech,
    start,
    stop,
    reset,
  };
}
