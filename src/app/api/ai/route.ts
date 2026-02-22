import { NextRequest, NextResponse } from 'next/server';
import { getZaiInstance, withRetry } from '@/lib/zai';

// AI Chat API - Uses z.ai LLM SDK
export async function POST(req: NextRequest) {
  try {
    const { messages, systemPrompt } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    // Get ZAI instance (singleton)
    const zai = await getZaiInstance();

    // Build messages array with system prompt
    const allMessages = [
      {
        role: 'assistant' as const,
        content: systemPrompt || 'You are a helpful English tutor for Persian speakers.',
      },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role === 'user' ? 'user' as const : 'assistant' as const,
        content: m.content,
      })),
    ];

    // Get completion with retry logic
    const response = await withRetry(
      async () => {
        const completion = await zai.chat.completions.create({
          messages: allMessages,
          thinking: { type: 'disabled' },
        });
        return completion.choices[0]?.message?.content || '';
      },
      3, // max retries
      2000 // initial delay
    );

    return NextResponse.json({
      success: true,
      response,
    });
  } catch (error) {
    console.error('AI API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'AI request failed' },
      { status: 500 }
    );
  }
}
