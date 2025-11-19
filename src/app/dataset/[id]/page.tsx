'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card';
import { useDatasetStore } from '@/stores/datasetStore';
import type { Pair, GameType } from '@/types';
import styles from './page.module.scss';

const GAMES: { type: GameType; name: string; icon: string }[] = [
  { type: 'flashcards', name: 'Flashcards', icon: '📇' },
  { type: 'matching', name: 'Matching', icon: '🎯' },
  { type: 'quiz', name: 'Quiz', icon: '❓' },
  { type: 'crossword', name: 'Crossword', icon: '⬛' },
  { type: 'fill-blanks', name: 'Fill Blanks', icon: '📝' },
  { type: 'snowman', name: 'Snowman', icon: '⛄' },
  { type: 'test', name: 'Test', icon: '📋' },
  { type: 'study-stack', name: 'Study Stack', icon: '📚' },
];

interface DatasetPageProps {
  params: Promise<{ id: string }>;
}

export default function DatasetPage({ params }: DatasetPageProps) {
  const { id: datasetId } = use(params);
  const router = useRouter();
  const {
    pairs,
    filteredPairs,
    setPairs,
    updatePair,
    deletePairs,
    filters,
    setFilters,
  } = useDatasetStore();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPairs = async () => {
      try {
        const res = await fetch(`/api/pairs?datasetId=${datasetId}`);
        if (!res.ok) throw new Error('Failed to fetch pairs');
        const data = await res.json();
        setPairs(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load pairs');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPairs();
  }, [datasetId, setPairs]);

  const handleEdit = async (pair: Pair) => {
    try {
      const res = await fetch('/api/pairs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pair.id,
          left: pair.left,
          right: pair.right,
          meta: pair.meta,
        }),
      });

      if (!res.ok) throw new Error('Failed to update pair');

      updatePair(pair.id, pair);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;

    try {
      const ids = Array.from(selectedIds).join(',');
      const res = await fetch(`/api/pairs?ids=${ids}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete pairs');

      deletePairs(Array.from(selectedIds));
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const selectAll = () => {
    if (selectedIds.size === filteredPairs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredPairs.map((p) => p.id)));
    }
  };

  const exportData = (format: 'json' | 'csv') => {
    const data = filteredPairs.map((p) => ({
      left: p.left,
      right: p.right,
      tags: p.meta?.tags?.join(', ') || '',
      difficulty: p.meta?.difficulty || '',
    }));

    let content: string;
    let filename: string;
    let type: string;

    if (format === 'json') {
      content = JSON.stringify(data, null, 2);
      filename = 'pairs.json';
      type = 'application/json';
    } else {
      const headers = ['left', 'right', 'tags', 'difficulty'];
      const rows = data.map((row) =>
        headers.map((h) => `"${(row as Record<string, string>)[h] || ''}"`).join(',')
      );
      content = [headers.join(','), ...rows].join('\n');
      filename = 'pairs.csv';
      type = 'text/csv';
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const launchGame = (gameType: GameType) => {
    router.push(`/play/${gameType}?datasetId=${datasetId}`);
  };

  if (isLoading) {
    return (
      <>
        <Header />
        <main className={styles.main}>
          <div className={styles.loading}>Loading...</div>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className={styles.main}>
        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.toolbar}>
          <Input
            placeholder="Search pairs..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className={styles.search}
          />

          <div className={styles.actions}>
            {selectedIds.size > 0 && (
              <Button variant="danger" size="sm" onClick={handleDeleteSelected}>
                Delete ({selectedIds.size})
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => exportData('csv')}>
              Export CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={() => exportData('json')}>
              Export JSON
            </Button>
          </div>
        </div>

        <Card className={styles.tableCard}>
          <CardHeader>
            <CardTitle>
              Study Table ({filteredPairs.length} pairs)
            </CardTitle>
          </CardHeader>
          <CardContent className={styles.tableContent}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredPairs.length && filteredPairs.length > 0}
                      onChange={selectAll}
                    />
                  </th>
                  <th>Term / Question</th>
                  <th>Definition / Answer</th>
                  <th>Tags</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPairs.map((pair) => (
                  <tr key={pair.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(pair.id)}
                        onChange={() => toggleSelect(pair.id)}
                      />
                    </td>
                    <td>
                      {editingId === pair.id ? (
                        <input
                          type="text"
                          defaultValue={pair.left}
                          onBlur={(e) =>
                            handleEdit({ ...pair, left: e.target.value })
                          }
                          autoFocus
                        />
                      ) : (
                        <span onClick={() => setEditingId(pair.id)}>
                          {pair.left}
                        </span>
                      )}
                    </td>
                    <td>
                      {editingId === pair.id ? (
                        <input
                          type="text"
                          defaultValue={pair.right}
                          onBlur={(e) =>
                            handleEdit({ ...pair, right: e.target.value })
                          }
                        />
                      ) : (
                        <span onClick={() => setEditingId(pair.id)}>
                          {pair.right}
                        </span>
                      )}
                    </td>
                    <td>
                      {pair.meta?.tags?.join(', ') || '-'}
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(pair.id)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className={styles.gamesCard}>
          <CardHeader>
            <CardTitle>Play Games</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={styles.gamesGrid}>
              {GAMES.map((game) => (
                <button
                  key={game.type}
                  className={styles.gameButton}
                  onClick={() => launchGame(game.type)}
                  disabled={pairs.length === 0}
                >
                  <span className={styles.gameIcon}>{game.icon}</span>
                  <span className={styles.gameName}>{game.name}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
