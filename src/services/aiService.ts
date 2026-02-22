// EchoEnglish - AI Service (using z.ai through our API routes)
// All AI calls go through our backend API routes which use z-ai-web-dev-sdk

import type { DialogueLine, CEFRLevel, ToneType, GrammarFocus, TutorPersona, UserSettings } from '@/types';

// System prompt for dialogue generation
const DIALOGUE_SYSTEM_PROMPT = `You are an English dialogue generator for Persian-speaking language learners.

STRICT RULES:
1. Output ONLY a valid JSON object. No markdown fences, no explanation, no extra text.
2. The JSON must have exactly one key "lines" containing an array.
3. Each line object must have exactly these fields:
   - "speaker": "A" or "B"
   - "text_en": English sentence
   - "text_fa": Natural Persian/Farsi translation (not word-by-word)
   - "grammar_tip_en": Brief English grammar note about a structure used in this sentence
   - "grammar_tip_fa": Same grammar tip in Farsi

4. Speakers must alternate: A, B, A, B...
5. The conversation must be natural, coherent, and contextually complete.
6. Adjust vocabulary and grammar complexity to match the specified CEFR level.
7. Incorporate the specified grammar focus points naturally throughout the dialogue.
8. Match the specified tone (formal/casual/business/etc).

CRITICAL: Your entire response must be parseable by JSON.parse(). No exceptions.`;

// Build dialogue prompt from settings
function buildDialoguePrompt(settings: UserSettings): string {
  const topic = settings.customTopic || settings.topic;
  const grammarText = settings.grammarFocus.length > 0
    ? settings.grammarFocus.join(', ')
    : 'No specific focus';

  return `Generate a dialogue with these parameters:
- Topic: ${topic}
- CEFR Level: ${settings.level}
- Tone: ${settings.tone}
- Number of lines: ${settings.dialogueLength}
- Grammar focus: ${grammarText}

Remember: Output ONLY valid JSON. No markdown, no code fences, no explanation.`;
}

// Generate dialogue using AI
export async function generateDialogue(settings: UserSettings): Promise<DialogueLine[]> {
  const topic = settings.customTopic || settings.topic;
  const grammarText = settings.grammarFocus.length > 0
    ? `Focus on these grammar points: ${settings.grammarFocus.join(', ')}.`
    : '';

  const userMessage = buildDialoguePrompt(settings);

  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
        systemPrompt: DIALOGUE_SYSTEM_PROMPT,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate dialogue');
    }

    const data = await response.json();
    const text = data.response || '';
    
    // Extract JSON from response
    let jsonMatch = text.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      // Retry with stronger instruction
      const retryResponse = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ 
            role: 'user', 
            content: `IMPORTANT: Your previous response was not valid JSON. 

${userMessage}

You MUST respond with ONLY a JSON object. Start with { and end with }. No other text.` 
          }],
          systemPrompt: DIALOGUE_SYSTEM_PROMPT,
        }),
      });

      if (!retryResponse.ok) {
        throw new Error('Failed to generate dialogue after retry');
      }

      const retryData = await retryResponse.json();
      const retryText = retryData.response || '';
      jsonMatch = retryText.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) {
        throw new Error('Failed to parse dialogue from response');
      }
    }

    const parsed = JSON.parse(jsonMatch[0]);
    
    // Validate structure
    if (!parsed.lines || !Array.isArray(parsed.lines)) {
      throw new Error('Invalid dialogue structure: missing lines array');
    }

    const lines: DialogueLine[] = parsed.lines.map((line: { 
      speaker: string; 
      text_en: string; 
      text_fa: string; 
      grammar_tip_en: string; 
      grammar_tip_fa: string 
    }, index: number) => ({
      id: `line_${index + 1}`,
      speaker: line.speaker as 'A' | 'B',
      text_en: line.text_en || '',
      text_fa: line.text_fa || '',
      grammar_tip_en: line.grammar_tip_en || '',
      grammar_tip_fa: line.grammar_tip_fa || '',
      audioCached: false,
    }));

    // Validate alternating speakers
    for (let i = 0; i < lines.length; i++) {
      const expectedSpeaker = i % 2 === 0 ? 'A' : 'B';
      if (lines[i].speaker !== expectedSpeaker) {
        lines[i].speaker = expectedSpeaker;
      }
    }

    return lines;
  } catch (error) {
    console.error('Error generating dialogue:', error);
    throw error;
  }
}

// Generate audio for a single line
export async function generateSpeech(
  text: string, 
  voiceName: string = 'tongtong',
  speed: number = 1.0
): Promise<Blob | null> {
  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice: voiceName,
        speed,
      }),
    });

    if (!response.ok) {
      throw new Error('TTS failed');
    }

    return await response.blob();
  } catch (error) {
    console.error('TTS Error:', error);
    return null;
  }
}

// Generate audio for all dialogue lines with progress callback
export async function generateAllAudio(
  lines: DialogueLine[],
  voiceName: string,
  speed: number,
  onProgress?: (current: number, total: number, lineId: string) => void
): Promise<Map<string, Blob>> {
  const audioMap = new Map<string, Blob>();
  const total = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    try {
      const blob = await generateSpeech(line.text_en, voiceName, speed);
      
      if (blob) {
        audioMap.set(line.id, blob);
      }
      
      onProgress?.(i + 1, total, line.id);
      
      // Add delay to avoid rate limiting (500ms)
      if (i < lines.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (error) {
      console.error(`Failed to generate audio for line ${line.id}:`, error);
    }
  }

  return audioMap;
}

// Chat session context for AI conversation phase
let chatHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];
let chatContext: string = '';

