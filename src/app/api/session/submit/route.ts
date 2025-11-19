import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import type { SessionSubmitRequest } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: SessionSubmitRequest = await request.json();
    const { sessionId, pairId, correct } = body;

    // Verify session belongs to user
    const session = await prisma.gameSession.findFirst({
      where: {
        id: sessionId,
        userId: user.id,
      },
    });

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Get or create progress for this pair
    let progress = await prisma.progress.findUnique({
      where: {
        userId_pairId: {
          userId: user.id,
          pairId,
        },
      },
    });

    if (progress) {
      // Update existing progress
      const newAttempts = progress.attempts + 1;
      const newAccuracy =
        (Number(progress.accuracy) * progress.attempts + (correct ? 1 : 0)) /
        newAttempts;

      // Leitner box logic
      let newBucket = progress.bucket;
      if (correct) {
        newBucket = Math.min(5, progress.bucket + 1);
      } else {
        newBucket = Math.max(1, progress.bucket - 1);
      }

      progress = await prisma.progress.update({
        where: {
          userId_pairId: {
            userId: user.id,
            pairId,
          },
        },
        data: {
          bucket: newBucket,
          accuracy: newAccuracy,
          attempts: newAttempts,
          lastSeen: new Date(),
        },
      });
    } else {
      // Create new progress
      progress = await prisma.progress.create({
        data: {
          userId: user.id,
          pairId,
          bucket: correct ? 2 : 1,
          accuracy: correct ? 1 : 0,
          attempts: 1,
          lastSeen: new Date(),
        },
      });
    }

    // Update session score
    await prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        score: {
          increment: correct ? 1 : 0,
        },
      },
    });

    return NextResponse.json({
      success: true,
      progress: {
        bucket: progress.bucket,
        accuracy: Number(progress.accuracy),
        attempts: progress.attempts,
      },
    });
  } catch (error) {
    console.error('Session submit error:', error);
    return NextResponse.json(
      { error: 'Failed to submit answer' },
      { status: 500 }
    );
  }
}
