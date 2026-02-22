import { NextRequest, NextResponse } from 'next/server';
import { getZaiInstance } from '@/lib/zai';

// ASR API - Uses z.ai ASR SDK (Speech to Text)
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File | null;
    const base64Audio = formData.get('base64') as string | null;

    let audioBase64 = base64Audio;

    // If file is provided, convert to base64
    if (audioFile && !base64Audio) {
      const arrayBuffer = await audioFile.arrayBuffer();
      audioBase64 = Buffer.from(arrayBuffer).toString('base64');
    }

    if (!audioBase64) {
      return NextResponse.json(
        { error: 'Audio data is required (file or base64)' },
        { status: 400 }
      );
    }

    // Get ZAI instance (singleton)
    const zai = await getZaiInstance();

    // Transcribe audio
    const response = await zai.audio.asr.create({
      file_base64: audioBase64,
    });

    return NextResponse.json({
      success: true,
      transcript: response.text || '',
    });
  } catch (error) {
    console.error('ASR API Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Speech recognition failed' },
      { status: 500 }
    );
  }
}