// Initialize chat session
export function initChatSession(settings: UserSettings, dialogue: DialogueLine[]): void {
  chatContext = `
Topic: ${settings.customTopic || settings.topic}
Level: ${settings.level}
Tone: ${settings.tone}
Tutor Persona: ${settings.tutorPersona}

Dialogue Context:
${dialogue.map(l => `${l.speaker}: ${l.text_en}`).join('\n')}
`;
  
  chatHistory = [];
}

// Send chat message
export async function sendChatMessage(message: string, settings: UserSettings): Promise<string> {
  const systemPrompt = `You are an English conversation partner for a Persian speaker learning English.

${chatContext}

Instructions:
- Respond naturally in English (1-2 sentences max)
- Match the ${settings.level} CEFR level
- Use a ${settings.tone} tone
- Be a ${settings.tutorPersona} tutor
- If the user makes mistakes, gently correct them
- Keep the conversation flowing naturally`;

  chatHistory.push({ role: 'user', content: message });

  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: chatHistory.map(m => ({
          role: m.role,
          content: m.content,
        })),
        systemPrompt,
      }),
    });

    if (!response.ok) {
      throw new Error('Chat failed');
    }

    const data = await response.json();
    const assistantMessage = data.response || '';
    
    chatHistory.push({ role: 'assistant', content: assistantMessage });
    
    return assistantMessage;
  } catch (error) {
    console.error('Chat Error:', error);
    return '';
  }
}

// Generate response suggestions
export async function generateSuggestions(
  context: string,
  level: CEFRLevel
): Promise<string[]> {
  const systemPrompt = `You are an English conversation helper for a Persian speaker.

Generate 3 short, natural response suggestions that the user could say next in this conversation.

${context}

Level: ${level}

Rules:
- Each suggestion should be 1 short sentence
- Match the ${level} CEFR level
- Respond with ONLY a JSON array of 3 strings
- No markdown, no explanation

Example: ["Sure, that sounds great!", "I'd love to, thanks.", "Yes, let's do that."]`;

  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Generate 3 response suggestions.' }],
        systemPrompt,
      }),
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    const text = data.response || '';
    
    // Try to parse as JSON array
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 3);
      }
    }

    return [];
  } catch {
    return [];
  }
}

// Generate feedback for pronunciation
export async function generatePronunciationFeedback(
  originalText: string,
  transcript: string,
  score: number,
  tutorPersona: TutorPersona
): Promise<string> {
  const personaStyle: Record<TutorPersona, string> = {
    friendly: 'Be encouraging and supportive. Use positive reinforcement.',
    strict: 'Be precise and detailed. Point out exact errors.',
    business: 'Be professional and concise. Focus on practical improvements.',
  };

  const systemPrompt = `You are an English pronunciation tutor for Persian speakers. ${personaStyle[tutorPersona]}

Provide brief feedback (1-2 sentences) in English, then a Farsi translation.
Format your response exactly like this:
[English feedback]
[ترجمه فارسی]

Keep it short and helpful.`;

  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{
          role: 'user',
          content: `The student tried to say: "${originalText}"
What they said (speech recognition): "${transcript}"
Pronunciation score: ${score}/100

Provide brief feedback.`,
        }],
        systemPrompt,
      }),
    });

    if (!response.ok) return '';
    
    const data = await response.json();
    return data.response || '';
  } catch {
    return '';
  }
}

// Generate session summary
export async function generateSessionSummary(
  topic: string,
  level: CEFRLevel,
  avgScore: number,
  weakWords: string[],
  strongWords: string[],
  duration: number
): Promise<{ summary_en: string; summary_fa: string; tips: string[] }> {
  const systemPrompt = `You are an English learning progress tracker for Persian speakers.

Provide a session summary with:
1. A brief summary in English (2-3 sentences)
2. Farsi translation of the summary  
3. 2-3 practical tips for improvement

Respond with ONLY valid JSON in this exact format:
{
  "summary_en": "English summary here",
  "summary_fa": "خلاصه فارسی در اینجا",
  "tips": ["tip 1", "tip 2", "tip 3"]
}`;

  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{
          role: 'user',
          content: `Generate a session summary for an English learner.

Topic: ${topic}
Level: ${level}
Average Score: ${avgScore}%
Weak Words: ${weakWords.join(', ') || 'None'}
Strong Words: ${strongWords.join(', ') || 'None'}
Duration: ${Math.round(duration / 60)} minutes`,
        }],
        systemPrompt,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate summary');
    }

    const data = await response.json();
    const text = data.response || '';
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    throw new Error('Failed to parse summary');
  } catch {
    return {
      summary_en: `You completed a session on "${topic}" with an average score of ${avgScore}%.`,
      summary_fa: `شما یک جلسه روی "${topic}" با میانگین امتیاز ${avgScore}% تمام کردید.`,
      tips: ['Keep practicing daily!', 'هر روز تمرین کنید!'],
    };
  }
}

// Speech-to-Text
export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('audio', audioBlob);

    const response = await fetch('/api/asr', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('ASR failed');
    }

    const data = await response.json();
    return data.transcript || '';
  } catch (error) {
    console.error('ASR Error:', error);
    return '';
  }
}

// Clear chat history
export function clearChatHistory(): void {
  chatHistory = [];
}

// Get chat history
export function getChatHistory(): Array<{ role: 'user' | 'assistant'; content: string }> {
  return [...chatHistory];
}
