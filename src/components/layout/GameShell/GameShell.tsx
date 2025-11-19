'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { useGameStore, selectProgress, selectAccuracy } from '@/stores/gameStore';
import { Button } from '@/components/common/Button';
import styles from './GameShell.module.scss';

interface GameShellProps {
  children: React.ReactNode;
  title: string;
  showTimer?: boolean;
  showProgress?: boolean;
}

export function GameShell({
  children,
  title,
  showTimer = true,
  showProgress = true,
}: GameShellProps) {
  const router = useRouter();
  const {
    isPlaying,
    elapsedTime,
    updateTime,
    endGame,
    score,
    totalAnswered,
  } = useGameStore();

  const progress = useGameStore(selectProgress);
  const accuracy = useGameStore(selectAccuracy);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Timer
  useEffect(() => {
    if (isPlaying && showTimer) {
      timerRef.current = setInterval(updateTime, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isPlaying, showTimer, updateTime]);

  // Entry animation
  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
      );
    }
  }, []);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleExit = () => {
    endGame();
    router.back();
  };

  return (
    <div className={styles.shell} ref={containerRef}>
      <header className={styles.shell__header}>
        <div className={styles.shell__title}>
          <Button variant="ghost" size="sm" onClick={handleExit}>
            Exit
          </Button>
          <h1>{title}</h1>
        </div>

        <div className={styles.shell__stats}>
          {showTimer && (
            <div className={styles.shell__stat}>
              <span className={styles.shell__label}>Time</span>
              <span className={styles.shell__value}>{formatTime(elapsedTime)}</span>
            </div>
          )}

          {showProgress && (
            <>
              <div className={styles.shell__stat}>
                <span className={styles.shell__label}>Progress</span>
                <span className={styles.shell__value}>
                  {progress.current}/{progress.total}
                </span>
              </div>

              <div className={styles.shell__stat}>
                <span className={styles.shell__label}>Score</span>
                <span className={styles.shell__value}>{score}</span>
              </div>

              {totalAnswered > 0 && (
                <div className={styles.shell__stat}>
                  <span className={styles.shell__label}>Accuracy</span>
                  <span className={styles.shell__value}>{accuracy}%</span>
                </div>
              )}
            </>
          )}
        </div>
      </header>

      {showProgress && (
        <div className={styles.shell__progress}>
          <div
            className={styles.shell__progressBar}
            style={{ width: `${progress.percentage}%` }}
          />
        </div>
      )}

      <main className={styles.shell__content}>{children}</main>

      <footer className={styles.shell__footer}>
        <div className={styles.shell__controls}>
          <kbd>Space</kbd> Flip
          <kbd>←</kbd> Previous
          <kbd>→</kbd> Next
          <kbd>Esc</kbd> Exit
        </div>
      </footer>
    </div>
  );
}
