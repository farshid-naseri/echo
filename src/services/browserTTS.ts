'use client';

// EchoEnglish - Browser TTS Service

// Voice types for browser TTS
export interface BrowserVoice {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  isDefault: boolean;
}

// Get available voices
export function getBrowserVoices(): Promise<BrowserVoice[]> {
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices.map(v => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        isDefault: v.default,
      })));
      return;
    }
    
    // Voices might not be loaded yet
    speechSynthesis.onvoiceschanged = () => {
      const loadedVoices = speechSynthesis.getVoices();
      resolve(loadedVoices.map(v => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        isDefault: v.default,
      })));
    };
  });
}

// Get English voices only
export async function getEnglishVoices(): Promise<BrowserVoice[]> {
  const voices = await getBrowserVoices();
  return voices.filter(v => v.lang.startsWith('en'));
}

// Speak text using browser TTS
export function speakWithBrowser(
  text: string,
  voiceURI: string,
  rate: number = 1,
  pitch: number = 1,
  volume: number = 1
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      reject(new Error('Browser does not support speech synthesis'));
      return;
    }

    // Cancel any ongoing speech
    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Find the voice
    const voices = speechSynthesis.getVoices();
    const voice = voices.find(v => v.voiceURI === voiceURI);
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    utterance.lang = 'en-US';

    utterance.onend = () => resolve();
    utterance.onerror = (e) => reject(new Error(`Speech synthesis error: ${e.error}`));

    speechSynthesis.speak(utterance);
  });
}

// Stop speaking
export function stopBrowserSpeech(): void {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
}

// Check if currently speaking
export function isBrowserSpeaking(): boolean {
  return speechSynthesis.speaking;
}

// Pause speaking
export function pauseBrowserSpeech(): void {
  speechSynthesis.pause();
}

// Resume speaking
export function resumeBrowserSpeech(): void {
  speechSynthesis.resume();
}
