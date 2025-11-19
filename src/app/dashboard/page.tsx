'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { useAuthStore } from '@/stores/authStore';
import type { Dataset } from '@/types';
import styles from './page.module.scss';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }

    const fetchDatasets = async () => {
      try {
        const res = await fetch('/api/datasets');
        if (!res.ok) throw new Error('Failed to fetch datasets');
        const data = await res.json();
        setDatasets(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load datasets');
      } finally {
        setIsLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchDatasets();
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || !isAuthenticated) {
    return null;
  }

  return (
    <>
      <Header />
      <main className={styles.main}>
        <div className={styles.header}>
          <h1>Your Datasets</h1>
          <Button onClick={() => router.push('/upload')}>
            Upload New
          </Button>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        {isLoading ? (
          <div className={styles.loading}>Loading...</div>
        ) : datasets.length === 0 ? (
          <Card className={styles.empty}>
            <CardContent>
              <p>No datasets yet. Upload your first document to get started!</p>
              <Button onClick={() => router.push('/upload')}>
                Upload Document
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className={styles.grid}>
            {datasets.map((dataset) => (
              <Card
                key={dataset.id}
                className={styles.card}
                onClick={() => router.push(`/dataset/${dataset.id}`)}
              >
                <CardHeader>
                  <CardTitle>{dataset.title || 'Untitled'}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.stats}>
                    <span>{dataset.pairs_count || 0} pairs</span>
                    <span>
                      {new Date(dataset.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
