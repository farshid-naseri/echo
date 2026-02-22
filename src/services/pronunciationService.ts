// EchoEnglish - Pronunciation Service

import type { ScoringResult } from '@/types';
import { normalizeText, splitWords } from '@/utils/textNormalizer';

// Common phonetic similar words (simplified)
const PHONETIC_GROUPS: string[][] = [
  ['to', 'too', 'two'],
  ['their', 'there', 'they\'re'],
  ['your', 'you\'re'],
  ['its', 'it\'s'],
  ['hear', 'here'],
  ['where', 'wear'],
  ['right', 'write'],
  ['know', 'no'],
  ['new', 'knew'],
  ['by', 'buy', 'bye'],
  ['for', 'four'],
  ['sea', 'see'],
  ['be', 'bee'],
  ['our', 'hour'],
  ['are', 'r'],
  ['you', 'u'],
];

// Build phonetic map
const phoneticMap: Map<string, Set<string>> = new Map();
PHONETIC_GROUPS.forEach(group => {
  group.forEach(word => {
    phoneticMap.set(word, new Set(group.filter(w => w !== word)));
  });
});

/**
 * Normalizes text specifically for scoring comparison
 */
export function normalizeForScoring(text: string): string {
  return normalizeText(text);
}

/**
 * Checks if two words are phonetically similar
 */
function arePhoneticallySimilar(word1: string, word2: string): boolean {
  if (word1 === word2) return true;
  
  const similar1 = phoneticMap.get(word1);
  const similar2 = phoneticMap.get(word2);
  
  if (similar1 && similar1.has(word2)) return true;
  if (similar2 && similar2.has(word1)) return true;
  
  // Check for minor differences (1 character off)
  if (word1.length === word2.length && word1.length > 2) {
    let diffCount = 0;
    for (let i = 0; i < word1.length; i++) {
      if (word1[i] !== word2[i]) diffCount++;
      if (diffCount > 1) break;
    }
    if (diffCount === 1) return true;
  }
  
  return false;
}

/**
 * Calculates the Longest Common Subsequence between two arrays
 */
function findLCS<T>(arr1: T[], arr2: T[], compareFn: (a: T, b: T) => boolean = (a, b) => a === b): T[] {
  const m = arr1.length;
  const n = arr2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (compareFn(arr1[i - 1], arr2[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  
  // Reconstruct LCS
  const lcs: T[] = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (compareFn(arr1[i - 1], arr2[j - 1])) {
      lcs.unshift(arr1[i - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  
  return lcs;
}

/**
 * Calculates pronunciation score and detailed result
 */
export function calculateScore(original: string, transcript: string): ScoringResult {
  // Normalize both texts
  const normalizedOriginal = normalizeForScoring(original);
  const normalizedTranscript = normalizeForScoring(transcript);
  
  // Split into words
  const originalWords = splitWords(normalizedOriginal);
  const transcriptWords = splitWords(normalizedTranscript);
  
  // Find LCS with phonetic similarity
  const lcs = findLCS(originalWords, transcriptWords, arePhoneticallySimilar);
  
  // Find matched, missed, and extra words
  const matchedWords: string[] = [];
  const missedWords: string[] = [];
  const extraWords: string[] = [];
  
  // Track which transcript words were matched
  const matchedTranscriptIndices = new Set<number>();
  const matchedOriginalIndices = new Set<number>();
  
  // Find matched pairs
  originalWords.forEach((origWord, origIdx) => {
    const matchIdx = transcriptWords.findIndex((transWord, transIdx) => {
      return !matchedTranscriptIndices.has(transIdx) && 
             arePhoneticallySimilar(origWord, transWord);
    });
    
    if (matchIdx !== -1) {
      matchedWords.push(origWord);
      matchedTranscriptIndices.add(matchIdx);
      matchedOriginalIndices.add(origIdx);
    }
  });
  
  // Missed words (in original but not matched)
  originalWords.forEach((word, idx) => {
    if (!matchedOriginalIndices.has(idx)) {
      missedWords.push(word);
    }
  });
  
  // Extra words (in transcript but not matched)
  transcriptWords.forEach((word, idx) => {
    if (!matchedTranscriptIndices.has(idx)) {
      extraWords.push(word);
    }
  });
  
  // Calculate score
  // Base score: matched / original * 100
  const baseScore = originalWords.length > 0 
    ? (matchedWords.length / originalWords.length) * 100 
    : 0;
  
  // Penalty for extra words (but capped)
  const extraWordPenalty = Math.min(extraWords.length * 2, 10);
  
  // Final score (clamped 0-100)
  const overallScore = Math.max(0, Math.min(100, Math.round(baseScore - extraWordPenalty)));
  
  return {
    overallScore,
    matchedWords,
    missedWords,
    extraWords,
    transcript: normalizedTranscript,
  };
}

/**
 * Extracts weak words from a scoring result
 * Words that were missed or incorrectly pronounced
 */
export function getWeakWords(result: ScoringResult): string[] {
  return [...new Set(result.missedWords)];
}

/**
 * Gets a score category
 */
export function getScoreCategory(score: number): 'excellent' | 'good' | 'fair' | 'needs-work' {
  if (score >= 90) return 'excellent';
  if (score >= 75) return 'good';
  if (score >= 50) return 'fair';
  return 'needs-work';
}

/**
 * Gets a score color class
 */
export function getScoreColor(score: number): string {
  if (score >= 90) return 'text-green-500';
  if (score >= 75) return 'text-emerald-500';
  if (score >= 50) return 'text-yellow-500';
  return 'text-red-500';
}

/**
 * Gets a score background color class
 */
export function getScoreBgColor(score: number): string {
  if (score >= 90) return 'bg-green-500';
  if (score >= 75) return 'bg-emerald-500';
  if (score >= 50) return 'bg-yellow-500';
  return 'bg-red-500';
}
