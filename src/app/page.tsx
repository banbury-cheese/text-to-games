'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/common/Button';
import styles from './page.module.scss';

const GAME_TYPES = [
  { name: 'Flashcards', icon: '📇', description: 'Classic flip cards' },
  { name: 'Matching', icon: '🎯', description: 'Match pairs together' },
  { name: 'Quiz', icon: '❓', description: 'Multiple choice questions' },
  { name: 'Crossword', icon: '⬛', description: 'Word puzzles' },
  { name: 'Fill Blanks', icon: '📝', description: 'Complete the text' },
  { name: 'Snowman', icon: '⛄', description: 'Guess the word' },
  { name: 'Test', icon: '📋', description: 'Mixed assessment' },
  { name: 'Study Stack', icon: '📚', description: 'Speed learning' },
];

export default function HomePage() {
  const router = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero animation
      gsap.from('.hero-title', {
        y: 50,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
      });

      gsap.from('.hero-subtitle', {
        y: 30,
        opacity: 0,
        duration: 0.8,
        delay: 0.2,
        ease: 'power3.out',
      });

      gsap.from('.hero-cta', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        delay: 0.4,
        ease: 'power2.out',
      });

      // Game cards stagger animation
      gsap.from('.game-card', {
        y: 40,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        delay: 0.6,
        ease: 'power2.out',
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <>
      <Header />
      <main className={styles.main} ref={heroRef}>
        <section className={styles.hero}>
          <h1 className={`${styles.hero__title} hero-title`}>
            Transform Your Notes Into
            <span className={styles.hero__highlight}> Learning Games</span>
          </h1>
          <p className={`${styles.hero__subtitle} hero-subtitle`}>
            Upload any text, PDF, or document and automatically generate flashcards,
            quizzes, crosswords, and more. Learn faster with AI-powered games.
          </p>
          <div className={`${styles.hero__cta} hero-cta`}>
            <Button size="lg" onClick={() => router.push('/signup')}>
              Get Started Free
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => router.push('/login')}
            >
              Sign In
            </Button>
          </div>
        </section>

        <section className={styles.games}>
          <h2 className={styles.games__title}>9 Learning Games</h2>
          <p className={styles.games__subtitle}>
            One dataset powers all games. Learn your way.
          </p>
          <div className={styles.games__grid}>
            {GAME_TYPES.map((game) => (
              <div key={game.name} className={`${styles.gameCard} game-card`}>
                <span className={styles.gameCard__icon}>{game.icon}</span>
                <h3 className={styles.gameCard__name}>{game.name}</h3>
                <p className={styles.gameCard__description}>{game.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.features}>
          <div className={styles.feature}>
            <h3>AI-Powered Extraction</h3>
            <p>
              GPT-4o extracts clean, atomic learning pairs from any text.
              Auto-generates distractors and hints.
            </p>
          </div>
          <div className={styles.feature}>
            <h3>Spaced Repetition</h3>
            <p>
              Leitner-style boxes optimize review timing. Focus on what you
              need to learn most.
            </p>
          </div>
          <div className={styles.feature}>
            <h3>Track Progress</h3>
            <p>
              See accuracy, streaks, and heatmaps. Know exactly where you stand.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
