'use client';

import { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useGameStore, selectCurrentPair } from '@/stores/gameStore';
import { Button } from '@/components/common/Button';
import styles from './SnowmanGame.module.scss';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const MAX_WRONG = 6;

export function SnowmanGame() {
  const { nextItem, recordAnswer } = useGameStore();
  const currentPair = useGameStore(selectCurrentPair);

  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [wrongCount, setWrongCount] = useState(0);
  const snowmanRef = useRef<HTMLDivElement>(null);

  // Reset on new pair
  useEffect(() => {
    setGuessed(new Set());
    setWrongCount(0);
  }, [currentPair]);

  if (!currentPair) {
    return <div className={styles.empty}>No words available</div>;
  }

  const word = currentPair.right.toUpperCase();
  const wordLetters = new Set(word.replace(/[^A-Z]/gi, '').split(''));

  const correctGuesses = [...guessed].filter((l) => wordLetters.has(l));
  const isWon = [...wordLetters].every((l) => guessed.has(l));
  const isLost = wrongCount >= MAX_WRONG;
  const isGameOver = isWon || isLost;

  const handleGuess = (letter: string) => {
    if (guessed.has(letter) || isGameOver) return;

    const newGuessed = new Set(guessed);
    newGuessed.add(letter);
    setGuessed(newGuessed);

    if (!wordLetters.has(letter)) {
      const newWrongCount = wrongCount + 1;
      setWrongCount(newWrongCount);

      // Animate snowman part appearing
      if (snowmanRef.current) {
        const parts = snowmanRef.current.querySelectorAll('[data-part]');
        if (parts[newWrongCount - 1]) {
          gsap.fromTo(
            parts[newWrongCount - 1],
            { opacity: 0, scale: 0 },
            { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.7)' }
          );
        }
      }
    }

    // Check if game is over
    const allCorrect = [...wordLetters].every((l) => newGuessed.has(l));
    if (allCorrect || newWrongCount >= MAX_WRONG) {
      recordAnswer(allCorrect);

      // Submit to API
      const sessionId = useGameStore.getState().sessionId;
      if (sessionId) {
        fetch('/api/session/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            pairId: currentPair.id,
            correct: allCorrect,
          }),
        }).catch(console.error);
      }
    }
  };

  // Display word with blanks
  const displayWord = word.split('').map((char) => {
    if (/[A-Z]/i.test(char)) {
      return guessed.has(char) ? char : '_';
    }
    return char;
  });

  return (
    <div className={styles.snowman}>
      <div className={styles.hint}>
        <p>Hint: {currentPair.left}</p>
      </div>

      <div className={styles.drawing} ref={snowmanRef}>
        {/* Snowman parts - hidden until wrong guesses */}
        <div data-part="1" className={`${styles.part} ${styles.base}`} style={{ opacity: wrongCount >= 1 ? 1 : 0 }} />
        <div data-part="2" className={`${styles.part} ${styles.middle}`} style={{ opacity: wrongCount >= 2 ? 1 : 0 }} />
        <div data-part="3" className={`${styles.part} ${styles.head}`} style={{ opacity: wrongCount >= 3 ? 1 : 0 }} />
        <div data-part="4" className={`${styles.part} ${styles.leftArm}`} style={{ opacity: wrongCount >= 4 ? 1 : 0 }} />
        <div data-part="5" className={`${styles.part} ${styles.rightArm}`} style={{ opacity: wrongCount >= 5 ? 1 : 0 }} />
        <div data-part="6" className={`${styles.part} ${styles.face}`} style={{ opacity: wrongCount >= 6 ? 1 : 0 }} />
      </div>

      <div className={styles.word}>
        {displayWord.map((char, i) => (
          <span key={i} className={styles.letter}>
            {char}
          </span>
        ))}
      </div>

      <div className={styles.wrongCount}>
        Wrong: {wrongCount} / {MAX_WRONG}
      </div>

      {isGameOver ? (
        <div className={styles.result}>
          {isWon ? (
            <p className={styles.won}>You got it!</p>
          ) : (
            <p className={styles.lost}>
              The word was: <strong>{currentPair.right}</strong>
            </p>
          )}
          <Button onClick={nextItem}>Next Word</Button>
        </div>
      ) : (
        <div className={styles.keyboard}>
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              className={`${styles.key} ${guessed.has(letter) ? (wordLetters.has(letter) ? styles.keyCorrect : styles.keyWrong) : ''}`}
              onClick={() => handleGuess(letter)}
              disabled={guessed.has(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
