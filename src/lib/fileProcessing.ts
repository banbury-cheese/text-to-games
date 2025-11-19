import pdf from 'pdf-parse';
import mammoth from 'mammoth';

export interface ProcessedFile {
  text: string;
  mime: string;
  pageCount?: number;
}

export async function processFile(
  buffer: Buffer,
  filename: string,
  mime: string
): Promise<ProcessedFile> {
  switch (mime) {
    case 'application/pdf':
      return processPdf(buffer);

    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return processDocx(buffer);

    case 'text/plain':
    case 'text/markdown':
      return {
        text: normalizeText(buffer.toString('utf-8')),
        mime,
      };

    default:
      // Try to process as text
      try {
        const text = buffer.toString('utf-8');
        return {
          text: normalizeText(text),
          mime: 'text/plain',
        };
      } catch {
        throw new Error(`Unsupported file type: ${mime}`);
      }
  }
}

async function processPdf(buffer: Buffer): Promise<ProcessedFile> {
  const data = await pdf(buffer);

  return {
    text: normalizeText(data.text),
    mime: 'application/pdf',
    pageCount: data.numpages,
  };
}

async function processDocx(buffer: Buffer): Promise<ProcessedFile> {
  const result = await mammoth.extractRawText({ buffer });

  return {
    text: normalizeText(result.value),
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
}

function normalizeText(text: string): string {
  return (
    text
      // Normalize line endings
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      // Remove excessive whitespace while preserving paragraph breaks
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      // Trim lines
      .split('\n')
      .map((line) => line.trim())
      .join('\n')
      // Final trim
      .trim()
  );
}

// MIME type detection
export function getMimeType(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop();

  switch (ext) {
    case 'pdf':
      return 'application/pdf';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'txt':
      return 'text/plain';
    case 'md':
      return 'text/markdown';
    default:
      return 'application/octet-stream';
  }
}

// Validate file type
export function isValidFileType(mime: string): boolean {
  const validTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown',
  ];

  return validTypes.includes(mime);
}

// Max file size (10MB)
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function validateFileSize(size: number): boolean {
  return size <= MAX_FILE_SIZE;
}
