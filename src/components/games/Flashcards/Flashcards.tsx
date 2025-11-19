'use client';

import { useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import { useGameStore, selectCurrentPair } from '@/stores/gameStore';
import { Button } from '@/components/common/Button';
import styles from './Flashcards.module.scss';

export function Flashcards() {
  const {
    showAnswer,
    toggleAnswer,
    nextItem,
    previousItem,
    recordAnswer,
    gamePairs,
    currentIndex,
  } = useGameStore();

  const currentPair = useGameStore(selectCurrentPair);
  const cardRef = useRef<HTMLDivElement>(null);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case ' ':
          e.preventDefault();
          toggleAnswer();
          break;
        case 'ArrowRight':
          nextItem();
          break;
        case 'ArrowLeft':
          previousItem();
          break;
        case '1':
          handleAnswer(true);
          break;
        case '2':
          handleAnswer(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleAnswer, nextItem, previousItem]);

  // Flip animation
  useEffect(() => {
    if (cardRef.current) {
      gsap.to(cardRef.current, {
        rotateY: showAnswer ? 180 : 0,
        duration: 0.6,
        ease: 'power2.inOut',
      });
    }
  }, [showAnswer]);

  const handleAnswer = useCallback(
    (correct: boolean) => {
      recordAnswer(correct);

      // Submit to API
      const sessionId = useGameStore.getState().sessionId;
      if (sessionId && currentPair) {
        fetch('/api/session/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            pairId: currentPair.id,
            correct,
          }),
        }).catch(console.error);
      }

      // Animate feedback
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { scale: 1 },
          {
            scale: correct ? 1.05 : 0.95,
            duration: 0.15,
            yoyo: true,
            repeat: 1,
            ease: 'power2.out',
          }
        );
      }

      // Move to next
      setTimeout(nextItem, 300);
    },
    [recordAnswer, currentPair, nextItem]
  );

  if (!currentPair) {
    return <div className={styles.empty}>No cards available</div>;
  }

  const isLast = currentIndex === gamePairs.length - 1;

  return (
    <div className={styles.flashcards}>
      <div
        className={styles.card}
        ref={cardRef}
        onClick={toggleAnswer}
        role="button"
        tabIndex={0}
        aria-label={showAnswer ? 'Show question' : 'Show answer'}
      >
        <div className={styles.card__front}>
          <p>{currentPair.left}</p>
          {currentPair.meta?.hint && (
            <span className={styles.hint}>Hint: {currentPair.meta.hint}</span>
          )}
        </div>
        <div className={styles.card__back}>
          <p>{currentPair.right}</p>
        </div>
      </div>

      <div className={styles.controls}>
        <Button
          variant="danger"
          onClick={() => handleAnswer(false)}
          disabled={!showAnswer}
        >
          Don&apos;t Know (2)
        </Button>
        <Button onClick={toggleAnswer} variant="secondary">
          Flip (Space)
        </Button>
        <Button
          variant="primary"
          onClick={() => handleAnswer(true)}
          disabled={!showAnswer}
        >
          Know (1)
        </Button>
      </div>

      {isLast && (
        <p className={styles.lastCard}>Last card in the deck</p>
      )}
    </div>
  );
}
