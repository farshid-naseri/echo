// EchoEnglish - Speech Service (Web Speech API wrapper)

import type { CEFRLevel } from '@/types';

// Check if speech recognition is supported
export function checkSpeechSupport(): boolean {
  if (typeof window === 'undefined') return false;
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}

// Check if speech synthesis is supported
export function checkSynthesisSupport(): boolean {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window;
}

// Speech recognition result callback types
interface SpeechResultCallbacks {
  onResult: (transcript: string, isFinal: boolean) => void;
  onInterim?: (transcript: string) => void;
  onError?: (error: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

// Speech Service class
export class SpeechService {
  private recognition: SpeechRecognition | null = null;
  private isListeningFlag: boolean = false;
  private callbacks: SpeechResultCallbacks | null = null;
  private autoRestart: boolean = false;
  private restartTimeout: NodeJS.Timeout | null = null;

  constructor() {
    if (typeof window === 'undefined') return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.setupRecognition();
    }
  }

  private setupRecognition(): void {
    if (!this.recognition) return;

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';
    this.recognition.maxAlternatives = 1;

    this.recognition.onresult = (event) => {
      if (!this.callbacks) return;

      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        this.callbacks.onResult(finalTranscript, true);
      }
      if (interimTranscript && this.callbacks.onInterim) {
        this.callbacks.onInterim(interimTranscript);
      }
    };

    this.recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (this.callbacks?.onError) {
        this.callbacks.onError(event.error);
      }
      
      // Auto-restart on certain errors
      if (this.autoRestart && event.error !== 'not-allowed' && event.error !== 'no-speech') {
        this.scheduleRestart();
      }
    };

    this.recognition.onstart = () => {
      this.isListeningFlag = true;
      this.callbacks?.onStart?.();
    };

    this.recognition.onend = () => {
      this.isListeningFlag = false;
      this.callbacks?.onEnd?.();
      
      // Auto-restart if still supposed to be listening
      if (this.autoRestart) {
        this.scheduleRestart();
      }
    };
  }

  private scheduleRestart(): void {
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
    }
    this.restartTimeout = setTimeout(() => {
      if (this.autoRestart && !this.isListeningFlag && this.recognition) {
        try {
          this.recognition.start();
        } catch {
          // Ignore errors on restart
        }
      }
    }, 100);
  }

  // Start listening
  startListening(
    lang: string,
    callbacks: SpeechResultCallbacks,
    autoRestart: boolean = true
  ): void {
    if (!this.recognition) {
      callbacks.onError?.('Speech recognition not supported');
      return;
    }

    this.callbacks = callbacks;
    this.autoRestart = autoRestart;

    // Set language
    this.recognition.lang = lang;

    try {
      // Stop if already listening
      if (this.isListeningFlag) {
        this.recognition.stop();
      }
      
      // Small delay before starting
      setTimeout(() => {
        this.recognition?.start();
      }, 100);
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      callbacks.onError?.('Failed to start speech recognition');
    }
  }

  // Stop listening
  stopListening(): void {
    this.autoRestart = false;
    
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }

    if (this.recognition && this.isListeningFlag) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore errors
      }
    }

    this.isListeningFlag = false;
  }

  // Check if currently listening
  get isListening(): boolean {
    return this.isListeningFlag;
  }

  // Set language
  setLanguage(lang: string): void {
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }
}

// Speech Synthesis helper
export class SynthesisService {
  private synthesis: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private isSpeakingFlag: boolean = false;

  constructor() {
    if (typeof window === 'undefined') return;
    
    if ('speechSynthesis' in window) {
      this.synthesis = window.speechSynthesis;
      this.loadVoices();
      
      // Voices might load asynchronously
      if (this.synthesis.onvoiceschanged !== undefined) {
        this.synthesis.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices(): void {
    if (this.synthesis) {
      this.voices = this.synthesis.getVoices();
    }
  }

  // Get available voices
  getVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }

  // Get English voices
  getEnglishVoices(): SpeechSynthesisVoice[] {
    return this.voices.filter(voice => 
      voice.lang.startsWith('en') || voice.name.toLowerCase().includes('english')
    );
  }

  // Speak text
  speak(
    text: string,
    options: {
      voice?: SpeechSynthesisVoice;
      rate?: number;
      pitch?: number;
      volume?: number;
      onStart?: () => void;
    onEnd?: () => void;
      onWord?: (word: string, index: number) => void;
    } = {}
  ): void {
    if (!this.synthesis) return;

    // Cancel any current speech
    this.stop();

    const utterance = new SpeechSynthesisUtterance(text);
    
    if (options.voice) {
      utterance.voice = options.voice;
    }
    
    utterance.rate = options.rate ?? 1;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 1;

    utterance.onstart = () => {
      this.isSpeakingFlag = true;
      options.onStart?.();
    };

    utterance.onend = () => {
      this.isSpeakingFlag = false;
      options.onEnd?.();
    };

    utterance.onboundary = (event) => {
      if (event.name === 'word' && options.onWord) {
        const word = text.substring(event.charIndex, event.charIndex + event.charLength);
        options.onWord(word, event.charIndex);
      }
    };

    this.currentUtterance = utterance;
    this.synthesis.speak(utterance);
  }

  // Stop speaking
  stop(): void {
    if (this.synthesis) {
      this.synthesis.cancel();
      this.isSpeakingFlag = false;
      this.currentUtterance = null;
    }
  }

  // Pause speaking
  pause(): void {
    if (this.synthesis) {
      this.synthesis.pause();
    }
  }

  // Resume speaking
  resume(): void {
    if (this.synthesis) {
      this.synthesis.resume();
    }
  }

  // Check if speaking
  get isSpeaking(): boolean {
    return this.isSpeakingFlag || (this.synthesis?.speaking ?? false);
  }
}

// Singleton instances
let speechServiceInstance: SpeechService | null = null;
let synthesisServiceInstance: SynthesisService | null = null;

export function getSpeechService(): SpeechService {
  if (!speechServiceInstance) {
    speechServiceInstance = new SpeechService();
  }
  return speechServiceInstance;
}

export function getSynthesisService(): SynthesisService {
  if (!synthesisServiceInstance) {
    synthesisServiceInstance = new SynthesisService();
  }
  return synthesisServiceInstance;
}

// Level to speech rate mapping
export function getSpeechRateForLevel(level: CEFRLevel): number {
  const rates: Record<CEFRLevel, number> = {
    A1: 0.7,
    A2: 0.8,
    B1: 0.9,
    B2: 1.0,
    C1: 1.1,
    C2: 1.2,
  };
  return rates[level];
}
