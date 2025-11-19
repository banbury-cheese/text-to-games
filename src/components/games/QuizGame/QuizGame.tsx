'use client';

import { useEffect, useState, useRef } from 'react';
import { gsap } from 'gsap';
import { useGameStore, selectCurrentPair } from '@/stores/gameStore';
import { Button } from '@/components/common/Button';
import styles from './QuizGame.module.scss';

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function QuizGame() {
  const { gamePairs, nextItem, recordAnswer } = useGameStore();
  const currentPair = useGameStore(selectCurrentPair);

  const [options, setOptions] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);

  // Generate options when pair changes
  useEffect(() => {
    if (!currentPair) return;

    let distractors = currentPair.meta?.distractors || [];

    // If no distractors, generate from other pairs
    if (distractors.length === 0) {
      const otherAnswers = gamePairs
        .filter((p) => p.id !== currentPair.id)
        .map((p) => p.right);
      distractors = shuffleArray(otherAnswers).slice(0, 3);
    }

    // Create options array with correct answer
    const allOptions = shuffleArray([currentPair.right, ...distractors.slice(0, 3)]);
    setOptions(allOptions);
    setSelectedOption(null);
    setShowResult(false);

    // Animate options in
    if (optionsRef.current) {
      gsap.fromTo(
        optionsRef.current.children,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.3,
          stagger: 0.1,
          ease: 'power2.out',
        }
      );
    }
  }, [currentPair, gamePairs]);

  const handleSelect = (option: string) => {
    if (showResult) return;

    setSelectedOption(option);
    setShowResult(true);

    const isCorrect = option === currentPair?.right;
    recordAnswer(isCorrect);

    // Submit to API
    const sessionId = useGameStore.getState().sessionId;
    if (sessionId && currentPair) {
      fetch('/api/session/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          pairId: currentPair.id,
          correct: isCorrect,
        }),
      }).catch(console.error);
    }

    // Auto-advance after delay
    setTimeout(() => {
      nextItem();
    }, 1500);
  };

  if (!currentPair) {
    return <div className={styles.empty}>No questions available</div>;
  }

  return (
    <div className={styles.quiz}>
      <div className={styles.question}>
        <h2>{currentPair.left}</h2>
        {currentPair.meta?.hint && (
          <p className={styles.hint}>Hint: {currentPair.meta.hint}</p>
        )}
      </div>

      <div className={styles.options} ref={optionsRef}>
        {options.map((option, index) => {
          let optionClass = styles.option;
          if (showResult) {
            if (option === currentPair.right) {
              optionClass += ` ${styles.optionCorrect}`;
            } else if (option === selectedOption) {
              optionClass += ` ${styles.optionIncorrect}`;
            }
          }

          return (
            <button
              key={index}
              className={optionClass}
              onClick={() => handleSelect(option)}
              disabled={showResult}
            >
              <span className={styles.optionKey}>{index + 1}</span>
              <span className={styles.optionText}>{option}</span>
            </button>
          );
        })}
      </div>

      {showResult && (
        <div className={styles.result}>
          {selectedOption === currentPair.right ? (
            <p className={styles.correct}>Correct!</p>
          ) : (
            <p className={styles.incorrect}>
              Incorrect. The answer is: {currentPair.right}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
