'use client';

import { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useGameStore } from '@/stores/gameStore';
import { Button } from '@/components/common/Button';
import styles from './StudyStackGame.module.scss';

export function StudyStackGame() {
  const { gamePairs, recordAnswer } = useGameStore();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<{ correct: boolean; pair: typeof gamePairs[0] }[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Timer
  useEffect(() => {
    if (!isRunning || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setIsRunning(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, timeLeft]);

  const startGame = () => {
    setCurrentIndex(0);
    setScore(0);
    setTimeLeft(60);
    setResults([]);
    setIsRunning(true);
    inputRef.current?.focus();
  };

  const normalizeAnswer = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  };

  const handleSubmit = () => {
    if (!isRunning || currentIndex >= gamePairs.length) return;

    const currentPair = gamePairs[currentIndex];
    const userAnswer = normalizeAnswer(input);
    const correctAnswer = normalizeAnswer(currentPair.right);

    const correct =
      userAnswer === correctAnswer ||
      correctAnswer.includes(userAnswer) ||
      userAnswer.includes(correctAnswer);

    if (correct) {
      setScore((s) => s + 1);
      recordAnswer(true);

      // Animate success
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
          { backgroundColor: 'transparent', duration: 0.3 }
        );
      }
    } else {
      recordAnswer(false);

      // Animate failure
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { backgroundColor: 'rgba(239, 68, 68, 0.2)' },
          { backgroundColor: 'transparent', duration: 0.3 }
        );
      }
    }

    setResults((r) => [...r, { correct, pair: currentPair }]);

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

    // Next card
    setInput('');
    if (currentIndex < gamePairs.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setIsRunning(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  // Game over
  if (!isRunning && (timeLeft === 0 || results.length > 0)) {
    return (
      <div className={styles.results}>
        <h2>Time&apos;s Up!</h2>
        <div className={styles.finalScore}>
          <span className={styles.scoreNumber}>{score}</span>
          <span className={styles.scoreLabel}>/ {results.length}</span>
        </div>
        <p className={styles.accuracy}>
          {results.length > 0
            ? Math.round((score / results.length) * 100)
            : 0}
          % accuracy
        </p>
        <Button onClick={startGame}>Play Again</Button>

        <div className={styles.resultsList}>
          {results.map((result, i) => (
            <div
              key={i}
              className={`${styles.resultItem} ${result.correct ? styles.resultCorrect : styles.resultIncorrect}`}
            >
              <span>{result.pair.left}</span>
              <span>{result.pair.right}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Start screen
  if (!isRunning && results.length === 0) {
    return (
      <div className={styles.start}>
        <h2>Study Stack</h2>
        <p>Type as many answers as you can in 60 seconds!</p>
        <Button onClick={startGame}>Start</Button>
      </div>
    );
  }

  const currentPair = gamePairs[currentIndex];

  return (
    <div className={styles.studyStack}>
      <div className={styles.header}>
        <span className={styles.timer}>{timeLeft}s</span>
        <span className={styles.score}>Score: {score}</span>
      </div>

      <div className={styles.card} ref={cardRef}>
        <p>{currentPair.left}</p>
      </div>

      <input
        ref={inputRef}
        type="text"
        className={styles.input}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type answer..."
        autoComplete="off"
        autoCapitalize="off"
      />

      <div className={styles.progress}>
        {currentIndex + 1} / {gamePairs.length}
      </div>
    </div>
  );
}
