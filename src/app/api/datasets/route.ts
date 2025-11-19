import { NextRequest, NextResponse } from 'next/server';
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

    const datasets = await prisma.dataset.findMany({
      where: {
        userId: user.id,
      },
      include: {
        _count: {
          select: { pairs: true },
        },
        source: {
          select: {
            name: true,
            mime: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Transform for response
    const result = datasets.map((d) => ({
      id: d.id,
      title: d.title,
      meta: d.meta,
      createdAt: d.createdAt,
      pairsCount: d._count.pairs,
      source: d.source,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Get datasets error:', error);
    return NextResponse.json(
      { error: 'Failed to get datasets' },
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
    const datasetId = searchParams.get('id');

    if (!datasetId) {
      return NextResponse.json(
        { error: 'Dataset ID required' },
        { status: 400 }
      );
    }

    // Verify ownership
    const dataset = await prisma.dataset.findFirst({
      where: {
        id: datasetId,
        userId: user.id,
      },
    });

    if (!dataset) {
      return NextResponse.json({ error: 'Dataset not found' }, { status: 404 });
    }

    // Delete dataset (cascades to pairs)
    await prisma.dataset.delete({
      where: { id: datasetId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete dataset error:', error);
    return NextResponse.json(
      { error: 'Failed to delete dataset' },
      { status: 500 }
    );
  }
}
