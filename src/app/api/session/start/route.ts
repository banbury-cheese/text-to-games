import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';
import type { SessionStartRequest, Difficulty } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: SessionStartRequest = await request.json();
    const { game, datasetId, filters } = body;

    // Verify user owns the dataset
    const dataset = await prisma.dataset.findFirst({
      where: {
        id: datasetId,
        userId: user.id,
      },
    });

    if (!dataset) {
      return NextResponse.json({ error: 'Dataset not found' }, { status: 404 });
    }

    // Get pairs with optional filters
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
      datasetId,
    };

    if (filters?.search) {
      where.OR = [
        { left: { contains: filters.search, mode: 'insensitive' } },
        { right: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    let pairs = await prisma.pair.findMany({
      where,
    });

    // Apply tag filters
    if (filters?.tags && filters.tags.length > 0) {
      pairs = pairs.filter((p) => {
        const pairTags = (p.meta as Record<string, unknown>)?.tags as string[] | undefined;
        return pairTags?.some((t) => filters.tags!.includes(t));
      });
    }

    // Apply difficulty filters
    if (filters?.difficulty && filters.difficulty.length > 0) {
      pairs = pairs.filter((p) => {
        const pairDifficulty = (p.meta as Record<string, unknown>)?.difficulty as string | undefined;
        return pairDifficulty && filters.difficulty!.includes(pairDifficulty as Difficulty);
      });
    }

    if (pairs.length === 0) {
      return NextResponse.json(
        { error: 'No pairs match the filters' },
        { status: 400 }
      );
    }

    // Create game session
    const sessionId = uuidv4();
    await prisma.gameSession.create({
      data: {
        id: sessionId,
        game,
        datasetId,
        userId: user.id,
        total: pairs.length,
      },
    });

    // Return session with pairs
    return NextResponse.json({
      sessionId,
      pairs: pairs.map((p) => ({
        id: p.id,
        left: p.left,
        right: p.right,
        meta: p.meta,
      })),
    });
  } catch (error) {
    console.error('Session start error:', error);
    return NextResponse.json(
      { error: 'Failed to start session' },
      { status: 500 }
    );
  }
}
