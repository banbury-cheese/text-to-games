import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import type { Difficulty } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const datasetId = searchParams.get('datasetId');
    const search = searchParams.get('q');
    const tags = searchParams.get('tags')?.split(',').filter(Boolean);
    const difficulty = searchParams.get('difficulty')?.split(',') as
      | Difficulty[]
      | undefined;

    if (!datasetId) {
      return NextResponse.json(
        { error: 'Dataset ID required' },
        { status: 400 }
      );
    }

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

    // Build where clause
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
      datasetId,
    };

    // Search filter
    if (search) {
      where.OR = [
        { left: { contains: search, mode: 'insensitive' } },
        { right: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Get pairs
    let pairs = await prisma.pair.findMany({
      where,
      orderBy: { id: 'asc' },
    });

    // Filter by tags (JSON field)
    if (tags && tags.length > 0) {
      pairs = pairs.filter((p) => {
        const pairTags = (p.meta as Record<string, unknown>)?.tags as string[] | undefined;
        return pairTags?.some((t) => tags.includes(t));
      });
    }

    // Filter by difficulty (JSON field)
    if (difficulty && difficulty.length > 0) {
      pairs = pairs.filter((p) => {
        const pairDifficulty = (p.meta as Record<string, unknown>)?.difficulty as string | undefined;
        return pairDifficulty && difficulty.includes(pairDifficulty as Difficulty);
      });
    }

    // Transform for response
    const result = pairs.map((p) => ({
      id: p.id,
      left: p.left,
      right: p.right,
      meta: p.meta,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Get pairs error:', error);
    return NextResponse.json(
      { error: 'Failed to get pairs' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, left, right, meta } = body;

    if (!id) {
      return NextResponse.json({ error: 'Pair ID required' }, { status: 400 });
    }

    // Verify user owns the pair
    const pair = await prisma.pair.findFirst({
      where: { id },
      include: {
        dataset: {
          select: { userId: true },
        },
      },
    });

    if (!pair || pair.dataset.userId !== user.id) {
      return NextResponse.json({ error: 'Pair not found' }, { status: 404 });
    }

    // Update pair
    const updated = await prisma.pair.update({
      where: { id },
      data: {
        ...(left !== undefined && { left }),
        ...(right !== undefined && { right }),
        ...(meta !== undefined && { meta }),
      },
    });

    return NextResponse.json({
      id: updated.id,
      left: updated.left,
      right: updated.right,
      meta: updated.meta,
    });
  } catch (error) {
    console.error('Update pair error:', error);
    return NextResponse.json(
      { error: 'Failed to update pair' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const ids = searchParams.get('ids')?.split(',').filter(Boolean);

    if (!ids || ids.length === 0) {
      return NextResponse.json(
        { error: 'Pair IDs required' },
        { status: 400 }
      );
    }

    // Verify user owns all pairs
    const pairs = await prisma.pair.findMany({
      where: {
        id: { in: ids },
      },
      include: {
        dataset: {
          select: { userId: true },
        },
      },
    });

    const unauthorized = pairs.some((p) => p.dataset.userId !== user.id);
    if (unauthorized || pairs.length !== ids.length) {
      return NextResponse.json(
        { error: 'Some pairs not found or unauthorized' },
        { status: 404 }
      );
    }

    // Delete pairs
    await prisma.pair.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    return NextResponse.json({ success: true, deleted: ids.length });
  } catch (error) {
    console.error('Delete pairs error:', error);
    return NextResponse.json(
      { error: 'Failed to delete pairs' },
      { status: 500 }
    );
  }
}
