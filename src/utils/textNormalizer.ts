// EchoEnglish - Text Normalizer

// Common contractions mapping
const CONTRACTIONS: Record<string, string> = {
  "i'm": "i am",
  "i've": "i have",
  "i'll": "i will",
  "i'd": "i would",
  "you're": "you are",
  "you've": "you have",
  "you'll": "you will",
  "you'd": "you would",
  "he's": "he is",
  "he'll": "he will",
  "he'd": "he would",
  "she's": "she is",
  "she'll": "she will",
  "she'd": "she would",
  "it's": "it is",
  "it'll": "it will",
  "we're": "we are",
  "we've": "we have",
  "we'll": "we will",
  "we'd": "we would",
  "they're": "they are",
  "they've": "they have",
  "they'll": "they will",
  "they'd": "they would",
  "that's": "that is",
  "that'll": "that will",
  "that'd": "that would",
  "who's": "who is",
  "who'll": "who will",
  "who'd": "who would",
  "what's": "what is",
  "what'll": "what will",
  "what'd": "what would",
  "where's": "where is",
  "where'll": "where will",
  "where'd": "where would",
  "when's": "when is",
  "when'll": "when will",
  "when'd": "when would",
  "why's": "why is",
  "why'll": "why will",
  "why'd": "why would",
  "how's": "how is",
  "how'll": "how will",
  "how'd": "how would",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "hasn't": "has not",
  "haven't": "have not",
  "hadn't": "had not",
  "doesn't": "does not",
  "don't": "do not",
  "didn't": "did not",
  "won't": "will not",
  "wouldn't": "would not",
  "shan't": "shall not",
  "shouldn't": "should not",
  "can't": "cannot",
  "cannot": "cannot",
  "couldn't": "could not",
  "mustn't": "must not",
  "mightn't": "might not",
  "needn't": "need not",
  "let's": "let us",
  "there's": "there is",
  "there'll": "there will",
  "there'd": "there would",
  "here's": "here is",
  "here'll": "here will",
  "here'd": "here would",
  "ain't": "is not",
  "gonna": "going to",
  "gotta": "got to",
  "wanna": "want to",
  "kinda": "kind of",
  "sorta": "sort of",
  "outta": "out of",
  "could've": "could have",
  "should've": "should have",
  "would've": "would have",
  "might've": "might have",
  "must've": "must have",
  "y'all": "you all",
};

// Filler words to remove
const FILLER_WORDS = new Set([
  'um', 'uh', 'hmm', 'huh', 'uhh', 'umm', 'like', 'you know',
  'basically', 'actually', 'literally', 'so', 'well', 'right',
]);

/**
 * Normalizes text for comparison and scoring
 * - Converts to lowercase
 * - Removes punctuation except apostrophes (handled by contractions)
 * - Trims extra whitespace
 * - Expands common contractions
 * - Removes filler words
 */
export function normalizeText(text: string): string {
  if (!text) return '';
  
  // Convert to lowercase
  let normalized = text.toLowerCase().trim();
  
  // Remove punctuation except apostrophes (we'll handle apostrophes via contractions)
  normalized = normalized.replace(/[^\w\s']/g, ' ');
  
  // Expand contractions
  for (const [contraction, expansion] of Object.entries(CONTRACTIONS)) {
    // Use word boundary to match whole words only
    const regex = new RegExp(`\\b${contraction.replace(/'/g, "'")}\\b`, 'g');
    normalized = normalized.replace(regex, expansion);
  }
  
  // Remove any remaining apostrophes (possessives, etc.)
  normalized = normalized.replace(/'/g, '');
  
  // Trim extra whitespace
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  // Remove filler words (standalone only)
  const words = normalized.split(/\s+/);
  const filteredWords = words.filter(word => !FILLER_WORDS.has(word));
  
  return filteredWords.join(' ');
}

/**
 * Splits normalized text into words
 */
export function splitWords(text: string): string[] {
  return normalizeText(text).split(/\s+/).filter(Boolean);
}

/**
 * Calculates the similarity between two texts (0-1)
 */
export function calculateSimilarity(text1: string, text2: string): number {
  const words1 = splitWords(text1);
  const words2 = splitWords(text2);
  
  if (words1.length === 0 || words2.length === 0) return 0;
  
  // Use Jaccard similarity
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

/**
 * Generates a simple hash for a string
 */
export function simpleHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Counts words in text
 */
export function countWords(text: string): number {
  return splitWords(text).length;
}

/**
 * Truncates text to a maximum number of words
 */
export function truncateText(text: string, maxWords: number): string {
  const words = text.split(/\s+/);
  if (words.length <= maxWords) return text;
  return words.slice(0, maxWords).join(' ') + '...';
}
