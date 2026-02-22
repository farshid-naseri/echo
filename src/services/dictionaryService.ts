// EchoEnglish - Dictionary Service

import type { DictionaryResult } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';

// Cache duration (24 hours)
const CACHE_DURATION = 24 * 60 * 60 * 1000;

interface CachedDefinition extends DictionaryResult {
  cachedAt: number;
}

// Get cached definition
function getCachedDefinition(word: string): DictionaryResult | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const cache = localStorage.getItem(STORAGE_KEYS.DICTIONARY_CACHE);
    if (!cache) return null;
    
    const parsed: Record<string, CachedDefinition> = JSON.parse(cache);
    const cached = parsed[word.toLowerCase()];
    
    if (!cached) return null;
    
    // Check if cache is expired
    if (Date.now() - cached.cachedAt > CACHE_DURATION) {
      delete parsed[word.toLowerCase()];
      localStorage.setItem(STORAGE_KEYS.DICTIONARY_CACHE, JSON.stringify(parsed));
      return null;
    }
    
    return {
      word: cached.word,
      phonetic: cached.phonetic,
      meanings: cached.meanings,
      audioUrl: cached.audioUrl,
    };
  } catch {
    return null;
  }
}

// Save definition to cache
function saveToCache(word: string, result: DictionaryResult): void {
  if (typeof window === 'undefined') return;
  
  try {
    const cache = localStorage.getItem(STORAGE_KEYS.DICTIONARY_CACHE);
    const parsed: Record<string, CachedDefinition> = cache ? JSON.parse(cache) : {};
    
    parsed[word.toLowerCase()] = {
      ...result,
      cachedAt: Date.now(),
    };
    
    // Keep cache size manageable (max 500 words)
    const keys = Object.keys(parsed);
    if (keys.length > 500) {
      // Remove oldest entries
      const sortedKeys = keys.sort((a, b) => parsed[a].cachedAt - parsed[b].cachedAt);
      const toRemove = sortedKeys.slice(0, keys.length - 500);
      toRemove.forEach(key => delete parsed[key]);
    }
    
    localStorage.setItem(STORAGE_KEYS.DICTIONARY_CACHE, JSON.stringify(parsed));
  } catch {
    // Ignore storage errors
  }
}

// Fetch definition from API
export async function fetchDefinition(word: string): Promise<DictionaryResult | null> {
  const normalizedWord = word.toLowerCase().trim();
  
  // Check cache first
  const cached = getCachedDefinition(normalizedWord);
  if (cached) return cached;
  
  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(normalizedWord)}`
    );
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    
    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }
    
    const entry = data[0];
    
    // Extract phonetic
    let phonetic = '';
    let audioUrl = '';
    
    if (entry.phonetic) {
      phonetic = entry.phonetic;
    } else if (entry.phonetics && entry.phonetics.length > 0) {
      const withPhonetic = entry.phonetics.find((p: { text?: string }) => p.text);
      if (withPhonetic) {
        phonetic = withPhonetic.text;
      }
    }
    
    // Find audio URL
    if (entry.phonetics && entry.phonetics.length > 0) {
      const withAudio = entry.phonetics.find((p: { audio?: string }) => p.audio);
      if (withAudio) {
        audioUrl = withAudio.audio;
      }
    }
    
    // Extract meanings
    const meanings = entry.meanings?.map((m: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }) => ({
      partOfSpeech: m.partOfSpeech,
      definitions: (m.definitions || []).slice(0, 3).map((d: { definition: string; example?: string }) => ({
        definition: d.definition,
        example: d.example,
      })),
    })) || [];
    
    const result: DictionaryResult = {
      word: entry.word || normalizedWord,
      phonetic,
      meanings,
      audioUrl,
    };
    
    // Save to cache
    saveToCache(normalizedWord, result);
    
    return result;
  } catch (error) {
    console.error('Error fetching definition:', error);
    return null;
  }
}

// Batch fetch definitions
export async function fetchDefinitions(words: string[]): Promise<Record<string, DictionaryResult | null>> {
  const results: Record<string, DictionaryResult | null> = {};
  
  // Process in parallel with a limit
  const batchSize = 5;
  for (let i = 0; i < words.length; i += batchSize) {
    const batch = words.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (word) => ({
        word,
        result: await fetchDefinition(word),
      }))
    );
    
    batchResults.forEach(({ word, result }) => {
      results[word] = result;
    });
  }
  
  return results;
}

// Clear dictionary cache
export function clearDictionaryCache(): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(STORAGE_KEYS.DICTIONARY_CACHE);
  } catch {
    // Ignore errors
  }
}

// Get random word for practice
export async function getRandomWord(): Promise<DictionaryResult | null> {
  const commonWords = [
    'hello', 'world', 'time', 'people', 'way', 'day', 'thing', 'man',
    'woman', 'child', 'world', 'life', 'hand', 'part', 'place', 'case',
    'week', 'company', 'system', 'program', 'question', 'work', 'government',
    'number', 'night', 'point', 'home', 'water', 'room', 'mother', 'area',
    'money', 'story', 'fact', 'month', 'lot', 'right', 'study', 'book',
    'eye', 'job', 'word', 'business', 'issue', 'side', 'kind', 'head',
    'house', 'service', 'friend', 'father', 'power', 'hour', 'game', 'line',
    'end', 'member', 'law', 'car', 'city', 'community', 'name', 'president',
    'team', 'minute', 'idea', 'kid', 'body', 'information', 'back', 'parent',
    'face', 'others', 'level', 'office', 'door', 'health', 'person', 'art',
    'war', 'history', 'party', 'result', 'change', 'morning', 'reason',
    'research', 'girl', 'guy', 'moment', 'air', 'teacher', 'force', 'education',
  ];
  
  const randomWord = commonWords[Math.floor(Math.random() * commonWords.length)];
  return fetchDefinition(randomWord);
}
