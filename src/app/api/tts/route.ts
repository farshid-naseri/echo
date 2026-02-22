import { NextRequest, NextResponse } from 'next/server';
import { getZaiInstance, withRetry } from '@/lib/zai';

// TTS API - Uses z.ai TTS SDK
export async function POST(req: NextRequest) {
  try {
    const { text, voice = 'tongtong', speed = 1.0 } = await req.json();

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    // Validate text length (max 1024 chars)
    const trimmedText = text.trim();
    if (trimmedText.length > 1024) {
      return NextResponse.json(
        { error: 'Text exceeds maximum length of 1024 characters' },
        { status: 400 }
      );
    }

    // Validate speed (0.5 - 2.0)
    const validSpeed = Math.max(0.5, Math.min(2.0, speed));

    // Get ZAI instance (singleton)
    const zai = await getZaiInstance();

    // Generate TTS audio with retry logic
    const response = await withRetry(
      async () => {
        const result = await zai.audio.tts.create({
          input: trimmedText,
          voice: voice,
          speed: validSpeed,
          response_format: 'wav',
          stream: false,
        });
        return result;
      },
      3, // max retries
      2000 // initial delay (2 seconds)
    );

    // Get array buffer from Response object
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(new Uint8Array(arrayBuffer));

    // Return audio as response
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('TTS API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'TTS generation failed' },
      { status: 500 }
    );
  }
}
