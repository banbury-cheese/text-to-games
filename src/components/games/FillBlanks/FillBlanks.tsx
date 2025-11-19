'use client';

import { useState, useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { useGameStore, selectCurrentPair } from '@/stores/gameStore';
import { Button } from '@/components/common/Button';
import styles from './FillBlanks.module.scss';

export function FillBlanks() {
  const { nextItem, recordAnswer } = useGameStore();
  const currentPair = useGameStore(selectCurrentPair);

  const [input, setInput] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Focus input on new pair
  useEffect(() => {
    setInput('');
    setShowResult(false);
    inputRef.current?.focus();
  }, [currentPair]);

  const normalizeAnswer = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // Remove diacritics
  };

  const checkAnswer = () => {
    if (!currentPair || showResult) return;

    const userAnswer = normalizeAnswer(input);
    const correctAnswer = normalizeAnswer(currentPair.right);

    // Allow some flexibility - exact match or close enough
    const correct =
      userAnswer === correctAnswer ||
      correctAnswer.includes(userAnswer) ||
      userAnswer.includes(correctAnswer);

    setIsCorrect(correct);
    setShowResult(true);
    recordAnswer(correct);

    // Animate result
    if (resultRef.current) {
      gsap.fromTo(
        resultRef.current,
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }

    // Submit to API
    const sessionId = useGameStore.getState().sessionId;
    if (sessionId) {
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
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (showResult) {
        nextItem();
      } else {
        checkAnswer();
      }
    }
  };

  if (!currentPair) {
    return <div className={styles.empty}>No items available</div>;
  }

  return (
    <div className={styles.fillBlanks}>
      <div className={styles.prompt}>
        <h2>{currentPair.left}</h2>
        {currentPair.meta?.hint && (
          <p className={styles.hint}>Hint: {currentPair.meta.hint}</p>
        )}
      </div>

      <div className={styles.inputArea}>
        <input
          ref={inputRef}
          type="text"
          className={`${styles.input} ${showResult ? (isCorrect ? styles.inputCorrect : styles.inputIncorrect) : ''}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your answer..."
          disabled={showResult}
          autoComplete="off"
          autoCapitalize="off"
        />
      </div>

      {showResult && (
        <div className={styles.result} ref={resultRef}>
          {isCorrect ? (
            <p className={styles.correct}>Correct!</p>
          ) : (
            <p className={styles.incorrect}>
              The correct answer is: <strong>{currentPair.right}</strong>
            </p>
          )}
        </div>
      )}

      <div className={styles.controls}>
        {!showResult ? (
          <Button onClick={checkAnswer} disabled={!input.trim()}>
            Check Answer (Enter)
          </Button>
        ) : (
          <Button onClick={nextItem}>Next (Enter)</Button>
        )}
      </div>
    </div>
  );
}
