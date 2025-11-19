'use client';

import { useEffect, useState, use } from 'react';
import { useSearchParams } from 'next/navigation';
import { useGameStore } from '@/stores/gameStore';
import { GameShell } from '@/components/layout/GameShell';
import { Flashcards } from '@/components/games/Flashcards';
import { MatchingGame } from '@/components/games/MatchingGame';
import { QuizGame } from '@/components/games/QuizGame';
import { FillBlanks } from '@/components/games/FillBlanks';
import { SnowmanGame } from '@/components/games/SnowmanGame';
import { StudyStackGame } from '@/components/games/StudyStackGame';
import type { GameType, Pair } from '@/types';
import styles from './page.module.scss';

const GAME_TITLES: Record<GameType, string> = {
  flashcards: 'Flashcards',
  matching: 'Matching',
  'study-table': 'Study Table',
  crossword: 'Crossword',
  'fill-blanks': 'Fill in the Blanks',
  quiz: 'Quiz',
  test: 'Test',
  snowman: 'Snowman',
  'study-stack': 'Study Stack',
};

interface PlayPageProps {
  params: Promise<{ game: string }>;
}

export default function PlayPage({ params }: PlayPageProps) {
  const { game } = use(params);
  const searchParams = useSearchParams();
  const datasetId = searchParams.get('datasetId');
  const { startGame, isPlaying } = useGameStore();

  const [pairs, setPairs] = useState<Pair[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const gameType = game as GameType;

  useEffect(() => {
    const initGame = async () => {
      if (!datasetId) {
        setError('No dataset selected');
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            game: gameType,
            datasetId,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to start game');
        }

        const { sessionId, pairs: gamePairs } = await res.json();
        setPairs(gamePairs);
        startGame(gameType, gamePairs, sessionId);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to start game');
      } finally {
        setIsLoading(false);
      }
    };

    initGame();
  }, [datasetId, gameType, startGame]);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <p>Loading game...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
      </div>
    );
  }

  if (!isPlaying || pairs.length === 0) {
    return (
      <div className={styles.error}>
        <p>No pairs available for this game.</p>
      </div>
    );
  }

  const renderGame = () => {
    switch (gameType) {
      case 'flashcards':
        return <Flashcards />;
      case 'matching':
        return <MatchingGame />;
      case 'quiz':
        return <QuizGame />;
      case 'fill-blanks':
        return <FillBlanks />;
      case 'snowman':
        return <SnowmanGame />;
      case 'study-stack':
        return <StudyStackGame />;
      default:
        return <Flashcards />;
    }
  };

  return (
    <GameShell title={GAME_TITLES[gameType] || 'Game'}>
      {renderGame()}
    </GameShell>
  );
}
