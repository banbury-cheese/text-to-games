'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import styles from './page.module.scss';

type UploadState = 'idle' | 'uploading' | 'extracting' | 'complete' | 'error';

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<UploadState>('idle');
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [mode, setMode] = useState<'default' | 'cloze' | 'quiz'>('default');

  const handleUpload = async (file: File | null, text?: string) => {
    setError('');
    setState('uploading');

    try {
      // Upload file or text
      const formData = new FormData();
      if (file) {
        formData.append('file', file);
      } else if (text) {
        formData.append('text', text);
      } else {
        throw new Error('No file or text provided');
      }

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        const data = await uploadRes.json();
        throw new Error(data.error || 'Upload failed');
      }

      const { sourceId } = await uploadRes.json();

      // Extract pairs
      setState('extracting');

      const extractRes = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceId, mode }),
      });

      if (!extractRes.ok) {
        const data = await extractRes.json();
        throw new Error(data.error || 'Extraction failed');
      }

      const { datasetId } = await extractRes.json();

      setState('complete');

      // Redirect to dataset
      setTimeout(() => {
        router.push(`/dataset/${datasetId}`);
      }, 1000);
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUpload(file);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleUpload(file);
    }
  }, []);

  const handlePasteSubmit = () => {
    if (pastedText.trim()) {
      handleUpload(null, pastedText.trim());
    }
  };

  return (
    <>
      <Header />
      <main className={styles.main}>
        <h1 className={styles.title}>Upload Content</h1>

        <Card className={styles.card}>
          <CardHeader>
            <CardTitle>Upload a file</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`${styles.dropzone} ${dragActive ? styles.dropzoneActive : ''} ${state !== 'idle' ? styles.dropzoneDisabled : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md"
                onChange={handleFileSelect}
                hidden
              />
              {state === 'idle' && (
                <>
                  <p className={styles.dropzone__text}>
                    Drag and drop a file here, or click to select
                  </p>
                  <p className={styles.dropzone__hint}>
                    Supports PDF, DOCX, TXT, MD (max 10MB)
                  </p>
                </>
              )}
              {state === 'uploading' && <p>Uploading...</p>}
              {state === 'extracting' && <p>Extracting learning pairs with AI...</p>}
              {state === 'complete' && <p>Complete! Redirecting...</p>}
              {state === 'error' && (
                <p className={styles.error}>{error}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className={styles.card}>
          <CardHeader>
            <CardTitle>Or paste text</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              className={styles.textarea}
              placeholder="Paste your study notes, vocabulary lists, or any text content here..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={8}
              disabled={state !== 'idle'}
            />

            <div className={styles.options}>
              <label className={styles.option}>
                <input
                  type="radio"
                  name="mode"
                  value="default"
                  checked={mode === 'default'}
                  onChange={() => setMode('default')}
                />
                Default
              </label>
              <label className={styles.option}>
                <input
                  type="radio"
                  name="mode"
                  value="cloze"
                  checked={mode === 'cloze'}
                  onChange={() => setMode('cloze')}
                />
                Cloze (fill-in-blank)
              </label>
              <label className={styles.option}>
                <input
                  type="radio"
                  name="mode"
                  value="quiz"
                  checked={mode === 'quiz'}
                  onChange={() => setMode('quiz')}
                />
                Quiz (with distractors)
              </label>
            </div>

            <Button
              onClick={handlePasteSubmit}
              disabled={!pastedText.trim() || state !== 'idle'}
              fullWidth
            >
              Generate Learning Pairs
            </Button>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
