import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import {
  extractPairsFromText,
  chunkText,
  deduplicatePairs,
  generateEmbedding,
} from '@/lib/openai';
import { v4 as uuidv4 } from 'uuid';
import type { ExtractRequest } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: ExtractRequest = await request.json();
    const { sourceId, mode = 'default', languageHint } = body;

    // Get source
    const source = await prisma.source.findFirst({
      where: {
        id: sourceId,
        userId: user.id,
      },
    });

    if (!source) {
      return NextResponse.json({ error: 'Source not found' }, { status: 404 });
    }

    if (!source.textLong) {
      return NextResponse.json(
        { error: 'Source has no text content' },
        { status: 400 }
      );
    }

    // Create dataset
    const datasetId = uuidv4();
    const dataset = await prisma.dataset.create({
      data: {
        id: datasetId,
        sourceId: source.id,
        userId: user.id,
        title: source.name || 'Untitled Dataset',
        meta: {
          mode,
          languageHint: languageHint || 'auto',
          extractedAt: new Date().toISOString(),
        },
      },
    });

    // Chunk text if necessary
    const chunks = chunkText(source.textLong);
    let allPairs: Awaited<ReturnType<typeof extractPairsFromText>> = [];

    // Process each chunk
    for (const chunk of chunks) {
      try {
        const pairs = await extractPairsFromText(chunk, {
          sourceId,
          mode,
          languageHint,
        });
        allPairs = allPairs.concat(pairs);
      } catch (error) {
        console.error('Error extracting pairs from chunk:', error);
        // Continue with other chunks
      }
    }

    // Deduplicate pairs
    const uniquePairs = deduplicatePairs(allPairs);

    // Save pairs to database
    const pairRecords = [];
    for (const pair of uniquePairs) {
      try {
        // Generate embedding for the pair
        const embeddingText = `${pair.left} ${pair.right}`;
        const embedding = await generateEmbedding(embeddingText);

        const record = await prisma.pair.create({
          data: {
            datasetId: dataset.id,
            left: pair.left,
            right: pair.right,
            meta: pair.meta || {},
            // Note: embedding stored via raw SQL due to vector type
          },
        });

        // Update embedding with raw query
        await prisma.$executeRaw`
          UPDATE pairs
          SET embedding = ${embedding}::vector
          WHERE id = ${record.id}::uuid
        `;

        pairRecords.push(record);
      } catch (error) {
        console.error('Error saving pair:', error);
        // Continue with other pairs
      }
    }

    return NextResponse.json({
      datasetId: dataset.id,
      pairsCount: pairRecords.length,
    });
  } catch (error) {
    console.error('Extract error:', error);
    return NextResponse.json(
      { error: 'Failed to extract pairs' },
      { status: 500 }
    );
  }
}
