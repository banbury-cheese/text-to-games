import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import {
  processFile,
  getMimeType,
  isValidFileType,
  validateFileSize,
} from '@/lib/fileProcessing';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const pastedText = formData.get('text') as string | null;

    let sourceId: string;
    let name: string;
    let mime: string;
    let storagePath: string | null = null;
    let textLong: string;

    if (file) {
      // File upload
      const buffer = Buffer.from(await file.arrayBuffer());
      mime = getMimeType(file.name);

      if (!isValidFileType(mime)) {
        return NextResponse.json(
          { error: 'Invalid file type. Supported: PDF, DOCX, TXT, MD' },
          { status: 400 }
        );
      }

      if (!validateFileSize(buffer.length)) {
        return NextResponse.json(
          { error: 'File too large. Maximum size is 10MB' },
          { status: 400 }
        );
      }

      // Process file to extract text
      const processed = await processFile(buffer, file.name, mime);
      textLong = processed.text;
      name = file.name;

      // Upload to Supabase Storage
      const fileId = uuidv4();
      const ext = file.name.split('.').pop();
      storagePath = `${user.id}/${fileId}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('sources')
        .upload(storagePath, buffer, {
          contentType: mime,
        });

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        // Continue without storage - text is already extracted
        storagePath = null;
      }

      sourceId = fileId;
    } else if (pastedText) {
      // Pasted text
      sourceId = uuidv4();
      name = 'Pasted Text';
      mime = 'text/plain';
      textLong = pastedText;
    } else {
      return NextResponse.json(
        { error: 'No file or text provided' },
        { status: 400 }
      );
    }

    // Save source to database
    const source = await prisma.source.create({
      data: {
        id: sourceId,
        userId: user.id,
        name,
        mime,
        storagePath,
        textLong,
      },
    });

    return NextResponse.json({ sourceId: source.id });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}
