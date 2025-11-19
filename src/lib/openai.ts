import OpenAI from 'openai';
import type { Pair } from '@/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// System prompt for content extraction
const EXTRACTION_SYSTEM_PROMPT = `You are a data-extraction assistant that converts arbitrary study notes or text into clean two-column learning pairs. Return JSON only that conforms to the Pair schema.

Rules:
- Prefer concise, atomic pairs.
- Keep left as the question/term/clue, right as the answer/definition/translation.
- Avoid duplicates; merge near-duplicates.
- If input is bilingual (e.g., French/English), map translation direction consistently and set meta.language.
- Include meta.tags inferred from headings/keywords.
- Where helpful, add 2–5 meta.distractors (plausible but wrong answers).
- Keep right under 140 chars unless definition requires longer.
- Never invent facts not in or strongly implied by the text.

Output format:
{
  "pairs": [
    {
      "left": "term or question",
      "right": "definition or answer",
      "meta": {
        "tags": ["tag1", "tag2"],
        "difficulty": "easy" | "med" | "hard",
        "distractors": ["wrong1", "wrong2"],
        "hint": "optional hint",
        "language": "en" | "fr" | etc
      }
    }
  ]
}`;

export interface ExtractionOptions {
  sourceId: string;
  languageHint?: string;
  mode?: 'default' | 'cloze' | 'quiz';
}

export async function extractPairsFromText(
  text: string,
  options: ExtractionOptions
): Promise<Omit<Pair, 'id'>[]> {
  const { sourceId, languageHint = 'auto', mode = 'default' } = options;

  let modeInstruction = '';
  switch (mode) {
    case 'cloze':
      modeInstruction = '\nCloze mode: produce fill-in-the-blank variants with meta.hint for context.';
      break;
    case 'quiz':
      modeInstruction = '\nQuiz mode: ensure meta.distractors are same type/length as right answer.';
      break;
  }

  const userPrompt = `SOURCE_ID: ${sourceId}
CONTEXT_LANGUAGE_HINT: ${languageHint}
EXTRACTION_GOAL: Produce two-column learning pairs from the text below.${modeInstruction}

TEXT:
${text}

OUTPUT FORMAT (strict JSON):
{ "pairs": Pair[] }`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
    max_tokens: 4096,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from OpenAI');
  }

  const parsed = JSON.parse(content);

  // Add sourceId to each pair's meta
  return parsed.pairs.map((pair: Omit<Pair, 'id'>) => ({
    ...pair,
    meta: {
      ...pair.meta,
      sourceId,
    },
  }));
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  });

  return response.data[0].embedding;
}

// Helper to chunk large texts
export function chunkText(text: string, maxTokens: number = 2500): string[] {
  // Rough estimate: 1 token ≈ 4 characters
  const maxChars = maxTokens * 4;
  const chunks: string[] = [];

  // Split by paragraphs first
  const paragraphs = text.split(/\n\n+/);
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    if (currentChunk.length + paragraph.length > maxChars) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
      }

      // If single paragraph is too long, split by sentences
      if (paragraph.length > maxChars) {
        const sentences = paragraph.split(/(?<=[.!?])\s+/);
        currentChunk = '';

        for (const sentence of sentences) {
          if (currentChunk.length + sentence.length > maxChars) {
            if (currentChunk) {
              chunks.push(currentChunk.trim());
            }
            currentChunk = sentence;
          } else {
            currentChunk += (currentChunk ? ' ' : '') + sentence;
          }
        }
      } else {
        currentChunk = paragraph;
      }
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

// Deduplicate pairs using simple similarity
export function deduplicatePairs(pairs: Omit<Pair, 'id'>[]): Omit<Pair, 'id'>[] {
  const seen = new Set<string>();
  const result: Omit<Pair, 'id'>[] = [];

  for (const pair of pairs) {
    // Create a normalized key for comparison
    const key = `${pair.left.toLowerCase().trim()}|${pair.right.toLowerCase().trim()}`;

    if (!seen.has(key)) {
      seen.add(key);
      result.push(pair);
    }
  }

  return result;
}
