import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all progress for user
    const progress = await prisma.progress.findMany({
      where: {
        userId: user.id,
      },
    });

    // Calculate overall accuracy
    const totalAttempts = progress.reduce((sum, p) => sum + p.attempts, 0);
    const weightedAccuracy =
      totalAttempts > 0
        ? progress.reduce(
            (sum, p) => sum + Number(p.accuracy) * p.attempts,
            0
          ) / totalAttempts
        : 0;

    // Count items by bucket (Leitner boxes)
    const buckets = [0, 0, 0, 0, 0, 0]; // bucket 0 is unused
    progress.forEach((p) => {
      buckets[p.bucket]++;
    });

    // Get items due for review (bucket-based spacing)
    const now = new Date();
    const dueForReview = progress.filter((p) => {
      const lastSeen = new Date(p.lastSeen);
      const daysSince = (now.getTime() - lastSeen.getTime()) / (1000 * 60 * 60 * 24);

      // Spacing based on bucket: bucket 1 = daily, bucket 5 = every 16 days
      const reviewInterval = Math.pow(2, p.bucket - 1);
      return daysSince >= reviewInterval;
    });

    // Calculate heatmap data (last 30 days)
    const heatmap: Record<string, number> = {};
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    progress.forEach((p) => {
      const date = new Date(p.lastSeen);
      if (date >= thirtyDaysAgo) {
        const key = date.toISOString().split('T')[0];
        heatmap[key] = (heatmap[key] || 0) + 1;
      }
    });

    // Get recent game sessions
    const recentSessions = await prisma.gameSession.findMany({
      where: {
        userId: user.id,
        endedAt: { not: null },
      },
      orderBy: { endedAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({
      totalItems: progress.length,
      totalAttempts,
      overallAccuracy: Math.round(weightedAccuracy * 100),
      buckets: {
        box1: buckets[1],
        box2: buckets[2],
        box3: buckets[3],
        box4: buckets[4],
        box5: buckets[5],
      },
      dueForReview: dueForReview.length,
      dueItems: dueForReview.slice(0, 20).map((p) => p.pairId),
      heatmap,
      recentSessions: recentSessions.map((s) => ({
        id: s.id,
        game: s.game,
        score: s.score,
        total: s.total,
        date: s.endedAt,
      })),
    });
  } catch (error) {
    console.error('Progress summary error:', error);
    return NextResponse.json(
      { error: 'Failed to get progress summary' },
      { status: 500 }
    );
  }
}
