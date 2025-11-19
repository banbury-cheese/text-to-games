'use client';

import { useEffect, useState, useRef } from 'react';
import { gsap } from 'gsap';
import { useGameStore } from '@/stores/gameStore';
import styles from './MatchingGame.module.scss';

interface MatchItem {
  id: string;
  text: string;
  pairId: string;
  side: 'left' | 'right';
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function MatchingGame() {
  const { gamePairs, recordAnswer } = useGameStore();
  const [items, setItems] = useState<MatchItem[]>([]);
  const [selected, setSelected] = useState<MatchItem | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [incorrect, setIncorrect] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Initialize game
  useEffect(() => {
    // Take first 8 pairs for manageable grid
    const subset = gamePairs.slice(0, 8);

    const leftItems: MatchItem[] = subset.map((p) => ({
      id: `left-${p.id}`,
      text: p.left,
      pairId: p.id,
      side: 'left',
    }));

    const rightItems: MatchItem[] = subset.map((p) => ({
      id: `right-${p.id}`,
      text: p.right,
      pairId: p.id,
      side: 'right',
    }));

    setItems(shuffleArray([...leftItems, ...rightItems]));

    // Animate items in
    if (gridRef.current) {
      gsap.fromTo(
        gridRef.current.children,
        { opacity: 0, scale: 0.8 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.3,
          stagger: 0.05,
          ease: 'back.out(1.7)',
        }
      );
    }
  }, [gamePairs]);

  const handleClick = (item: MatchItem) => {
    if (matched.has(item.pairId) && matched.has(`${item.pairId}-done`)) return;

    if (!selected) {
      setSelected(item);
      return;
    }

    // Same item clicked
    if (selected.id === item.id) {
      setSelected(null);
      return;
    }

    // Check if match
    if (selected.pairId === item.pairId && selected.side !== item.side) {
      // Correct match
      const newMatched = new Set(matched);
      newMatched.add(item.pairId);
      newMatched.add(`${item.pairId}-done`);
      setMatched(newMatched);
      recordAnswer(true);

      // Animate match
      const elements = gridRef.current?.querySelectorAll(
        `[data-pair-id="${item.pairId}"]`
      );
      if (elements) {
        gsap.to(elements, {
          scale: 1.1,
          backgroundColor: 'rgba(16, 185, 129, 0.2)',
          duration: 0.3,
          yoyo: true,
          repeat: 1,
        });
      }

      // Submit to API
      const sessionId = useGameStore.getState().sessionId;
      if (sessionId) {
        fetch('/api/session/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            pairId: item.pairId,
            correct: true,
          }),
        }).catch(console.error);
      }
    } else {
      // Incorrect match
      setIncorrect(item.id);
      recordAnswer(false);

      // Shake animation
      const elements = [
        gridRef.current?.querySelector(`[data-id="${selected.id}"]`),
        gridRef.current?.querySelector(`[data-id="${item.id}"]`),
      ];

      gsap.to(elements, {
        x: [-5, 5, -5, 5, 0],
        duration: 0.4,
        ease: 'power2.out',
      });

      setTimeout(() => setIncorrect(null), 500);
    }

    setSelected(null);
  };

  const completedCount = matched.size / 2;
  const totalPairs = Math.min(gamePairs.length, 8);

  if (completedCount === totalPairs) {
    return (
      <div className={styles.complete}>
        <h2>All Matched!</h2>
        <p>You matched all {totalPairs} pairs correctly.</p>
      </div>
    );
  }

  return (
    <div className={styles.matching}>
      <div className={styles.grid} ref={gridRef}>
        {items.map((item) => {
          const isMatched = matched.has(item.pairId);
          const isSelected = selected?.id === item.id;
          const isIncorrect = incorrect === item.id;

          let className = styles.item;
          if (isMatched) className += ` ${styles.itemMatched}`;
          if (isSelected) className += ` ${styles.itemSelected}`;
          if (isIncorrect) className += ` ${styles.itemIncorrect}`;

          return (
            <button
              key={item.id}
              className={className}
              onClick={() => handleClick(item)}
              disabled={isMatched}
              data-id={item.id}
              data-pair-id={item.pairId}
            >
              {item.text}
            </button>
          );
        })}
      </div>

      <p className={styles.progress}>
        {completedCount} / {totalPairs} matched
      </p>
    </div>
  );
}
